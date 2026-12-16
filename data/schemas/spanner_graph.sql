-- =============================================================================
-- Google Cloud Spanner Graph — Airline Hub Turnaround & Disruption Cascade DDL
-- ISO/IEC 39075 GQL (Graph Query Language) over Globally Distributed Relational Tables
-- =============================================================================

-- 1. Base Relational Node Tables with Composite & Interleaved Primary Keys
CREATE TABLE Aircraft (
  tail_number              STRING(16) NOT NULL,
  fleet_type               STRING(64) NOT NULL,
  icao_code                STRING(8)  NOT NULL,
  mel_status                  STRING(256),
  mel_turnaround_penalty_mins INT64      NOT NULL DEFAULT (0),
  base_min_turnaround_mins    INT64      NOT NULL,
  maintenance_due_hrs      FLOAT64    NOT NULL,
  home_hub                 STRING(8)  NOT NULL
) PRIMARY KEY (tail_number);

CREATE TABLE FlightLeg (
  flight_id                STRING(32) NOT NULL,
  flight_number            STRING(16) NOT NULL,
  origin                   STRING(8)  NOT NULL,
  dest                     STRING(8)  NOT NULL,
  std                      TIMESTAMP  NOT NULL,
  sta                      TIMESTAMP  NOT NULL,
  etd                      TIMESTAMP  NOT NULL,
  eta                      TIMESTAMP  NOT NULL,
  delay_mins               INT64      NOT NULL DEFAULT (0),
  status                   STRING(32) NOT NULL,
  delay_code               STRING(64),
  tail_number              STRING(16) NOT NULL,
  gate_id                  STRING(16) NOT NULL
) PRIMARY KEY (flight_id);

CREATE TABLE CrewMember (
  crew_id                  STRING(32) NOT NULL,
  name                     STRING(128) NOT NULL,
  role                     STRING(64)  NOT NULL,
  fdp_remaining_mins       INT64       NOT NULL,
  base                     STRING(8)   NOT NULL,
  duty_status              STRING(32)  NOT NULL
) PRIMARY KEY (crew_id);

CREATE TABLE AirportGate (
  gate_id                  STRING(16) NOT NULL,
  terminal                 STRING(64) NOT NULL,
  widebody_capable         BOOL       NOT NULL,
  icao_max_code            STRING(32) NOT NULL,
  current_status           STRING(32) NOT NULL
) PRIMARY KEY (gate_id);

CREATE TABLE PassengerConnection (
  pnr                      STRING(16) NOT NULL,
  pax_count                INT64      NOT NULL,
  tier                     STRING(64) NOT NULL,
  inbound_flight           STRING(32) NOT NULL,
  outbound_flight          STRING(32) NOT NULL,
  scheduled_connect_mins   INT64      NOT NULL,
  mct_mins                 INT64      NOT NULL,
  misconnect_risk          STRING(32) NOT NULL,
  rebooking_cost_usd       INT64      NOT NULL
) PRIMARY KEY (pnr);

-- 2. Edge Tables with Composite Keys for High-Fanout Traversal Locality
CREATE TABLE FlightTurnaroundEdge (
  inbound_flight_id        STRING(32) NOT NULL,
  outbound_flight_id       STRING(32) NOT NULL,
  scheduled_ground_mins    INT64      NOT NULL,
  min_turnaround_mins      INT64      NOT NULL,
  CONSTRAINT FK_TA_In  FOREIGN KEY (inbound_flight_id)  REFERENCES FlightLeg (flight_id),
  CONSTRAINT FK_TA_Out FOREIGN KEY (outbound_flight_id) REFERENCES FlightLeg (flight_id)
) PRIMARY KEY (inbound_flight_id, outbound_flight_id);

CREATE TABLE CrewAssignmentEdge (
  crew_id                  STRING(32) NOT NULL,
  flight_id                STRING(32) NOT NULL,
  seat_position            STRING(32) NOT NULL,
  CONSTRAINT FK_CA_Crew   FOREIGN KEY (crew_id)   REFERENCES CrewMember (crew_id),
  CONSTRAINT FK_CA_Flight FOREIGN KEY (flight_id) REFERENCES FlightLeg (flight_id)
) PRIMARY KEY (crew_id, flight_id);

CREATE TABLE GateDockingEdge (
  flight_id                STRING(32) NOT NULL,
  gate_id                  STRING(16) NOT NULL,
  dock_start_utc           TIMESTAMP  NOT NULL,
  dock_end_utc             TIMESTAMP  NOT NULL,
  CONSTRAINT FK_GD_Flight FOREIGN KEY (flight_id) REFERENCES FlightLeg (flight_id),
  CONSTRAINT FK_GD_Gate   FOREIGN KEY (gate_id)   REFERENCES AirportGate (gate_id)
) PRIMARY KEY (flight_id, gate_id);

-- 3. Property Graph Schema Definition (Spanner Graph)
CREATE OR REPLACE PROPERTY GRAPH AirlineHubGraph
  NODE TABLES (
    Aircraft            KEY (tail_number) LABEL Aircraft,
    FlightLeg           KEY (flight_id)   LABEL Flight,
    CrewMember          KEY (crew_id)     LABEL Crew,
    AirportGate         KEY (gate_id)     LABEL Gate,
    PassengerConnection KEY (pnr)         LABEL PaxGroup
  )
  EDGE TABLES (
    FlightLeg AS AircraftOperatesFlight
      KEY (flight_id)
      SOURCE KEY (tail_number) REFERENCES Aircraft (tail_number)
      DESTINATION KEY (flight_id) REFERENCES FlightLeg (flight_id)
      LABEL OPERATES,

    FlightTurnaroundEdge
      KEY (inbound_flight_id, outbound_flight_id)
      SOURCE KEY (inbound_flight_id) REFERENCES FlightLeg (flight_id)
      DESTINATION KEY (outbound_flight_id) REFERENCES FlightLeg (flight_id)
      LABEL TURNAROUND_TO,

    CrewAssignmentEdge
      KEY (crew_id, flight_id)
      SOURCE KEY (crew_id) REFERENCES CrewMember (crew_id)
      DESTINATION KEY (flight_id) REFERENCES FlightLeg (flight_id)
      LABEL ASSIGNED_TO,

    GateDockingEdge
      KEY (flight_id, gate_id)
      SOURCE KEY (flight_id) REFERENCES FlightLeg (flight_id)
      DESTINATION KEY (gate_id) REFERENCES AirportGate (gate_id)
      LABEL DOCKS_AT,

    PassengerConnection AS PaxTransferInbound
      KEY (pnr)
      SOURCE KEY (pnr) REFERENCES PassengerConnection (pnr)
      DESTINATION KEY (inbound_flight) REFERENCES FlightLeg (flight_id)
      LABEL TRANSFERS_INBOUND,

    PassengerConnection AS PaxTransferOutbound
      KEY (pnr)
      SOURCE KEY (pnr) REFERENCES PassengerConnection (pnr)
      DESTINATION KEY (outbound_flight) REFERENCES FlightLeg (flight_id)
      LABEL TRANSFERS_OUTBOUND
  );

-- =============================================================================
-- 4. Production ISO GQL Queries (MATCH ... NEXT Linear Composition)
-- =============================================================================

-- QUERY A: Multi-Hop Downstream Rotation Cascade + Crew FDP Legality Violations
GRAPH AirlineHubGraph
MATCH (ac:Aircraft {tail_number: 'A7-ALA'})-[:OPERATES]->(root:Flight)
WHERE root.delay_mins >= 60
NEXT
MATCH (root)-[ta:TURNAROUND_TO]->{1,3}(downstream:Flight)
OPTIONAL MATCH (c:Crew)-[:ASSIGNED_TO]->(downstream)
LET projected_delay = GREATEST(0, root.delay_mins - (ta.scheduled_ground_mins - ta.min_turnaround_mins))
LET fdp_breach_mins = CASE WHEN c IS NOT NULL THEN projected_delay - c.fdp_remaining_mins ELSE 0 END
RETURN
  ac.tail_number             AS tail,
  ac.mel_status              AS mel_constraint,
  root.flight_number         AS root_flight,
  downstream.flight_number   AS affected_flight,
  downstream.dest            AS destination,
  projected_delay            AS cascade_delay_mins,
  c.name                     AS assigned_crew,
  c.fdp_remaining_mins       AS fdp_margin_mins,
  fdp_breach_mins > 0        AS fdp_illegal
ORDER BY cascade_delay_mins DESC, fdp_breach_mins DESC;

-- QUERY B: Cross-Flight Passenger MCT Misconnection & Gate Contention Analysis
GRAPH AirlineHubGraph
MATCH (inb:Flight {flight_id: 'FL-QR004'})<-[:TRANSFERS_INBOUND]-(p:PaxGroup)-[:TRANSFERS_OUTBOUND]->(outb:Flight)
LET actual_connect_mins = p.scheduled_connect_mins - inb.delay_mins + outb.delay_mins
WHERE actual_connect_mins < p.mct_mins
NEXT
MATCH (outb)-[:DOCKS_AT]->(g:Gate)
RETURN
  p.pnr                      AS pnr,
  p.pax_count                AS pax_count,
  p.tier                     AS cabin_tier,
  outb.flight_number         AS outbound_flight,
  g.gate_id                  AS departure_gate,
  actual_connect_mins        AS actual_connect_mins,
  p.mct_mins                 AS mct_mins,
  p.rebooking_cost_usd       AS cost_at_risk_usd
ORDER BY p.rebooking_cost_usd DESC;

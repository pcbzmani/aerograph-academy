export type PlatformId = "spanner" | "databricks" | "fabric";

export interface Aircraft {
  tail_number: string;
  fleet_type: string;
  icao_code: string;
  mel_status: string;
  mel_turnaround_penalty_mins: number;
  base_min_turnaround_mins: number;
  maintenance_due_hrs: number;
  seat_capacity: number;
  home_hub: string;
  status: string;
}

export interface FlightLeg {
  flight_id: string;
  flight_number: string;
  origin: string;
  dest: string;
  std: string;
  sta: string;
  etd: string;
  eta: string;
  delay_mins: number;
  status: string;
  delay_code: string;
  tail_number: string;
  gate_id: string;
  is_root_cause: boolean;
  scheduled_turnaround_next_mins: number | null;
  pax_booked: number;
}

export interface CrewMember {
  crew_id: string;
  name: string;
  role: string;
  fdp_remaining_mins: number;
  max_fdp_hrs: number;
  base: string;
  assigned_flight: string | null;
  duty_status: string;
}

export interface AirportGate {
  gate_id: string;
  terminal: string;
  widebody_capable: boolean;
  icao_max_code: string;
  current_status: string;
  dual_jetbridge: boolean;
  scheduled_occupants: string[];
}

export interface PassengerConnection {
  pnr: string;
  pax_count: number;
  tier: string;
  inbound_flight: string;
  outbound_flight: string;
  scheduled_connect_mins: number;
  mct_mins: number;
  misconnect_risk: string;
  rebooking_cost_usd: number;
}

export interface GraphEdgeRecord {
  id: string;
  source: string;
  target: string;
  type:
    | "OPERATES"
    | "TURNAROUND_TO"
    | "ASSIGNED_TO"
    | "DOCKS_AT"
    | "TRANSFERS_BETWEEN";
  label: string;
  properties: Record<string, string | number | boolean>;
}

export interface AirlineHubDataset {
  metadata: {
    scenario_id: string;
    scenario_name: string;
    hub_iata: string;
    hub_name: string;
    root_cause_tail: string;
    root_cause_flight: string;
    default_root_delay_mins: number;
    weather_advisory: string;
    simulation_epoch_utc: string;
  };
  aircraft: Aircraft[];
  flight_legs: FlightLeg[];
  crew_members: CrewMember[];
  airport_gates: AirportGate[];
  passenger_connections: PassengerConnection[];
  edges: GraphEdgeRecord[];
}

export interface PlatformDetail {
  implementation: string;
  maturity: string;
  details: string;
}

export interface KnowledgeConcept {
  id: string;
  title: string;
  category: string;
  summary: string;
  platforms: Record<PlatformId, PlatformDetail>;
  airline_example: string;
  last_updated: string;
  source_url: string;
}

export interface ChangelogEntry {
  id: string;
  date: string;
  platform: PlatformId;
  title: string;
  summary: string;
  concept_id: string;
  airline_example: string;
  source_url: string;
  ingested_by: string;
}

export interface KnowledgeGraphData {
  version: string;
  last_ingested_at: string;
  concepts: KnowledgeConcept[];
  changelog: ChangelogEntry[];
}

export interface PlatformSchemas {
  spannerSql: string;
  databricksYaml: string;
  fabricJson: string;
}

export interface SimulatedFlightState extends FlightLeg {
  computed_delay_mins: number;
  computed_etd_utc: string;
  computed_eta_utc: string;
  hop_distance: number;
  is_affected: boolean;
  cascade_reason: string;
}

export interface SimulatedCrewState extends CrewMember {
  flight_delay_mins: number;
  fdp_margin_after_delay: number;
  is_fdp_violation: boolean;
  recommended_standby: string | null;
}

export interface SimulatedPnrState extends PassengerConnection {
  actual_connect_mins: number;
  mct_margin_mins: number;
  computed_status:
    | "CRITICAL_MISCONNECT"
    | "HOLD_CANDIDATE"
    | "PROTECTED_SAME_TAIL"
    | "SAFE";
  recommended_action: string;
}

export interface SimulatedGateState extends AirportGate {
  has_conflict: boolean;
  conflict_detail: string;
  recommended_recovery_gate: string | null;
}

export interface CascadeSimulationResult {
  rootDelayMins: number;
  includeMelPenalty: boolean;
  holdQr1014Mins: number;
  flights: Record<string, SimulatedFlightState>;
  crew: Record<string, SimulatedCrewState>;
  pnrs: Record<string, SimulatedPnrState>;
  gates: Record<string, SimulatedGateState>;
  kpis: {
    affectedFlightsCount: number;
    totalCascadeDelayMins: number;
    fdpViolationsCount: number;
    misconnectingPaxCount: number;
    costAtRiskUsd: number;
    gateConflictsCount: number;
  };
}

export interface SandboxQueryPreset {
  id: string;
  platform: PlatformId;
  title: string;
  subtitle: string;
  badge: string;
  queryCode: string;
  generatedSql?: string;
  explanation: string;
  highlightedNodeIds: string[];
  columns: string[];
  rows: Record<string, string | number | boolean>[];
}

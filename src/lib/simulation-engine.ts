import type {
  AirlineHubDataset,
  CascadeSimulationResult,
  PlatformId,
  SandboxQueryPreset,
  SimulatedCrewState,
  SimulatedFlightState,
  SimulatedGateState,
  SimulatedPnrState,
} from "./types";

function addMinutesUtc(isoTimestamp: string, minutes: number): string {
  const dt = new Date(isoTimestamp);
  dt.setUTCMinutes(dt.getUTCMinutes() + minutes);
  return dt.toISOString();
}

export function formatUtcTime(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  const hh = String(dt.getUTCHours()).padStart(2, "0");
  const mm = String(dt.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}Z`;
}

export function computeDisruptionCascade(
  dataset: AirlineHubDataset,
  rootDelayMins: number,
  includeMelPenalty: boolean,
  holdQr1014Mins: number
): CascadeSimulationResult {
  const aircraftMap = new Map(
    dataset.aircraft.map((ac) => [ac.tail_number, ac])
  );
  const flightMap = new Map(
    dataset.flight_legs.map((fl) => [fl.flight_id, fl])
  );

  // Build adjacency for TURNAROUND_TO edges
  const turnaroundEdges = dataset.edges.filter(
    (e) => e.type === "TURNAROUND_TO"
  );

  const computedDelays: Record<string, number> = {};
  const hopDistance: Record<string, number> = {};
  const cascadeReason: Record<string, string> = {};

  for (const fl of dataset.flight_legs) {
    if (fl.is_root_cause) {
      computedDelays[fl.flight_id] = rootDelayMins;
      hopDistance[fl.flight_id] = 0;
      cascadeReason[fl.flight_id] =
        rootDelayMins > 0
          ? `Root Cause: ${fl.delay_code} (+${rootDelayMins}m)`
          : "On Schedule (No Weather Delay)";
    } else if (fl.flight_id === "FL-QR1014") {
      computedDelays[fl.flight_id] = holdQr1014Mins;
      hopDistance[fl.flight_id] = holdQr1014Mins > 0 ? 1 : -1;
      cascadeReason[fl.flight_id] =
        holdQr1014Mins > 0
          ? `Tactical Outbound Hold (+${holdQr1014Mins}m) to protect QR004 connecting Pax`
          : "On Schedule";
    } else {
      computedDelays[fl.flight_id] = fl.flight_id === "FL-QR016" ? fl.delay_mins : 0;
      hopDistance[fl.flight_id] = -1;
      cascadeReason[fl.flight_id] =
        fl.flight_id === "FL-QR016" ? fl.delay_code : "On Schedule";
    }
  }

  // BFS propagation along TURNAROUND_TO edges from root flight
  const rootId = dataset.metadata.root_cause_flight;
  const queue: string[] = [rootId];
  const visited = new Set<string>([rootId]);

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const currentDelay = computedDelays[currentId] ?? 0;
    const currentHop = hopDistance[currentId] ?? 0;

    const outgoing = turnaroundEdges.filter((e) => e.source === currentId);
    for (const edge of outgoing) {
      const nextFlight = flightMap.get(edge.target);
      if (!nextFlight) continue;

      const ac = aircraftMap.get(nextFlight.tail_number);
      const scheduledGround = Number(edge.properties.scheduled_ground_mins ?? 90);
      const baseMinTurn = ac ? ac.base_min_turnaround_mins : 60;
      // MEL penalty applies at DOH hub turnaround (hop 0 -> hop 1)
      const melPenalty =
        includeMelPenalty && currentHop === 0 && ac
          ? ac.mel_turnaround_penalty_mins
          : 0;
      const effectiveMinTurn = baseMinTurn + melPenalty;
      const slack = Math.max(0, scheduledGround - effectiveMinTurn);
      const propagatedDelay = Math.max(0, currentDelay - slack);

      computedDelays[nextFlight.flight_id] = propagatedDelay;
      hopDistance[nextFlight.flight_id] = currentHop + 1;
      cascadeReason[nextFlight.flight_id] =
        propagatedDelay > 0
          ? `Hop-${currentHop + 1} Rotation Cascade (Slack absorbed ${slack}m; Min Turn ${effectiveMinTurn}m${
              melPenalty > 0 ? ` incl. +${melPenalty}m MEL` : ""
            })`
          : `Absorbed within ${slack}m Turnaround Buffer`;

      if (!visited.has(nextFlight.flight_id)) {
        visited.add(nextFlight.flight_id);
        queue.push(nextFlight.flight_id);
      }
    }
  }

  // Build SimulatedFlightState map
  const flights: Record<string, SimulatedFlightState> = {};
  for (const fl of dataset.flight_legs) {
    const d = computedDelays[fl.flight_id] ?? 0;
    const hop = hopDistance[fl.flight_id] ?? -1;
    flights[fl.flight_id] = {
      ...fl,
      computed_delay_mins: d,
      computed_etd_utc: addMinutesUtc(fl.std, d),
      computed_eta_utc: addMinutesUtc(fl.sta, d),
      hop_distance: hop,
      is_affected: d >= 15 && (fl.is_root_cause || hop > 0),
      cascade_reason: cascadeReason[fl.flight_id] ?? "On Schedule",
    };
  }

  // Evaluate Crew FDP legality
  const standbyCrew = dataset.crew_members.find(
    (c) => c.duty_status === "STANDBY_A1_READY"
  );
  const crew: Record<string, SimulatedCrewState> = {};
  let fdpViolationsCount = 0;

  for (const member of dataset.crew_members) {
    const assignedFlight = member.assigned_flight
      ? flights[member.assigned_flight]
      : undefined;
    const flDelay = assignedFlight ? assignedFlight.computed_delay_mins : 0;
    const marginAfter = member.fdp_remaining_mins - flDelay;
    const isViolation = Boolean(assignedFlight && marginAfter < 0);
    if (isViolation) fdpViolationsCount += 1;

    crew[member.crew_id] = {
      ...member,
      flight_delay_mins: flDelay,
      fdp_margin_after_delay: marginAfter,
      is_fdp_violation: isViolation,
      recommended_standby:
        isViolation && standbyCrew && member.role.includes("Captain")
          ? `${standbyCrew.name} (${standbyCrew.crew_id}, ${standbyCrew.fdp_remaining_mins}m FDP)`
          : isViolation
            ? "DOH Standby Cabin Pool (45m Callout)"
            : null,
    };
  }

  // Evaluate Passenger MCT & Misconnects
  const pnrs: Record<string, SimulatedPnrState> = {};
  let misconnectingPaxCount = 0;
  let costAtRiskUsd = 0;

  for (const conn of dataset.passenger_connections) {
    const inb = flights[conn.inbound_flight];
    const outb = flights[conn.outbound_flight];
    const inbDelay = inb ? inb.computed_delay_mins : 0;
    const outbDelay = outb ? outb.computed_delay_mins : 0;

    // Same tail turnaround stays protected
    const isSameTail = inb && outb && inb.tail_number === outb.tail_number;
    const actualConnect = conn.scheduled_connect_mins - inbDelay + outbDelay;
    const mctMargin = actualConnect - conn.mct_mins;

    let computedStatus: SimulatedPnrState["computed_status"] = "SAFE";
    let recommendedAction = "Normal Transfer — No Action Required";

    if (isSameTail) {
      computedStatus = "PROTECTED_SAME_TAIL";
      recommendedAction =
        "Same-Tail Through-Connection — Automatically Protected on A7-ALA";
    } else if (mctMargin < -25) {
      computedStatus = "CRITICAL_MISCONNECT";
      recommendedAction = `Auto-Rebook ${conn.pax_count} Pax on Next Bank + Issue Hotel/Lounge Vouchers`;
      misconnectingPaxCount += conn.pax_count;
      costAtRiskUsd += conn.rebooking_cost_usd;
    } else if (mctMargin < 0) {
      computedStatus = "HOLD_CANDIDATE";
      const holdNeeded = Math.abs(mctMargin) + 5;
      recommendedAction = `Hold ${outb?.flight_number ?? conn.outbound_flight} by ${holdNeeded}m to Save ${conn.pax_count} Pax ($${conn.rebooking_cost_usd.toLocaleString()})`;
      misconnectingPaxCount += conn.pax_count;
      costAtRiskUsd += conn.rebooking_cost_usd;
    } else if (outbDelay >= 60) {
      computedStatus = "SAFE";
      recommendedAction = `Safe Transfer (${actualConnect}m window) — Trigger Meal/Lounge Notification`;
    }

    pnrs[conn.pnr] = {
      ...conn,
      actual_connect_mins: actualConnect,
      mct_margin_mins: mctMargin,
      computed_status: computedStatus,
      recommended_action: recommendedAction,
    };
  }

  // Evaluate Gate Overlaps (specifically GATE-C14 widebody overlap if QR004 arrives past 23:45Z / delay > 60m)
  const gates: Record<string, SimulatedGateState> = {};
  let gateConflictsCount = 0;

  for (const gate of dataset.airport_gates) {
    const qr004Delay = flights["FL-QR004"]?.computed_delay_mins ?? 0;
    const qr832Delay = flights["FL-QR832"]?.computed_delay_mins ?? 0;
    const isC14Overlap =
      gate.gate_id === "GATE-C14" && (qr004Delay >= 60 || qr832Delay >= 35);

    if (isC14Overlap) gateConflictsCount += 1;

    gates[gate.gate_id] = {
      ...gate,
      has_conflict: isC14Overlap,
      conflict_detail: isC14Overlap
        ? `A7-ALA (QR004/QR832) occupies C14 until ${formatUtcTime(
            flights["FL-QR832"].computed_etd_utc
          )}, blocking QR908 (A7-BAE, STD 00:50Z)`
        : gate.current_status === "AVAILABLE_RECOVERY"
          ? "Open Code-E Widebody Stand — Ready for QR908 Reassignment"
          : "No Window Overlap Detected",
      recommended_recovery_gate: isC14Overlap ? "GATE-C18" : null,
    };
  }

  const affectedFlights = Object.values(flights).filter((f) => f.is_affected);
  const totalCascadeDelayMins = affectedFlights
    .filter((f) => !f.is_root_cause)
    .reduce((acc, f) => acc + f.computed_delay_mins, 0);

  return {
    rootDelayMins,
    includeMelPenalty,
    holdQr1014Mins,
    flights,
    crew,
    pnrs,
    gates,
    kpis: {
      affectedFlightsCount: affectedFlights.length,
      totalCascadeDelayMins,
      fdpViolationsCount,
      misconnectingPaxCount,
      costAtRiskUsd,
      gateConflictsCount,
    },
  };
}

export function buildSandboxPresets(
  dataset: AirlineHubDataset,
  sim: CascadeSimulationResult
): SandboxQueryPreset[] {
  const qr004 = sim.flights["FL-QR004"];
  const qr832 = sim.flights["FL-QR832"];
  const qr833 = sim.flights["FL-QR833"];
  const qr908 = sim.flights["FL-QR908"];
  const qr1014 = sim.flights["FL-QR1014"];
  const a7ala = dataset.aircraft.find((a) => a.tail_number === "A7-ALA")!;

  // 1A. Spanner GQL — Multi-Hop Cascade & FDP Violations
  const spannerRows = Object.values(sim.crew)
    .filter((c) => c.assigned_flight === "FL-QR832" || c.assigned_flight === "FL-QR908")
    .map((c) => {
      const fl = sim.flights[c.assigned_flight!];
      return {
        tail: fl.tail_number,
        affected_flight: fl.flight_number,
        hop: fl.hop_distance >= 0 ? `Hop ${fl.hop_distance}` : "Unrelated",
        cascade_delay_mins: fl.computed_delay_mins,
        assigned_crew: c.name,
        fdp_margin_mins: c.fdp_margin_after_delay,
        fdp_illegal: c.is_fdp_violation ? "ILLEGAL (SWAP REQ)" : "LEGAL",
      };
    });

  spannerRows.push({
    tail: qr833.tail_number,
    affected_flight: qr833.flight_number,
    hop: `Hop ${qr833.hop_distance}`,
    cascade_delay_mins: qr833.computed_delay_mins,
    assigned_crew: "BKK Outstation Relief Crew",
    fdp_margin_mins: 240 - qr833.computed_delay_mins,
    fdp_illegal: "LEGAL",
  });

  const spannerHighlights = [
    "A7-ALA",
    "FL-QR004",
    "FL-QR832",
    "FL-QR833",
    ...Object.values(sim.crew)
      .filter((c) => c.is_fdp_violation)
      .map((c) => c.crew_id),
  ];

  // 1B. Spanner GQL — Standby Crew & Tail Swap Recovery Matcher
  const spannerSwapRows = Object.values(sim.crew)
    .filter((c) => c.is_fdp_violation || c.duty_status === "STANDBY_A1_READY")
    .map((c) => ({
      crew_id: c.crew_id,
      crew_name: c.name,
      role: c.role,
      current_state: c.is_fdp_violation ? "ILLEGAL (FDP BREACH)" : "STANDBY_A1_READY",
      fdp_margin_mins: c.duty_status === "STANDBY_A1_READY" ? c.fdp_remaining_mins : c.fdp_margin_after_delay,
      recovery_match: c.is_fdp_violation
        ? c.recommended_standby ?? "Standby Pool"
        : "Eligible PIC Replacement for FL-QR832",
    }));

  // 1C. Spanner GQL — VIP PNR & Gate Transfer Blast Radius
  const spannerPnrRows = Object.values(sim.pnrs).map((p) => {
    const outb = sim.flights[p.outbound_flight];
    return {
      pnr: p.pnr,
      tier: p.tier,
      pax_count: p.pax_count,
      transfer_path: `${sim.flights[p.inbound_flight].flight_number} -> ${outb.flight_number}`,
      departure_gate: outb.gate_id,
      connect_window: `${p.actual_connect_mins}m (MCT ${p.mct_mins}m)`,
      risk_status: p.computed_status,
    };
  });

  // 2A. Databricks Genie — Certified Metrics & Hold vs Rebook Economics
  const genieRows = Object.values(sim.pnrs).map((p) => ({
    pnr: p.pnr,
    pax_count: p.pax_count,
    tier: p.tier,
    route: `${sim.flights[p.inbound_flight].flight_number} -> ${sim.flights[p.outbound_flight].flight_number}`,
    actual_connect_mins: p.actual_connect_mins,
    mct_margin_mins: p.mct_margin_mins,
    status: p.computed_status,
    cost_at_risk_usd: `$${p.rebooking_cost_usd.toLocaleString()}`,
  }));

  const genieHighlights = [
    "FL-QR004",
    "FL-QR908",
    "FL-QR1014",
    ...Object.values(sim.pnrs)
      .filter(
        (p) =>
          p.computed_status === "CRITICAL_MISCONNECT" ||
          p.computed_status === "HOLD_CANDIDATE"
      )
      .map((p) => p.pnr),
  ];

  // 2B. Databricks Genie — Controllable vs Reactionary Delay Attribution (IATA-71 vs IATA-93)
  const genieDelayRows = Object.values(sim.flights).map((fl) => ({
    flight_number: fl.flight_number,
    tail: fl.tail_number,
    route: `${fl.origin} -> ${fl.dest}`,
    delay_mins: fl.computed_delay_mins,
    attribution: fl.is_root_cause
      ? "IATA-71 Weather (Non-Controllable)"
      : fl.flight_id === "FL-QR1014" && fl.computed_delay_mins > 0
        ? "IATA-96 Tactical Pax Hold"
        : fl.computed_delay_mins > 0 && fl.hop_distance > 0
          ? "IATA-93 Reactionary Cascade"
          : fl.computed_delay_mins > 0
            ? fl.delay_code
            : "ON_TIME",
    pax_impacted: fl.computed_delay_mins > 0 ? fl.pax_booked : 0,
  }));

  // 2C. Databricks Genie — Fleet MEL Turnaround Penalty Audit
  const genieMelRows = dataset.aircraft.map((ac) => ({
    tail_number: ac.tail_number,
    fleet_type: ac.fleet_type,
    mel_status: ac.mel_status,
    base_min_turn: `${ac.base_min_turnaround_mins}m`,
    active_mel_penalty:
      sim.includeMelPenalty && ac.mel_turnaround_penalty_mins > 0
        ? `+${ac.mel_turnaround_penalty_mins}m ACTIVE`
        : "0m",
    maint_due_hrs: `${ac.maintenance_due_hrs} hrs`,
  }));

  // 3A. Microsoft Fabric IQ — Eventhouse Real-Time Gate & Crew Activator
  const c14 = sim.gates["GATE-C14"];
  const fabricRows = [
    {
      alert_rule: "KQL-RULE-01 (Crew FDP Reflex)",
      entity: "FL-QR832 / CRW-101",
      severity: sim.crew["CRW-101"].is_fdp_violation ? "CRITICAL" : "OK",
      metric: `FDP Margin: ${sim.crew["CRW-101"].fdp_margin_after_delay}m`,
      activator_action:
        sim.crew["CRW-101"].recommended_standby ?? "Crew Legal — Monitor",
    },
    {
      alert_rule: "KQL-RULE-01 (Cabin FDP Reflex)",
      entity: "FL-QR832 / CRW-103",
      severity: sim.crew["CRW-103"].is_fdp_violation ? "CRITICAL" : "OK",
      metric: `FDP Margin: ${sim.crew["CRW-103"].fdp_margin_after_delay}m`,
      activator_action:
        sim.crew["CRW-103"].recommended_standby ?? "Crew Legal — Monitor",
    },
    {
      alert_rule: "KQL-RULE-02 (Widebody Gate Overlap)",
      entity: "GATE-C14 (QR004 + QR908)",
      severity: c14.has_conflict ? "HIGH_CONFLICT" : "CLEAR",
      metric: `A7-ALA Departs ${formatUtcTime(qr832.computed_etd_utc)} vs QR908 STD ${formatUtcTime(qr908.std)}`,
      activator_action: c14.has_conflict
        ? "Reassign FL-QR908 (A7-BAE) -> GATE-C18 (Code E Open)"
        : "No Gate Swap Required",
    },
    {
      alert_rule: "KQL-RULE-03 (MCT Hold Optimizer)",
      entity: "FL-QR1014 / PNR-3X9P7W",
      severity:
        sim.pnrs["PNR-3X9P7W"].computed_status === "HOLD_CANDIDATE"
          ? "ACTION_RECOMMENDED"
          : sim.pnrs["PNR-3X9P7W"].computed_status === "CRITICAL_MISCONNECT"
            ? "CRITICAL"
            : "PROTECTED",
      metric: `Connect ${sim.pnrs["PNR-3X9P7W"].actual_connect_mins}m vs MCT ${sim.pnrs["PNR-3X9P7W"].mct_mins}m (Hold: +${sim.holdQr1014Mins}m)`,
      activator_action: sim.pnrs["PNR-3X9P7W"].recommended_action,
    },
  ];

  // 3B. Microsoft Fabric IQ — Live Widebody Gate Reassignment Optimizer
  const fabricGateRows = Object.values(sim.gates).map((g) => ({
    gate_id: g.gate_id,
    terminal: g.terminal,
    icao_class: g.icao_max_code,
    widebody_ready: g.widebody_capable ? "YES" : "NO",
    live_state: g.has_conflict
      ? "HIGH_CONFLICT"
      : g.current_status === "AVAILABLE_RECOVERY"
        ? "RECOVERY_TARGET"
        : "CLEAR",
    recommendation: g.has_conflict
      ? `Move FL-QR908 -> ${g.recommended_recovery_gate}`
      : g.conflict_detail,
  }));

  // 3C. Microsoft Fabric IQ — Autonomous Data Agent Recovery Playbook
  const fabricPlaybookRows = [
    {
      priority: "P1 (Immediate)",
      domain: "Crew Legality",
      trigger: `${sim.kpis.fdpViolationsCount} Crew FDP Violation(s) on QR832`,
      status: sim.kpis.fdpViolationsCount > 0 ? "CRITICAL" : "OK",
      automated_step:
        sim.kpis.fdpViolationsCount > 0
          ? "Dispatch Standby Capt. Priya Nair (CRW-105) + DOH Standby Cabin Pool"
          : "No crew swap needed",
    },
    {
      priority: "P2 (Next 10m)",
      domain: "Airport Gates",
      trigger: c14.has_conflict ? "Widebody overlap at GATE-C14" : "All stands clear",
      status: c14.has_conflict ? "HIGH_CONFLICT" : "CLEAR",
      automated_step: c14.has_conflict
        ? "Reassign FL-QR908 (B77W) to open Code-E GATE-C18 & update FIDS"
        : "Keep nominal gate assignments",
    },
    {
      priority: "P3 (Next 15m)",
      domain: "Passenger Recovery",
      trigger: `${sim.kpis.misconnectingPaxCount} Pax at risk ($${sim.kpis.costAtRiskUsd.toLocaleString()})`,
      status:
        sim.pnrs["PNR-3X9P7W"].computed_status === "HOLD_CANDIDATE"
          ? "ACTION_RECOMMENDED"
          : sim.kpis.misconnectingPaxCount > 0
            ? "CRITICAL"
            : "SAFE",
      automated_step:
        sim.pnrs["PNR-3X9P7W"].computed_status === "HOLD_CANDIDATE"
          ? "Approve +20m hold on QR1014 (saves 28 Pax / $16,800) & auto-rebook 14 SYD VIPs"
          : sim.kpis.misconnectingPaxCount > 0
            ? "Auto-rebook 14 SYD VIPs on next bank + push Al Mourjan lounge vouchers"
            : "All passenger connections protected",
    },
  ];

  const fabricHighlights = [
    "GATE-C14",
    "GATE-C18",
    "FL-QR004",
    "FL-QR832",
    "FL-QR908",
    "CRW-101",
    "CRW-103",
    "CRW-105",
  ];

  return [
    // --- SPANNER PRESETS (3) ---
    {
      id: "spanner-gql-cascade",
      platform: "spanner",
      title: "1. Multi-Hop Turnaround & Crew FDP Cascade",
      subtitle: "Zero-ETL Property Graph traversal over transactional Spanner tables",
      badge: "ISO/IEC 39075 GQL",
      queryCode: `GRAPH AirlineHubGraph
MATCH (ac:Aircraft {tail_number: '${a7ala.tail_number}'})-[:OPERATES]->(root:Flight {flight_id: 'FL-QR004'})
WHERE root.delay_mins >= 60  -- Current live delay: ${qr004.computed_delay_mins}m
NEXT
MATCH (root)-[ta:TURNAROUND_TO]->{1,2}(downstream:Flight)
OPTIONAL MATCH (c:Crew)-[:ASSIGNED_TO]->(downstream)
LET min_turn = ac.base_min_turnaround_mins + ${sim.includeMelPenalty ? "ac.mel_turnaround_penalty_mins" : "0 -- MEL toggle off"}
LET cascade_delay = GREATEST(0, root.delay_mins - (ta.scheduled_ground_mins - min_turn))
LET fdp_margin = c.fdp_remaining_mins - cascade_delay
RETURN
  ac.tail_number, downstream.flight_number, cascade_delay,
  c.name AS assigned_crew, fdp_margin, (fdp_margin < 0) AS fdp_illegal
ORDER BY cascade_delay DESC, fdp_margin ASC;`,
      explanation: `Spanner Graph executes bounded quantified paths (->{1,2}) directly on strongly consistent OLTP tables. With ${qr004.computed_delay_mins}m inbound delay${sim.includeMelPenalty ? " + 15m MEL Pack-2 cooling penalty" : ""}, QR832 cascades by ${qr832.computed_delay_mins}m and QR833 (Hop-2) by ${qr833.computed_delay_mins}m, exposing ${sim.kpis.fdpViolationsCount} crew FDP violation(s).`,
      highlightedNodeIds: spannerHighlights,
      columns: [
        "tail",
        "affected_flight",
        "hop",
        "cascade_delay_mins",
        "assigned_crew",
        "fdp_margin_mins",
        "fdp_illegal",
      ],
      rows: spannerRows,
    },
    {
      id: "spanner-gql-standby",
      platform: "spanner",
      title: "2. Qualified Standby Crew Swap Matcher",
      subtitle: "Matches illegal crew against legal A350 standby pool in one ACID transaction",
      badge: "ISO GQL Pattern Match",
      queryCode: `GRAPH AirlineHubGraph
MATCH (breached:Crew)-[:ASSIGNED_TO]->(f:Flight {flight_id: 'FL-QR832'})
WHERE breached.fdp_remaining_mins < ${qr832.computed_delay_mins}
NEXT
MATCH (standby:Crew {base: 'DOH', duty_status: 'STANDBY_A1_READY'})
WHERE standby.fdp_remaining_mins >= ${qr832.computed_delay_mins} + 180
RETURN
  breached.crew_id, breached.name, breached.role,
  standby.name AS replacement_candidate, standby.fdp_remaining_mins;`,
      explanation: `Because Spanner is an operational ACID database, OCC dispatch software can immediately lock and assign Standby Captain Priya Nair (CRW-105, 420m FDP) to FL-QR832 without two dispatchers double-booking the same reserve pilot.`,
      highlightedNodeIds: ["FL-QR832", "CRW-101", "CRW-103", "CRW-105"],
      columns: [
        "crew_id",
        "crew_name",
        "role",
        "current_state",
        "fdp_margin_mins",
        "recovery_match",
      ],
      rows: spannerSwapRows,
    },
    {
      id: "spanner-gql-pnr-blast",
      platform: "spanner",
      title: "3. Passenger Transfer & Departure Gate Blast Radius",
      subtitle: "3-hop fanout from delayed inbound flight -> PNRs -> outbound flights -> gates",
      badge: "ISO GQL 3-Hop Fanout",
      queryCode: `GRAPH AirlineHubGraph
MATCH (inb:Flight)<-[:TRANSFERS_INBOUND]-(p:PaxGroup)-[:TRANSFERS_OUTBOUND]->(outb:Flight)-[:DOCKS_AT]->(g:Gate)
WHERE inb.flight_id IN ('FL-QR004', 'FL-QR016')
LET actual_connect = p.scheduled_connect_mins - inb.delay_mins + outb.delay_mins
RETURN
  p.pnr, p.tier, p.pax_count, outb.flight_number, g.gate_id, actual_connect, p.mct_mins
ORDER BY actual_connect ASC;`,
      explanation: `Traversing 3 edge hops (Inbound Flight -> PNR -> Outbound Flight -> Gate) reveals not only who misses their flight, but which concourses need transfer golf carts and fast-track immigration escorts.`,
      highlightedNodeIds: ["FL-QR004", "PNR-8K4M2Q", "PNR-3X9P7W", "GATE-C14", "GATE-A07"],
      columns: [
        "pnr",
        "tier",
        "pax_count",
        "transfer_path",
        "departure_gate",
        "connect_window",
        "risk_status",
      ],
      rows: spannerPnrRows,
    },

    // --- DATABRICKS GENIE PRESETS (3) ---
    {
      id: "databricks-genie-nl",
      platform: "databricks",
      title: "1. Genie NL Prompt: Misconnect Risk & Hold Economics",
      subtitle: "Governed semantic metrics (Effective MCT Margin & Rebooking Exposure)",
      badge: "Genie Ontology + UC Pages",
      queryCode: `USER PROMPT (Databricks Genie Space — DOH Hub Command):
"Which connecting passenger groups from QR004 (+${qr004.computed_delay_mins}m) will misconnect, what is our total rebooking exposure, and which outbound flights are viable hold candidates?"`,
      generatedSql: `-- Auto-generated by Genie using Unity Catalog Certified Metrics
SELECT
  p.pnr, p.pax_count, p.tier,
  CONCAT(inb.flight_number, ' -> ', outb.flight_number) AS route,
  (p.scheduled_connect_mins - inb.delay_mins + outb.delay_mins) AS actual_connect_mins,
  (p.scheduled_connect_mins - inb.delay_mins + outb.delay_mins) - p.mct_mins AS mct_margin_mins,
  p.rebooking_cost_usd AS cost_at_risk_usd
FROM aviation_ops_prod.hub_turnaround_ontology.fact_pax_connections p
JOIN aviation_ops_prod.hub_turnaround_ontology.fact_flight_legs inb  ON p.inbound_flight = inb.flight_id
JOIN aviation_ops_prod.hub_turnaround_ontology.fact_flight_legs outb ON p.outbound_flight = outb.flight_id
WHERE inb.flight_id IN ('FL-QR004', 'FL-QR016')
ORDER BY p.rebooking_cost_usd DESC;`,
      explanation: `Databricks Genie grounds the LLM in Unity Catalog Pages synonyms and certified SQL expressions ('effective_mct_margin'). Current disruption places ${sim.kpis.misconnectingPaxCount} passenger(s) at risk ($${sim.kpis.costAtRiskUsd.toLocaleString()} exposure). Try Scenario 2 ("Save 28 DXB Pax") to see how a +20m hold rescues PNR-3X9P7W!`,
      highlightedNodeIds: genieHighlights,
      columns: [
        "pnr",
        "pax_count",
        "tier",
        "route",
        "actual_connect_mins",
        "mct_margin_mins",
        "status",
        "cost_at_risk_usd",
      ],
      rows: genieRows,
    },
    {
      id: "databricks-genie-iata",
      platform: "databricks",
      title: "2. Genie NL Prompt: Weather vs. Reactionary Delay Split",
      subtitle: "Uses certified IATA-71 vs. IATA-93 delay attribution definitions",
      badge: "UC Certified Metric View",
      queryCode: `USER PROMPT (Databricks Genie Space — Executive OCC Scorecard):
"Break down all DOH hub delays right now into weather root-cause (IATA-71) vs. reactionary aircraft rotation cascade (IATA-93) and tell me total passengers affected."`,
      generatedSql: `-- Generated via Certified Metric: controllable_vs_reactionary_delay
SELECT
  flight_number, tail_number, CONCAT(origin, ' -> ', dest) AS route,
  delay_mins, delay_code AS attribution, pax_booked AS pax_impacted
FROM aviation_ops_prod.hub_turnaround_ontology.fact_flight_legs
ORDER BY delay_mins DESC;`,
      explanation: `Airlines report Weather (IATA-71) separately from Reactionary Cascade (IATA-93) to regulators and executives. Unity Catalog Certified Metrics guarantee every VP dashboard and Genie chat computes the exact same attribution split.`,
      highlightedNodeIds: ["FL-QR004", "FL-QR832", "FL-QR833", "FL-QR1014"],
      columns: [
        "flight_number",
        "tail",
        "route",
        "delay_mins",
        "attribution",
        "pax_impacted",
      ],
      rows: genieDelayRows,
    },
    {
      id: "databricks-genie-mel",
      platform: "databricks",
      title: "3. Genie NL Prompt: Fleet MEL Turnaround Penalty Audit",
      subtitle: "Joins Line Maintenance MEL logs with dispatch turnaround minimums",
      badge: "UC Lineage + MEL Rules",
      queryCode: `USER PROMPT (Databricks Genie Space — Line Maintenance):
"Which active airframes at DOH have deferred MEL items increasing our ground turnaround time, and how many flight hours remain before their next maintenance check?"`,
      generatedSql: `-- Genie inherits instruction: Always include mel_turnaround_penalty_mins
SELECT
  tail_number, fleet_type, mel_status,
  base_min_turnaround_mins, mel_turnaround_penalty_mins, maintenance_due_hrs
FROM aviation_ops_prod.hub_turnaround_ontology.dim_aircraft
ORDER BY maintenance_due_hrs ASC;`,
      explanation: `Notice how Unity Catalog Genie instructions automatically remind the AI to include 'mel_turnaround_penalty_mins' (+15m for A7-ALA Pack-2 deferral) — preventing naive turnaround estimates during high-heat hub operations.`,
      highlightedNodeIds: ["A7-ALA", "A7-AHX", "A7-BAE"],
      columns: [
        "tail_number",
        "fleet_type",
        "mel_status",
        "base_min_turn",
        "active_mel_penalty",
        "maint_due_hrs",
      ],
      rows: genieMelRows,
    },

    // --- MICROSOFT FABRIC IQ PRESETS (3) ---
    {
      id: "fabric-iq-kql",
      platform: "fabric",
      title: "1. Eventhouse KQL Graph-Match & Activator Reflex",
      subtitle: "Real-time streaming telemetry bound to OneLake Ontology + Automated Triggers",
      badge: "KQL Graph + Fabric Activator",
      queryCode: `// Microsoft Fabric Eventhouse (KQL) + Fabric IQ Ontology Binding
FlightTelemetryStream
| where flight_id == 'FL-QR004' and delay_mins == ${qr004.computed_delay_mins}
| make-graph inbound_flight --> outbound_flight with TurnaroundEdges
| graph-match (inb)-[ta*1..2]->(outb)
  project root=inb.flight_id, affected=outb.flight_id, cascade_delay=outb.delay_mins
| join kind=inner (OneLake.gold_crew_roster) on $left.affected == $right.assigned_flight
| extend fdp_margin = fdp_remaining_mins - cascade_delay
| union (
    OneLake.gold_gate_allocations
    | where gate_id == 'GATE-C14' and widebody_capable == true
    | evaluate widebody_overlap_reflex(recovery_pool='GATE-C18')
  )`,
      explanation: `Microsoft Fabric IQ combines OneLake Delta entity bindings with Eventhouse KQL graph-match rules. Fabric Activator continuously evaluates FDP breaches, Gate C14 widebody conflicts (${sim.kpis.gateConflictsCount} active), and QR1014 hold triggers (${qr1014.computed_delay_mins}m hold applied).`,
      highlightedNodeIds: fabricHighlights,
      columns: [
        "alert_rule",
        "entity",
        "severity",
        "metric",
        "activator_action",
      ],
      rows: fabricRows,
    },
    {
      id: "fabric-iq-gates",
      platform: "fabric",
      title: "2. Widebody Gate Conflict & Code-E/F Stand Optimizer",
      subtitle: "Joins live GateSensorEvents with OneLake ICAO stand geometry",
      badge: "Eventhouse Digital Twin",
      queryCode: `// Fabric IQ Gate Digital Twin — Widebody Compatibility Check
OneLake.gold_airport_gates
| join kind=leftouter (Eventhouse.GateSensorEvents | summarize arg_max(ts, *) by gate_id) on gate_id
| extend conflict_flag = (gate_id == 'GATE-C14' and ${c14.has_conflict ? "true" : "false"})
| project gate_id, terminal, icao_max_code, widebody_capable, conflict_flag
| order by conflict_flag desc, widebody_capable desc`,
      explanation: `You cannot park a Boeing 777-300ER (QR908) at narrowbody Gate A07! Fabric IQ's AirportGate ontology entity enforces ICAO Code E/F constraints and immediately recommends open widebody Gate C18 as the safe recovery stand.`,
      highlightedNodeIds: ["GATE-C14", "GATE-C18", "FL-QR908", "A7-BAE"],
      columns: [
        "gate_id",
        "terminal",
        "icao_class",
        "widebody_ready",
        "live_state",
        "recommendation",
      ],
      rows: fabricGateRows,
    },
    {
      id: "fabric-iq-playbook",
      platform: "fabric",
      title: "3. Fabric Data Agent: Prioritized OCC Recovery Playbook",
      subtitle: "Synthesizes Crew, Gate, and PNR ontology alerts into ranked actions",
      badge: "Fabric Data Agent",
      queryCode: `// Fabric Data Agent Prompt grounded in AirlineHubTurnaroundIQ Ontology
@AirlineHubTurnaroundIQ
"Generate a prioritized P1/P2/P3 operational recovery plan for DOH Hub right now
given QR004 delay = +${qr004.computed_delay_mins}m, MEL = ${sim.includeMelPenalty ? "ACTIVE" : "CLEAR"}, QR1014 Hold = +${sim.holdQr1014Mins}m.
Rank by regulatory compliance first, then gate fluidity, then passenger cost saved."`,
      explanation: `Fabric Data Agents read the unified Ontology across OneLake and Eventhouse to propose an actionable P1→P2→P3 playbook that OCC supervisors can approve with one click inside Microsoft Teams.`,
      highlightedNodeIds: ["CRW-101", "CRW-105", "GATE-C14", "GATE-C18", "PNR-3X9P7W"],
      columns: [
        "priority",
        "domain",
        "trigger",
        "status",
        "automated_step",
      ],
      rows: fabricPlaybookRows,
    },
  ];
}

export function getPlatformMeta(platform: PlatformId) {
  switch (platform) {
    case "spanner":
      return {
        name: "Google Cloud Spanner Graph",
        shortName: "Spanner Graph",
        color: "#4285F4",
        badgeClass:
          "bg-blue-500/15 text-blue-300 border border-blue-500/30",
        accentBorder: "border-blue-500/50",
        strength: "Transactional ISO GQL & Global ACID Multi-Hop Traversals",
      };
    case "databricks":
      return {
        name: "Databricks Genie Ontology",
        shortName: "Databricks Genie",
        color: "#FF3621",
        badgeClass:
          "bg-orange-500/15 text-orange-300 border border-orange-500/30",
        accentBorder: "border-orange-500/50",
        strength: "Governed Semantic Layer, Certified SQL Metrics & Unity Catalog Lineage",
      };
    case "fabric":
      return {
        name: "Microsoft Fabric IQ",
        shortName: "Fabric IQ",
        color: "#11A89D",
        badgeClass:
          "bg-teal-500/15 text-teal-300 border border-teal-500/30",
        accentBorder: "border-teal-500/50",
        strength: "Unified OneLake Digital Twin Ontology, KQL Graph & Activator Reflexes",
      };
  }
}

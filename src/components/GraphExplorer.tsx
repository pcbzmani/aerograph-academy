"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  MarkerType,
  type Edge,
  type Node,
  type ReactFlowInstance,
  useNodesState,
  useEdgesState,
} from "reactflow";
import {
  Network,
  BookOpen,
  Info,
  AlertTriangle,
  ShieldCheck,
  Layers,
  Filter,
  ExternalLink,
  Plane,
  Sparkles,
} from "lucide-react";
import type {
  AirlineHubDataset,
  CascadeSimulationResult,
  KnowledgeGraphData,
  PlatformId,
} from "@/lib/types";
import { formatUtcTime, getPlatformMeta } from "@/lib/simulation-engine";
import { isSafeHttpUrl } from "@/lib/url";
import {
  AirlineEntityNode,
  KnowledgeConceptNode,
  type AirlineNodeData,
  type ConceptNodeData,
} from "./CustomNodes";

interface GraphExplorerProps {
  dataset: AirlineHubDataset;
  simulation: CascadeSimulationResult;
  knowledgeGraph: KnowledgeGraphData;
  highlightedNodeIds: string[];
  initialMode?: "airline" | "knowledge";
  focusedConceptId?: string | null;
  onClearHighlights?: () => void;
}

const NODE_TYPES = {
  airlineEntity: AirlineEntityNode,
  knowledgeConcept: KnowledgeConceptNode,
};

const PLATFORM_ENTITY_MAPPING: Record<
  AirlineNodeData["entityKind"],
  Record<PlatformId, string>
> = {
  Aircraft: {
    spanner: "NODE TABLE Aircraft KEY(tail_number)",
    databricks: "UC: dim_aircraft (MEL penalty attr)",
    fabric: "OneLake: gold_aircraft (Entity)",
  },
  FlightLeg: {
    spanner: "NODE TABLE FlightLeg + TURNAROUND_TO",
    databricks: "UC: fact_flight_legs (IATA codes)",
    fabric: "Eventhouse: FlightTelemetryStream",
  },
  CrewMember: {
    spanner: "NODE TABLE CrewMember + ASSIGNED_TO",
    databricks: "UC: dim_crew_roster (FDP Metric)",
    fabric: "OneLake: gold_crew_roster + Reflex",
  },
  AirportGate: {
    spanner: "NODE TABLE AirportGate + DOCKS_AT",
    databricks: "UC: dim_airport_gates (Stand Cap)",
    fabric: "Eventhouse: GateSensorEvents",
  },
  PassengerConnection: {
    spanner: "NODE TABLE PassengerConnection (PNR)",
    databricks: "UC: fact_pax_connections (MCT Metric)",
    fabric: "OneLake: gold_pax_connections",
  },
};

export function GraphExplorer({
  dataset,
  simulation,
  knowledgeGraph,
  highlightedNodeIds,
  initialMode = "airline",
  focusedConceptId = null,
  onClearHighlights,
}: GraphExplorerProps) {
  const [graphMode, setGraphMode] = useState<"airline" | "knowledge">(
    initialMode
  );
  const [platformFilter, setPlatformFilter] = useState<PlatformId | "all">(
    "all"
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string>("FL-QR004");
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (focusedConceptId) {
      setGraphMode("knowledge");
      setSelectedNodeId(focusedConceptId);
    }
  }, [focusedConceptId]);

  // Build Airline Graph Nodes & Edges
  const airlineGraph = useMemo(() => {
    const highlightSet = new Set(highlightedNodeIds);
    const platTag = (kind: AirlineNodeData["entityKind"]) =>
      platformFilter === "all"
        ? undefined
        : PLATFORM_ENTITY_MAPPING[kind][platformFilter];

    const nodes: Node<AirlineNodeData>[] = [];

    // Column 1: Aircraft
    const aircraftPositions: Record<string, { x: number; y: number }> = {
      "A7-ALA": { x: 20, y: 120 },
      "A7-BAE": { x: 20, y: 390 },
      "A7-AHX": { x: 20, y: 630 },
    };

    for (const ac of dataset.aircraft) {
      const hasMelPenalty = ac.mel_turnaround_penalty_mins > 0;
      const hasMelAdvisory = ac.mel_status !== "CLEAR" && !hasMelPenalty;
      const melPenaltyActive = hasMelPenalty && simulation.includeMelPenalty;

      let badgeText: string | undefined = "MEL CLEAR";
      let badgeDimmed = false;
      if (hasMelPenalty) {
        badgeText = melPenaltyActive
          ? `MEL +${ac.mel_turnaround_penalty_mins}m TURN`
          : `MEL +${ac.mel_turnaround_penalty_mins}m (OFF)`;
        badgeDimmed = !simulation.includeMelPenalty;
      } else if (hasMelAdvisory) {
        badgeText = "MEL ADVISORY";
      }

      nodes.push({
        id: ac.tail_number,
        type: "airlineEntity",
        position: aircraftPositions[ac.tail_number] ?? { x: 20, y: 0 },
        data: {
          entityKind: "Aircraft",
          id: ac.tail_number,
          title: `${ac.tail_number} · ${ac.icao_code}`,
          subtitle: ac.fleet_type,
          badgeText,
          badgeDimmed,
          severity:
            ac.tail_number === "A7-ALA" && simulation.rootDelayMins >= 60
              ? "critical"
              : melPenaltyActive
                ? "warning"
                : hasMelAdvisory
                  ? "info"
                  : "ok",
          metaLine: `Maint Due: ${ac.maintenance_due_hrs}h · MinTurn ${ac.base_min_turnaround_mins}m`,
          platformTag: platTag("Aircraft"),
          highlighted: highlightSet.has(ac.tail_number),
        },
      });
    }

    // Column 2 & 3: Flights
    const flightPositions: Record<string, { x: number; y: number }> = {
      "FL-QR004": { x: 310, y: 80 },
      "FL-QR832": { x: 610, y: 80 },
      "FL-QR833": { x: 910, y: 40 },
      "FL-QR016": { x: 310, y: 370 },
      "FL-QR908": { x: 610, y: 370 },
      "FL-QR1014": { x: 310, y: 620 },
    };

    for (const fl of Object.values(simulation.flights)) {
      const delay = fl.computed_delay_mins;
      let severity: AirlineNodeData["severity"] = "ok";
      if (delay >= 90) severity = "critical";
      else if (delay >= 15) severity = "warning";
      else if (
        fl.flight_id === "FL-QR908" &&
        simulation.gates["GATE-C14"]?.has_conflict
      ) {
        severity = "warning";
      }

      nodes.push({
        id: fl.flight_id,
        type: "airlineEntity",
        position: flightPositions[fl.flight_id] ?? { x: 310, y: 200 },
        data: {
          entityKind: "FlightLeg",
          id: fl.flight_id,
          title: `${fl.flight_number} (${fl.origin} → ${fl.dest})`,
          subtitle: `ETD ${formatUtcTime(fl.computed_etd_utc)} · ETA ${formatUtcTime(
            fl.computed_eta_utc
          )}`,
          badgeText:
            delay > 0
              ? fl.is_root_cause
                ? `ROOT +${delay}m`
                : `DELAY +${delay}m`
              : "ON TIME",
          severity,
          metaLine: `${fl.tail_number} · ${fl.gate_id} · ${fl.pax_booked} Pax`,
          platformTag: platTag("FlightLeg"),
          highlighted: highlightSet.has(fl.flight_id),
        },
      });
    }

    // Column 4: Crew Members
    const crewPositions: Record<string, { x: number; y: number }> = {
      "CRW-101": { x: 910, y: 215 },
      "CRW-103": { x: 910, y: 375 },
      "CRW-102": { x: 1180, y: 215 },
      "CRW-105": { x: 1180, y: 375 },
      "CRW-104": { x: 910, y: 535 },
    };

    for (const member of Object.values(simulation.crew)) {
      const isStandby = member.duty_status === "STANDBY_A1_READY";
      nodes.push({
        id: member.crew_id,
        type: "airlineEntity",
        position: crewPositions[member.crew_id] ?? { x: 910, y: 220 },
        data: {
          entityKind: "CrewMember",
          id: member.crew_id,
          title: member.name,
          subtitle: member.role,
          badgeText: isStandby
            ? `STANDBY (${member.fdp_remaining_mins}m)`
            : member.is_fdp_violation
              ? `FDP BREACH ${member.fdp_margin_after_delay}m`
              : `LEGAL (+${member.fdp_margin_after_delay}m)`,
          severity: isStandby
            ? "info"
            : member.is_fdp_violation
              ? "critical"
              : "ok",
          metaLine: `Base: ${member.base} · Cap: ${member.fdp_remaining_mins}m slip`,
          platformTag: platTag("CrewMember"),
          highlighted: highlightSet.has(member.crew_id),
        },
      });
    }

    // Row 5 (Bottom-Middle): Airport Gates
    const gatePositions: Record<string, { x: number; y: number }> = {
      "GATE-C14": { x: 610, y: 560 },
      "GATE-C18": { x: 610, y: 725 },
      "GATE-B04": { x: 310, y: 800 },
      "GATE-A07": { x: 20, y: 800 },
    };

    for (const gate of Object.values(simulation.gates)) {
      nodes.push({
        id: gate.gate_id,
        type: "airlineEntity",
        position: gatePositions[gate.gate_id] ?? { x: 610, y: 600 },
        data: {
          entityKind: "AirportGate",
          id: gate.gate_id,
          title: `${gate.gate_id} (${gate.widebody_capable ? "Widebody" : "Narrow"})`,
          subtitle: gate.terminal,
          badgeText: gate.has_conflict
            ? "GATE CONFLICT"
            : gate.current_status === "AVAILABLE_RECOVERY"
              ? "RECOVERY READY"
              : "CLEAR",
          severity: gate.has_conflict
            ? "critical"
            : gate.current_status === "AVAILABLE_RECOVERY"
              ? "info"
              : "ok",
          metaLine: gate.icao_max_code,
          platformTag: platTag("AirportGate"),
          highlighted: highlightSet.has(gate.gate_id),
        },
      });
    }

    // Passenger Connections (PNRs)
    const pnrPositions: Record<string, { x: number; y: number }> = {
      "PNR-8K4M2Q": { x: 910, y: 710 },
      "PNR-3X9P7W": { x: 1180, y: 560 },
      "PNR-6R2T5N": { x: 1180, y: 710 },
      "PNR-9V1D4L": { x: 1180, y: 40 },
    };

    for (const pnr of Object.values(simulation.pnrs)) {
      const sev: AirlineNodeData["severity"] =
        pnr.computed_status === "CRITICAL_MISCONNECT"
          ? "critical"
          : pnr.computed_status === "HOLD_CANDIDATE"
            ? "warning"
            : "ok";
      nodes.push({
        id: pnr.pnr,
        type: "airlineEntity",
        position: pnrPositions[pnr.pnr] ?? { x: 910, y: 710 },
        data: {
          entityKind: "PassengerConnection",
          id: pnr.pnr,
          title: `${pnr.pnr} (${pnr.pax_count} Pax)`,
          subtitle: pnr.tier,
          badgeText:
            pnr.computed_status === "CRITICAL_MISCONNECT"
              ? `MISCONNECT (${pnr.actual_connect_mins}m)`
              : pnr.computed_status === "HOLD_CANDIDATE"
                ? `HOLD REQ (${pnr.actual_connect_mins}m/${pnr.mct_mins}m)`
                : pnr.computed_status === "PROTECTED_SAME_TAIL"
                  ? "SAME-TAIL SAFE"
                  : `SAFE (${pnr.actual_connect_mins}m)`,
          severity: sev,
          metaLine: `MCT ${pnr.mct_mins}m · Exposure $${pnr.rebooking_cost_usd.toLocaleString()}`,
          platformTag: platTag("PassengerConnection"),
          highlighted: highlightSet.has(pnr.pnr),
        },
      });
    }

    const edges: Edge[] = dataset.edges.map((e) => {
      const isTurnaround = e.type === "TURNAROUND_TO";
      const isCrewBreach =
        e.type === "ASSIGNED_TO" && simulation.crew[e.source]?.is_fdp_violation;
      const isGateConflict =
        e.type === "DOCKS_AT" &&
        e.target === "GATE-C14" &&
        simulation.gates["GATE-C14"]?.has_conflict;
      const isPnrRisk =
        e.type === "TRANSFERS_BETWEEN" &&
        (simulation.pnrs[e.source]?.computed_status === "CRITICAL_MISCONNECT" ||
          simulation.pnrs[e.source]?.computed_status === "HOLD_CANDIDATE");

      let stroke = "#475569";
      if (isCrewBreach || isGateConflict) stroke = "#f43f5e";
      else if (isTurnaround && simulation.rootDelayMins >= 60 && e.source !== "FL-QR016")
        stroke = "#f59e0b";
      else if (isPnrRisk) stroke = "#fb7185";
      else if (e.type === "OPERATES") stroke = "#38bdf8";

      return {
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.type,
        animated:
          !prefersReducedMotion &&
          Boolean(
            isCrewBreach ||
              isGateConflict ||
              isPnrRisk ||
              (isTurnaround && simulation.rootDelayMins >= 60 && e.source !== "FL-QR016")
          ),
        style: {
          stroke,
          strokeWidth: isCrewBreach || isGateConflict || isTurnaround ? 2.4 : 1.5,
        },
        labelStyle: {
          fill: "#cbd5e1",
          fontSize: 9,
          fontWeight: 600,
        },
        labelBgStyle: {
          fill: "#0b1120",
          fillOpacity: 0.85,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: stroke,
        },
      };
    });

    return { nodes, edges };
  }, [dataset, simulation, highlightedNodeIds, platformFilter, prefersReducedMotion]);

  // Build Knowledge Concept Graph Nodes & Edges
  const conceptGraph = useMemo(() => {
    const nodes: Node<ConceptNodeData>[] = [];
    const edges: Edge[] = [];
    const activePlatforms: PlatformId[] =
      platformFilter === "all"
        ? ["spanner", "databricks", "fabric"]
        : [platformFilter];

    const platformX: Record<PlatformId, number> = {
      spanner: 390,
      databricks: 700,
      fabric: 1010,
    };

    knowledgeGraph.concepts.forEach((concept, idx) => {
      const y = 30 + idx * 165;
      nodes.push({
        id: concept.id,
        type: "knowledgeConcept",
        position: { x: 25, y },
        data: {
          nodeKind: "concept",
          id: concept.id,
          title: concept.title,
          subtitle: concept.summary,
          categoryOrMaturity: concept.category,
        },
      });

      activePlatforms.forEach((plat) => {
        const impl = concept.platforms[plat];
        const platNodeId = `${concept.id}__${plat}`;
        const platMeta = getPlatformMeta(plat);
        nodes.push({
          id: platNodeId,
          type: "knowledgeConcept",
          position: {
            x: activePlatforms.length === 1 ? 420 : platformX[plat],
            y,
          },
          data: {
            nodeKind: "platform",
            id: platNodeId,
            title: impl.implementation,
            subtitle: impl.details,
            categoryOrMaturity: `${platMeta.shortName} · ${impl.maturity}`,
            platform: plat,
          },
        });

        edges.push({
          id: `edge-${concept.id}-${plat}`,
          source: concept.id,
          target: platNodeId,
          animated: !prefersReducedMotion,
          style: { stroke: platMeta.color, strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: platMeta.color },
        });
      });
    });

    return { nodes, edges };
  }, [knowledgeGraph, platformFilter, prefersReducedMotion]);

  const activeGraph = graphMode === "airline" ? airlineGraph : conceptGraph;

  const [nodes, setNodes, onNodesChange] = useNodesState<
    AirlineNodeData | ConceptNodeData
  >(activeGraph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(activeGraph.edges);

  const prevGraphModeRef = useRef<"airline" | "knowledge">(graphMode);
  const lastFittedModeRef = useRef<"airline" | "knowledge" | null>(null);

  useEffect(() => {
    const modeChanged = prevGraphModeRef.current !== graphMode;
    prevGraphModeRef.current = graphMode;

    setNodes((prevNodes) => {
      if (modeChanged) {
        return activeGraph.nodes;
      }
      const prevPositions = new Map(prevNodes.map((n) => [n.id, n.position]));
      return activeGraph.nodes.map((node) => ({
        ...node,
        position: prevPositions.get(node.id) ?? node.position,
      }));
    });
    setEdges(activeGraph.edges);
  }, [activeGraph, graphMode, setNodes, setEdges]);

  useEffect(() => {
    if (!rfInstance || lastFittedModeRef.current === graphMode) return;
    const isInitialFit = lastFittedModeRef.current === null;
    lastFittedModeRef.current = graphMode;

    const rafId = window.requestAnimationFrame(() => {
      rfInstance.fitView({
        padding: 0.14,
        duration: isInitialFit || prefersReducedMotion ? 0 : 350,
      });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [graphMode, rfInstance, prefersReducedMotion]);

  // Inspector data resolver
  const inspectedItem = useMemo(() => {
    if (graphMode === "knowledge") {
      const [baseConceptId, platKey] = selectedNodeId.split("__");
      const concept =
        knowledgeGraph.concepts.find((c) => c.id === baseConceptId) ??
        knowledgeGraph.concepts[0];
      return {
        mode: "knowledge" as const,
        concept,
        focusedPlatform: (platKey as PlatformId | undefined) ?? null,
      };
    }

    const ac = dataset.aircraft.find((a) => a.tail_number === selectedNodeId);
    if (ac) return { mode: "airline" as const, kind: "Aircraft" as const, record: ac };

    const fl = simulation.flights[selectedNodeId];
    if (fl) return { mode: "airline" as const, kind: "FlightLeg" as const, record: fl };

    const crw = simulation.crew[selectedNodeId];
    if (crw) return { mode: "airline" as const, kind: "CrewMember" as const, record: crw };

    const gate = simulation.gates[selectedNodeId];
    if (gate) return { mode: "airline" as const, kind: "AirportGate" as const, record: gate };

    const pnr = simulation.pnrs[selectedNodeId];
    if (pnr)
      return {
        mode: "airline" as const,
        kind: "PassengerConnection" as const,
        record: pnr,
      };

    return {
      mode: "airline" as const,
      kind: "FlightLeg" as const,
      record: simulation.flights["FL-QR004"],
    };
  }, [graphMode, selectedNodeId, dataset, simulation, knowledgeGraph]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setGraphMode("airline");
              setSelectedNodeId("FL-QR004");
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              graphMode === "airline"
                ? "bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20"
                : "border border-slate-700 bg-slate-950/70 text-slate-300 hover:text-white"
            }`}
          >
            <Network className="h-4 w-4" />
            Airline Disruption Cascade Graph
          </button>
          <button
            onClick={() => {
              setGraphMode("knowledge");
              setSelectedNodeId(knowledgeGraph.concepts[0].id);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              graphMode === "knowledge"
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/25"
                : "border border-slate-700 bg-slate-950/70 text-slate-300 hover:text-white"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Master Ontology Knowledge Graph
          </button>

          {highlightedNodeIds.length > 0 && graphMode === "airline" && (
            <button
              onClick={onClearHighlights}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Query Highlight ({highlightedNodeIds.length} nodes) · Clear
            </button>
          )}
        </div>

        {/* Platform Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <Filter className="h-3.5 w-3.5" />
            Platform Lens:
          </span>
          {(["all", "spanner", "databricks", "fabric"] as const).map((plat) => {
            const active = platformFilter === plat;
            const label =
              plat === "all" ? "All 3" : getPlatformMeta(plat).shortName;
            return (
              <button
                key={plat}
                onClick={() => setPlatformFilter(plat)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  active
                    ? plat === "spanner"
                      ? "bg-blue-500 text-white"
                      : plat === "databricks"
                        ? "bg-orange-500 text-white"
                        : plat === "fabric"
                          ? "bg-teal-500 text-slate-950"
                          : "bg-slate-200 text-slate-950"
                    : "border border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Canvas + Inspector Split */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* ReactFlow Interactive Canvas */}
        <div className="relative h-[640px] overflow-hidden rounded-2xl border border-slate-800 bg-cockpit-950 bg-cockpit-grid xl:col-span-8">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onInit={setRfInstance}
            fitView
            fitViewOptions={{ padding: 0.14 }}
            minZoom={0.35}
            maxZoom={1.5}
          >
            <Background color="#1e293b" gap={24} size={1} />
            <Controls />
            <MiniMap
              nodeColor={(n) => {
                const d = n.data as AirlineNodeData | ConceptNodeData;
                if ("severity" in d) {
                  if (d.severity === "critical") return "#f43f5e";
                  if (d.severity === "warning") return "#f59e0b";
                  if (d.severity === "info") return "#38bdf8";
                  return "#10b981";
                }
                return "#6366f1";
              }}
              maskColor="rgba(5, 9, 20, 0.75)"
            />
          </ReactFlow>

          {/* Bottom Legend */}
          <div className="pointer-events-none absolute bottom-3 left-14 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-cockpit-900/90 px-3 py-1.5 text-[10px] text-slate-300 backdrop-blur-md">
            {graphMode === "airline" ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  Critical / Breach / Conflict
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  Cascade Delay / Hold Candidate
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Legal / Safe / On-Time
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-400" />
                  Recovery Resource (Standby / Backup Gate)
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo-400" />
                  Foundational Concept
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-blue-500" />
                  Spanner Graph
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-orange-500" />
                  Databricks Genie
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-teal-400" />
                  Microsoft Fabric IQ
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right Inspector Sidebar */}
        <aside
          data-testid="node-inspector"
          className="flex h-[640px] flex-col overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900/85 p-5 xl:col-span-4"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-sky-400" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                Live Node Inspector
              </h3>
            </div>
            <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-sky-300">
              {selectedNodeId}
            </span>
          </div>

          {inspectedItem.mode === "airline" ? (
            <div className="mt-4 space-y-4">
              {/* Entity Summary Header */}
              {inspectedItem.kind === "Aircraft" && (
                <>
                  <div>
                    <div className="text-xs font-semibold uppercase text-sky-400">
                      Aircraft Entity
                    </div>
                    <h4 className="mt-1 text-lg font-bold text-white">
                      {inspectedItem.record.tail_number} ·{" "}
                      {inspectedItem.record.fleet_type}
                    </h4>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">ICAO / Seats</div>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {inspectedItem.record.icao_code} /{" "}
                        {inspectedItem.record.seat_capacity}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">Maint Due</div>
                      <div className="mt-0.5 font-mono font-semibold text-amber-300">
                        {inspectedItem.record.maintenance_due_hrs} hrs
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">Base Min Turnaround</div>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {inspectedItem.record.base_min_turnaround_mins} mins
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">MEL Penalty</div>
                      <div
                        className={`mt-0.5 font-mono font-semibold ${
                          inspectedItem.record.mel_turnaround_penalty_mins > 0
                            ? simulation.includeMelPenalty
                              ? "text-rose-300"
                              : "text-slate-400 line-through"
                            : "text-emerald-300"
                        }`}
                      >
                        {inspectedItem.record.mel_turnaround_penalty_mins > 0
                          ? `+${inspectedItem.record.mel_turnaround_penalty_mins} mins${
                              simulation.includeMelPenalty ? "" : " (Off)"
                            }`
                          : "None (0m)"}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3 text-xs">
                    <div className="font-semibold text-amber-200">
                      Active MEL Status
                    </div>
                    <p className="mt-1 text-slate-300">
                      {inspectedItem.record.mel_status}
                    </p>
                  </div>
                </>
              )}

              {inspectedItem.kind === "FlightLeg" && (
                <>
                  <div>
                    <div className="text-xs font-semibold uppercase text-indigo-400">
                      FlightLeg Entity
                    </div>
                    <h4 className="mt-1 text-lg font-bold text-white">
                      {inspectedItem.record.flight_number} (
                      {inspectedItem.record.origin} → {inspectedItem.record.dest})
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {inspectedItem.record.cascade_reason}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">STD → Computed ETD</div>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {formatUtcTime(inspectedItem.record.std)} →{" "}
                        <span className="text-amber-300">
                          {formatUtcTime(inspectedItem.record.computed_etd_utc)}
                        </span>
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">Computed Delay</div>
                      <div
                        className={`mt-0.5 font-mono font-bold ${
                          inspectedItem.record.computed_delay_mins >= 60
                            ? "text-rose-400"
                            : inspectedItem.record.computed_delay_mins > 0
                              ? "text-amber-300"
                              : "text-emerald-400"
                        }`}
                      >
                        +{inspectedItem.record.computed_delay_mins} mins
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">Operating Tail</div>
                      <div className="mt-0.5 font-mono font-semibold text-sky-300">
                        {inspectedItem.record.tail_number}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">Assigned Gate / Pax</div>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {inspectedItem.record.gate_id} ·{" "}
                        {inspectedItem.record.pax_booked} Pax
                      </div>
                    </div>
                  </div>
                </>
              )}

              {inspectedItem.kind === "CrewMember" && (
                <>
                  <div>
                    <div className="text-xs font-semibold uppercase text-violet-400">
                      CrewMember Entity
                    </div>
                    <h4 className="mt-1 text-lg font-bold text-white">
                      {inspectedItem.record.name}
                    </h4>
                    <p className="text-xs text-slate-400">
                      {inspectedItem.record.role} · Base {inspectedItem.record.base}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">FDP Slip Allowance</div>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {inspectedItem.record.fdp_remaining_mins} mins
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">Margin After Delay</div>
                      <div
                        className={`mt-0.5 font-mono font-bold ${
                          inspectedItem.record.is_fdp_violation
                            ? "text-rose-400"
                            : "text-emerald-400"
                        }`}
                      >
                        {inspectedItem.record.fdp_margin_after_delay >= 0
                          ? `+${inspectedItem.record.fdp_margin_after_delay}m`
                          : `${inspectedItem.record.fdp_margin_after_delay}m (BREACH)`}
                      </div>
                    </div>
                  </div>
                  {inspectedItem.record.is_fdp_violation ? (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-950/35 p-3 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-rose-200">
                        <AlertTriangle className="h-4 w-4" />
                        Regulatory FDP Violation Detected
                      </div>
                      <p className="mt-1 text-slate-200">
                        Recommended Swap:{" "}
                        <span className="font-semibold text-sky-300">
                          {inspectedItem.record.recommended_standby}
                        </span>
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-200">
                        <ShieldCheck className="h-4 w-4" />
                        Crew Legality Verified ({inspectedItem.record.duty_status})
                      </div>
                    </div>
                  )}
                </>
              )}

              {inspectedItem.kind === "AirportGate" && (
                <>
                  <div>
                    <div className="text-xs font-semibold uppercase text-teal-400">
                      AirportGate Entity
                    </div>
                    <h4 className="mt-1 text-lg font-bold text-white">
                      {inspectedItem.record.gate_id} ·{" "}
                      {inspectedItem.record.terminal}
                    </h4>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">Widebody Capable</div>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {inspectedItem.record.widebody_capable ? "YES" : "NO"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">ICAO Max Class</div>
                      <div className="mt-0.5 font-mono font-semibold text-sky-300">
                        {inspectedItem.record.icao_max_code}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`rounded-xl border p-3 text-xs ${
                      inspectedItem.record.has_conflict
                        ? "border-rose-500/40 bg-rose-950/35 text-rose-100"
                        : "border-emerald-500/35 bg-emerald-950/25 text-emerald-100"
                    }`}
                  >
                    <div className="font-semibold">Gate Window Assessment</div>
                    <p className="mt-1 text-slate-200">
                      {inspectedItem.record.conflict_detail}
                    </p>
                    {inspectedItem.record.recommended_recovery_gate && (
                      <p className="mt-1.5 font-mono text-sky-300">
                        Recovery Gate →{" "}
                        {inspectedItem.record.recommended_recovery_gate}
                      </p>
                    )}
                  </div>
                </>
              )}

              {inspectedItem.kind === "PassengerConnection" && (
                <>
                  <div>
                    <div className="text-xs font-semibold uppercase text-amber-400">
                      PassengerConnection Entity
                    </div>
                    <h4 className="mt-1 text-lg font-bold text-white">
                      {inspectedItem.record.pnr} ({inspectedItem.record.pax_count}{" "}
                      Passengers)
                    </h4>
                    <p className="text-xs text-slate-400">
                      {inspectedItem.record.tier} ·{" "}
                      {inspectedItem.record.inbound_flight} →{" "}
                      {inspectedItem.record.outbound_flight}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">Actual Connect vs MCT</div>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {inspectedItem.record.actual_connect_mins}m /{" "}
                        {inspectedItem.record.mct_mins}m
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-cockpit-950/70 p-2.5">
                      <div className="text-slate-400">Rebooking Exposure</div>
                      <div className="mt-0.5 font-mono font-bold text-amber-300">
                        ${inspectedItem.record.rebooking_cost_usd.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-sky-500/35 bg-sky-950/30 p-3 text-xs">
                    <div className="font-semibold text-sky-200">
                      OCC Recommended Action
                    </div>
                    <p className="mt-1 text-slate-200">
                      {inspectedItem.record.recommended_action}
                    </p>
                  </div>
                </>
              )}

              {/* Cross-Platform Ontology Implementation Box */}
              <div className="border-t border-slate-800 pt-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Layers className="h-3.5 w-3.5 text-sky-400" />
                  How Each Platform Models `{inspectedItem.kind}`
                </div>
                <div className="mt-2.5 space-y-2">
                  {(["spanner", "databricks", "fabric"] as const).map((plat) => {
                    const meta = getPlatformMeta(plat);
                    const isFocused =
                      platformFilter === "all" || platformFilter === plat;
                    return (
                      <div
                        key={plat}
                        className={`rounded-xl border p-2.5 text-xs transition-opacity ${
                          isFocused ? "opacity-100" : "opacity-35"
                        } border-slate-800 bg-cockpit-950/80`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                          >
                            {meta.shortName}
                          </span>
                        </div>
                        <div className="mt-1.5 font-mono text-[11px] text-slate-200">
                          {PLATFORM_ENTITY_MAPPING[inspectedItem.kind][plat]}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Knowledge Graph Concept Inspector */
            <div className="mt-4 space-y-4">
              <div>
                <div className="text-xs font-semibold uppercase text-indigo-400">
                  {inspectedItem.concept.category}
                </div>
                <h4 className="mt-1 text-lg font-bold text-white">
                  {inspectedItem.concept.title}
                </h4>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  {inspectedItem.concept.summary}
                </p>
              </div>

              <div className="rounded-xl border border-sky-500/30 bg-sky-950/30 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-sky-300">
                  <Plane className="h-3.5 w-3.5" />
                  Airline Hub Turnaround Example
                </div>
                <p className="mt-1 text-slate-200 leading-relaxed">
                  {inspectedItem.concept.airline_example}
                </p>
              </div>

              <div className="space-y-2.5">
                {(["spanner", "databricks", "fabric"] as const).map((plat) => {
                  const meta = getPlatformMeta(plat);
                  const impl = inspectedItem.concept.platforms[plat];
                  const isHighlighted = inspectedItem.focusedPlatform === plat;
                  return (
                    <div
                      key={plat}
                      className={`rounded-xl border p-3 text-xs ${
                        isHighlighted
                          ? `${meta.accentBorder} bg-slate-800/80`
                          : "border-slate-800 bg-cockpit-950/75"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.shortName}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {impl.maturity}
                        </span>
                      </div>
                      <div className="mt-1.5 font-semibold text-white">
                        {impl.implementation}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300 leading-relaxed">
                        {impl.details}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-[11px] text-slate-400">
                <span>Updated {inspectedItem.concept.last_updated}</span>
                {isSafeHttpUrl(inspectedItem.concept.source_url) && (
                  <a
                    href={inspectedItem.concept.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                  >
                    Docs <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

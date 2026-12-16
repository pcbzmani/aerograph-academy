"use client";

import React from "react";
import {
  Database,
  Zap,
  Layers,
  Activity,
  AlertTriangle,
  ShieldCheck,
  Radio,
} from "lucide-react";
import type { CascadeSimulationResult } from "@/lib/types";
import { formatUtcTime } from "@/lib/simulation-engine";
import type { AnnotationFocus } from "./SpannerWorkspaceMockup";

interface FabricWorkspaceMockupProps {
  simulation: CascadeSimulationResult;
  selectedAnnotation: AnnotationFocus;
}

export function FabricWorkspaceMockup({
  simulation,
  selectedAnnotation,
}: FabricWorkspaceMockupProps) {
  const qr004 = simulation.flights["FL-QR004"];
  const crw101 = simulation.crew["CRW-101"];
  const crw103 = simulation.crew["CRW-103"];
  const gateC14 = simulation.gates["GATE-C14"];

  return (
    <div className="overflow-hidden rounded-2xl border border-teal-500/40 bg-slate-950 shadow-2xl">
      {/* Fabric Window Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
          </div>
          <span className="font-semibold text-teal-300">Microsoft Fabric</span>
          <span className="text-slate-500">/</span>
          <span className="text-slate-300">Fabric IQ Workspace</span>
          <span className="text-slate-500">/</span>
          <span className="font-mono text-teal-200">
            AirlineHubTurnaroundIQ
          </span>
        </div>
        <span className="rounded-md border border-teal-500/30 bg-teal-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal-300">
          ONELAKE DIGITAL TWIN + KQL GRAPH + ACTIVATOR
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Fabric Workspace Items */}
        <div className="border-b border-slate-800 bg-cockpit-900/90 p-4 lg:col-span-3 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Layers className="h-3.5 w-3.5 text-teal-400" />
            Fabric Workspace Items
          </div>

          <div className="mt-3 space-y-2 text-xs">
            <div className="rounded-lg border border-teal-500/50 bg-teal-950/40 p-2.5">
              <div className="flex items-center gap-1.5 font-bold text-teal-200">
                <Layers className="h-3.5 w-3.5 text-teal-400" />
                Ontology Item (IQ)
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-300">
                AirlineHubTurnaroundIQ
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-sky-200">
                <Database className="h-3.5 w-3.5 text-sky-400" />
                OneLake Lakehouse
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                lh_aviation_hub_gold (Delta)
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-200">
                <Radio className="h-3.5 w-3.5 text-emerald-400" />
                Eventhouse (KQL Graph)
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                FlightTelemetryStream + Gates
              </div>
            </div>

            <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-amber-200">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                Fabric Activator (Reflex)
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-amber-200/80">
                Auto-Triggers OCC Actions
              </div>
            </div>
          </div>
        </div>

        {/* Right Main Fabric IQ Canvas */}
        <div className="space-y-4 p-5 lg:col-span-9">
          {/* Top: Digital Twin Dual Binding Diagram (Static Delta + Live Streams) */}
          <div
            className={`rounded-xl border p-4 transition-all ${
              selectedAnnotation === "ontology"
                ? "border-indigo-400/70 bg-indigo-950/20 ring-1 ring-indigo-400/40"
                : "border-slate-800 bg-slate-900/60"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Ontology Layer in Fabric IQ: Digital Twin Binding Static OneLake
                + Live Streams
              </span>
              <span className="font-mono text-[10px] text-teal-300">
                Direct Lake · Zero-Copy OneLake
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 items-center gap-3 md:grid-cols-3">
              {/* Left: Static OneLake Delta */}
              <div className="rounded-xl border border-sky-500/35 bg-cockpit-950 p-3 text-xs">
                <div className="text-[10px] font-bold uppercase text-sky-300">
                  Static Tables (OneLake Delta)
                </div>
                <ul className="mt-2 space-y-1 font-mono text-[10px] text-slate-300">
                  <li>• gold_aircraft (MEL rules)</li>
                  <li>• gold_crew_roster (FDP caps)</li>
                  <li>• gold_airport_gates (Code E/F)</li>
                </ul>
              </div>

              {/* Center: Fabric IQ Digital Twin Entity */}
              <div className="rounded-xl border-2 border-teal-400/60 bg-teal-950/35 p-3 text-center text-xs">
                <div className="text-[10px] font-bold uppercase text-teal-300">
                  Fabric IQ Ontology Entity
                </div>
                <div className="mt-1 text-sm font-bold text-white">
                  FlightLeg &amp; AirportGate
                </div>
                <div className="mt-1.5 text-[10px] text-teal-200">
                  Unifies static specs + live sensor timestamps in one semantic
                  twin
                </div>
              </div>

              {/* Right: Live Eventhouse Stream */}
              <div className="rounded-xl border border-emerald-500/35 bg-cockpit-950 p-3 text-xs">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-300">
                  <Activity className="h-3 w-3" />
                  Real-Time Streams (Eventhouse)
                </div>
                <ul className="mt-2 space-y-1 font-mono text-[10px] text-emerald-200">
                  <li>
                    • ACARS ETA: QR004 ({formatUtcTime(qr004.computed_eta_utc)})
                  </li>
                  <li>
                    • Gate C14 Sensor:{" "}
                    {gateC14.has_conflict ? "OVERLAP!" : "CLEAR"}
                  </li>
                  <li>• KQL graph-match: every 5s</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom: Live Fabric Activator Action Cards */}
          <div
            className={`rounded-xl border p-4 transition-all ${
              selectedAnnotation === "graph"
                ? "border-sky-400/70 bg-sky-950/20 ring-1 ring-sky-400/40"
                : "border-slate-800 bg-slate-900/60"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-300">
                Graph + Action Layer: Eventhouse KQL Rules Firing Fabric
                Activator
              </span>
              <span className="font-mono text-[10px] text-amber-300">
                LIVE REFLEX RULES ACTIVE
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {/* Reflex Card 1: Gate Overlap */}
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  gateC14.has_conflict
                    ? "border-rose-500/50 bg-rose-950/30"
                    : "border-emerald-500/40 bg-emerald-950/25"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold text-white">
                    {gateC14.has_conflict ? (
                      <AlertTriangle className="h-4 w-4 text-rose-400" />
                    ) : (
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    )}
                    KQL-RULE-02: Widebody Gate Reflex
                  </span>
                  <span className="rounded bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                    {gateC14.has_conflict ? "TRIGGERED" : "STANDBY"}
                  </span>
                </div>
                <p className="mt-2 text-slate-300">{gateC14.conflict_detail}</p>
                <div className="mt-2 rounded bg-cockpit-950/90 px-2.5 py-1.5 font-mono text-[10px] text-teal-300">
                  Auto-Action:{" "}
                  {gateC14.has_conflict
                    ? "Send Teams Card → Move QR908 from GATE-C14 to GATE-C18"
                    : "No gate swap needed"}
                </div>
              </div>

              {/* Reflex Card 2: Crew FDP */}
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  simulation.kpis.fdpViolationsCount > 0
                    ? "border-rose-500/50 bg-rose-950/30"
                    : "border-emerald-500/40 bg-emerald-950/25"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold text-white">
                    {simulation.kpis.fdpViolationsCount > 0 ? (
                      <AlertTriangle className="h-4 w-4 text-rose-400" />
                    ) : (
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    )}
                    KQL-RULE-01: Crew FDP Breach Reflex
                  </span>
                  <span className="rounded bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                    {simulation.kpis.fdpViolationsCount} BREACH(ES)
                  </span>
                </div>
                <p className="mt-2 text-slate-300">
                  Capt. Tariq ({crw101.fdp_margin_after_delay}m) &amp; CS Nadia
                  ({crw103.fdp_margin_after_delay}m) evaluated via KQL{" "}
                  <code>graph-match</code>.
                </p>
                <div className="mt-2 rounded bg-cockpit-950/90 px-2.5 py-1.5 font-mono text-[10px] text-teal-300">
                  Auto-Action:{" "}
                  {simulation.kpis.fdpViolationsCount > 0
                    ? "Invoke Fabric Data Agent → Reserve Standby Capt. Priya (CRW-105)"
                    : "All rostered crew within legal FDP"}
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-lg border border-teal-500/25 bg-teal-950/20 px-3.5 py-2.5 text-xs text-slate-200">
              <strong className="text-teal-300">Plain-English Summary:</strong>{" "}
              In Microsoft Fabric IQ, the Ontology acts like a live{" "}
              <strong className="text-white">Digital Twin</strong>: it stitches
              together static OneLake tables, real-time KQL sensor streams,
              graph relationships, and automated Fabric Activator alerts inside
              one unified workspace.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

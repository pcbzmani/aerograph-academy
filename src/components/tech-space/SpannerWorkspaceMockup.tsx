"use client";

import React from "react";
import {
  Table2,
  GitBranch,
  Sparkles,
  FolderTree,
  ArrowRight,
} from "lucide-react";
import type {
  AirlineHubDataset,
  CascadeSimulationResult,
} from "@/lib/types";

export type AnnotationFocus = "ontology" | "graph";

interface SpannerWorkspaceMockupProps {
  dataset: AirlineHubDataset;
  simulation: CascadeSimulationResult;
  selectedAnnotation: AnnotationFocus;
}

export function SpannerWorkspaceMockup({
  dataset,
  simulation,
  selectedAnnotation,
}: SpannerWorkspaceMockupProps) {
  const qr004 = simulation.flights["FL-QR004"];
  const qr832 = simulation.flights["FL-QR832"];
  const qr833 = simulation.flights["FL-QR833"];
  const crw101 = simulation.crew["CRW-101"];
  const a7ala =
    dataset.aircraft.find((a) => a.tail_number === "A7-ALA") ??
    dataset.aircraft[0];

  return (
    <div className="overflow-hidden rounded-2xl border border-blue-500/40 bg-slate-950 shadow-2xl">
      {/* Cloud Console Window Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
          </div>
          <span className="font-semibold text-blue-300">
            Google Cloud Console
          </span>
          <span className="text-slate-500">/</span>
          <span className="text-slate-300">Spanner Studio</span>
          <span className="text-slate-500">/</span>
          <span className="font-mono text-sky-300">
            airline-hub-ops › AirlineHubGraph
          </span>
        </div>
        <span className="rounded-md border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-300">
          ZERO-ETL PROPERTY GRAPH OVER SQL TABLES
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Explorer Rail (Authentic Spanner Explorer) */}
        <div className="border-b border-slate-800 bg-cockpit-900/90 p-4 lg:col-span-3 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <FolderTree className="h-3.5 w-3.5 text-blue-400" />
            Spanner Explorer
          </div>

          <div className="mt-3 space-y-3 text-xs">
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-300">
                <Table2 className="h-3.5 w-3.5 text-slate-400" />
                Node Tables (5)
              </div>
              <ul className="ml-4 mt-1.5 space-y-1 font-mono text-[11px] text-slate-400">
                <li className="text-sky-300">• Aircraft (PK: tail_number)</li>
                <li className="text-sky-300">• FlightLeg (PK: flight_id)</li>
                <li className="text-sky-300">• CrewMember (PK: crew_id)</li>
                <li>• AirportGate (PK: gate_id)</li>
                <li>• PassengerConnection (PK: pnr)</li>
              </ul>
            </div>

            <div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-300">
                <GitBranch className="h-3.5 w-3.5 text-amber-400" />
                Edge Tables (3)
              </div>
              <ul className="ml-4 mt-1.5 space-y-1 font-mono text-[11px] text-slate-400">
                <li className="text-amber-300">
                  • FlightTurnaroundEdge (in, out)
                </li>
                <li className="text-amber-300">
                  • CrewAssignmentEdge (crew, flt)
                </li>
                <li>• GateDockingEdge (flt, gate)</li>
              </ul>
            </div>

            <div className="rounded-xl border border-blue-500/40 bg-blue-950/35 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-blue-200">
                <Sparkles className="h-3.5 w-3.5 text-blue-400" />
                Property Graph View
              </div>
              <div className="mt-1 font-mono text-[11px] text-white">
                AirlineHubGraph
              </div>
              <div className="mt-0.5 text-[10px] text-blue-300">
                Maps SQL tables directly into Graph Labels — zero data copy!
              </div>
            </div>
          </div>
        </div>

        {/* Right Main Spanner Studio Canvas */}
        <div className="space-y-4 p-5 lg:col-span-9">
          {/* Top Section: Ontology = Schema Mapping Visual */}
          <div
            className={`rounded-xl border p-4 transition-all ${
              selectedAnnotation === "ontology"
                ? "border-indigo-400/70 bg-indigo-950/20 ring-1 ring-indigo-400/40"
                : "border-slate-800 bg-slate-900/60"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Ontology Layer in Spanner: Table-to-Graph Schema Blueprint
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                CREATE PROPERTY GRAPH AirlineHubGraph
              </span>
            </div>

            {/* Visual Table -> Graph Mapping Diagram */}
            <div className="mt-3 grid grid-cols-1 items-center gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-slate-700 bg-cockpit-950 p-3 text-xs">
                <div className="font-mono text-[10px] text-slate-400">
                  SQL TABLE (Rows &amp; Columns)
                </div>
                <div className="mt-1 font-bold text-white">
                  FlightLeg + FlightTurnaroundEdge
                </div>
                <div className="mt-2 space-y-1 font-mono text-[10px] text-slate-300">
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span>FL-QR004</span>
                    <span className="text-rose-300">
                      +{qr004.computed_delay_mins}m
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1">
                    <span>FL-QR832</span>
                    <span className="text-amber-300">
                      +{qr832.computed_delay_mins}m
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>CRW-101</span>
                    <span className="text-rose-300">
                      FDP {crw101.fdp_remaining_mins}m
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center px-2 text-center">
                <div className="rounded-full border border-blue-500/40 bg-blue-500/15 px-3 py-1 font-mono text-[10px] font-bold text-blue-300">
                  Zero-ETL Graph Projection
                </div>
                <ArrowRight className="my-1.5 h-5 w-5 rotate-90 text-blue-400 md:rotate-0" />
                <div className="text-[10px] text-slate-400">
                  Foreign Keys automatically become traversable Graph Edges
                </div>
              </div>

              <div className="rounded-xl border border-blue-500/40 bg-blue-950/25 p-3 text-xs">
                <div className="font-mono text-[10px] text-blue-300">
                  SPANNER GRAPH SCHEMA (Labels)
                </div>
                <div className="mt-2 space-y-1.5 font-mono text-[11px]">
                  <div className="flex items-center gap-1.5 text-white">
                    <span className="rounded-full border border-sky-400/40 bg-sky-500/25 px-2 py-0.5 text-sky-200">
                      (:Aircraft)
                    </span>
                    <span className="text-slate-400">-[:OPERATES]-&gt;</span>
                    <span className="rounded-full border border-indigo-400/40 bg-indigo-500/25 px-2 py-0.5 text-indigo-200">
                      (:Flight)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-white">
                    <span className="rounded-full border border-indigo-400/40 bg-indigo-500/25 px-2 py-0.5 text-indigo-200">
                      (:Flight)
                    </span>
                    <span className="text-amber-300">-[:TURNAROUND_TO]-&gt;</span>
                    <span className="rounded-full border border-indigo-400/40 bg-indigo-500/25 px-2 py-0.5 text-indigo-200">
                      (:Flight)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-white">
                    <span className="rounded-full border border-violet-400/40 bg-violet-500/25 px-2 py-0.5 text-violet-200">
                      (:Crew)
                    </span>
                    <span className="text-rose-300">-[:ASSIGNED_TO]-&gt;</span>
                    <span className="rounded-full border border-indigo-400/40 bg-indigo-500/25 px-2 py-0.5 text-indigo-200">
                      (:Flight)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Section: Live Spanner Studio Graph Visualizer */}
          <div
            className={`rounded-xl border p-4 transition-all ${
              selectedAnnotation === "graph"
                ? "border-sky-400/70 bg-sky-950/20 ring-1 ring-sky-400/40"
                : "border-slate-800 bg-slate-900/60"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Graph Layer in Spanner Studio: Live ISO GQL Visual Result
              </span>
              <span className="font-mono text-[10px] text-emerald-300">
                MATCH (ac)-[:OPERATES]-&gt;(f)-[:TURNAROUND_TO]-&gt;&#123;1,2&#125;(next)
                · 11ms
              </span>
            </div>

            {/* Live Hop Path Chain synced with sliders */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-cockpit-950 p-4">
              <div className="rounded-xl border border-sky-500/50 bg-sky-950/40 px-3 py-2 text-center">
                <div className="font-mono text-[10px] text-sky-300">
                  :Aircraft
                </div>
                <div className="text-xs font-bold text-white">
                  {a7ala.tail_number}
                </div>
                <div className="text-[10px] text-amber-300">
                  {simulation.includeMelPenalty ? "MEL +15m" : "MEL Off"}
                </div>
              </div>

              <div className="flex flex-col items-center font-mono text-[10px] text-sky-400">
                <span>OPERATES</span>
                <ArrowRight className="h-4 w-4" />
              </div>

              <div className="rounded-xl border border-rose-500/60 bg-rose-950/40 px-3 py-2 text-center">
                <div className="font-mono text-[10px] text-rose-300">
                  :Flight (Root)
                </div>
                <div className="text-xs font-bold text-white">QR004</div>
                <div className="font-mono text-[10px] font-bold text-rose-300">
                  +{qr004.computed_delay_mins}m
                </div>
              </div>

              <div className="flex flex-col items-center font-mono text-[10px] text-amber-400">
                <span>TURNAROUND (Hop 1)</span>
                <ArrowRight className="h-4 w-4" />
              </div>

              <div className="rounded-xl border border-amber-500/60 bg-amber-950/40 px-3 py-2 text-center">
                <div className="font-mono text-[10px] text-amber-300">
                  :Flight
                </div>
                <div className="text-xs font-bold text-white">QR832 → BKK</div>
                <div className="font-mono text-[10px] font-bold text-amber-200">
                  +{qr832.computed_delay_mins}m
                </div>
              </div>

              <div className="flex flex-col items-center font-mono text-[10px] text-amber-400">
                <span>TURNAROUND (Hop 2)</span>
                <ArrowRight className="h-4 w-4" />
              </div>

              <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 px-3 py-2 text-center">
                <div className="font-mono text-[10px] text-amber-300">
                  :Flight
                </div>
                <div className="text-xs font-bold text-white">QR833 → DOH</div>
                <div className="font-mono text-[10px] font-bold text-amber-200">
                  +{qr833.computed_delay_mins}m
                </div>
              </div>
            </div>

            {/* Plain English Takeaway */}
            <div className="mt-3 rounded-lg border border-blue-500/25 bg-blue-950/20 px-3.5 py-2.5 text-xs text-slate-200">
              <strong className="text-blue-300">Plain-English Summary:</strong>{" "}
              In Google Cloud Spanner, you don&apos;t maintain a separate graph
              database. You define a{" "}
              <code className="text-sky-300">PROPERTY GRAPH</code> directly on
              top of your live SQL tables, then traverse 1..N hops in
              milliseconds with strong ACID consistency.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import {
  Sparkles,
  MessageSquare,
  CheckCircle2,
  BookMarked,
} from "lucide-react";
import type { CascadeSimulationResult } from "@/lib/types";
import type { AnnotationFocus } from "./SpannerWorkspaceMockup";

interface DatabricksWorkspaceMockupProps {
  simulation: CascadeSimulationResult;
  selectedAnnotation: AnnotationFocus;
}

export function DatabricksWorkspaceMockup({
  simulation,
  selectedAnnotation,
}: DatabricksWorkspaceMockupProps) {
  const qr004 = simulation.flights["FL-QR004"];
  const qr908 = simulation.flights["FL-QR908"];
  const pnrVip = simulation.pnrs["PNR-8K4M2Q"];
  const pnrHold = simulation.pnrs["PNR-3X9P7W"];

  return (
    <div className="overflow-hidden rounded-2xl border border-orange-500/40 bg-slate-950 shadow-2xl">
      {/* Databricks Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
          </div>
          <span className="font-semibold text-orange-300">
            Databricks Lakehouse
          </span>
          <span className="text-slate-500">/</span>
          <span className="text-slate-300">
            Unity Catalog Pages &amp; Genie
          </span>
          <span className="text-slate-500">/</span>
          <span className="font-mono text-orange-200">
            aviation_ops_prod.hub_turnaround_ontology
          </span>
        </div>
        <span className="rounded-md border border-orange-500/30 bg-orange-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-orange-300">
          GOVERNED SEMANTIC ONTOLOGY + NL-TO-SQL
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Catalog Explorer */}
        <div className="border-b border-slate-800 bg-cockpit-900/90 p-4 lg:col-span-3 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <BookMarked className="h-3.5 w-3.5 text-orange-400" />
            Unity Catalog Explorer
          </div>

          <div className="mt-3 space-y-3 text-xs">
            <div>
              <div className="font-semibold text-orange-200">
                aviation_ops_prod
              </div>
              <div className="ml-2 mt-1 text-[11px] font-semibold text-slate-300">
                ↳ hub_turnaround_ontology
              </div>
              <ul className="ml-5 mt-1.5 space-y-1 font-mono text-[11px] text-slate-400">
                <li className="text-slate-200">⊞ dim_aircraft</li>
                <li className="text-slate-200">⊞ fact_flight_legs</li>
                <li className="text-slate-200">⊞ dim_crew_roster</li>
                <li className="text-slate-200">⊞ fact_pax_connections</li>
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Certified Metric Views
              </div>
              <ul className="mt-1.5 space-y-1 text-[10px] text-slate-300">
                <li>✓ FDP Legality Buffer</li>
                <li>✓ Effective MCT Margin</li>
                <li>✓ Reactionary Delay (IATA-93)</li>
              </ul>
            </div>

            <div className="rounded-xl border border-orange-500/35 bg-orange-950/25 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-orange-200">
                <MessageSquare className="h-3.5 w-3.5 text-orange-400" />
                Genie Space Attached
              </div>
              <div className="mt-0.5 text-[10px] text-orange-200/80">
                DOH Hub Disruption Command
              </div>
            </div>
          </div>
        </div>

        {/* Right Main Databricks Canvas */}
        <div className="space-y-4 p-5 lg:col-span-9">
          {/* Top: Unity Catalog Page Ontology Card */}
          <div
            className={`rounded-xl border p-4 transition-all ${
              selectedAnnotation === "ontology"
                ? "border-indigo-400/70 bg-indigo-950/20 ring-1 ring-indigo-400/40"
                : "border-slate-800 bg-slate-900/60"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Ontology Layer in Databricks: Unity Catalog Page (Synonyms +
                Joins + Certified KPIs)
              </span>
              <span className="font-mono text-[10px] text-orange-300">
                uc-page-doh-disruption-v2
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-slate-700 bg-cockpit-950 p-3 text-xs">
                <div className="text-[10px] font-bold uppercase text-orange-300">
                  Business Synonyms (No Guessing)
                </div>
                <div className="mt-2 space-y-1.5 text-[11px]">
                  <div>
                    <span className="text-slate-400">
                      &quot;tail / hull / ship&quot; →{" "}
                    </span>
                    <code className="text-sky-300">dim_aircraft</code>
                  </div>
                  <div>
                    <span className="text-slate-400">
                      &quot;pilot / purser&quot; →{" "}
                    </span>
                    <code className="text-sky-300">dim_crew_roster</code>
                  </div>
                  <div>
                    <span className="text-slate-400">
                      &quot;misconnects&quot; →{" "}
                    </span>
                    <code className="text-sky-300">fact_pax_connections</code>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-700 bg-cockpit-950 p-3 text-xs">
                <div className="text-[10px] font-bold uppercase text-sky-300">
                  Entity Join Graph (Lineage)
                </div>
                <div className="mt-2 space-y-1.5 font-mono text-[10px] text-slate-300">
                  <div>dim_aircraft (1) ── (N) fact_flight_legs</div>
                  <div>dim_crew_roster (N) ── (1) fact_flight_legs</div>
                  <div>fact_pax_connections ── inb &amp; outb legs</div>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-500/35 bg-cockpit-950 p-3 text-xs">
                <div className="text-[10px] font-bold uppercase text-emerald-300">
                  Certified Formula Rules
                </div>
                <div className="mt-2 space-y-1.5 font-mono text-[10px] text-emerald-200">
                  <div>FDP_Buffer = fdp_rem - delay</div>
                  <div>MCT_Margin = connect - mct</div>
                  <div className="text-slate-400">
                    Owner: occ-analytics@aerograph.aero
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom: Genie AI Chat Conversation Mockup */}
          <div
            className={`rounded-xl border p-4 transition-all ${
              selectedAnnotation === "graph"
                ? "border-sky-400/70 bg-sky-950/20 ring-1 ring-sky-400/40"
                : "border-slate-800 bg-slate-900/60"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-orange-300">
                How Users Interact in Databricks: Genie Conversational AI Space
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                ✓ Trusted Asset Verified
              </span>
            </div>

            <div className="mt-3 space-y-3 rounded-xl border border-slate-800 bg-cockpit-950 p-4 text-xs">
              {/* User Bubble */}
              <div className="flex justify-end">
                <div className="max-w-xl rounded-2xl rounded-tr-sm border border-orange-500/35 bg-orange-500/20 px-3.5 py-2 text-orange-100">
                  &quot;Which connecting passengers from QR004 (+
                  {qr004.computed_delay_mins}m) are at misconnect risk right
                  now, and how much money is exposed?&quot;
                </div>
              </div>

              {/* Genie AI Answer Bubble */}
              <div className="flex justify-start">
                <div className="w-full max-w-2xl space-y-2 rounded-2xl rounded-tl-sm border border-slate-700 bg-slate-900/90 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-semibold text-white">
                      <Sparkles className="h-3.5 w-3.5 text-orange-400" />
                      Genie Answer (Using Certified Metric: Effective MCT
                      Margin)
                    </span>
                    <span className="font-mono text-[10px] text-emerald-300">
                      Total Risk: {simulation.kpis.misconnectingPaxCount} Pax ·
                      ${simulation.kpis.costAtRiskUsd.toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 font-mono text-[11px] sm:grid-cols-2">
                    <div className="rounded-lg border border-rose-500/35 bg-rose-950/30 p-2">
                      <div className="font-bold text-rose-200">
                        {pnrVip.pnr} → {qr908.flight_number} (SYD)
                      </div>
                      <div className="text-slate-300">
                        {pnrVip.pax_count} Business Pax · Connect{" "}
                        {pnrVip.actual_connect_mins}m (MCT {pnrVip.mct_mins}m)
                      </div>
                      <div className="mt-0.5 font-bold text-rose-300">
                        {pnrVip.computed_status} · $
                        {pnrVip.rebooking_cost_usd.toLocaleString()}
                      </div>
                    </div>
                    <div
                      className={`rounded-lg border p-2 ${
                        pnrHold.computed_status === "SAFE"
                          ? "border-emerald-500/35 bg-emerald-950/30"
                          : "border-amber-500/35 bg-amber-950/30"
                      }`}
                    >
                      <div className="font-bold text-white">
                        {pnrHold.pnr} → QR1014 (DXB)
                      </div>
                      <div className="text-slate-300">
                        {pnrHold.pax_count} Economy Pax · Connect{" "}
                        {pnrHold.actual_connect_mins}m (MCT {pnrHold.mct_mins}m)
                      </div>
                      <div
                        className={`mt-0.5 font-bold ${
                          pnrHold.computed_status === "SAFE"
                            ? "text-emerald-300"
                            : "text-amber-300"
                        }`}
                      >
                        {pnrHold.computed_status} · Hold +
                        {simulation.holdQr1014Mins}m
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-lg border border-orange-500/25 bg-orange-950/20 px-3.5 py-2.5 text-xs text-slate-200">
              <strong className="text-orange-300">
                Plain-English Summary:
              </strong>{" "}
              In Databricks, the Ontology is a governed semantic layer inside{" "}
              <code className="text-orange-200">Unity Catalog Pages</code>{" "}
              (business words + join paths + certified SQL formulas). Business
              users type normal English in Genie and get accurate, auditable SQL
              answers every time.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

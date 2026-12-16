"use client";

import React from "react";
import type { PlatformId } from "@/lib/types";

interface OverviewCheatSheetProps {
  onSelectPlatform: (platform: PlatformId) => void;
}

export function OverviewCheatSheet({
  onSelectPlatform,
}: OverviewCheatSheetProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Spanner Card */}
      <div className="flex flex-col justify-between rounded-2xl border border-blue-500/45 bg-slate-900/90 p-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="rounded-md bg-blue-500/20 px-2.5 py-1 text-xs font-bold text-blue-300">
              Google Cloud Spanner Graph
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              Operational DB
            </span>
          </div>
          <h3 className="text-base font-bold text-white">
            &quot;The High-Speed Transactional Graph&quot;
          </h3>
          <dl className="space-y-2.5 text-xs">
            <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 p-3">
              <dt className="font-semibold text-indigo-300">
                Where the Ontology lives
              </dt>
              <dd className="mt-0.5 text-slate-300">
                Strict SQL tables + Foreign Keys projected into{" "}
                <code className="text-sky-300">CREATE PROPERTY GRAPH</code>{" "}
                labels.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 p-3">
              <dt className="font-semibold text-sky-300">
                How the Graph looks
              </dt>
              <dd className="mt-0.5 text-slate-300">
                Live circles &amp; arrows in Spanner Studio queried via standard{" "}
                <code className="text-sky-300">ISO GQL</code> in ~10ms.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 p-3">
              <dt className="font-semibold text-emerald-300">
                Best Airline Use Case
              </dt>
              <dd className="mt-0.5 text-slate-300">
                Mission-critical dispatch systems that need global ACID writes
                and instant 3-hop rotation lookups.
              </dd>
            </div>
          </dl>
        </div>
        <button
          type="button"
          onClick={() => onSelectPlatform("spanner")}
          className="mt-4 w-full rounded-xl border border-blue-500/40 bg-blue-500/20 py-2 text-xs font-bold text-blue-200 hover:bg-blue-500/30"
        >
          Inspect Spanner Studio Mockup →
        </button>
      </div>

      {/* Databricks Card */}
      <div className="flex flex-col justify-between rounded-2xl border border-orange-500/45 bg-slate-900/90 p-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="rounded-md bg-orange-500/20 px-2.5 py-1 text-xs font-bold text-orange-300">
              Databricks Genie Ontology
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              Lakehouse AI
            </span>
          </div>
          <h3 className="text-base font-bold text-white">
            &quot;The Governed AI Business Dictionary&quot;
          </h3>
          <dl className="space-y-2.5 text-xs">
            <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 p-3">
              <dt className="font-semibold text-indigo-300">
                Where the Ontology lives
              </dt>
              <dd className="mt-0.5 text-slate-300">
                Unity Catalog Pages: curated synonyms, entity joins, and
                certified SQL metric definitions.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 p-3">
              <dt className="font-semibold text-sky-300">
                How the Graph looks
              </dt>
              <dd className="mt-0.5 text-slate-300">
                Table lineage &amp; ER relationship graphs powering
                natural-language chat in Genie Spaces.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 p-3">
              <dt className="font-semibold text-emerald-300">
                Best Airline Use Case
              </dt>
              <dd className="mt-0.5 text-slate-300">
                OCC managers asking plain-English questions about rebooking
                costs, hold decisions, and historical delay trends.
              </dd>
            </div>
          </dl>
        </div>
        <button
          type="button"
          onClick={() => onSelectPlatform("databricks")}
          className="mt-4 w-full rounded-xl border border-orange-500/40 bg-orange-500/20 py-2 text-xs font-bold text-orange-200 hover:bg-orange-500/30"
        >
          Inspect Databricks Genie Mockup →
        </button>
      </div>

      {/* Fabric Card */}
      <div className="flex flex-col justify-between rounded-2xl border border-teal-500/45 bg-slate-900/90 p-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="rounded-md bg-teal-500/20 px-2.5 py-1 text-xs font-bold text-teal-300">
              Microsoft Fabric IQ
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              Unified Digital Twin
            </span>
          </div>
          <h3 className="text-base font-bold text-white">
            &quot;The Real-Time Digital Twin &amp; Reflex Engine&quot;
          </h3>
          <dl className="space-y-2.5 text-xs">
            <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 p-3">
              <dt className="font-semibold text-indigo-300">
                Where the Ontology lives
              </dt>
              <dd className="mt-0.5 text-slate-300">
                A first-class Fabric IQ Ontology item binding OneLake Delta
                tables + live Eventhouse telemetry.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 p-3">
              <dt className="font-semibold text-sky-300">
                How the Graph looks
              </dt>
              <dd className="mt-0.5 text-slate-300">
                Visual entity-twin relationships paired with streaming KQL{" "}
                <code className="text-teal-300">graph-match</code> and Activator
                triggers.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 p-3">
              <dt className="font-semibold text-emerald-300">
                Best Airline Use Case
              </dt>
              <dd className="mt-0.5 text-slate-300">
                Live gate-sensor &amp; ACARS monitoring that automatically
                alerts Teams to swap Gate C14 → C18.
              </dd>
            </div>
          </dl>
        </div>
        <button
          type="button"
          onClick={() => onSelectPlatform("fabric")}
          className="mt-4 w-full rounded-xl border border-teal-500/40 bg-teal-500/20 py-2 text-xs font-bold text-teal-200 hover:bg-teal-500/30"
        >
          Inspect Fabric IQ Mockup →
        </button>
      </div>
    </div>
  );
}

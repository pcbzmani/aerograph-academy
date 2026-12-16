"use client";

import React, { useMemo, useState } from "react";
import {
  Plane,
  Network,
  TerminalSquare,
  Newspaper,
  AlertTriangle,
  Users,
  DollarSign,
  Building2,
  SlidersHorizontal,
  RotateCcw,
  CloudLightning,
  LayoutGrid,
} from "lucide-react";
import type {
  AirlineHubDataset,
  KnowledgeGraphData,
  PlatformSchemas,
} from "@/lib/types";
import { computeDisruptionCascade } from "@/lib/simulation-engine";
import { GraphExplorer } from "./GraphExplorer";
import { PlatformSandbox } from "./PlatformSandbox";
import { ChangelogFeed } from "./ChangelogFeed";
import { TechSpaceVisuals } from "./TechSpaceVisuals";

interface AeroGraphAppProps {
  dataset: AirlineHubDataset;
  knowledgeGraph: KnowledgeGraphData;
  schemas: PlatformSchemas;
}

type MainTab = "explorer" | "techspaces" | "sandbox" | "changelog";

interface CrisisPlaybook {
  id: string;
  label: string;
  tagline: string;
  delay: number;
  mel: boolean;
  hold: number;
  badgeColor: string;
}

const CRISIS_PLAYBOOKS: CrisisPlaybook[] = [
  {
    id: "storm",
    label: "1. Gulf Storm (+145m)",
    tagline: "Convective weather + MEL Pack-2: 2 FDP breaches, Gate C14 conflict, 42 misconnects",
    delay: 145,
    mel: true,
    hold: 0,
    badgeColor: "border-rose-500/45 bg-rose-500/15 text-rose-200",
  },
  {
    id: "hold-save",
    label: "2. Tactical Hold Recovery",
    tagline: "Hold QR1014 by +20m: rescues 28 DXB passengers and saves $16,800 instantly",
    delay: 145,
    mel: true,
    hold: 20,
    badgeColor: "border-amber-500/45 bg-amber-500/15 text-amber-200",
  },
  {
    id: "typhoon",
    label: "3. Extreme Typhoon (+210m)",
    tagline: "Severe holding cascade: tips 3rd crew member (FO Elena) into FDP violation!",
    delay: 210,
    mel: true,
    hold: 0,
    badgeColor: "border-purple-500/45 bg-purple-500/15 text-purple-200",
  },
  {
    id: "buffer-ok",
    label: "4. Buffer Absorbed (+55m)",
    tagline: "Minor ATC delay with MEL clear: turnaround buffers absorb shock (0 breaches, 0 misconnects)",
    delay: 55,
    mel: false,
    hold: 0,
    badgeColor: "border-emerald-500/45 bg-emerald-500/15 text-emerald-200",
  },
];

export function AeroGraphApp({
  dataset,
  knowledgeGraph,
  schemas,
}: AeroGraphAppProps) {
  const [activeTab, setActiveTab] = useState<MainTab>("explorer");
  const [rootDelayMins, setRootDelayMins] = useState<number>(
    dataset.metadata.default_root_delay_mins
  );
  const [includeMelPenalty, setIncludeMelPenalty] = useState<boolean>(true);
  const [holdQr1014Mins, setHoldQr1014Mins] = useState<number>(0);
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<string[]>([]);
  const [focusedConceptId, setFocusedConceptId] = useState<string | null>(null);

  const simulation = useMemo(
    () =>
      computeDisruptionCascade(
        dataset,
        rootDelayMins,
        includeMelPenalty,
        holdQr1014Mins
      ),
    [dataset, rootDelayMins, includeMelPenalty, holdQr1014Mins]
  );

  const handleResetScenario = () => {
    setRootDelayMins(dataset.metadata.default_root_delay_mins);
    setIncludeMelPenalty(true);
    setHoldQr1014Mins(0);
    setHighlightedNodeIds([]);
  };

  return (
    <div className="min-h-screen bg-cockpit-950 text-slate-100">
      {/* Top Command Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-cockpit-950/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1520px] flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 via-blue-600 to-teal-500 shadow-lg shadow-sky-500/20">
              <Plane className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white">
                  AeroGraph Academy
                </h1>
                <span className="rounded-full border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                  LIVE HUB SIMULATOR
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Google Cloud Spanner Graph · Databricks Genie Ontology ·
                Microsoft Fabric IQ
              </p>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav
            role="tablist"
            aria-label="Primary workspace views"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "explorer"}
              onClick={() => setActiveTab("explorer")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                activeTab === "explorer"
                  ? "bg-sky-500 text-slate-950 shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Network className="h-4 w-4" />
              Ontology &amp; Graph Explorer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "techspaces"}
              onClick={() => setActiveTab("techspaces")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                activeTab === "techspaces"
                  ? "bg-sky-500 text-slate-950 shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              How It Looks in Each Tech Space
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "sandbox"}
              onClick={() => setActiveTab("sandbox")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                activeTab === "sandbox"
                  ? "bg-sky-500 text-slate-950 shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <TerminalSquare className="h-4 w-4" />
              Side-by-Side Platform Sandbox
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "changelog"}
              onClick={() => setActiveTab("changelog")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                activeTab === "changelog"
                  ? "bg-sky-500 text-slate-950 shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Newspaper className="h-4 w-4" />
              Auto-Learned Feed
              <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                {knowledgeGraph.changelog.length}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1520px] space-y-5 px-4 py-5 sm:px-6">
        {/* Scenario Controls & Real-Time Disruption KPI Strip */}
        <section className="rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900/95 via-cockpit-900 to-slate-900/95 p-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            {/* Weather / Scenario Banner + Interactive Controls */}
            <div className="space-y-3 xl:max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 font-mono font-semibold text-rose-200">
                  <CloudLightning className="h-3.5 w-3.5" />
                  {dataset.metadata.hub_iata} DISRUPTION SIMULATOR
                </span>
                <span className="text-slate-300 font-medium">
                  Tail{" "}
                  <code className="font-mono text-sky-300">
                    {dataset.metadata.root_cause_tail}
                  </code>{" "}
                  (A350-900) · Try a 1-click playbook or drag sliders below:
                </span>
              </div>

              {/* 1-Click Scenario Playbooks */}
              <div className="flex flex-wrap items-center gap-1.5">
                {CRISIS_PLAYBOOKS.map((pb) => {
                  const isActive =
                    rootDelayMins === pb.delay &&
                    includeMelPenalty === pb.mel &&
                    holdQr1014Mins === pb.hold;
                  return (
                    <button
                      key={pb.id}
                      title={pb.tagline}
                      onClick={() => {
                        setRootDelayMins(pb.delay);
                        setIncludeMelPenalty(pb.mel);
                        setHoldQr1014Mins(pb.hold);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                        isActive
                          ? `${pb.badgeColor} ring-1 ring-white/40 shadow-sm`
                          : "border-slate-700 bg-slate-950/75 text-slate-400 hover:border-slate-500 hover:text-slate-200"
                      }`}
                    >
                      {pb.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* Delay Slider */}
                <div className="rounded-xl border border-slate-800 bg-cockpit-950/75 p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 font-medium text-slate-300">
                      <SlidersHorizontal className="h-3 w-3 text-sky-400" />
                      QR004 Inbound Delay
                    </span>
                    <span
                      data-testid="root-delay-value"
                      className="font-mono font-bold text-rose-300"
                    >
                      +{rootDelayMins}m
                    </span>
                  </div>
                  <input
                    aria-label="QR004 Inbound Delay Minutes"
                    type="range"
                    min={0}
                    max={220}
                    step={5}
                    value={rootDelayMins}
                    onChange={(e) => setRootDelayMins(Number(e.target.value))}
                    className="mt-2 h-1.5 w-full cursor-pointer accent-sky-400"
                  />
                </div>

                {/* Tactical Hold Slider */}
                <div className="rounded-xl border border-slate-800 bg-cockpit-950/75 p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-300">
                      Hold QR1014 (DXB)
                    </span>
                    <span
                      data-testid="hold-qr1014-value"
                      className="font-mono font-bold text-amber-300"
                    >
                      +{holdQr1014Mins}m
                    </span>
                  </div>
                  <input
                    aria-label="Hold QR1014 Minutes"
                    type="range"
                    min={0}
                    max={30}
                    step={5}
                    value={holdQr1014Mins}
                    onChange={(e) => setHoldQr1014Mins(Number(e.target.value))}
                    className="mt-2 h-1.5 w-full cursor-pointer accent-amber-400"
                  />
                </div>

                {/* MEL Penalty Toggle + Reset */}
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-cockpit-950/75 p-2.5">
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-200">
                    <input
                      type="checkbox"
                      checked={includeMelPenalty}
                      onChange={(e) => setIncludeMelPenalty(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-600 accent-rose-500"
                    />
                    <span>
                      MEL Pack-2
                      <span className="block font-mono text-[10px] text-slate-400">
                        +15m Turnaround
                      </span>
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={handleResetScenario}
                    aria-label="Reset scenario to default values"
                    title="Reset Scenario to Default (145m)"
                    className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:border-slate-500 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Live Cascade KPI Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  Cascade Delay
                </div>
                <div
                  data-testid="kpi-cascade-delay"
                  className="mt-1 font-mono text-xl font-extrabold text-amber-300"
                >
                  {simulation.kpis.totalCascadeDelayMins}m
                </div>
                <div className="text-[10px] text-slate-400">
                  {simulation.kpis.affectedFlightsCount} flights impacted
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <Users className="h-3.5 w-3.5 text-rose-400" />
                  Crew FDP Breaches
                </div>
                <div
                  data-testid="kpi-fdp-breaches"
                  className={`mt-1 font-mono text-xl font-extrabold ${
                    simulation.kpis.fdpViolationsCount > 0
                      ? "text-rose-400"
                      : "text-emerald-400"
                  }`}
                >
                  {simulation.kpis.fdpViolationsCount}
                </div>
                <div className="text-[10px] text-slate-400">
                  {simulation.kpis.fdpViolationsCount > 0
                    ? "Standby-A1 swap req"
                    : "All rosters legal"}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <DollarSign className="h-3.5 w-3.5 text-rose-400" />
                  Misconnect Risk
                </div>
                <div
                  data-testid="kpi-misconnect-pax"
                  className="mt-1 font-mono text-xl font-extrabold text-white"
                >
                  {simulation.kpis.misconnectingPaxCount}{" "}
                  <span className="text-xs font-normal text-slate-400">Pax</span>
                </div>
                <div className="font-mono text-[10px] text-rose-300">
                  ${simulation.kpis.costAtRiskUsd.toLocaleString()} at risk
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-cockpit-950/80 px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <Building2 className="h-3.5 w-3.5 text-teal-400" />
                  Gate Conflicts
                </div>
                <div
                  data-testid="kpi-gate-conflicts"
                  className={`mt-1 font-mono text-xl font-extrabold ${
                    simulation.kpis.gateConflictsCount > 0
                      ? "text-rose-400"
                      : "text-emerald-400"
                  }`}
                >
                  {simulation.kpis.gateConflictsCount}
                </div>
                <div className="text-[10px] text-slate-400">
                  {simulation.kpis.gateConflictsCount > 0
                    ? "C14 → Move QR908 to C18"
                    : "All stands clear"}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Active View Workspace */}
        {activeTab === "explorer" && (
          <GraphExplorer
            dataset={dataset}
            simulation={simulation}
            knowledgeGraph={knowledgeGraph}
            highlightedNodeIds={highlightedNodeIds}
            focusedConceptId={focusedConceptId}
            onClearHighlights={() => setHighlightedNodeIds([])}
          />
        )}

        {activeTab === "techspaces" && (
          <TechSpaceVisuals dataset={dataset} simulation={simulation} />
        )}

        {activeTab === "sandbox" && (
          <PlatformSandbox
            dataset={dataset}
            simulation={simulation}
            schemas={schemas}
            onHighlightNodesOnGraph={(ids) => {
              setHighlightedNodeIds(ids);
              setFocusedConceptId(null);
              setActiveTab("explorer");
            }}
          />
        )}

        {activeTab === "changelog" && (
          <ChangelogFeed
            knowledgeGraph={knowledgeGraph}
            onSelectConcept={(conceptId) => {
              setFocusedConceptId(conceptId);
              setActiveTab("explorer");
            }}
          />
        )}
      </main>

      <footer className="mt-10 border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-[1520px] flex-col items-center justify-between gap-2 px-4 sm:flex-row">
          <span>
            AeroGraph Academy · 100% Static Git-Backed Engineering Workbench ·{" "}
            <a
              href="https://manikandanmuthiah.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-sky-400 transition-colors hover:text-sky-300"
            >
              Built by Manikandan Muthiah
            </a>
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            Dataset: {dataset.metadata.scenario_id} · KG v{knowledgeGraph.version}
          </span>
        </div>
      </footer>
    </div>
  );
}

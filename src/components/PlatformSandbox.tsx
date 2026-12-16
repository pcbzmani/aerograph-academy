"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Code2,
  Copy,
  Check,
  Columns3,
  Network,
  Sparkles,
  Database,
  Terminal,
} from "lucide-react";
import type {
  AirlineHubDataset,
  CascadeSimulationResult,
  PlatformId,
  PlatformSchemas,
} from "@/lib/types";
import {
  buildSandboxPresets,
  getPlatformMeta,
} from "@/lib/simulation-engine";

interface PlatformSandboxProps {
  dataset: AirlineHubDataset;
  simulation: CascadeSimulationResult;
  schemas: PlatformSchemas;
  onHighlightNodesOnGraph: (nodeIds: string[]) => void;
}

export function PlatformSandbox({
  dataset,
  simulation,
  schemas,
  onHighlightNodesOnGraph,
}: PlatformSandboxProps) {
  const [activeTab, setActiveTab] = useState<PlatformId | "compare">("spanner");
  const [selectedPresetByPlatform, setSelectedPresetByPlatform] = useState<
    Record<PlatformId, string>
  >({
    spanner: "spanner-gql-cascade",
    databricks: "databricks-genie-nl",
    fabric: "fabric-iq-kql",
  });
  const [showSchemaDrawer, setShowSchemaDrawer] = useState(false);
  const [schemaDrawerPlatform, setSchemaDrawerPlatform] =
    useState<PlatformId>("spanner");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lastRunStamp, setLastRunStamp] = useState<string>("Ready (Live Reactive)");
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current !== null) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const presets = useMemo(
    () => buildSandboxPresets(dataset, simulation),
    [dataset, simulation]
  );

  const platformPresets = useMemo(() => {
    if (activeTab === "compare") return [];
    return presets.filter((p) => p.platform === activeTab);
  }, [presets, activeTab]);

  const activePreset = useMemo(() => {
    if (activeTab === "compare") return presets[0];
    const desiredId = selectedPresetByPlatform[activeTab];
    return (
      presets.find((p) => p.id === desiredId) ??
      presets.find((p) => p.platform === activeTab) ??
      presets[0]
    );
  }, [presets, activeTab, selectedPresetByPlatform]);

  const comparePresets = useMemo(
    () =>
      (["spanner", "databricks", "fabric"] as const).map(
        (plat) =>
          presets.find((p) => p.id === selectedPresetByPlatform[plat]) ??
          presets.find((p) => p.platform === plat)!
      ),
    [presets, selectedPresetByPlatform]
  );

  const handleCopy = async (key: string, text: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (copyTimeoutRef.current !== null) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        setCopiedKey(null);
        copyTimeoutRef.current = null;
      }, 1600);
    } catch {
      // Clipboard access denied or unavailable in non-secure context
    }
  };

  const handleRunSimulationQuery = (plat: PlatformId) => {
    const latencyMap: Record<PlatformId, string> = {
      spanner: "11.4 ms (ISO GQL Transactional Split-Pruned)",
      databricks: "1.42 s (Genie NL-to-SQL · Serverless SQL Warehouse)",
      fabric: "48 ms (Eventhouse KQL Graph-Match + Activator)",
    };
    setLastRunStamp(`Executed in ${latencyMap[plat]}`);
  };

  const rawSchemaMap: Record<
    PlatformId,
    { filename: string; lang: string; content: string }
  > = {
    spanner: {
      filename: "data/schemas/spanner_graph.sql",
      lang: "SQL / ISO GQL",
      content: schemas.spannerSql,
    },
    databricks: {
      filename: "data/schemas/databricks_genie.yaml",
      lang: "YAML / UC Ontology",
      content: schemas.databricksYaml,
    },
    fabric: {
      filename: "data/schemas/fabric_iq.json",
      lang: "JSON / KQL Rules",
      content: schemas.fabricJson,
    },
  };

  return (
    <div className="space-y-5">
      {/* Platform Selector Tabs */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(["spanner", "databricks", "fabric"] as const).map((plat) => {
            const meta = getPlatformMeta(plat);
            const active = activeTab === plat;
            return (
              <button
                key={plat}
                onClick={() => setActiveTab(plat)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? plat === "spanner"
                      ? "bg-blue-500 text-white shadow-md shadow-blue-500/25"
                      : plat === "databricks"
                        ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                        : "bg-teal-500 text-slate-950 shadow-md shadow-teal-500/25"
                    : "border border-slate-700 bg-slate-950/75 text-slate-300 hover:border-slate-500 hover:text-white"
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                {meta.name}
              </button>
            );
          })}
          <button
            onClick={() => setActiveTab("compare")}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
              activeTab === "compare"
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/25"
                : "border border-slate-700 bg-slate-950/75 text-slate-300 hover:border-slate-500 hover:text-white"
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Side-by-Side 3-Way Comparison
          </button>
        </div>

        <button
          onClick={() => setShowSchemaDrawer((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-sky-300 hover:border-sky-500/60"
        >
          <Code2 className="h-4 w-4" />
          {showSchemaDrawer ? "Hide Schema Blueprints" : "Inspect Full /data/schemas/"}
        </button>
      </div>

      {/* 3-Way Side-by-Side Comparison View */}
      {activeTab === "compare" ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          {comparePresets.map((preset) => {
            const meta = getPlatformMeta(preset.platform);
            return (
              <div
                key={preset.id}
                className={`flex flex-col justify-between rounded-2xl border ${meta.accentBorder} bg-slate-900/85 p-4`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.shortName}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {preset.badge}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-bold text-white">
                    {preset.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">{meta.strength}</p>

                  <pre className="mt-3 max-h-56 overflow-auto rounded-xl border border-slate-800 bg-cockpit-950 p-3 font-mono text-[11px] text-sky-200 leading-relaxed">
                    {preset.queryCode}
                  </pre>

                  <p className="mt-3 text-xs text-slate-300 leading-relaxed">
                    {preset.explanation}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  <button
                    onClick={() => setActiveTab(preset.platform)}
                    className="text-xs font-semibold text-sky-400 hover:text-sky-300"
                  >
                    Open Full Results →
                  </button>
                  <button
                    onClick={() =>
                      onHighlightNodesOnGraph(preset.highlightedNodeIds)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
                  >
                    <Network className="h-3.5 w-3.5" />
                    Show on Graph
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Single Platform Interactive Execution View */
        <div className="space-y-4">
          {/* Example Query Selector Strip (3 Real-World Queries per Platform) */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-cockpit-900/90 p-2.5">
            <span className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Choose Example Query ({platformPresets.length}):
            </span>
            {platformPresets.map((preset) => {
              const isSelected = preset.id === activePreset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => {
                    setSelectedPresetByPlatform((prev) => ({
                      ...prev,
                      [preset.platform]: preset.id,
                    }));
                    handleRunSimulationQuery(preset.platform);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    isSelected
                      ? "bg-sky-500/20 text-sky-200 border border-sky-400/60 shadow-sm"
                      : "border border-slate-700/80 bg-slate-950/70 text-slate-400 hover:border-slate-500 hover:text-slate-200"
                  }`}
                >
                  {preset.title}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Query Code Editor / Prompt Pane */}
          <div className="space-y-4 xl:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-sky-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {activePreset.badge}
                  </span>
                </div>
                <button
                  onClick={() =>
                    handleCopy(activePreset.id, activePreset.queryCode)
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                >
                  {copiedKey === activePreset.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copy
                </button>
              </div>

              <h3 className="mt-2 text-base font-bold text-white">
                {activePreset.title}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {activePreset.subtitle}
              </p>

              <pre className="mt-3 max-h-72 overflow-auto rounded-xl border border-slate-800 bg-cockpit-950 p-3.5 font-mono text-[11.5px] text-sky-200 leading-relaxed">
                {activePreset.queryCode}
              </pre>

              {activePreset.generatedSql && (
                <div className="mt-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-orange-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Genie Certified SQL Translation (Unity Catalog Pages)
                  </div>
                  <pre className="max-h-52 overflow-auto rounded-xl border border-orange-500/25 bg-cockpit-950 p-3 font-mono text-[11px] text-orange-100/90 leading-relaxed">
                    {activePreset.generatedSql}
                  </pre>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() => handleRunSimulationQuery(activePreset.platform)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-md shadow-emerald-500/20 hover:bg-emerald-400 transition-colors"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Execute Against Live Hub State
                </button>
                <button
                  onClick={() =>
                    onHighlightNodesOnGraph(activePreset.highlightedNodeIds)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                >
                  <Network className="h-3.5 w-3.5" />
                  Highlight {activePreset.highlightedNodeIds.length} Nodes on Graph
                </button>
              </div>
            </div>
          </div>

          {/* Query Results Table & Architectural Insights */}
          <div className="space-y-4 xl:col-span-7">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Live Query Output ({activePreset.rows.length} rows)
                  </h4>
                  <p className="text-[11px] font-mono text-emerald-300">
                    {lastRunStamp}
                  </p>
                </div>
                <span className="rounded-md border border-slate-700 bg-cockpit-950 px-2.5 py-1 font-mono text-[11px] text-slate-300">
                  QR004 Delay: +{simulation.rootDelayMins}m · MEL:{" "}
                  {simulation.includeMelPenalty ? "ON (+15m)" : "OFF"} · QR1014 Hold: +
                  {simulation.holdQr1014Mins}m
                </span>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      {activePreset.columns.map((col) => (
                        <th key={col} className="py-2.5 px-2.5 font-semibold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {activePreset.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/35">
                        {activePreset.columns.map((col) => {
                          const val = String(row[col] ?? "");
                          const isDanger =
                            val.includes("ILLEGAL") ||
                            val.includes("CRITICAL") ||
                            val.includes("CONFLICT") ||
                            (col.includes("margin") && Number(row[col]) < 0);
                          const isWarn =
                            val.includes("HOLD") || val.includes("ACTION");
                          const isOk =
                            val === "LEGAL" ||
                            val === "SAFE" ||
                            val === "OK" ||
                            val === "CLEAR" ||
                            val.includes("PROTECTED");

                          return (
                            <td
                              key={col}
                              className="py-2.5 px-2.5 font-mono text-[11px]"
                            >
                              {isDanger ? (
                                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-semibold text-rose-200 border border-rose-500/35">
                                  {val}
                                </span>
                              ) : isWarn ? (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-semibold text-amber-200 border border-amber-500/35">
                                  {val}
                                </span>
                              ) : isOk ? (
                                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-300 border border-emerald-500/30">
                                  {val}
                                </span>
                              ) : (
                                <span className="text-slate-200">{val}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 rounded-xl border border-slate-800 bg-cockpit-950/75 p-3.5 text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-sky-300">
                  Architectural Takeaway:{" "}
                </span>
                {activePreset.explanation}
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Raw Schema Blueprint Drawer */}
      {showSchemaDrawer && (() => {
        const effectiveSchemaPlatform: PlatformId =
          activeTab === "compare" ? schemaDrawerPlatform : activeTab;
        const activeSchema = rawSchemaMap[effectiveSchemaPlatform];
        return (
          <div className="rounded-2xl border border-slate-700 bg-cockpit-900 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-sm font-bold text-white">
                  Production Schema Artifact:{" "}
                  <code className="text-sky-300">{activeSchema.filename}</code>
                </h4>
                <p className="text-xs text-slate-400">
                  Loaded directly from Git-backed <code>/data/schemas/</code> at
                  static build time ({activeSchema.lang}).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {activeTab === "compare" && (
                  <div
                    role="group"
                    aria-label="Select platform schema artifact"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-cockpit-950 p-1"
                  >
                    {(["spanner", "databricks", "fabric"] as const).map(
                      (plat) => {
                        const meta = getPlatformMeta(plat);
                        const isSelected = schemaDrawerPlatform === plat;
                        return (
                          <button
                            key={plat}
                            type="button"
                            onClick={() => setSchemaDrawerPlatform(plat)}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
                              isSelected
                                ? "bg-sky-500 text-slate-950"
                                : "text-slate-300 hover:bg-slate-800 hover:text-white"
                            }`}
                          >
                            {meta.shortName}
                          </button>
                        );
                      }
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(activeSchema.filename, activeSchema.content)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-sky-500"
                >
                  {copiedKey === activeSchema.filename ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copy Full Schema
                </button>
              </div>
            </div>
            <pre className="mt-3 max-h-[420px] overflow-auto rounded-xl border border-slate-800 bg-cockpit-950 p-4 font-mono text-[11.5px] leading-relaxed text-slate-200">
              {activeSchema.content}
            </pre>
          </div>
        );
      })()}
    </div>
  );
}

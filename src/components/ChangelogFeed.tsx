"use client";

import React, { useMemo, useState } from "react";
import {
  Sparkles,
  ExternalLink,
  Search,
  GitCommitHorizontal,
  Plane,
  Bot,
  Calendar,
  RefreshCw,
} from "lucide-react";
import type { KnowledgeGraphData, PlatformId } from "@/lib/types";
import { getPlatformMeta } from "@/lib/simulation-engine";
import { isSafeHttpUrl } from "@/lib/url";

interface ChangelogFeedProps {
  knowledgeGraph: KnowledgeGraphData;
  onSelectConcept?: (conceptId: string) => void;
}

export function ChangelogFeed({
  knowledgeGraph,
  onSelectConcept,
}: ChangelogFeedProps) {
  const [platformFilter, setPlatformFilter] = useState<PlatformId | "all">("all");
  const [searchTerm, setSearchTerm] = useState("");

  const conceptMap = useMemo(
    () => new Map(knowledgeGraph.concepts.map((c) => [c.id, c])),
    [knowledgeGraph.concepts]
  );

  const filteredChangelog = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...knowledgeGraph.changelog]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((entry) => {
        if (platformFilter !== "all" && entry.platform !== platformFilter) {
          return false;
        }
        if (!q) return true;
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.summary.toLowerCase().includes(q) ||
          entry.airline_example.toLowerCase().includes(q)
        );
      });
  }, [knowledgeGraph.changelog, platformFilter, searchTerm]);

  return (
    <div className="space-y-6">
      {/* Auto-Learning Pipeline Architecture Banner */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900/95 via-cockpit-900 to-slate-900/90 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <RefreshCw className="h-3.5 w-3.5" />
              Git-Backed Self-Updating Knowledge Pipeline Active
            </div>
            <h2 className="text-xl font-bold text-white">
              Auto-Learned Platform Changelog &amp; Aviation Concept Feed
            </h2>
            <p className="max-w-3xl text-sm text-slate-400">
              Powered by <code className="rounded bg-slate-800 px-1.5 py-0.5 text-sky-300">scripts/auto_ingest.py</code>{" "}
              and <code className="rounded bg-slate-800 px-1.5 py-0.5 text-sky-300">.github/workflows/nightly_learn.yml</code>.
              Every night at 02:00 UTC, official GCP Spanner, Databricks Genie/Unity Catalog, and Microsoft Fabric IQ feeds are parsed,
              mapped to Airline Hub Turnaround patterns, committed to{" "}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">data/knowledge_graph.json</code>, and statically rebuilt on Netlify.
            </p>
          </div>
          <div className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-cockpit-950/70 p-3.5 text-xs shrink-0">
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-400">Knowledge Graph Version</span>
              <span className="font-mono font-semibold text-sky-300">
                v{knowledgeGraph.version}
              </span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-400">Last Nightly Ingest</span>
              <span className="font-mono text-slate-200">
                {knowledgeGraph.last_ingested_at.replace("T", " ").replace("Z", " UTC")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-400">Tracked Concepts / Updates</span>
              <span className="font-mono text-emerald-300">
                {knowledgeGraph.concepts.length} Concepts · {knowledgeGraph.changelog.length} Updates
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "spanner", "databricks", "fabric"] as const).map((plat) => {
            const active = platformFilter === plat;
            const label =
              plat === "all"
                ? `All Platforms (${knowledgeGraph.changelog.length})`
                : getPlatformMeta(plat).shortName;
            return (
              <button
                key={plat}
                onClick={() => setPlatformFilter(plat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-sky-500 text-slate-950 shadow-sm shadow-sky-500/30"
                    : "border border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="changelog-search"
            name="changelog-search"
            type="text"
            aria-label="Filter changelog updates and aviation patterns"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter updates or aviation patterns..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900/90 py-1.5 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Changelog Cards */}
      {filteredChangelog.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-6 py-12 text-center">
          <Search className="h-8 w-8 text-slate-500" />
          <h3 className="mt-3 text-sm font-bold text-white">
            No changelog updates match your current filter
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Try broadening your search query or switching back to all platforms
            to view all {knowledgeGraph.changelog.length} tracked release notes.
          </p>
          <button
            type="button"
            onClick={() => {
              setPlatformFilter("all");
              setSearchTerm("");
            }}
            className="mt-4 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredChangelog.map((entry) => {
            const meta = getPlatformMeta(entry.platform);
            const linkedConcept = conceptMap.get(entry.concept_id);

            return (
              <article
                key={entry.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5 transition-colors hover:border-slate-700"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.name}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                        <Bot className="h-3 w-3 text-sky-400" />
                        {entry.ingested_by}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {entry.date}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold leading-snug text-white">
                    {entry.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {entry.summary}
                  </p>

                  {/* Aviation Domain Mapping Box */}
                  <div className="mt-4 rounded-xl border border-sky-500/25 bg-sky-950/25 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      <Plane className="h-3.5 w-3.5" />
                      Aviation Data Engineering Application
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                      {entry.airline_example}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  {linkedConcept ? (
                    <button
                      type="button"
                      onClick={() => onSelectConcept?.(linkedConcept.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-200 transition-colors hover:bg-indigo-500/20"
                    >
                      <Sparkles className="h-3 w-3" />
                      Concept: {linkedConcept.title}
                    </button>
                  ) : (
                    <span />
                  )}

                  {isSafeHttpUrl(entry.source_url) && (
                    <a
                      href={entry.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
                    >
                      Official Release Notes
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Foundational Concept Reference Matrix */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center gap-2">
          <GitCommitHorizontal className="h-5 w-5 text-indigo-400" />
          <h3 className="text-lg font-bold text-white">
            Ontology &amp; Graph Concept Comparison Matrix
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Direct engineering mapping across foundational graph/ontology primitives in{" "}
          <code className="text-slate-300">data/knowledge_graph.json</code>.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 pr-4 font-semibold">Foundational Concept</th>
                <th className="py-3 px-3 font-semibold text-blue-300">
                  GCP Spanner Graph
                </th>
                <th className="py-3 px-3 font-semibold text-orange-300">
                  Databricks Genie Ontology
                </th>
                <th className="py-3 pl-3 font-semibold text-teal-300">
                  Microsoft Fabric IQ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {knowledgeGraph.concepts.map((concept) => (
                <tr key={concept.id} className="hover:bg-slate-800/30">
                  <td className="py-3.5 pr-4 align-top w-64">
                    <div className="font-semibold text-white">
                      {concept.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {concept.category}
                    </div>
                    <div className="mt-1.5 text-[11px] text-sky-300/90">
                      {concept.airline_example}
                    </div>
                  </td>
                  {(["spanner", "databricks", "fabric"] as const).map((plat) => (
                    <td key={plat} className="py-3.5 px-3 align-top">
                      <div className="font-semibold text-slate-100">
                        {concept.platforms[plat].implementation}
                      </div>
                      <span className="mt-1 inline-block rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                        {concept.platforms[plat].maturity}
                      </span>
                      <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
                        {concept.platforms[plat].details}
                      </p>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

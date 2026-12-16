"use client";

import React, { useState } from "react";
import { Database, Sparkles, Layers, Eye, Columns3 } from "lucide-react";
import type {
  AirlineHubDataset,
  CascadeSimulationResult,
  PlatformId,
} from "@/lib/types";
import {
  SpannerWorkspaceMockup,
  type AnnotationFocus,
} from "./tech-space/SpannerWorkspaceMockup";
import { DatabricksWorkspaceMockup } from "./tech-space/DatabricksWorkspaceMockup";
import { FabricWorkspaceMockup } from "./tech-space/FabricWorkspaceMockup";
import { OverviewCheatSheet } from "./tech-space/OverviewCheatSheet";
import { EverydayAnalogies } from "./tech-space/EverydayAnalogies";
import { ArchitectQuiz } from "./tech-space/ArchitectQuiz";

interface TechSpaceVisualsProps {
  dataset: AirlineHubDataset;
  simulation: CascadeSimulationResult;
}

type ViewSelection = PlatformId | "overview";

export function TechSpaceVisuals({
  dataset,
  simulation,
}: TechSpaceVisualsProps) {
  const [selectedSpace, setSelectedSpace] = useState<ViewSelection>("spanner");
  const [selectedAnnotation, setSelectedAnnotation] =
    useState<AnnotationFocus>("ontology");

  return (
    <div className="space-y-6">
      {/* Beginner-Friendly Mental Model Header */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900/95 via-cockpit-900 to-slate-900/95 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
              <Eye className="h-3.5 w-3.5" />
              Visual Tech-Space Walkthrough (Ontology vs. Graph)
            </div>
            <h2 className="text-xl font-bold text-white">
              How Ontology &amp; Graph Actually Look Inside Each Cloud Platform
            </h2>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
              Think of an <strong className="text-indigo-300">Ontology</strong>{" "}
              as the <em>rulebook &amp; dictionary</em> (what an Aircraft, Crew
              FDP cap, or MCT rule means) and a{" "}
              <strong className="text-sky-300">Graph</strong> as the{" "}
              <em>live map of connected dots</em> (which exact plane, flight,
              pilot, and passenger are linked right now). Pick a cloud workspace
              below to see how each vendor actually displays them on screen.
            </p>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setSelectedAnnotation("ontology")}
              className={`rounded-xl border px-3 py-2 text-left transition-all ${
                selectedAnnotation === "ontology"
                  ? "border-indigo-400/70 bg-indigo-950/60 text-indigo-100"
                  : "border-slate-800 bg-cockpit-950/70 text-slate-400 hover:text-slate-200"
              }`}
            >
              <div className="font-bold text-indigo-300">1. Ontology Layer</div>
              <div className="mt-0.5 text-[11px]">
                Entities, Rules &amp; Synonyms
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSelectedAnnotation("graph")}
              className={`rounded-xl border px-3 py-2 text-left transition-all ${
                selectedAnnotation === "graph"
                  ? "border-sky-400/70 bg-sky-950/60 text-sky-100"
                  : "border-slate-800 bg-cockpit-950/70 text-slate-400 hover:text-slate-200"
              }`}
            >
              <div className="font-bold text-sky-300">
                2. Graph / Live Layer
              </div>
              <div className="mt-0.5 text-[11px]">
                Live Nodes, Hops &amp; Alerts
              </div>
            </button>
          </div>
        </div>

        {/* Platform Switcher Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => setSelectedSpace("spanner")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              selectedSpace === "spanner"
                ? "bg-blue-500 text-white shadow-md shadow-blue-500/25"
                : "border border-slate-700 bg-slate-950/80 text-slate-300 hover:border-blue-400/60 hover:text-white"
            }`}
          >
            <Database className="h-4 w-4" />
            Google Cloud Spanner Studio
          </button>
          <button
            type="button"
            onClick={() => setSelectedSpace("databricks")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              selectedSpace === "databricks"
                ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                : "border border-slate-700 bg-slate-950/80 text-slate-300 hover:border-orange-400/60 hover:text-white"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Databricks Unity Catalog &amp; Genie
          </button>
          <button
            type="button"
            onClick={() => setSelectedSpace("fabric")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              selectedSpace === "fabric"
                ? "bg-teal-500 text-slate-950 shadow-md shadow-teal-500/25"
                : "border border-slate-700 bg-slate-950/80 text-slate-300 hover:border-teal-400/60 hover:text-white"
            }`}
          >
            <Layers className="h-4 w-4" />
            Microsoft Fabric IQ Workspace
          </button>
          <button
            type="button"
            onClick={() => setSelectedSpace("overview")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              selectedSpace === "overview"
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/25"
                : "border border-slate-700 bg-slate-950/80 text-slate-300 hover:border-indigo-400/60 hover:text-white"
            }`}
          >
            <Columns3 className="h-4 w-4" />
            3-Way Visual Cheat Sheet
          </button>
        </div>
      </div>

      {selectedSpace === "spanner" && (
        <SpannerWorkspaceMockup
          dataset={dataset}
          simulation={simulation}
          selectedAnnotation={selectedAnnotation}
        />
      )}

      {selectedSpace === "databricks" && (
        <DatabricksWorkspaceMockup
          simulation={simulation}
          selectedAnnotation={selectedAnnotation}
        />
      )}

      {selectedSpace === "fabric" && (
        <FabricWorkspaceMockup
          simulation={simulation}
          selectedAnnotation={selectedAnnotation}
        />
      )}

      {selectedSpace === "overview" && (
        <OverviewCheatSheet onSelectPlatform={setSelectedSpace} />
      )}

      <EverydayAnalogies />

      <ArchitectQuiz />
    </div>
  );
}

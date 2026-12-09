"use client";

import React, { useState } from "react";
import {
  Database,
  Table2,
  GitBranch,
  Sparkles,
  MessageSquare,
  CheckCircle2,
  Zap,
  Layers,
  Activity,
  FolderTree,
  ArrowRight,
  AlertTriangle,
  ShieldCheck,
  Radio,
  Eye,
  BookMarked,
  Columns3,
  Lightbulb,
  Trophy,
  RotateCcw,
} from "lucide-react";
import type {
  AirlineHubDataset,
  CascadeSimulationResult,
  PlatformId,
} from "@/lib/types";
import { formatUtcTime } from "@/lib/simulation-engine";

interface TechSpaceVisualsProps {
  dataset: AirlineHubDataset;
  simulation: CascadeSimulationResult;
}

type ViewSelection = PlatformId | "overview";

const EVERYDAY_ANALOGIES = [
  {
    id: "airline",
    title: "Airline Hub (This App)",
    ontology:
      "The rulebook: 'An A350 with Pack-2 deferred needs 75m turnaround, can only park at Code-E/F gates, and pilots cannot exceed 13h duty.'",
    graph:
      "The live map: 'Right now tail A7-ALA is flying QR004 -> QR832, Capt. Tariq is assigned to QR832, and 14 VIPs are connecting to QR908.'",
    aha: "Without the Ontology, the Graph doesn't know what is illegal. Without the Graph, the Ontology doesn't know who is connected right now!",
  },
  {
    id: "uber",
    title: "Uber / Google Maps",
    ontology:
      "The traffic rulebook: 'One-way streets, speed limits, EV-only lanes, and what surge pricing means.'",
    graph:
      "The live road network: 'Driver #42 is 3 blocks away, Highway 101 is jammed, and taking 2 hops down Main St saves 12 minutes.'",
    aha: "Spanner Graph acts like the ultra-fast routing engine; Fabric IQ acts like the live traffic-sensor reflex; Databricks Genie lets executives ask 'Why did airport wait times spike last month?'",
  },
  {
    id: "banking",
    title: "Banking Fraud Ring",
    ontology:
      "The compliance policy: 'What defines a shell company, beneficial owner, high-risk corridor, and wire threshold ($10k).'",
    graph:
      "The money trail: 'Account A -> wired $9,800 -> Account B -> shares a phone number with Account C -> withdrew in 4 minutes.'",
    aha: "SQL tables struggle with 4-hop rings. Property Graphs spot the hidden ring in milliseconds while Ontologies enforce legal definitions.",
  },
  {
    id: "hospital",
    title: "Hospital ER Bed Triage",
    ontology:
      "Medical rules: 'ICU beds require ventilators, cardiac nurses need ICU certification, and max nurse-to-patient ratio is 1:2.'",
    graph:
      "Live floor state: 'Ambulance #7 arrives in 4 mins -> ER Bay 2 is full -> Nurse Maya is at max ratio -> Step-Down Bed 4B is clean and open.'",
    aha: "Just like Airport Gate C14 -> C18 recovery, a live Digital Twin Ontology matches incoming demand to valid physical capacity automatically.",
  },
];

interface QuizItem {
  id: string;
  scenario: string;
  answer: PlatformId;
  why: string;
}

const ARCHITECT_QUIZ: QuizItem[] = [
  {
    id: "q1",
    scenario:
      "Your airline dispatch app handles 8,000 live crew/tail updates per second worldwide and must traverse 3 turnaround hops in under 15ms with strict ACID locking so two dispatchers never double-book the same standby pilot.",
    answer: "spanner",
    why: "Google Cloud Spanner Graph wins! It layers ISO GQL directly over globally distributed ACID relational tables for millisecond OLTP traversals.",
  },
  {
    id: "q2",
    scenario:
      "Your VP of Hub Operations wants to type plain-English questions like 'What was our IATA-93 reactionary delay cost vs. weather delay across 3 years of history?' and guarantee the AI uses the Finance-approved formula every time.",
    answer: "databricks",
    why: "Databricks Genie Ontology (Unity Catalog Pages) wins! Certified Metric Views, business synonyms, and table lineage prevent LLM hallucinations on lakehouse analytics.",
  },
  {
    id: "q3",
    scenario:
      "You want live gate-sensor telemetry and ACARS arrival streams to automatically evaluate widebody overlap rules every 5 seconds and fire a Microsoft Teams approval card to move QR908 from Gate C14 to Gate C18.",
    answer: "fabric",
    why: "Microsoft Fabric IQ wins! It binds static OneLake Delta tables to Eventhouse KQL graph-match streams and triggers automated actions via Fabric Activator.",
  },
  {
    id: "q4",
    scenario:
      "You need to run a single transactional query that searches Airbus MEL maintenance manual vectors (COSINE_DISTANCE) while traversing live tail rotation edges on the exact same operational database.",
    answer: "spanner",
    why: "Google Cloud Spanner Graph wins! Native hybrid GraphRAG combines vector search and ISO GQL property graph traversal inside one consistent query.",
  },
];

export function TechSpaceVisuals({
  dataset,
  simulation,
}: TechSpaceVisualsProps) {
  const [selectedSpace, setSelectedSpace] = useState<ViewSelection>("spanner");
  const [selectedAnnotation, setSelectedAnnotation] = useState<string>("ontology");
  const [activeAnalogyId, setActiveAnalogyId] = useState<string>("airline");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, PlatformId>>({});

  const activeAnalogy =
    EVERYDAY_ANALOGIES.find((a) => a.id === activeAnalogyId) ??
    EVERYDAY_ANALOGIES[0];

  const quizScore = ARCHITECT_QUIZ.reduce(
    (acc, q) => acc + (quizAnswers[q.id] === q.answer ? 1 : 0),
    0
  );
  const quizAnsweredCount = Object.keys(quizAnswers).length;

  const qr004 = simulation.flights["FL-QR004"];
  const qr832 = simulation.flights["FL-QR832"];
  const qr833 = simulation.flights["FL-QR833"];
  const qr908 = simulation.flights["FL-QR908"];
  const crw101 = simulation.crew["CRW-101"];
  const crw103 = simulation.crew["CRW-103"];
  const pnrVip = simulation.pnrs["PNR-8K4M2Q"];
  const pnrHold = simulation.pnrs["PNR-3X9P7W"];
  const gateC14 = simulation.gates["GATE-C14"];
  const a7ala = dataset.aircraft.find((a) => a.tail_number === "A7-ALA")!;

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
            <p className="max-w-3xl text-sm text-slate-300 leading-relaxed">
              Think of an <strong className="text-indigo-300">Ontology</strong> as the{" "}
              <em>rulebook &amp; dictionary</em> (what an Aircraft, Crew FDP cap, or MCT rule means) and a{" "}
              <strong className="text-sky-300">Graph</strong> as the{" "}
              <em>live map of connected dots</em> (which exact plane, flight, pilot, and passenger are linked right now).
              Pick a cloud workspace below to see how each vendor actually displays them on screen.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs shrink-0">
            <button
              onClick={() => setSelectedAnnotation("ontology")}
              className={`rounded-xl border px-3 py-2 text-left transition-all ${
                selectedAnnotation === "ontology"
                  ? "border-indigo-400/70 bg-indigo-950/60 text-indigo-100"
                  : "border-slate-800 bg-cockpit-950/70 text-slate-400 hover:text-slate-200"
              }`}
            >
              <div className="font-bold text-indigo-300">1. Ontology Layer</div>
              <div className="text-[11px] mt-0.5">Entities, Rules &amp; Synonyms</div>
            </button>
            <button
              onClick={() => setSelectedAnnotation("graph")}
              className={`rounded-xl border px-3 py-2 text-left transition-all ${
                selectedAnnotation === "graph"
                  ? "border-sky-400/70 bg-sky-950/60 text-sky-100"
                  : "border-slate-800 bg-cockpit-950/70 text-slate-400 hover:text-slate-200"
              }`}
            >
              <div className="font-bold text-sky-300">2. Graph / Live Layer</div>
              <div className="text-[11px] mt-0.5">Live Nodes, Hops &amp; Alerts</div>
            </button>
          </div>
        </div>

        {/* Platform Switcher Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
          <button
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

      {/* =====================================================================
          1. GOOGLE CLOUD SPANNER STUDIO WORKSPACE MOCKUP
      ===================================================================== */}
      {selectedSpace === "spanner" && (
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
            <span className="rounded-md bg-blue-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-300 border border-blue-500/30">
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
                  <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Table2 className="h-3.5 w-3.5 text-slate-400" />
                    Node Tables (5)
                  </div>
                  <ul className="mt-1.5 ml-4 space-y-1 font-mono text-[11px] text-slate-400">
                    <li className="text-sky-300">• Aircraft (PK: tail_number)</li>
                    <li className="text-sky-300">• FlightLeg (PK: flight_id)</li>
                    <li className="text-sky-300">• CrewMember (PK: crew_id)</li>
                    <li>• AirportGate (PK: gate_id)</li>
                    <li>• PassengerConnection (PK: pnr)</li>
                  </ul>
                </div>

                <div>
                  <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <GitBranch className="h-3.5 w-3.5 text-amber-400" />
                    Edge Tables (3)
                  </div>
                  <ul className="mt-1.5 ml-4 space-y-1 font-mono text-[11px] text-slate-400">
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
                  <div className="font-semibold text-blue-200 flex items-center gap-1.5">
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
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3 items-center">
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
                        <span className="text-rose-300">+{qr004.computed_delay_mins}m</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-800 pb-1">
                        <span>FL-QR832</span>
                        <span className="text-amber-300">+{qr832.computed_delay_mins}m</span>
                      </div>
                      <div className="flex justify-between">
                        <span>CRW-101</span>
                        <span className="text-rose-300">FDP {crw101.fdp_remaining_mins}m</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center text-center px-2">
                    <div className="rounded-full border border-blue-500/40 bg-blue-500/15 px-3 py-1 font-mono text-[10px] font-bold text-blue-300">
                      Zero-ETL Graph Projection
                    </div>
                    <ArrowRight className="my-1.5 h-5 w-5 text-blue-400 rotate-90 md:rotate-0" />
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
                        <span className="rounded-full bg-sky-500/25 px-2 py-0.5 text-sky-200 border border-sky-400/40">
                          (:Aircraft)
                        </span>
                        <span className="text-slate-400">-[:OPERATES]-&gt;</span>
                        <span className="rounded-full bg-indigo-500/25 px-2 py-0.5 text-indigo-200 border border-indigo-400/40">
                          (:Flight)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-white">
                        <span className="rounded-full bg-indigo-500/25 px-2 py-0.5 text-indigo-200 border border-indigo-400/40">
                          (:Flight)
                        </span>
                        <span className="text-amber-300">-[:TURNAROUND_TO]-&gt;</span>
                        <span className="rounded-full bg-indigo-500/25 px-2 py-0.5 text-indigo-200 border border-indigo-400/40">
                          (:Flight)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-white">
                        <span className="rounded-full bg-violet-500/25 px-2 py-0.5 text-violet-200 border border-violet-400/40">
                          (:Crew)
                        </span>
                        <span className="text-rose-300">-[:ASSIGNED_TO]-&gt;</span>
                        <span className="rounded-full bg-indigo-500/25 px-2 py-0.5 text-indigo-200 border border-indigo-400/40">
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
                    MATCH (ac)-[:OPERATES]-&gt;(f)-[:TURNAROUND_TO]-&gt;&#123;1,2&#125;(next) · 11ms
                  </span>
                </div>

                {/* Live Hop Path Chain synced with sliders */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-cockpit-950 p-4">
                  <div className="rounded-xl border border-sky-500/50 bg-sky-950/40 px-3 py-2 text-center">
                    <div className="text-[10px] font-mono text-sky-300">:Aircraft</div>
                    <div className="text-xs font-bold text-white">{a7ala.tail_number}</div>
                    <div className="text-[10px] text-amber-300">
                      {simulation.includeMelPenalty ? "MEL +15m" : "MEL Off"}
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-[10px] font-mono text-sky-400">
                    <span>OPERATES</span>
                    <ArrowRight className="h-4 w-4" />
                  </div>

                  <div className="rounded-xl border border-rose-500/60 bg-rose-950/40 px-3 py-2 text-center">
                    <div className="text-[10px] font-mono text-rose-300">:Flight (Root)</div>
                    <div className="text-xs font-bold text-white">QR004</div>
                    <div className="text-[10px] font-mono font-bold text-rose-300">
                      +{qr004.computed_delay_mins}m
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-[10px] font-mono text-amber-400">
                    <span>TURNAROUND (Hop 1)</span>
                    <ArrowRight className="h-4 w-4" />
                  </div>

                  <div className="rounded-xl border border-amber-500/60 bg-amber-950/40 px-3 py-2 text-center">
                    <div className="text-[10px] font-mono text-amber-300">:Flight</div>
                    <div className="text-xs font-bold text-white">QR832 → BKK</div>
                    <div className="text-[10px] font-mono font-bold text-amber-200">
                      +{qr832.computed_delay_mins}m
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-[10px] font-mono text-amber-400">
                    <span>TURNAROUND (Hop 2)</span>
                    <ArrowRight className="h-4 w-4" />
                  </div>

                  <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 px-3 py-2 text-center">
                    <div className="text-[10px] font-mono text-amber-300">:Flight</div>
                    <div className="text-xs font-bold text-white">QR833 → DOH</div>
                    <div className="text-[10px] font-mono font-bold text-amber-200">
                      +{qr833.computed_delay_mins}m
                    </div>
                  </div>
                </div>

                {/* Plain English Takeaway */}
                <div className="mt-3 rounded-lg border border-blue-500/25 bg-blue-950/20 px-3.5 py-2.5 text-xs text-slate-200">
                  <strong className="text-blue-300">Plain-English Summary:</strong>{" "}
                  In Google Cloud Spanner, you don&apos;t maintain a separate graph database. You define a{" "}
                  <code className="text-sky-300">PROPERTY GRAPH</code> directly on top of your live SQL tables, then traverse 1..N hops in milliseconds with strong ACID consistency.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          2. DATABRICKS UNITY CATALOG PAGES & GENIE ONTOLOGY WORKSPACE MOCKUP
      ===================================================================== */}
      {selectedSpace === "databricks" && (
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
              <span className="text-slate-300">Unity Catalog Pages &amp; Genie</span>
              <span className="text-slate-500">/</span>
              <span className="font-mono text-orange-200">
                aviation_ops_prod.hub_turnaround_ontology
              </span>
            </div>
            <span className="rounded-md bg-orange-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-orange-300 border border-orange-500/30">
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
                  <ul className="mt-1.5 ml-5 space-y-1 font-mono text-[11px] text-slate-400">
                    <li className="text-slate-200">⊞ dim_aircraft</li>
                    <li className="text-slate-200">⊞ fact_flight_legs</li>
                    <li className="text-slate-200">⊞ dim_crew_roster</li>
                    <li className="text-slate-200">⊞ fact_pax_connections</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-2.5">
                  <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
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
                  <div className="font-semibold text-orange-200 flex items-center gap-1.5">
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
                    Ontology Layer in Databricks: Unity Catalog Page (Synonyms + Joins + Certified KPIs)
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
                        <span className="text-slate-400">&quot;tail / hull / ship&quot; → </span>
                        <code className="text-sky-300">dim_aircraft</code>
                      </div>
                      <div>
                        <span className="text-slate-400">&quot;pilot / purser&quot; → </span>
                        <code className="text-sky-300">dim_crew_roster</code>
                      </div>
                      <div>
                        <span className="text-slate-400">&quot;misconnects&quot; → </span>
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
                    <div className="max-w-xl rounded-2xl rounded-tr-sm bg-orange-500/20 border border-orange-500/35 px-3.5 py-2 text-orange-100">
                      &quot;Which connecting passengers from QR004 (+{qr004.computed_delay_mins}m) are at misconnect risk right now, and how much money is exposed?&quot;
                    </div>
                  </div>

                  {/* Genie AI Answer Bubble */}
                  <div className="flex justify-start">
                    <div className="w-full max-w-2xl rounded-2xl rounded-tl-sm border border-slate-700 bg-slate-900/90 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-orange-400" />
                          Genie Answer (Using Certified Metric: Effective MCT Margin)
                        </span>
                        <span className="font-mono text-[10px] text-emerald-300">
                          Total Risk: {simulation.kpis.misconnectingPaxCount} Pax · ${simulation.kpis.costAtRiskUsd.toLocaleString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                        <div className="rounded-lg border border-rose-500/35 bg-rose-950/30 p-2">
                          <div className="text-rose-200 font-bold">
                            {pnrVip.pnr} → {qr908.flight_number} (SYD)
                          </div>
                          <div className="text-slate-300">
                            {pnrVip.pax_count} Business Pax · Connect {pnrVip.actual_connect_mins}m (MCT {pnrVip.mct_mins}m)
                          </div>
                          <div className="text-rose-300 font-bold mt-0.5">
                            {pnrVip.computed_status} · ${pnrVip.rebooking_cost_usd.toLocaleString()}
                          </div>
                        </div>
                        <div
                          className={`rounded-lg border p-2 ${
                            pnrHold.computed_status === "SAFE"
                              ? "border-emerald-500/35 bg-emerald-950/30"
                              : "border-amber-500/35 bg-amber-950/30"
                          }`}
                        >
                          <div className="text-white font-bold">
                            {pnrHold.pnr} → QR1014 (DXB)
                          </div>
                          <div className="text-slate-300">
                            {pnrHold.pax_count} Economy Pax · Connect {pnrHold.actual_connect_mins}m (MCT {pnrHold.mct_mins}m)
                          </div>
                          <div
                            className={`font-bold mt-0.5 ${
                              pnrHold.computed_status === "SAFE"
                                ? "text-emerald-300"
                                : "text-amber-300"
                            }`}
                          >
                            {pnrHold.computed_status} · Hold +{simulation.holdQr1014Mins}m
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-orange-500/25 bg-orange-950/20 px-3.5 py-2.5 text-xs text-slate-200">
                  <strong className="text-orange-300">Plain-English Summary:</strong>{" "}
                  In Databricks, the Ontology is a governed semantic layer inside{" "}
                  <code className="text-orange-200">Unity Catalog Pages</code> (business words + join paths + certified SQL formulas). Business users type normal English in Genie and get accurate, auditable SQL answers every time.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          3. MICROSOFT FABRIC IQ WORKSPACE MOCKUP
      ===================================================================== */}
      {selectedSpace === "fabric" && (
        <div className="overflow-hidden rounded-2xl border border-teal-500/40 bg-slate-950 shadow-2xl">
          {/* Fabric Window Chrome */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
              </div>
              <span className="font-semibold text-teal-300">
                Microsoft Fabric
              </span>
              <span className="text-slate-500">/</span>
              <span className="text-slate-300">Fabric IQ Workspace</span>
              <span className="text-slate-500">/</span>
              <span className="font-mono text-teal-200">
                AirlineHubTurnaroundIQ
              </span>
            </div>
            <span className="rounded-md bg-teal-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal-300 border border-teal-500/30">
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
                  <div className="font-bold text-teal-200 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-teal-400" />
                    Ontology Item (IQ)
                  </div>
                  <div className="font-mono text-[10px] text-slate-300 mt-0.5">
                    AirlineHubTurnaroundIQ
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <div className="font-semibold text-sky-200 flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5 text-sky-400" />
                    OneLake Lakehouse
                  </div>
                  <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                    lh_aviation_hub_gold (Delta)
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <div className="font-semibold text-emerald-200 flex items-center gap-1.5">
                    <Radio className="h-3.5 w-3.5 text-emerald-400" />
                    Eventhouse (KQL Graph)
                  </div>
                  <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                    FlightTelemetryStream + Gates
                  </div>
                </div>

                <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-2.5">
                  <div className="font-semibold text-amber-200 flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-amber-400" />
                    Fabric Activator (Reflex)
                  </div>
                  <div className="font-mono text-[10px] text-amber-200/80 mt-0.5">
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
                    Ontology Layer in Fabric IQ: Digital Twin Binding Static OneLake + Live Streams
                  </span>
                  <span className="font-mono text-[10px] text-teal-300">
                    Direct Lake · Zero-Copy OneLake
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3 items-center">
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
                    <div className="mt-1 font-bold text-white text-sm">
                      FlightLeg &amp; AirportGate
                    </div>
                    <div className="mt-1.5 text-[10px] text-teal-200">
                      Unifies static specs + live sensor timestamps in one semantic twin
                    </div>
                  </div>

                  {/* Right: Live Eventhouse Stream */}
                  <div className="rounded-xl border border-emerald-500/35 bg-cockpit-950 p-3 text-xs">
                    <div className="text-[10px] font-bold uppercase text-emerald-300 flex items-center gap-1">
                      <Activity className="h-3 w-3" />
                      Real-Time Streams (Eventhouse)
                    </div>
                    <ul className="mt-2 space-y-1 font-mono text-[10px] text-emerald-200">
                      <li>• ACARS ETA: QR004 ({formatUtcTime(qr004.computed_eta_utc)})</li>
                      <li>• Gate C14 Sensor: {gateC14.has_conflict ? "OVERLAP!" : "CLEAR"}</li>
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
                    Graph + Action Layer: Eventhouse KQL Rules Firing Fabric Activator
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
                      <span className="font-bold text-white flex items-center gap-1.5">
                        {gateC14.has_conflict ? (
                          <AlertTriangle className="h-4 w-4 text-rose-400" />
                        ) : (
                          <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        )}
                        KQL-RULE-02: Widebody Gate Reflex
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-slate-200">
                        {gateC14.has_conflict ? "TRIGGERED" : "STANDBY"}
                      </span>
                    </div>
                    <p className="mt-2 text-slate-300">
                      {gateC14.conflict_detail}
                    </p>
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
                      <span className="font-bold text-white flex items-center gap-1.5">
                        {simulation.kpis.fdpViolationsCount > 0 ? (
                          <AlertTriangle className="h-4 w-4 text-rose-400" />
                        ) : (
                          <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        )}
                        KQL-RULE-01: Crew FDP Breach Reflex
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-slate-200">
                        {simulation.kpis.fdpViolationsCount} BREACH(ES)
                      </span>
                    </div>
                    <p className="mt-2 text-slate-300">
                      Capt. Tariq ({crw101.fdp_margin_after_delay}m) &amp; CS Nadia (
                      {crw103.fdp_margin_after_delay}m) evaluated via KQL{" "}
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
                  <strong className="text-white">Digital Twin</strong>: it stitches together static OneLake tables, real-time KQL sensor streams, graph relationships, and automated Fabric Activator alerts inside one unified workspace.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          4. 3-WAY VISUAL CHEAT SHEET OVERVIEW
      ===================================================================== */}
      {selectedSpace === "overview" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Spanner Card */}
          <div className="rounded-2xl border border-blue-500/45 bg-slate-900/90 p-5 flex flex-col justify-between">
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
                <div className="rounded-xl bg-cockpit-950/80 p-3 border border-slate-800">
                  <dt className="font-semibold text-indigo-300">Where the Ontology lives</dt>
                  <dd className="mt-0.5 text-slate-300">
                    Strict SQL tables + Foreign Keys projected into{" "}
                    <code className="text-sky-300">CREATE PROPERTY GRAPH</code> labels.
                  </dd>
                </div>
                <div className="rounded-xl bg-cockpit-950/80 p-3 border border-slate-800">
                  <dt className="font-semibold text-sky-300">How the Graph looks</dt>
                  <dd className="mt-0.5 text-slate-300">
                    Live circles &amp; arrows in Spanner Studio queried via standard{" "}
                    <code className="text-sky-300">ISO GQL</code> in ~10ms.
                  </dd>
                </div>
                <div className="rounded-xl bg-cockpit-950/80 p-3 border border-slate-800">
                  <dt className="font-semibold text-emerald-300">Best Airline Use Case</dt>
                  <dd className="mt-0.5 text-slate-300">
                    Mission-critical dispatch systems that need global ACID writes and instant 3-hop rotation lookups.
                  </dd>
                </div>
              </dl>
            </div>
            <button
              onClick={() => setSelectedSpace("spanner")}
              className="mt-4 w-full rounded-xl bg-blue-500/20 border border-blue-500/40 py-2 text-xs font-bold text-blue-200 hover:bg-blue-500/30"
            >
              Inspect Spanner Studio Mockup →
            </button>
          </div>

          {/* Databricks Card */}
          <div className="rounded-2xl border border-orange-500/45 bg-slate-900/90 p-5 flex flex-col justify-between">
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
                <div className="rounded-xl bg-cockpit-950/80 p-3 border border-slate-800">
                  <dt className="font-semibold text-indigo-300">Where the Ontology lives</dt>
                  <dd className="mt-0.5 text-slate-300">
                    Unity Catalog Pages: curated synonyms, entity joins, and certified SQL metric definitions.
                  </dd>
                </div>
                <div className="rounded-xl bg-cockpit-950/80 p-3 border border-slate-800">
                  <dt className="font-semibold text-sky-300">How the Graph looks</dt>
                  <dd className="mt-0.5 text-slate-300">
                    Table lineage &amp; ER relationship graphs powering natural-language chat in Genie Spaces.
                  </dd>
                </div>
                <div className="rounded-xl bg-cockpit-950/80 p-3 border border-slate-800">
                  <dt className="font-semibold text-emerald-300">Best Airline Use Case</dt>
                  <dd className="mt-0.5 text-slate-300">
                    OCC managers asking plain-English questions about rebooking costs, hold decisions, and historical delay trends.
                  </dd>
                </div>
              </dl>
            </div>
            <button
              onClick={() => setSelectedSpace("databricks")}
              className="mt-4 w-full rounded-xl bg-orange-500/20 border border-orange-500/40 py-2 text-xs font-bold text-orange-200 hover:bg-orange-500/30"
            >
              Inspect Databricks Genie Mockup →
            </button>
          </div>

          {/* Fabric Card */}
          <div className="rounded-2xl border border-teal-500/45 bg-slate-900/90 p-5 flex flex-col justify-between">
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
                <div className="rounded-xl bg-cockpit-950/80 p-3 border border-slate-800">
                  <dt className="font-semibold text-indigo-300">Where the Ontology lives</dt>
                  <dd className="mt-0.5 text-slate-300">
                    A first-class Fabric IQ Ontology item binding OneLake Delta tables + live Eventhouse telemetry.
                  </dd>
                </div>
                <div className="rounded-xl bg-cockpit-950/80 p-3 border border-slate-800">
                  <dt className="font-semibold text-sky-300">How the Graph looks</dt>
                  <dd className="mt-0.5 text-slate-300">
                    Visual entity-twin relationships paired with streaming KQL{" "}
                    <code className="text-teal-300">graph-match</code> and Activator triggers.
                  </dd>
                </div>
                <div className="rounded-xl bg-cockpit-950/80 p-3 border border-slate-800">
                  <dt className="font-semibold text-emerald-300">Best Airline Use Case</dt>
                  <dd className="mt-0.5 text-slate-300">
                    Live gate-sensor &amp; ACARS monitoring that automatically alerts Teams to swap Gate C14 → C18.
                  </dd>
                </div>
              </dl>
            </div>
            <button
              onClick={() => setSelectedSpace("fabric")}
              className="mt-4 w-full rounded-xl bg-teal-500/20 border border-teal-500/40 py-2 text-xs font-bold text-teal-200 hover:bg-teal-500/30"
            >
              Inspect Fabric IQ Mockup →
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          5. REAL-WORLD ANALOGIES (AIRLINE / UBER / BANKING / HOSPITAL)
      ===================================================================== */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Lightbulb className="h-4 w-4" />
              Real-World Examples Beyond Aviation
            </div>
            <h3 className="mt-1 text-base font-bold text-white">
              Still Fuzzy on Ontology vs. Graph? Pick an Everyday Example:
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EVERYDAY_ANALOGIES.map((a) => (
              <button
                key={a.id}
                onClick={() => setActiveAnalogyId(a.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeAnalogy.id === a.id
                    ? "bg-amber-400 text-slate-950 shadow-sm"
                    : "border border-slate-700 bg-slate-950/80 text-slate-300 hover:border-slate-500 hover:text-white"
                }`}
              >
                {a.title}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-indigo-500/35 bg-indigo-950/25 p-3.5 text-xs">
            <div className="font-bold uppercase tracking-wider text-indigo-300 text-[10px]">
              1. The Ontology (Rulebook)
            </div>
            <p className="mt-1.5 text-slate-200 leading-relaxed">
              {activeAnalogy.ontology}
            </p>
          </div>
          <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3.5 text-xs">
            <div className="font-bold uppercase tracking-wider text-sky-300 text-[10px]">
              2. The Graph (Live Connected Web)
            </div>
            <p className="mt-1.5 text-slate-200 leading-relaxed">
              {activeAnalogy.graph}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3.5 text-xs">
            <div className="font-bold uppercase tracking-wider text-emerald-300 text-[10px]">
              3. The &quot;Aha!&quot; Insight
            </div>
            <p className="mt-1.5 text-slate-200 leading-relaxed">
              {activeAnalogy.aha}
            </p>
          </div>
        </div>
      </div>

      {/* =====================================================================
          6. INTERACTIVE "WHICH PLATFORM WOULD YOU PICK?" ARCHITECT CHALLENGE
      ===================================================================== */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900/95 via-cockpit-900 to-slate-900/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Trophy className="h-4 w-4" />
              Interactive Architect&apos;s Challenge
            </div>
            <h3 className="mt-1 text-base font-bold text-white">
              Test Your Instincts: Which Tech Space Wins Each Real-World Scenario?
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-slate-700 bg-cockpit-950 px-3 py-1.5 font-mono text-xs font-bold text-sky-300">
              Score: {quizScore} / {ARCHITECT_QUIZ.length}
            </span>
            {quizAnsweredCount > 0 && (
              <button
                onClick={() => setQuizAnswers({})}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {ARCHITECT_QUIZ.map((item, idx) => {
            const chosen = quizAnswers[item.id];
            const isCorrect = chosen === item.answer;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-cockpit-950/80 p-4 text-xs"
              >
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase text-slate-400">
                    Challenge #{idx + 1}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-100 leading-relaxed">
                    {item.scenario}
                  </p>
                </div>

                <div className="mt-3.5 space-y-2.5">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: "spanner", label: "Spanner Graph" },
                        { id: "databricks", label: "Databricks Genie" },
                        { id: "fabric", label: "Fabric IQ" },
                      ] as const
                    ).map((opt) => {
                      const selected = chosen === opt.id;
                      const correctChoice = chosen && opt.id === item.answer;
                      return (
                        <button
                          key={opt.id}
                          onClick={() =>
                            setQuizAnswers((prev) => ({
                              ...prev,
                              [item.id]: opt.id,
                            }))
                          }
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                            correctChoice
                              ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                              : selected && !isCorrect
                                ? "border-rose-400 bg-rose-500/20 text-rose-200"
                                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-400 hover:text-white"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {chosen && (
                    <div
                      className={`rounded-lg border p-2.5 text-xs leading-relaxed ${
                        isCorrect
                          ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-100"
                          : "border-amber-500/40 bg-amber-950/30 text-amber-100"
                      }`}
                    >
                      <strong>{isCorrect ? "Spot on! " : "Close — "}</strong>
                      {item.why}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

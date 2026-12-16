"use client";

import React, { useState } from "react";
import { Lightbulb } from "lucide-react";

interface EverydayAnalogy {
  id: string;
  title: string;
  ontology: string;
  graph: string;
  aha: string;
}

const EVERYDAY_ANALOGIES: EverydayAnalogy[] = [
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

export function EverydayAnalogies() {
  const [activeAnalogyId, setActiveAnalogyId] = useState<string>("airline");

  const activeAnalogy =
    EVERYDAY_ANALOGIES.find((a) => a.id === activeAnalogyId) ??
    EVERYDAY_ANALOGIES[0];

  return (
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
              type="button"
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
          <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
            1. The Ontology (Rulebook)
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-200">
            {activeAnalogy.ontology}
          </p>
        </div>
        <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3.5 text-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
            2. The Graph (Live Connected Web)
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-200">
            {activeAnalogy.graph}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3.5 text-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            3. The &quot;Aha!&quot; Insight
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-200">
            {activeAnalogy.aha}
          </p>
        </div>
      </div>
    </div>
  );
}

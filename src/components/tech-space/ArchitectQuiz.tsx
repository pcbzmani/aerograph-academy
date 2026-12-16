"use client";

import React, { useState } from "react";
import { Trophy, RotateCcw } from "lucide-react";
import type { PlatformId } from "@/lib/types";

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

export function ArchitectQuiz() {
  const [quizAnswers, setQuizAnswers] = useState<Record<string, PlatformId>>(
    {}
  );

  const quizScore = ARCHITECT_QUIZ.reduce(
    (acc, q) => acc + (quizAnswers[q.id] === q.answer ? 1 : 0),
    0
  );
  const quizAnsweredCount = Object.keys(quizAnswers).length;

  return (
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
              type="button"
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
                <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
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
                        type="button"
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
  );
}

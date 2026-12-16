"use client";

import React from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import {
  Plane,
  Radar,
  Users,
  Building2,
  Ticket,
  BookOpen,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react";

export interface AirlineNodeData {
  entityKind:
    | "Aircraft"
    | "FlightLeg"
    | "CrewMember"
    | "AirportGate"
    | "PassengerConnection";
  id: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  badgeDimmed?: boolean;
  severity: "critical" | "warning" | "ok" | "info";
  metaLine: string;
  platformTag?: string;
  highlighted?: boolean;
}

export interface ConceptNodeData {
  nodeKind: "concept" | "platform";
  id: string;
  title: string;
  subtitle: string;
  categoryOrMaturity: string;
  platform?: "spanner" | "databricks" | "fabric";
}

const SEVERITY_STYLES: Record<
  AirlineNodeData["severity"],
  { border: string; badge: string; glow: string }
> = {
  critical: {
    border: "border-rose-500/80 bg-rose-950/55",
    badge: "bg-rose-500/20 text-rose-200 border border-rose-500/40",
    glow: "shadow-[0_0_24px_rgba(244,63,94,0.28)]",
  },
  warning: {
    border: "border-amber-500/80 bg-amber-950/45",
    badge: "bg-amber-500/20 text-amber-200 border border-amber-500/40",
    glow: "shadow-[0_0_20px_rgba(245,158,11,0.22)]",
  },
  ok: {
    border: "border-emerald-500/60 bg-emerald-950/35",
    badge: "bg-emerald-500/20 text-emerald-200 border border-emerald-500/35",
    glow: "shadow-[0_0_16px_rgba(16,185,129,0.14)]",
  },
  info: {
    border: "border-sky-500/60 bg-slate-900/90",
    badge: "bg-sky-500/20 text-sky-200 border border-sky-500/35",
    glow: "shadow-[0_0_16px_rgba(56,189,248,0.14)]",
  },
};

function EntityIcon({ kind }: { kind: AirlineNodeData["entityKind"] }) {
  switch (kind) {
    case "Aircraft":
      return <Plane className="h-4 w-4 text-sky-300" />;
    case "FlightLeg":
      return <Radar className="h-4 w-4 text-indigo-300" />;
    case "CrewMember":
      return <Users className="h-4 w-4 text-violet-300" />;
    case "AirportGate":
      return <Building2 className="h-4 w-4 text-teal-300" />;
    case "PassengerConnection":
      return <Ticket className="h-4 w-4 text-amber-300" />;
  }
}

export function AirlineEntityNode({ data, selected }: NodeProps<AirlineNodeData>) {
  const style = SEVERITY_STYLES[data.severity];

  return (
    <div
      className={`min-w-[205px] max-w-[225px] rounded-xl border px-3 py-2.5 backdrop-blur-md transition-all ${
        style.border
      } ${style.glow} ${
        selected
          ? "ring-2 ring-sky-400 ring-offset-2 ring-offset-cockpit-950 scale-[1.02]"
          : ""
      } ${
        data.highlighted
          ? "ring-2 ring-amber-300/90 ring-offset-1 ring-offset-cockpit-950"
          : ""
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-sky-400"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-sky-400"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <EntityIcon kind={data.entityKind} />
          <span>{data.entityKind}</span>
        </div>
        {data.severity === "critical" ? (
          <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
        ) : data.severity === "warning" ? (
          <Clock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
        )}
      </div>

      <div className="mt-1.5 font-semibold text-sm text-white leading-tight truncate">
        {data.title}
      </div>
      <div className="text-[11px] text-slate-300 truncate mt-0.5">
        {data.subtitle}
      </div>

      {data.badgeText && (
        <div className="mt-2 flex items-center justify-between gap-1.5">
          <span
            className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-mono font-semibold ${
              data.badgeDimmed
                ? "border border-slate-700/80 bg-slate-800/70 text-slate-400 line-through opacity-75"
                : style.badge
            }`}
          >
            {data.badgeText}
          </span>
        </div>
      )}

      <div className="mt-1.5 border-t border-slate-700/60 pt-1 text-[10px] text-slate-400 truncate">
        {data.metaLine}
      </div>

      {data.platformTag && (
        <div className="mt-1 rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[9px] text-sky-300 truncate border border-slate-700/60">
          {data.platformTag}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-sky-400"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-sky-400"
      />
    </div>
  );
}

export function KnowledgeConceptNode({
  data,
  selected,
}: NodeProps<ConceptNodeData>) {
  const isConcept = data.nodeKind === "concept";

  let colorClasses =
    "border-indigo-400/70 bg-indigo-950/60 shadow-[0_0_20px_rgba(99,102,241,0.22)]";
  let badgeClasses = "bg-indigo-500/20 text-indigo-200 border-indigo-400/40";

  if (!isConcept) {
    if (data.platform === "spanner") {
      colorClasses =
        "border-blue-500/75 bg-blue-950/55 shadow-[0_0_18px_rgba(66,133,244,0.22)]";
      badgeClasses = "bg-blue-500/20 text-blue-200 border-blue-400/40";
    } else if (data.platform === "databricks") {
      colorClasses =
        "border-orange-500/75 bg-orange-950/55 shadow-[0_0_18px_rgba(255,54,33,0.22)]";
      badgeClasses = "bg-orange-500/20 text-orange-200 border-orange-400/40";
    } else if (data.platform === "fabric") {
      colorClasses =
        "border-teal-500/75 bg-teal-950/55 shadow-[0_0_18px_rgba(17,168,157,0.22)]";
      badgeClasses = "bg-teal-500/20 text-teal-200 border-teal-400/40";
    }
  }

  return (
    <div
      className={`min-w-[215px] max-w-[245px] rounded-xl border px-3 py-2.5 backdrop-blur-md transition-all ${colorClasses} ${
        selected ? "ring-2 ring-sky-400 ring-offset-2 ring-offset-cockpit-950" : ""
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-slate-200"
      />
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${badgeClasses}`}
        >
          {isConcept ? (
            <BookOpen className="h-3 w-3" />
          ) : (
            <Layers className="h-3 w-3" />
          )}
          {data.categoryOrMaturity}
        </span>
      </div>
      <div className="mt-1.5 text-xs font-bold text-white leading-snug">
        {data.title}
      </div>
      <div className="mt-1 text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
        {data.subtitle}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-slate-200"
      />
    </div>
  );
}

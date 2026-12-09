import React from "react";
import {
  loadAirlineDataset,
  loadKnowledgeGraph,
  loadPlatformSchemas,
} from "@/lib/data-loader";
import { AeroGraphApp } from "@/components/AeroGraphApp";

export default function HomePage() {
  const dataset = loadAirlineDataset();
  const knowledgeGraph = loadKnowledgeGraph();
  const schemas = loadPlatformSchemas();

  return (
    <AeroGraphApp
      dataset={dataset}
      knowledgeGraph={knowledgeGraph}
      schemas={schemas}
    />
  );
}

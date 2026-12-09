import fs from "fs";
import path from "path";
import type {
  AirlineHubDataset,
  KnowledgeGraphData,
  PlatformSchemas,
} from "./types";

const DATA_ROOT = path.join(process.cwd(), "data");

export function loadAirlineDataset(): AirlineHubDataset {
  const filePath = path.join(
    DATA_ROOT,
    "simulation",
    "airline_hub_dataset.json"
  );
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as AirlineHubDataset;
}

export function loadKnowledgeGraph(): KnowledgeGraphData {
  const filePath = path.join(DATA_ROOT, "knowledge_graph.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as KnowledgeGraphData;
}

export function loadPlatformSchemas(): PlatformSchemas {
  const spannerSql = fs.readFileSync(
    path.join(DATA_ROOT, "schemas", "spanner_graph.sql"),
    "utf-8"
  );
  const databricksYaml = fs.readFileSync(
    path.join(DATA_ROOT, "schemas", "databricks_genie.yaml"),
    "utf-8"
  );
  const fabricJson = fs.readFileSync(
    path.join(DATA_ROOT, "schemas", "fabric_iq.json"),
    "utf-8"
  );

  return {
    spannerSql,
    databricksYaml,
    fabricJson,
  };
}

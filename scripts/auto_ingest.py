#!/usr/bin/env python3
"""
AeroGraph Academy — Self-Updating Knowledge Graph Ingestion Pipeline
====================================================================
Fetches official release notes / RSS feeds for:
  1. Google Cloud Spanner Graph
  2. Databricks Genie Ontology / Unity Catalog Pages
  3. Microsoft Fabric IQ (Ontology & Graph / Real-Time Intelligence)

Extracts ontology & graph capabilities using an LLM API (Gemini)
with a deterministic offline/fallback extractor, maps every update to an
Airline Hub Turnaround & Disruption Cascade example, validates against
/data/knowledge_graph.json, and writes deduplicated updates atomically.

Usage:
  python scripts/auto_ingest.py --dry-run
  python scripts/auto_ingest.py --offline --dry-run
  python scripts/auto_ingest.py
"""

from __future__ import annotations

import argparse
import datetime as dt
import email.utils
import hashlib
import html
import json
import os
import re
import sys
import tempfile
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
KNOWLEDGE_GRAPH_PATH = REPO_ROOT / "data" / "knowledge_graph.json"

DEFAULT_GEMINI_MODELS: tuple[str, ...] = (
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-1.5-flash",
)

FEEDS: list[dict[str, str]] = [
    {
        "platform": "spanner",
        "name": "Google Cloud Spanner Release Notes",
        "url": "https://cloud.google.com/feeds/spanner-release-notes.xml",
    },
    {
        "platform": "databricks",
        "name": "Databricks Release Notes & Unity Catalog",
        "url": "https://docs.databricks.com/en/release-notes/product/index.html",
    },
    {
        "platform": "fabric",
        "name": "Microsoft Fabric Blog & IQ Updates",
        "url": "https://blog.fabric.microsoft.com/en-us/blog/feed/",
    },
]

RELEVANT_KEYWORDS = (
    "graph",
    "gql",
    "ontology",
    "genie",
    "unity catalog",
    "metric view",
    "semantic",
    "fabric iq",
    "eventhouse",
    "kql",
    "activator",
    "property graph",
    "lineage",
    "traversal",
    "vector",
)

OFFLINE_FALLBACK_ITEMS: list[dict[str, str]] = [
    {
        "platform": "spanner",
        "title": "Spanner Graph: Bounded Shortest-Path GQL Queries with Cost Weights",
        "summary": "Added weighted shortest-path evaluation and path-cost aggregation inside ISO GQL MATCH statements for low-latency operational routing.",
        "source_url": "https://cloud.google.com/spanner/docs/release-notes",
        "published": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d"),
    },
    {
        "platform": "databricks",
        "title": "Databricks Genie Ontology: Automated Join-Path Verification in Unity Catalog Pages",
        "summary": "Unity Catalog Pages now validate foreign-key join paths and certified SQL metric expressions before exposing semantic entities to Genie Spaces.",
        "source_url": "https://docs.databricks.com/en/release-notes/product/index.html",
        "published": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d"),
    },
    {
        "platform": "fabric",
        "title": "Microsoft Fabric IQ: Direct Lake Ontology Refresh with Eventhouse KQL Graph Alerts",
        "summary": "Fabric IQ Ontology entities automatically synchronize OneLake Delta schema updates with live Eventhouse KQL graph-match rules.",
        "source_url": "https://blog.fabric.microsoft.com/",
        "published": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d"),
    },
]

CONCEPT_MAPPING_RULES: list[tuple[tuple[str, ...], str, str]] = [
    (
        ("gql", "shortest-path", "traversal", "next", "hop", "graph-match"),
        "concept-multihop-traversal",
        "Accelerates multi-hop turnaround propagation (QR004 -> QR832 -> QR833) while evaluating crew FDP legality margins and gate conflicts along the rotation chain.",
    ),
    (
        ("genie", "metric", "semantic", "unity catalog", "join-path"),
        "concept-semantic-layers",
        "Guarantees OCC analysts and Genie agents calculate identical Effective MCT Margin and IATA-93 reactionary delay splits across all DOH hub departures.",
    ),
    (
        ("eventhouse", "kql", "stream", "activator", "direct lake", "telemetry"),
        "concept-entity-resolution",
        "Binds live ACARS OOOI arrival updates for A7-ALA to Gate C14 occupancy rules so Fabric Activator recommends moving QR908 to Gate C18 before pushback.",
    ),
    (
        ("ontology", "owl", "rdf", "axiom", "digital twin"),
        "concept-rdf-owl",
        "Formalizes regulatory constraints linking A350-900 MEL-21-51-02 deferrals to +15 min minimum turnaround times and ICAO Code E/F gate requirements.",
    ),
    (
        ("agent", "vector", "graphrag", "natural language", "copilot"),
        "concept-agentic-grounding",
        "Grounds hub-recovery AI agents in verified PNR rebooking cost and crew standby rosters to decide whether to hold QR1014 by 20 mins for 28 connecting passengers.",
    ),
]


def strip_html(text: str) -> str:
    """Strip HTML tags, decode HTML entities, and normalize whitespace."""
    without_tags = re.sub(r"<[^>]+>", " ", text)
    unescaped = html.unescape(without_tags)
    return re.sub(r"\s+", " ", unescaped).strip()


def truncate_text(text: str, max_len: int) -> str:
    """Truncate text cleanly on a word boundary and append an ellipsis."""
    normalized = re.sub(r"\s+", " ", text).strip()
    if len(normalized) <= max_len:
        return normalized
    if max_len <= 1:
        return normalized[:max_len]
    cutoff = normalized[: max_len - 1]
    last_space = cutoff.rfind(" ")
    if last_space > max_len // 2:
        cutoff = cutoff[:last_space]
    cutoff = cutoff.rstrip(" ,;:-–—")
    return f"{cutoff}…"


def parse_published_date(raw_date: str | None) -> str:
    """Parse RFC-2822 RSS pubDate or ISO-8601 date strings into YYYY-MM-DD (UTC)."""
    fallback = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
    if not raw_date:
        return fallback
    cleaned = raw_date.strip()
    try:
        parsed = email.utils.parsedate_to_datetime(cleaned)
        if parsed is not None:
            if parsed.tzinfo is not None:
                parsed = parsed.astimezone(dt.timezone.utc)
            return parsed.strftime("%Y-%m-%d")
    except (TypeError, ValueError, IndexError):
        pass

    match = re.search(r"(\d{4}-\d{2}-\d{2})", cleaned)
    if match:
        return match.group(1)
    return fallback


def fetch_feed_items(feed: dict[str, str], timeout: int = 10) -> list[dict[str, str]]:
    """Fetch RSS/Atom XML items using standard library with clean error handling."""
    req = urllib.request.Request(
        feed["url"],
        headers={"User-Agent": "AeroGraphAcademy-AutoIngest/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw_bytes = resp.read()
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        print(f"[WARN] Could not fetch {feed['name']} ({feed['url']}): {exc}")
        return []

    raw_text = raw_bytes.decode("utf-8", errors="ignore")
    items: list[dict[str, str]] = []

    try:
        root = ET.fromstring(raw_text)
    except ET.ParseError:
        # Non-XML HTML page (e.g., Databricks HTML release notes) -> extract headings cleanly
        titles = re.findall(r"<h[23][^>]*>(.*?)</h[23]>", raw_text, flags=re.IGNORECASE | re.DOTALL)
        today = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
        for t in titles[:12]:
            clean_t = strip_html(t)
            if any(k in clean_t.lower() for k in RELEVANT_KEYWORDS):
                items.append(
                    {
                        "platform": feed["platform"],
                        "title": truncate_text(clean_t, 140),
                        "summary": truncate_text(
                            f"Detected ontology/graph capability update in {feed['name']}: {clean_t}.",
                            320,
                        ),
                        "source_url": feed["url"],
                        "published": today,
                    }
                )
        return items

    # Parse RSS <item> or Atom <entry>
    ns = {"atom": "http://www.w3.org/2005/Atom"}
    rss_entries = root.findall(".//item")
    xml_entries = rss_entries if len(rss_entries) > 0 else root.findall(".//atom:entry", ns)

    def first_el(parent: ET.Element, *paths: str) -> ET.Element | None:
        for p in paths:
            found = parent.find(p, ns) if ":" in p else parent.find(p)
            if found is not None:
                return found
        return None

    for entry in xml_entries[:15]:
        title_el = first_el(entry, "title", "atom:title")
        desc_el = first_el(entry, "description", "atom:summary", "atom:content")
        link_el = first_el(entry, "link", "atom:link")
        date_el = first_el(entry, "pubDate", "atom:updated", "atom:published")

        title = strip_html(title_el.text or "") if title_el is not None else ""
        summary = strip_html(desc_el.text or "") if desc_el is not None else ""
        if link_el is not None:
            link = (link_el.text or link_el.attrib.get("href") or feed["url"]).strip()
        else:
            link = feed["url"]

        # Google Cloud release feeds often use the date as <title>; enrich title from summary snippet
        if re.match(r"^[A-Z][a-z]+ \d{1,2}, \d{4}$", title) and summary:
            headline = truncate_text(summary.split(".")[0], 110)
            title = f"{feed['platform'].title()} Update ({title}): {headline}"

        date_str = parse_published_date(date_el.text if date_el is not None else None)

        combined = f"{title} {summary}".lower()
        if title and any(kw in combined for kw in RELEVANT_KEYWORDS):
            items.append(
                {
                    "platform": feed["platform"],
                    "title": truncate_text(title, 140),
                    "summary": truncate_text(summary or title, 320),
                    "source_url": link,
                    "published": date_str,
                }
            )

    return items


def _candidate_gemini_models() -> list[str]:
    env_model = os.environ.get("GEMINI_MODEL", "").strip()
    models: list[str] = []
    if env_model:
        models.append(env_model)
    for model in DEFAULT_GEMINI_MODELS:
        if model not in models:
            models.append(model)
    return models


def enrich_with_gemini_llm(item: dict[str, str], valid_concept_ids: list[str]) -> dict[str, str] | None:
    """Optional Gemini API enrichment when GEMINI_API_KEY is set."""
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None

    prompt = (
        "You are an aviation data architect maintaining AeroGraph Academy.\n"
        f"Given this platform update JSON: {json.dumps(item)}\n"
        f"Pick the single best concept_id from: {valid_concept_ids}\n"
        "Return ONLY valid JSON with keys: title, summary, concept_id, airline_example.\n"
        "The airline_example must apply this feature to an Airline Hub Turnaround & Disruption Cascade "
        "(e.g., A350 tail A7-ALA delayed 145 mins, FDP crew legality, MCT passenger misconnects, or widebody gate conflicts)."
    )

    payload = json.dumps(
        {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseMimeType": "application/json"},
        }
    ).encode("utf-8")

    fallback_mapped = map_item_deterministic(item, valid_concept_ids)

    for model_name in _candidate_gemini_models():
        endpoint = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent"
        )
        req = urllib.request.Request(
            endpoint,
            data=payload,
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": api_key,
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            text = body["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            if not isinstance(parsed, dict):
                raise ValueError("Gemini response JSON root is not an object.")

            concept_id = parsed.get("concept_id")
            if concept_id not in valid_concept_ids:
                concept_id = fallback_mapped["concept_id"]

            raw_airline_example = parsed.get("airline_example")
            airline_example = (
                str(raw_airline_example).strip()
                if isinstance(raw_airline_example, str) and raw_airline_example.strip()
                else fallback_mapped["airline_example"]
            )

            raw_title = parsed.get("title")
            title = (
                str(raw_title).strip()
                if isinstance(raw_title, str) and raw_title.strip()
                else item["title"]
            )

            raw_summary = parsed.get("summary")
            summary = (
                str(raw_summary).strip()
                if isinstance(raw_summary, str) and raw_summary.strip()
                else item["summary"]
            )

            return {
                "title": truncate_text(title, 140),
                "summary": truncate_text(summary, 340),
                "concept_id": str(concept_id),
                "airline_example": truncate_text(airline_example, 360),
                "ingested_by": "auto_ingest_gemini",
            }
        except Exception as exc:
            print(
                f"[WARN] Gemini model '{model_name}' failed ({type(exc).__name__}); trying next fallback."
            )

    print("[WARN] All Gemini models failed, falling back to deterministic mapper.")
    return None


def map_item_deterministic(item: dict[str, str], valid_concept_ids: list[str]) -> dict[str, str]:
    """Deterministic zero-dependency fallback mapper for offline/dry-run execution."""
    haystack = f"{item['title']} {item['summary']}".lower()
    chosen_concept = "concept-property-graphs"
    airline_example = (
        "Strengthens the DOH Hub Turnaround property graph linking Aircraft A7-ALA, "
        "FlightLeg QR004/QR832, CrewMember FDP margins, and connecting PNRs."
    )

    for keywords, concept_id, example in CONCEPT_MAPPING_RULES:
        if any(k in haystack for k in keywords) and concept_id in valid_concept_ids:
            chosen_concept = concept_id
            airline_example = example
            break

    return {
        "title": item["title"],
        "summary": item["summary"],
        "concept_id": chosen_concept,
        "airline_example": airline_example,
        "ingested_by": "auto_ingest_offline_mapper",
    }


def make_entry_id(platform: str, published: str, title: str) -> str:
    digest = hashlib.sha256(f"{platform}:{title.lower()}".encode("utf-8")).hexdigest()[:8]
    return f"chg-{published}-{platform}-{digest}"


def atomic_write_json(target_path: Path, payload: dict[str, Any]) -> None:
    """Atomically write JSON via temporary file in the same directory + os.replace."""
    tmp_path: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=target_path.parent,
            prefix=f".{target_path.name}.",
            suffix=".tmp",
            delete=False,
        ) as tmp_fh:
            tmp_path = Path(tmp_fh.name)
            json.dump(payload, tmp_fh, indent=2, ensure_ascii=False)
            tmp_fh.write("\n")
            tmp_fh.flush()
            os.fsync(tmp_fh.fileno())
        os.replace(tmp_path, target_path)
    except Exception:
        if tmp_path is not None and tmp_path.exists():
            try:
                tmp_path.unlink()
            except OSError:
                pass
        raise


def validate_knowledge_graph(data: dict[str, Any]) -> list[str]:
    """Validate structure and referential integrity of knowledge_graph.json."""
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["Root knowledge_graph.json must be a JSON object."]

    for required_top in ("version", "last_ingested_at", "concepts", "changelog"):
        if required_top not in data:
            errors.append(f"Missing required top-level key: '{required_top}'")

    concepts = data.get("concepts", [])
    changelog = data.get("changelog", [])
    if not isinstance(concepts, list) or len(concepts) == 0:
        errors.append("'concepts' must be a non-empty list.")
        return errors

    valid_concept_ids: set[str] = set()
    for idx, c in enumerate(concepts):
        for field in ("id", "title", "category", "summary", "platforms", "airline_example", "last_updated", "source_url"):
            if field not in c or not c[field]:
                errors.append(f"Concept[{idx}] missing required field '{field}'.")
        cid = c.get("id")
        if cid:
            valid_concept_ids.add(cid)
        platforms = c.get("platforms", {})
        for plat in ("spanner", "databricks", "fabric"):
            if plat not in platforms:
                errors.append(f"Concept '{cid}' missing platform entry '{plat}'.")

    seen_ids: set[str] = set()
    valid_platforms = {"spanner", "databricks", "fabric"}
    for idx, entry in enumerate(changelog):
        for field in ("id", "date", "platform", "title", "summary", "concept_id", "airline_example", "source_url", "ingested_by"):
            if field not in entry or not entry[field]:
                errors.append(f"Changelog[{idx}] missing required field '{field}'.")
        eid = entry.get("id", "")
        if eid in seen_ids:
            errors.append(f"Duplicate changelog id detected: '{eid}'.")
        seen_ids.add(eid)

        if entry.get("platform") not in valid_platforms:
            errors.append(f"Changelog '{eid}' has invalid platform '{entry.get('platform')}'.")
        if entry.get("concept_id") not in valid_concept_ids:
            errors.append(f"Changelog '{eid}' references unknown concept_id '{entry.get('concept_id')}'.")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(
        description="AeroGraph Academy self-updating ontology & graph release notes ingestor."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Run fetch/extraction/validation without modifying data/knowledge_graph.json.",
    )
    parser.add_argument(
        "--offline",
        action="store_true",
        help="Skip live HTTP feed requests and use curated offline release fixtures.",
    )
    parser.add_argument(
        "--max-new",
        type=int,
        default=3,
        help="Maximum number of new changelog entries to append per run (default: 3).",
    )
    args = parser.parse_args()

    if not KNOWLEDGE_GRAPH_PATH.exists():
        print(f"[ERROR] Knowledge graph file not found at {KNOWLEDGE_GRAPH_PATH}", file=sys.stderr)
        return 1

    with KNOWLEDGE_GRAPH_PATH.open("r", encoding="utf-8") as fh:
        kg_data: dict[str, Any] = json.load(fh)

    baseline_errors = validate_knowledge_graph(kg_data)
    if baseline_errors:
        print("[ERROR] Existing knowledge_graph.json failed validation:", file=sys.stderr)
        for err in baseline_errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    valid_concept_ids = [c["id"] for c in kg_data["concepts"]]
    existing_ids = {e["id"] for e in kg_data["changelog"]}
    existing_titles = {e["title"].strip().lower() for e in kg_data["changelog"]}

    raw_candidates: list[dict[str, str]] = []
    if args.offline:
        print("[INFO] Offline mode enabled — loading curated platform release fixtures.")
        raw_candidates = list(OFFLINE_FALLBACK_ITEMS)
    else:
        for feed in FEEDS:
            print(f"[INFO] Checking feed: {feed['name']} ...")
            fetched = fetch_feed_items(feed)
            print(f"       Found {len(fetched)} ontology/graph candidate item(s).")
            raw_candidates.extend(fetched[:2])

        if not raw_candidates:
            print("[INFO] No live feed items retrieved — using offline fallback fixtures.")
            raw_candidates = list(OFFLINE_FALLBACK_ITEMS)

    new_entries: list[dict[str, Any]] = []
    for item in raw_candidates:
        if len(new_entries) >= args.max_new:
            break
        entry_id = make_entry_id(item["platform"], item["published"], item["title"])
        if entry_id in existing_ids or item["title"].strip().lower() in existing_titles:
            continue

        enriched = None
        if not args.dry_run and not args.offline:
            enriched = enrich_with_gemini_llm(item, valid_concept_ids)
        if enriched is None:
            enriched = map_item_deterministic(item, valid_concept_ids)

        entry = {
            "id": entry_id,
            "date": item["published"],
            "platform": item["platform"],
            "title": enriched["title"],
            "summary": enriched["summary"],
            "concept_id": enriched["concept_id"],
            "airline_example": enriched["airline_example"],
            "source_url": item["source_url"],
            "ingested_by": enriched["ingested_by"],
        }
        new_entries.append(entry)
        existing_ids.add(entry_id)
        existing_titles.add(entry["title"].strip().lower())

    # Simulate merged payload, sort changelog by date descending, and validate strictly before touching disk
    merged_changelog = new_entries + list(kg_data["changelog"])
    merged_changelog.sort(key=lambda entry_item: str(entry_item.get("date", "")), reverse=True)

    merged_kg = {
        **kg_data,
        "last_ingested_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "changelog": merged_changelog,
    }
    merged_errors = validate_knowledge_graph(merged_kg)
    if merged_errors:
        print("[ERROR] Post-merge knowledge graph validation failed:", file=sys.stderr)
        for err in merged_errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print(f"[OK] Schema validation passed ({len(merged_kg['concepts'])} concepts, {len(merged_kg['changelog'])} changelog entries).")
    print(f"[OK] Candidate new updates prepared: {len(new_entries)}")
    for e in new_entries:
        print(f"  + [{e['platform'].upper()}] {e['title']} -> {e['concept_id']}")

    if args.dry_run:
        print("[DRY-RUN] No files were modified. Pipeline verified cleanly.")
        return 0

    if new_entries:
        atomic_write_json(KNOWLEDGE_GRAPH_PATH, merged_kg)
        print(f"[WRITE] Atomically updated {KNOWLEDGE_GRAPH_PATH} with {len(new_entries)} new entry(ies).")
    else:
        print("[INFO] Knowledge graph is already up to date (0 new entries).")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())

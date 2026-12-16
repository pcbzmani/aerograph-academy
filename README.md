# AeroGraph Academy

**Live Demo:** [https://aerograph-academy.netlify.app/](https://aerograph-academy.netlify.app/)

**AeroGraph Academy** is a 100% static, Git-backed interactive engineering guide and live simulator comparing **Google Cloud Spanner Graph**, **Databricks Genie Ontology (Unity Catalog Pages)**, and **Microsoft Fabric IQ (Ontology & Graph)** using a realistic **Airline Hub Turnaround & Disruption Cascade** domain scenario (A350-900 tail `A7-ALA` delayed 145 minutes at DOH Hub due to convective weather + deferred `MEL-21-51-02`).

## Key Capabilities
- **Interactive Ontology & Graph Explorer:** React Flow visual canvas supporting both the live **Airline Disruption Cascade Graph** (`Aircraft`, `FlightLeg`, `CrewMember`, `AirportGate`, `PassengerConnection`) and the **Master Ontology Knowledge Graph** with platform filtering (`Spanner`, `Databricks`, `Fabric`) and a live Entity/Schema Inspector.
- **Visual Tech-Space Walkthroughs:** Interactive workspace mockups for Spanner Studio, Databricks Unity Catalog Pages & Genie, and Microsoft Fabric IQ alongside everyday analogies and an interactive Architect's Challenge quiz.
- **Side-by-Side Platform Sandbox:** Execute simulated **Spanner ISO GQL** (`MATCH ... NEXT`), **Databricks Genie NL-to-SQL** (Unity Catalog certified metrics), and **Microsoft Fabric IQ KQL Graph / Activator** queries against the live disruption state—including interactive controls for inbound delay, MEL turnaround penalties, and tactical outbound flight holds.
- **Git-Backed Auto-Learning Pipeline:** Nightly GitHub Actions workflow (`.github/workflows/nightly_learn.yml`) + zero-dependency Python stdlib script (`scripts/auto_ingest.py`) fetches official platform updates, maps them to aviation engineering patterns, atomically updates `data/knowledge_graph.json`, and commits to `main` to trigger a Netlify static rebuild.

## Local Development & Verification
```bash
# Install frontend dependencies
npm install

# Run local dev server
npm run dev

# Type-check & lint
npm run typecheck
npm run lint

# Build static export for Netlify (outputs to ./out)
npm run build

# Dry-run the auto-learning knowledge ingestion pipeline
python scripts/auto_ingest.py --offline --dry-run
```

## Author
Built by [Manikandan Muthiah](https://manikandanmuthiah.com/).

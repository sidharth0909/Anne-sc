# ANNE-sc architecture

`build.py` reads the frozen PSV and CSV inputs and the reviewed publication ledger in [`data/sources/`](../data/sources/). It normalizes records into a relational schema, checks references and marker invariants, and writes SQLite, PostgreSQL SQL, and CSV files to [`data/exports/`](../data/exports/). Rebuild from the inputs after edits so the export formats stay aligned.

| Layer | Responsibility |
| --- | --- |
| Sources | Store reference labels, ontology terms, reported marker panels, citation metadata, and review notes. |
| Evidence | Join each marker to its population, study, assay, and source locator. Keep identity, subtype, state, and caution roles distinct. |
| Queries | Expose marker rankings, source-linked evidence, bibliographies, and views that exclude known project studies. |
| Exports | Generate SQLite for local queries, PostgreSQL SQL for import, and CSV for inspection and analysis. |

[`scripts/browse.py`](../scripts/browse.py) reads atlas tables from the same SQLite connection used to produce the data exports. It combines those rows with the template, CSS, and JavaScript from [`web/src/`](../web/src/) and generates standalone HTML entry points in `web/dist/`. Browser filters and marker annotation operate on the embedded rows and retain links to the original studies. Rebuild after changing the template or atlas sources.

The browser parses marker tables and ranks atlas evidence without a server. For RDS inputs, [`local/server.py`](../local/server.py) serves the built pages on loopback and passes each request to an isolated temporary directory. The R worker extracts features, computes marker contrasts, and runs Seurat transfer when selected. The Python adapters run SVM or CellTypist locally when their dependencies are present. The browser combines the returned calls and produces the cluster and cell reports. RDS export verifies the query hash and writes annotation fields into a copy.

Ask ANNE retrieves marker, publication, and workflow evidence from the SQLite export and the curated interface notes in `data/sources/knowledge14.json`. TF-IDF and the optional local MiniLM encoder rank records. A Qwen GGUF model runs through llama.cpp on CPU. The server builds citation links from the retrieved records. The advisor applies deterministic workflow eligibility rules in the browser and calls the local model for an evidence priority or a second opinion on eligible methods.

The local server shares one inference model between chat and advisor. Model assets live in an ignored cache or an external directory selected by `ANNE_MODEL_DIR`. Chat history is session memory by default. Users can opt into browser storage.

Visualization runs in the browser. The page accepts supplied cell coordinates or uses the loopback R worker to read or compute a Seurat reduction. Marker-only inputs support schematic profiles and a separate cluster similarity UMAP using the vendored `umap-js` bundle. Canvas renders the selected view and generates PNG downloads. CSV exports preserve the underlying coordinate or marker data for each view.

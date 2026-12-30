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

Chat and the advisor will use separately installed model weights. Browser visualization will export plots and coordinates from the analysis results.

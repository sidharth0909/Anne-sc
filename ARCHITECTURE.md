# ANNE-sc architecture

`build.py` reads the frozen PSV and CSV inputs and the reviewed publication ledger in `research.json`. It normalizes records into a relational schema, checks references and marker invariants, and writes `anne_v14.sqlite`, `postgres.sql`, and CSV exports. Rebuild from the inputs after edits so the export formats stay aligned.

| Layer | Responsibility |
| --- | --- |
| Sources | Store reference labels, ontology terms, reported marker panels, citation metadata, and review notes. |
| Evidence | Join each marker to its population, study, assay, and source locator. Keep identity, subtype, state, and caution roles distinct. |
| Queries | Expose marker rankings, source-linked evidence, bibliographies, and views that exclude known project studies. |
| Exports | Generate SQLite for local queries, PostgreSQL SQL for import, and CSV for inspection and analysis. |

The web atlas will render its offline pages from the same curated database. Local annotation will pass inputs to the R worker and Python classifiers, while chat and the advisor will use separately installed model weights. Browser visualization will export plots and coordinates from the analysis results. Each layer will be introduced in its own verified release phase.

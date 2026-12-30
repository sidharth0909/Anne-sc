# Local annotation workflow

Run `python build.py` from the repository root. Open `web/dist/Annotate.html` in a browser for marker CSV and TSV analysis. To work with a trusted Seurat RDS, run `python local/server.py` and open `http://127.0.0.1:8770/Annotate.html`. The server listens on loopback. Keep the terminal open during a run and press Ctrl+C to stop it. Use `--no-browser` to start without opening a tab.

## Install the RDS dependencies

1. Install R with `Seurat`, `SeuratObject`, `Matrix`, and `jsonlite`. The server locates `Rscript` through `ANNE_RSCRIPT`, `PATH`, or the standard Windows R installation folder. Set `R_LIBS_USER` if your packages are installed in a custom library.
2. For the linear SVM, install NumPy, SciPy, and scikit-learn in the Python environment running the server. For CellTypist, also install AnnData and CellTypist. The Annotate page shows unavailable methods and their requirements.
3. For CellTypist, obtain the trusted `Adult_Human_Skin.pkl` artifact from the [CellTypist registry](https://celltypist.org/models) and place it in `~/.celltypist/data/models/`. The local adapter verifies the file against SHA-256 `65bbd15b3776f95412257c6ccdec540d5ce1574e0955ed3a349a166205860879` before loading it. Obtain the matching model version if the hash differs.

## Try the synthetic examples

- In **FindAllMarkers**, choose **Try sample data**, paste a table, or load [`demo-markers.csv`](../examples/demo-markers.csv). Use `cluster` and `gene` columns. With adjusted p-values and fold changes present, the browser keeps positive values with adjusted p ≤ 0.05. For enrichment, supply a complete positive marker list and the tested background, including nonsignificant genes.
- In **Seurat RDS**, choose **Load synthetic query + reference**, confirm file trust, choose **All**, and run. Each object has 240 simulated cells across three groups. Use the defaults `seurat_clusters` and `cell_type`, or select the corresponding fields for your objects. Provide named, raw integer counts in the `RNA` assay. Reference-based methods need a separate labeled reference with compatible genes and label depth.

## Interpret the results

| Method | Evidence used |
| --- | --- |
| ANNE-sc | Positive markers matched to the curated adult human skin atlas |
| Enrichment | Hypergeometric overlap with the same atlas and a tested gene background |
| Seurat transfer | Label transfer from the supplied reference |
| Linear SVM | Class-balanced baseline trained on shared reference genes |
| CellTypist | Predictions from the local adult human skin model |

Methods sharing the atlas or a reference count as one evidence source. Consensus requires agreement from two sources and no conflicting resolved call. A single source can supply a candidate label. These exploratory results need review on independent donors and should be interpreted in light of assay and reference coverage. See [the marker scoring and review methods](METHODS.md) for details.

Download the cluster CSV and JSON run report to retain settings, method evidence, and results. RDS runs also offer a cell CSV and an annotated copy with `ANNE_candidate`, `ANNE_consensus`, and `ANNE_status` metadata. The original object remains intact. Only open RDS files you trust. Deserialization runs under your local account. The service accepts one run at a time and holds uploads in a temporary directory for the request.

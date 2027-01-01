# Cell and marker maps

Run `python build.py` and open `web/dist/Visualize.html`. Choose **Load data** to import a CSV or TSV, or use the built-in synthetic demos. Select **Visualize marker profiles** after a run in Annotate to carry its marker evidence and annotation overlays into the map. Return to Annotate to see the original run in the same tab.

| Input | Available views |
| --- | --- |
| [Synthetic marker profiles](../examples/demo-profiles.csv) or a FindAllMarkers table | Marker clouds, cluster islands, and cluster similarity UMAP when the profiles overlap |
| [Synthetic cell coordinates](../examples/demo-cells.csv) or a coordinate table | Cell UMAP and density contours. Pair the table with marker rows for marker views. |
| [Synthetic Seurat query](../examples/synthetic-query.rds) or a trusted RDS | Read a saved UMAP or compute a local RNA UMAP. Enable the marker option to calculate profiles as well. |

For a coordinate table, provide `barcode`, `cluster`, `UMAP_1`, and `UMAP_2`. Use unique cell identifiers and match cluster IDs to the marker table. The [R export helper](../examples/export-coordinates.R) writes an existing reduction in original cell order.

For RDS inputs, start `python local/server.py` and open `http://127.0.0.1:8770/Visualize.html`. **Saved only** uses the named reduction, `umap`, or a single matching UMAP. **Saved or compute from counts** computes a map when there is no saved reduction. **Compute new from counts** uses normalized RNA, PCA, and Seurat UMAP. The original RDS remains intact.

## Interpret and export

- Cell views preserve original or computed coordinates. Contour density is relative to each color group. Inspect a point or use the cluster selector to see evidence for a group.
- Marker clouds display positive genes ranked within each cluster. Cluster islands connect profiles with at least two shared genes and 20% Jaccard overlap in the displayed top markers. Treat their positions as schematic. The cluster similarity UMAP uses cosine distances between positive marker profiles. A point represents a cluster, and disconnected groups have no meaningful relative distance.
- **PNG** exports the current view and legend. **Coordinates** exports source, observation unit, cluster IDs, and available overlays. Marker clouds and cluster islands export the corresponding marker evidence or profile links as CSV.

The offline builder includes the unmodified [umap-js 1.4.0](https://www.npmjs.com/package/umap-js/v/1.4.0) bundle under [`web/vendor/umap-js/`](../web/vendor/umap-js/) with its [license](../web/vendor/umap-js/LICENSE). Its SHA-256 is `9d226db25cc57eae1e1843765eac64c90f6bccfdeb2c2be2520b2e310abc3ded`.

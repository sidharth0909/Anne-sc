# Seurat starter. 'query' must be a clustered, normalized RNA object.
# For split Seurat v5 RNA layers, join the relevant layers before DE.
# Skip this section if a FindAllMarkers table is already available.
library(Seurat)
stopifnot("RNA" %in% Assays(query), length(unique(Idents(query))) > 1)
markers <- FindAllMarkers(query, assay = "RNA", only.pos = TRUE,
                          test.use = "wilcox", logfc.threshold = 0)
stopifnot(all(c("cluster", "gene") %in% colnames(markers)))
write.csv(markers, "markers.csv", row.names = FALSE)
# Load markers.csv in Annotate.html. Compare all positive hits with Top 20.

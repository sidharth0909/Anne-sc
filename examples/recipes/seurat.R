# R template for matched, normalized Seurat RNA objects.
# The labeled reference needs variable features, PCA with >= 30 PCs
# and cell_type metadata. Use a common gene ID system.
library(Seurat)
stopifnot("cell_type" %in% colnames(reference[[]]),
          !anyNA(reference$cell_type))
DefaultAssay(reference) <- "RNA"
DefaultAssay(query) <- "RNA"
anchors <- FindTransferAnchors(reference = reference, query = query,
  normalization.method = "LogNormalize", reference.reduction = "pca",
  dims = 1:30)
pred <- TransferData(anchorset = anchors, refdata = reference$cell_type,
                     dims = 1:30)
table(pred$predicted.id)
summary(pred$prediction.score.max)
# Check held-out donors before adopting a score cutoff.

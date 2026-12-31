# Two SingleCellExperiment objects with gene symbols in rownames,
# logcounts assays and a reference cell_type column.
library(SingleR)
stopifnot(!is.null(reference$cell_type), !anyNA(reference$cell_type))
shared <- intersect(rownames(query), rownames(reference))
stopifnot(length(shared) > 0)
# Inspect retained lineage and subtype markers before proceeding.
pred <- SingleR(test = query[shared, ], ref = reference[shared, ],
                labels = reference$cell_type, de.method = "wilcox")
table(pred$pruned.labels, useNA = "always")
summary(pred$delta.next)

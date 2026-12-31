# Reference and query are SingleCellExperiment objects with logcounts,
# common, unique feature_symbol values and reference cell_type metadata.
library(scmap)
library(SummarizedExperiment)
library(S4Vectors)
stopifnot(!is.null(reference$cell_type))
ref <- selectFeatures(reference, suppress_plot = TRUE)
ref <- indexCluster(ref, cluster_col = "cell_type")
out <- scmapCluster(projection = query,
                    index_list = list(matched = metadata(ref)$scmap_cluster_index))
table(out$combined_labs, useNA = "always")

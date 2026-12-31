# Bioconductor spacexr interface. spatial_spe is a SpatialExperiment
# with counts and coordinates. reference_se contains single-cell counts.
library(spacexr)
library(SummarizedExperiment)
stopifnot(is.factor(reference_se$cell_type), !anyNA(reference_se$cell_type))
x <- createRctd(spatial_spe, reference_se)
fit <- runRctd(x, rctd_mode = "full", max_cores = 1)
weights <- assay(fit, "weights")
print(dim(weights))
# Review mixtures alongside histology and retained spots.

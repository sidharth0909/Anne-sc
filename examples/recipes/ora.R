# One cluster at a time. Supply all positive DE genes, the genes eligible
# for testing in this contrast, and a named list of positive marker sets.
# This is an independent base R calculation, not a clusterProfiler call.
panel_enrichment <- function(positive, tested, sets) {
  clean <- function(x) unique(trimws(as.character(x[!is.na(x)])))
  bg <- setdiff(clean(tested), "")
  hits <- setdiff(clean(positive), "")
  stopifnot(length(bg) > length(hits), length(hits) > 0,
            all(hits %in% bg), length(sets) > 0, is.list(sets),
            length(names(sets)) == length(sets), !anyDuplicated(names(sets)))
  out <- do.call(rbind, lapply(names(sets), function(label) {
    g <- intersect(bg, clean(sets[[label]]))
    shared <- intersect(g, hits)
    p <- phyper(length(shared) - 1, length(g), length(bg) - length(g),
                length(hits), lower.tail = FALSE)
    data.frame(label, measured = length(g), overlap = length(shared),
               genes = paste(shared, collapse = " "), p = p)
  }))
  out$BH <- p.adjust(out$p, method = "BH")
  out[order(out$BH, -out$overlap), ]
}
# For human skin only, use a matching candidate set from markers.csv
# in the atlas release, not the query's FindAllMarkers file.
# panel <- read.csv("markers.csv")
# panel_enrichment(positive, tested, split(panel$symbol, panel$label))
# BH is per cluster. If testing across clusters, plan multiplicity accordingly.

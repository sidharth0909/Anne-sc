# Use the same cells and clustering as your FindAllMarkers export.
export_coordinates <- function(object, path, reduction="umap", field="seurat_clusters") {
  xy <- SeuratObject::Embeddings(object[[reduction]])
  ids <- colnames(object)
  stopifnot(ncol(xy)>=2L, !anyDuplicated(rownames(xy)), setequal(ids,rownames(xy)))
  xy <- xy[ids,1:2,drop=FALSE]
  groups <- if(field=="@idents") SeuratObject::Idents(object) else object[[]][[field]]
  stopifnot(length(groups)==length(ids),all(is.finite(xy)),!anyNA(groups))
  write.csv(data.frame(barcode=ids,cluster=as.character(groups),
                       UMAP_1=xy[,1],UMAP_2=xy[,2]),path,row.names=FALSE)
}
# export_coordinates(my_seurat_object, "UMAP_coordinates.csv")

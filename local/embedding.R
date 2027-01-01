# Optional cell geometry. Saved reductions are read from the original object.
saved_geometry <- function(x, name) {
  available <- Reductions(x)
  if (is.null(name) || !nzchar(name)) {
    options <- grep("umap", available, value=TRUE, ignore.case=TRUE)
    name <- if ("umap" %in% available) "umap" else if(length(options)==1) options[1] else ""
    if(!nzchar(name) && length(options)>1) stop("Choose one saved UMAP by name. Available reductions include ",paste(options,collapse=", "))
  }
  if(!nzchar(name))return(NULL)
  if(!name %in% available)stop("Missing reduction ",name,". Available reductions include ",paste(available,collapse=", "))
  coords <- Embeddings(x[[name]])
  if(ncol(coords)<2 || anyDuplicated(rownames(coords)) || !setequal(rownames(coords),colnames(x)))stop("The saved reduction must cover all query cells exactly once.")
  coords <- coords[colnames(x),1:2,drop=FALSE]
  if(any(!is.finite(coords)))stop("Nonfinite coordinates in the saved reduction.")
  list(source="saved",name=name,x=I(unname(coords[,1])),y=I(unname(coords[,2])))
}
new_geometry <- function(q) {
  if(ncol(q)<6L)stop("Use at least six cells to compute a new map.")
  set.seed(42)
  q <- FindVariableFeatures(q,selection.method="vst",nfeatures=min(2000L,nrow(q)),verbose=FALSE)
  features <- VariableFeatures(q)
  dims <- min(30L,length(features)-2L,ncol(q)-2L)
  if(dims<2L)stop("Too few variable genes for PCA.")
  q <- ScaleData(q,features=features,verbose=FALSE)
  q <- RunPCA(q,features=features,npcs=dims,seed.use=42,verbose=FALSE)
  k <- min(30L,ncol(q)-1L)
  q <- RunUMAP(q,reduction="pca",dims=seq_len(dims),n.neighbors=k,
               metric="cosine",min.dist=.3,umap.method="uwot",seed.use=42,verbose=FALSE)
  g <- saved_geometry(q,"umap")
  g$source <- "computed"
  g$name <- "anne.umap"
  g$settings <- list(seed=42,pcs=dims,neighbors=k,features=length(features),metric="cosine",
                     min_dist=.3,uwot=as.character(packageVersion("uwot")))
  g
}

# The local adapter starts R in a private, per-request directory.
suppressPackageStartupMessages(library(SeuratObject))
cfg <- jsonlite::read_json("config.json",simplifyVector=TRUE)
read_object <- function(file) {
  x <- readRDS(file)
  if(!inherits(x,"Seurat")) stop("Expected a Seurat RDS object")
  x
}
metadata <- function(x,key) {
  v <- if(key=="@idents") Idents(x) else {
    if(!key %in% colnames(x[[]])) stop("Missing metadata field ",key,". Available fields include ",paste(head(colnames(x[[]]),20),collapse=", "))
    x[[]][[key]]
  }
  if(length(v)!=ncol(x) || anyNA(v) || any(!nzchar(trimws(as.character(v))))) stop("Missing labels in ",key)
  trimws(as.character(v))
}
original <- read_object("query.rds")
clusters <- metadata(original,cfg$cluster)
geometry <- NULL
if(cfg$export) {
  map <- jsonlite::read_json("labels.json",simplifyVector=TRUE)
  if(!is.null(map$annotations)){
    map <- map$annotations
  }
  idx <- match(clusters,map$cluster)
  if(anyNA(idx) || anyDuplicated(map$cluster)) stop("Cluster assignments have changed")
  for(key in c("candidate","status","consensus")){
    field <- paste0("ANNE_",key)
    if(field %in% colnames(original[[]])) stop(field," already exists. Use the unmodified query.")
    original[[field]] <- as.character(map[[key]][idx])
  }
  saveRDS(original,"annotated.rds")
  quit(save="no",status=0)
}
if(!is.null(cfg$view)) {
  source(Sys.getenv("ANNE_EMBEDDING"))
  geometry <- tryCatch({
    g <- if(cfg$view != "new") saved_geometry(original,cfg$reduction) else NULL
    if(is.null(g) && cfg$view == "saved") stop("No saved UMAP found.")
    g
  },error=function(e)list(error=conditionMessage(e)))
  if(isTRUE(cfg$viewOnly) && !is.null(geometry)) {
    jsonlite::write_json(list(cells=I(colnames(original)),clusters=I(clusters),markers=list(),geometry=geometry,errors=list(),versions=list()),
      "results.json",auto_unbox=TRUE,digits=NA,na="null",null="null")
    quit(save="no",status=0)
  }
}
suppressPackageStartupMessages(library(Seurat))
prepare <- function(x) {
  if(!"RNA" %in% Assays(x)) stop("Provide a Seurat object with an RNA assay")
  layers <- Layers(x[["RNA"]],search="^counts($|[.])")
  if(!length(layers)) stop("Missing RNA counts layer")
  if(length(layers)>1) x <- JoinLayers(x,assay="RNA",layers="counts",new="counts")
  mat <- LayerData(x,assay="RNA",layer=if(length(layers)>1) "counts" else layers[1])
  if(!setequal(colnames(x),colnames(mat))) stop("RNA counts must cover all cells")
  mat <- as(mat[,colnames(x),drop=FALSE],"dgCMatrix")
  if(any(!is.finite(mat@x)) || any(mat@x<0) || any(mat@x!=round(mat@x)) || any(Matrix::colSums(mat)==0)) stop("Use raw integer RNA counts with nonempty cells")
  if(anyDuplicated(toupper(rownames(mat)))) stop("Use distinct gene symbols")
  CreateSeuratObject(mat)
}
write_matrix <- function(x,prefix){
  mat <- LayerData(x,assay="RNA",layer="counts")
  Matrix::writeMM(mat,paste0(prefix,".mtx"))
  writeLines(rownames(mat),paste0(prefix,".genes"))
}
errors <- list()
run_step <- function(keys,expr) {
  active <- intersect(keys,cfg$methods)
  if(length(active))tryCatch(force(expr),error=function(e) {
    for(k in active) errors[[k]] <<- conditionMessage(e)
  })
}
set.seed(42)
q <- prepare(original)
rm(original)
if(length(unique(clusters))>2000)stop("Over 2,000 groups. Select a cluster field instead of cell IDs.")
if(any(c("celltypist","svm") %in% cfg$methods)) write_matrix(q,"query")
q <- NormalizeData(q,verbose=FALSE)
Idents(q) <- factor(clusters,levels=unique(clusters))
if(!is.null(cfg$view) && is.null(geometry)) {
  geometry <- tryCatch(new_geometry(q),error=function(e)list(error=conditionMessage(e)))
}
markers <- list()
if(!isTRUE(cfg$viewOnly)) run_step(c("anne","ora"),{
  if(length(unique(clusters))<2)stop("Marker discovery requires at least two clusters")
  # Separate contrasts retain the exact background, including nonsignificant genes.
  for(k in unique(clusters)) {
    markers[[length(markers)+1L]] <- tryCatch({
      m <- FindMarkers(q,ident.1=k,assay="RNA",test.use="wilcox",min.pct=0,logfc.threshold=0,only.pos=FALSE,verbose=FALSE)
      m <- m[is.finite(m$p_val_adj)&is.finite(m$avg_log2FC),,drop=FALSE]
      pos <- m[m$avg_log2FC>0 & m$p_val_adj<=.05,,drop=FALSE]
      list(cluster=k,genes=I(rownames(pos)),fc=I(pos$avg_log2FC),delta=I(pos$pct.1-pos$pct.2),
           background=if("ora" %in% cfg$methods) I(rownames(m)) else NULL)
    },error=function(e)list(cluster=k,error=conditionMessage(e)))
  }
})
pred <- NULL
run_step(c("seurat","svm"),{
  obj <- read_object("reference.rds")
  labels <- metadata(obj,cfg$label)
  if(length(unique(labels))<2 || any(table(labels)<3)) stop("Reference needs two or more labels and at least three cells per label")
  ref <- prepare(obj)
  rm(obj)
  if(length(intersect(rownames(ref),rownames(q)))<50)stop("Fewer than 50 shared genes. Check identifiers and assay.")
  if("svm" %in% cfg$methods){
    write_matrix(ref,"reference")
    jsonlite::write_json(I(labels),"reference.json")
  }
  run_step("seurat",{
    ref <- NormalizeData(ref,verbose=FALSE)
    ref <- FindVariableFeatures(ref,verbose=FALSE)
    features <- intersect(VariableFeatures(ref),rownames(q))
    nd <- min(30L,ncol(ref)-2L,ncol(q)-2L,length(features)-2L)
    if(nd<3)stop("Too few cells or shared variable features for transfer")
    names(labels) <- colnames(ref)
    anchors <- FindTransferAnchors(reference=ref,query=q,normalization.method="LogNormalize",
       features=features,npcs=nd,dims=seq_len(nd),k.anchor=min(5L,nd),k.score=min(30L,nd),verbose=FALSE)
    n <- nrow(anchors@anchors)
    if(n<4)stop("Too few anchors for transfer")
    p <- TransferData(anchorset=anchors,refdata=labels,dims=seq_len(nd),k.weight=min(50L,n-1L,ncol(q)-1L),verbose=FALSE)
    if(!setequal(rownames(p),colnames(q)))stop("Transfer returned incomplete cell names")
    p <- p[colnames(q),,drop=FALSE]
    pred <- list(label=I(as.character(p$predicted.id)),score=I(p$prediction.score.max))
  })
})
jsonlite::write_json(list(cells=I(colnames(q)),clusters=I(clusters),markers=markers,seurat=pred,geometry=geometry,
    errors=errors,versions=list(R=R.version.string,Seurat=as.character(packageVersion("Seurat")),SeuratObject=as.character(packageVersion("SeuratObject")))),
    "results.json",auto_unbox=TRUE,digits=NA,na="null",null="null")

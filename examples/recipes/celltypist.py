# adata.X must be log1p expression normalized to 10,000 per cell,
# with human gene symbols. Do not re-normalize an already logged matrix.
# Obtain the matching model locally from the official CellTypist catalog.
import celltypist
from celltypist import models
model = models.Model.load(model="Adult_Human_Skin.pkl")
print(model.cell_types)
pred = celltypist.annotate(adata, model=model, majority_voting=False)
print(pred.predicted_labels["predicted_labels"].value_counts())

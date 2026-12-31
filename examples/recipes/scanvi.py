# joint is a harmonized AnnData with raw counts in layers["counts"].
# Use batch for technical batch and "Unknown" for unlabeled query cells.
import scvi
scvi.settings.seed = 0
scvi.model.SCANVI.setup_anndata(
    joint, layer="counts", batch_key="batch",
    labels_key="cell_type", unlabeled_category="Unknown")
model = scvi.model.SCANVI(joint)
model.train()
pred = model.predict()
print(pred[joint.obs["cell_type"].eq("Unknown").to_numpy()])

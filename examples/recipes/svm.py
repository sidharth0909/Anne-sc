# Use labeled reference and query AnnData with identically normalized
# features. Fit transformations on training donors only.
from sklearn.svm import LinearSVC
shared = reference.var_names.intersection(query.var_names)
assert len(shared) and reference.var_names.is_unique and query.var_names.is_unique
train = reference[:, shared]
labels = train.obs["cell_type"]
assert labels.notna().all() and labels.nunique() > 1
model = LinearSVC(class_weight="balanced", random_state=0)
model.fit(train.X, labels)
print(model.predict(query[:, shared].X))
# This baseline has no unknown class. Validate any rejection rule separately.

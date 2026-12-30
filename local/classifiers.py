"""Matrix adapters for local inference. No model downloads."""
import hashlib, json, os
from pathlib import Path

MODEL = Path.home()/'.celltypist/data/models/Adult_Human_Skin.pkl'
DIGEST = '65bbd15b3776f95412257c6ccdec540d5ce1574e0955ed3a349a166205860879'

def has_model():
    return MODEL.is_file() and hashlib.sha256(MODEL.read_bytes()).hexdigest()==DIGEST

def infer(folder, methods, out):
    import numpy as np
    from scipy.io import mmread
    def matrix(name):
        x = mmread(folder/(name+'.mtx')).T.tocsr().astype(float)
        names = (folder/(name+'.genes')).read_text(encoding='utf8').splitlines()
        x = x.multiply(10000 / np.asarray(x.sum(axis=1))).tocsr()
        np.log1p(x.data,out=x.data)
        return x,names
    x, genes = matrix('query')
    if 'svm' in methods and 'svm' not in out['errors']:
        try:
            import sklearn
            from sklearn.svm import LinearSVC
            y, names = matrix('reference')
            labels = json.loads((folder/'reference.json').read_text(encoding='utf8'))
            common,i,j = np.intersect1d(genes,names,return_indices=True)
            if len(common)<50: raise ValueError('Too few common genes for SVM')
            clf = LinearSVC(random_state=42,dual='auto',max_iter=10000,class_weight='balanced')
            clf.fit(y[:,j],labels)
            if clf.n_iter_>=clf.max_iter: raise ValueError('SVM did not converge')
            out['svm'] = {'label':clf.predict(x[:,i]).tolist(),'features':len(common)}
            out['versions']['sklearn'] = sklearn.__version__
        except Exception as e:
            out['errors']['svm'] = str(e)
    if 'celltypist' in methods:
        try:
            if not has_model(): raise ValueError('Missing or unrecognized Adult_Human_Skin model')
            import anndata, celltypist
            model = celltypist.models.Model.load(MODEL.as_posix())
            n = len(set(genes).intersection(model.features))
            if n<100: raise ValueError('Fewer than 100 model features match. Check human symbols.')
            # A fresh model is used for each invocation since annotate subsets its coefficients.
            data = anndata.AnnData(X=x)
            data.var_names = genes
            pred = celltypist.annotate(data, model=model, majority_voting=False)
            out['celltypist'] = {'label':pred.predicted_labels['predicted_labels'].tolist(),
                                 'features':n,'model_features':len(model.features)}
            out['versions'].update(celltypist=celltypist.__version__,model_sha256=DIGEST)
        except Exception as e:
            out['errors']['celltypist'] = str(e)
    for key in methods:
        if out.get(key) and len(out[key]['label'])!=len(out['cells']):
            out.pop(key)
            out['errors'][key]='Incomplete classifier output'

if __name__=='__main__':
    folder=Path.cwd()
    os.environ['NUMBA_CACHE_DIR']=str(folder/'cache')
    out={'versions':{},'errors':{},'cells':json.loads(Path('results.json').read_text(encoding='utf8'))['cells']}
    cfg=json.loads(Path('config.json').read_text(encoding='utf8'))
    infer(folder,cfg['methods'],out)
    del out['cells']
    Path('classifiers.json').write_text(json.dumps(out,allow_nan=False),encoding='utf8')

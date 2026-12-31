"""Pinned local MiniLM. Cache only public document embeddings, never user questions."""
import hashlib, re, unicodedata, threading, functools
import numpy as np
from hybrid import runtime

lock = threading.Lock()
def checked(name,digest):
    file=runtime/name
    with file.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=digest:
            raise ValueError('Invalid model checksum')
    return file

class Encoder:
    def __init__(self):
        import onnxruntime as ort
        model=checked('encoder.onnx','b941bf19f1f1283680f449fa6a7336bb5600bdcd5f84d10ddc5cd72218a0fd21')
        vocab=checked('vocab.txt','07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3')
        self.words={word:i for i,word in enumerate(vocab.read_text('utf8').splitlines())}
        cfg=ort.SessionOptions()
        cfg.intra_op_num_threads=3
        self.session=ort.InferenceSession(str(model),cfg,providers=['CPUExecutionProvider'])

    def tokenize(self,text):
        # Lowercase uncased BERT WordPiece, 128 tokens per passage.
        text=''.join(c for c in unicodedata.normalize('NFD',text.lower()) if not unicodedata.combining(c))
        ids=[101]
        for w in re.findall(r'[^\W_]+|[^\w\s]|_',text):
            i=0
            pieces=[]
            if len(w)>100:w='[UNK]'
            while i<len(w):
                j=len(w)
                while j>i:
                    key=('##' if i else '')+w[i:j]
                    if key in self.words:break
                    j-=1
                if j==i:
                    pieces=[100]
                    break
                pieces.append(self.words[key])
                i=j
            ids.extend(pieces)
            if len(ids)>=127:break
        return ids[:127]+[102]

    def embed(self,docs):
        tokens=[self.tokenize(d) for d in docs]
        n=max(map(len,tokens))
        ids=np.asarray([a+[0]*(n-len(a)) for a in tokens],dtype=np.int64)
        mask=(ids!=0).astype(np.int64)
        inputs={'input_ids':ids,'attention_mask':mask,'token_type_ids':np.zeros_like(ids)}
        hidden=self.session.run(None,{x.name:inputs[x.name] for x in self.session.get_inputs()})[0]
        x=(hidden*mask[:,:,None]).sum(axis=1)
        return x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-9)

@functools.lru_cache(maxsize=1)
def encoder():
    return Encoder()

@functools.lru_cache(maxsize=1)
def vectors(docs):
    return np.vstack([encoder().embed(docs[i:i+12]) for i in range(0,len(docs),12)])

def similarity(docs,query):
    with lock:
        return vectors(tuple(docs))@encoder().embed([query])[0]

from pathlib import Path
import hashlib,urllib.request,shutil,sys,os
from concurrent.futures import ThreadPoolExecutor
model_dir=Path(os.getenv('ANNE_MODEL_DIR') or Path(__file__).resolve().parent/'.model-cache').expanduser().resolve()
folder=model_dir/'llm14'
models={
'3b':('Qwen/Qwen2.5-3B-Instruct-GGUF','7dabda4d13d513e3e842b20f0d435c732f172cbe','qwen2.5-3b-instruct-q4_k_m.gguf','626b4a6678b86442240e33df819e00132d3ba7dddfe1cdc4fbb18e0a9615c62d'),
'4b':('unsloth/Qwen3-4B-Instruct-2507-GGUF','a06e946bb6b655725eafa393f4a9745d460374c9','Qwen3-4B-Instruct-2507-Q4_K_M.gguf','3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597')}
def fetch(k):
 repo,rev,name,digest=models[k]
 folder.mkdir(exist_ok=True,parents=True)
 dst=folder/(k+'.gguf')
 tmp=dst if dst.exists() else dst.with_suffix('.part')
 if not dst.exists():
  size={'3b':2104932768,'4b':2497281120}[k]
  for attempt in range(48):
   offset=tmp.stat().st_size if tmp.exists() else 0
   if offset==size:break
   req=urllib.request.Request(f'https://huggingface.co/{repo}/resolve/{rev}/{name}?download=true&part={offset}',headers={'Range':f'bytes={offset}-{min(size-1,offset+134217727)}'})
   try:
    with urllib.request.urlopen(req,timeout=90) as r:
     if r.status!=206 or not r.headers.get('Content-Range','').startswith(f'bytes {offset}-'):raise ValueError(str(r.status)+' invalid range')
     with tmp.open('ab') as f:shutil.copyfileobj(r,f,1024*1024)
     print(k,tmp.stat().st_size,flush=True)
   except OSError as e:
    print(type(e).__name__,getattr(e,'code',None),flush=True)
    import time
    time.sleep(2)
 with tmp.open('rb') as f:
  if hashlib.file_digest(f,'sha256').hexdigest()!=digest:raise ValueError(k+' checksum mismatch')
 if tmp!=dst:tmp.rename(dst)
 print('verified',k,flush=True)
if __name__=='__main__':
 with ThreadPoolExecutor(2) as pool:list(pool.map(fetch,sys.argv[1:] or ['4b']))

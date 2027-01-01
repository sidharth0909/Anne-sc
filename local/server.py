"""Loopback transport. Each POST has a separate workspace, removed at request end."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import unquote
import hashlib, importlib.util, json, os, shutil, subprocess, sys, threading, webbrowser
from classifiers import has_model

WORKER_DIR = Path(__file__).resolve().parent
PROJECT = WORKER_DIR.parent
PAGES = ('Annotate.html', 'Explore.html', 'Studies.html', 'Subtypes.html', 'Biology.html', 'Advisor.html', 'Visualize.html')
DEMOS = ('synthetic-query.rds', 'synthetic-reference.rds')
MODEL_ROUTES = {'/api/advisor': 16000, '/api/chat': 256000}
LIMIT = 4*1024**3
ROUTES = {'anne','ora','celltypist','svm','seurat'}
BUSY = threading.Lock()
def r_install():
    found = os.environ.get('ANNE_RSCRIPT') or shutil.which('Rscript')
    if not found:
        bins = sorted((Path(os.environ.get('ProgramFiles','C:/Program Files'))/'R').glob('R-*/bin/Rscript.exe'))
        found = str(bins[-1]) if bins else None
    env = os.environ.copy()
    if found and os.name=='nt' and not env.get('R_LIBS_USER'):
        for p in Path(found).parents:
            if p.name.startswith('R-'):
                lib=Path.home()/'AppData/Local/R/win-library'/'.'.join(p.name[2:].split('.')[:2])
                if lib.exists(): env['R_LIBS_USER']=str(lib)
                break
    return found,env
RSCRIPT,ENV=r_install()

def capabilities():
    missing={}
    if not RSCRIPT: missing['r']='Rscript was not found. Set ANNE_RSCRIPT and restart.'
    else:
        try:
            cmd='for(p in c("jsonlite","Matrix","SeuratObject","Seurat")) if(!nzchar(system.file(package=p)))cat(p," ")'
            result=subprocess.run([RSCRIPT,'--vanilla','-e',cmd],env=ENV,capture_output=True,timeout=30,check=True)
            if result.stdout.strip(): missing['r']='Install R packages '+result.stdout.decode().strip()
        except Exception: missing['r']='R installation check failed.'
    for key,packages in [('celltypist',['celltypist','anndata','scipy','numpy']),('svm',['sklearn','numpy','scipy'])]:
        absent=[p for p in packages if importlib.util.find_spec(p) is None]
        if absent: missing[key]='Missing Python packages '+', '.join(absent)
    if not has_model(): missing['celltypist']='The pinned Adult_Human_Skin model is missing or changed.'
    return missing

def execute(folder,cfg):
    """File-based analysis interface, independent of HTTP request handling."""
    (folder/'config.json').write_text(json.dumps(cfg),encoding='utf8')
    def run(cmd):
        env=dict(ENV,TMPDIR=str(folder),TEMP=str(folder),TMP=str(folder),PYTHONIOENCODING='utf-8',
                 ANNE_EMBEDDING=str(WORKER_DIR/'embedding.R'))
        proc=subprocess.run(cmd,env=env,cwd=folder,capture_output=True,timeout=3600)
        if proc.returncode:
            message=proc.stderr.decode('utf8','replace').replace(str(folder),'[temporary folder]')
            raise ValueError(message[-800:] or 'Worker stopped. Check the available memory and dependencies.')
    def load(name): return json.loads((folder/name).read_text(encoding='utf8'))
    run([RSCRIPT,'--vanilla',str(WORKER_DIR/'worker.R')])
    if cfg['export']:return folder/'annotated.rds'
    result=load('results.json')
    result['errors']=result.get('errors') or {}
    py=[k for k in cfg['methods'] if k in ('svm','celltypist') and k not in result['errors']]
    if py:
        try:
            run([sys.executable,str(WORKER_DIR/'classifiers.py')])
            extra=load('classifiers.json')
            result['errors'].update(extra['errors'])
            result['versions'].update(extra['versions'])
            for k in py:
                if k in extra:result[k]=extra[k]
        except Exception as e:
            for k in py:result['errors'][k]=str(e)
    return result

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def allowed(self):
        return self.headers.get('Host')==self.server.address
    def headers_for(self,code,kind,size):
        self.send_response(code)
        self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(size))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.end_headers()
    def send(self,value,code=200,kind='application/json'):
        data=value if isinstance(value,bytes) else json.dumps(value,allow_nan=False).encode()
        self.headers_for(code,kind,len(data))
        self.wfile.write(data)
    def do_GET(self):
        if not self.allowed():return self.send({},403)
        path=self.path.split('?')[0]
        if path=='/api/status':return self.send({'version':'1.4','missing':self.server.missing})
        page='Annotate.html' if path=='/' else path[1:]
        if page in PAGES:
            file = PROJECT / 'web' / 'dist' / page
            kind = 'text/html; charset=utf-8'
        elif page in ('METHODS.md', 'RUN.md', 'ADVISOR.md', 'VISUALIZE.md'):
            file = PROJECT / 'docs' / page
            kind = 'text/plain; charset=utf-8'
        elif page.startswith('examples/') and page.removeprefix('examples/') in DEMOS:
            file = PROJECT / page
            kind = 'application/octet-stream'
        else:
            return self.send({},404)
        if not file.is_file():
            return self.send({'error':'Build the offline pages with python build.py.'},404)
        self.send(file.read_bytes(),kind=kind)

    def do_POST(self):
        if not self.allowed() or self.headers.get('Origin')!='http://'+self.server.address or self.headers.get('X-Anne')!='1.4':
            return self.send({},403)
        if self.path in MODEL_ROUTES:
            return self.handle_model()
        if self.path not in ('/api/run','/api/export'):
            return self.send({},403)
        if not BUSY.acquire(False):return self.send({'error':'Another run is in progress. Try again when it finishes.'},409)
        try:
            self.connection.settimeout(180)
            with TemporaryDirectory(prefix='anne09-') as temp:
                result = self.handle_job(Path(temp))
        except (BrokenPipeError,ConnectionResetError):return
        except Exception as e:return self.send({'error':str(e)[:1000]},400)
        finally:BUSY.release()
        # The completed analysis can be followed immediately by an export request.
        if result is not None:
            try:self.send(result)
            except (BrokenPipeError,ConnectionResetError):pass

    def handle_model(self):
        try:
            self.connection.settimeout(180)
            size = int(self.headers.get('Content-Length', 0))
            if not 0 < size < MODEL_ROUTES[self.path]:
                raise ValueError('Invalid model request size.')
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload, dict):
                raise ValueError('Expected a model request object.')
            if self.path == '/api/chat':
                from agent14 import answer
            else:
                from hybrid import answer
            self.send(answer(payload))
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):
            return
        except ImportError:
            self.send({'error':'Model runtime unavailable. See the local model setup in README.md.'},503)
        except Exception as error:
            self.send({'error':str(error)[:250]},400)
    def handle_job(self,folder):
        cfg=json.loads(unquote(self.headers['X-Setup']))
        cfg['export']=self.path=='/api/export'
        view = cfg.get('view')
        if view is not None and (cfg['export'] or view not in ('auto','saved','new')):
            raise ValueError('Choose a supported reduction mode.')
        if cfg.get('viewOnly') and (not view or cfg.get('methods') != ['anne']):
            raise ValueError('Use Visualize to open a cell map.')
        if cfg.get('trusted') is not True:raise ValueError('Confirm that you trust these RDS files.')
        if not isinstance(cfg['methods'],list) or not cfg['methods'] or set(cfg['methods'])-ROUTES:raise ValueError('Unknown workflow')
        for key in ('cluster','label'):
            if not isinstance(cfg[key],str) or len(cfg[key])>120:raise ValueError('Invalid field name')
        total=int(self.headers['Content-Length'])
        n=int(cfg['size'])
        if not (0<n<=total<=LIMIT):raise ValueError('Use up to 4 GiB combined input.')
        if cfg['export'] and total-n>128000000:raise ValueError('Too many cluster labels')
        need_ref=bool(set(cfg['methods'])&{'svm','seurat'})
        if not cfg['export'] and need_ref!=(total>n):raise ValueError('Check your labeled reference file')
        def receive(name,size):
            digest=hashlib.sha256()
            with (folder/name).open('wb') as f:
                while size:
                    chunk=self.rfile.read(min(1024**2,size))
                    if not chunk:raise ValueError('Incomplete file')
                    f.write(chunk)
                    digest.update(chunk)
                    size-=len(chunk)
            return digest.hexdigest()
        hashes={'query':receive('query.rds',n)}
        if cfg['export']:
            if cfg.get('hash')!=hashes['query']:raise ValueError('The query file changed. Run the analysis again.')
            receive('labels.json',total-n)
        elif need_ref:
            hashes['reference']=receive('reference.rds',total-n)
            if hashes['reference']==hashes['query']:raise ValueError('Choose an independent labeled reference, separate from the query.')
        result=execute(folder,cfg)
        if cfg['export']:
            self.headers_for(200,'application/octet-stream',result.stat().st_size)
            with result.open('rb') as f:shutil.copyfileobj(f,self.wfile)
            return None
        return dict(result,hashes=hashes)

def server(port=8770):
    s=ThreadingHTTPServer(('127.0.0.1',port),Handler)
    s.address='127.0.0.1:'+str(s.server_port)
    s.missing=capabilities()
    return s
if __name__=='__main__':
    with server() as s:
        url='http://'+s.address+'/Annotate.html'
        print('ANNE-sc 1.4 running locally at',url,'\nKeep this window open. Press Ctrl+C to stop.',flush=True)
        if '--no-browser' not in sys.argv:webbrowser.open(url)
        try:s.serve_forever()
        except KeyboardInterrupt:pass

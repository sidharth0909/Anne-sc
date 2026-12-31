"""Ask ANNE v1.4. Clinical/scientific statements come from curated records only."""
from collections import defaultdict, Counter
import functools, sqlite3, re, json
from contextlib import closing
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
import hybrid
import semantic

class Library:
    def __init__(self):
        with closing(sqlite3.connect(hybrid.DB.as_uri()+'?mode=ro',uri=True)) as db:
            db.row_factory=sqlite3.Row
            def read(t):return [dict(r) for r in db.execute('SELECT * FROM '+t)]
            def keyed(t,k='id'):return {r[k]:r for r in read(t)}
            self.papers=keyed('bibliography')
            self.gene=keyed('genes','symbol')
            self.links=keyed('links','symbol')
            self.figures=defaultdict(list)
            for r in read('figures'):self.figures[r['source_id']].append(r)
            self.paths=keyed('pathways')
            self.panels={(r['label'],r['population']):r for r in read('panel_notes')}
            self.markers=defaultdict(list)
            self.by_panel=defaultdict(list)
            for r in read('evidence'):
                if r['source_id'] in self.papers:
                    self.markers[r['symbol']].append(r)
                    self.by_panel[r['label'],r['population']].append(r)
            self.context=keyed('context_info','source_id')
            self.comparisons={k:read(k) for k in ('staining','panglao','drivers')}
            self.entries=[]
            def add(kind,id,title,text,refs,note='',url=''):
                if text:self.entries.append(dict(kind=kind,id=id,title=title,text=text,refs=(refs or '').split(),note=note,url=url))
            for k,r in self.papers.items():
                c=self.context.get(k,{})
                add('Paper',k,r['title'],c.get('finding') or r['interpretation'],k,c.get('design',''))
            for k,r in self.paths.items():
                add('Connection',k,r['topic']+' · '+r['title'],r['result'],r['refs'],r['model']+'. '+r['limit_text'])
            for k,r in self.panels.items():
                add('Subtype',k,' · '.join(k),r['reading'],' '.join(dict.fromkeys(m['source_id'] for m in self.by_panel[k] if m['role']=='subtype')))
            for r in read('advisor_context'):add('Disease',r['id'],r['name'],r['advice'],r['sources'])
            for r in read('advisor_methods'):
                inputs={'counts':'cell-level RNA counts','log':'log-normalized cell expression','top':'top DEG list','full':'full DEG table','spots':'spot matrix','panel':'targeted cell expression'}
                requirements={'ref':'labeled reference','panels':'marker panels','adult':'adult reference coverage','skin':'skin','tested':'tested gene universe','sets':'gene sets'}
                allowed=' or '.join(inputs[x] for x in r['inputs'].split())
                needs=', '.join(requirements[x] for x in r['requirements'].split())
                add('Method',r['id'],r['name'],f"Query input: {allowed}. Requirements: {needs}. "+r['rationale'],r['sources'],r['caveat'],r['url'])
            for r in read('advisor_benchmarks'):add('Benchmark',r['id'],r['title'],r['finding'],r['source_id'],r['boundary'],r['resource'])
            for r in read('resources'):add('Resource',r['resource'],r['resource'],r['usage_note'],'','',r['url'])
        for i,(page,title,body,*url) in enumerate(json.loads((hybrid.ROOT/'data'/'sources'/'knowledge14.json').read_text('utf8'))):
            add('Concept' if page=='Concept' else 'Guide',str(i),title,body,'',page,url[0] if url else '')
        self.docs=[e['title']+' '+e['text']+' '+(e['note'] or '') for e in self.entries]
        for i,e in enumerate(self.entries):
            if e['kind'] in ('Paper','Connection'):
                for k in e['refs']:
                    record=self.context.get(k,{})
                    self.docs[i]+=' '+str(record.get('setting') or '')+' '+str(self.papers[k].get('context') or '')
        self.vec=TfidfVectorizer(stop_words='english',ngram_range=(1,2))
        self.words=self.vec.fit_transform(self.docs)

    def rank(self,q):
        lex=(self.words@self.vec.transform([q]).T).toarray().ravel()
        try:
            sem=semantic.similarity(self.docs,q)
            status='MiniLM + TF-IDF'
        except Exception:
            sem=np.zeros(len(lex))
            status='TF-IDF only · encoder unavailable'
        score=.52*lex+.48*sem
        return [(self.entries[i],float(lex[i]),float(sem[i])) for i in np.argsort(-score)],status

@functools.lru_cache(maxsize=1)
def library(version):return Library()

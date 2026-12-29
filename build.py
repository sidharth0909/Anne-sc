"""Run with Python 3.10+. No external libraries needed."""
import csv,hashlib,re,sqlite3,sys
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
SOURCES = ROOT / 'data' / 'sources'
EXPORTS = ROOT / 'data' / 'exports'
VALIDATION = ROOT / 'validation'

def read(f,sep='|'):
    with (SOURCES / f).open(encoding='utf-8-sig',newline='') as stream:
        yield from csv.reader(stream,delimiter=sep)
def write(f,rows):
    with open(f,'w',encoding='utf-8',newline='') as stream:
        csv.writer(stream,lineterminator='\n').writerows(rows)
def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()
sources=list(read('studies.psv'))+list(read('new_sources.psv'))+list(read('review_sources.psv'))
context_refs=list(read('context_citations.csv',','))
context_info=list(read('context_sources.psv'))[1:]
paths=list(read('paths.psv'))[1:]
notes=list(read('reading.psv'))[1:]
idx={r[0]:r for r in context_refs}
assert set(idx)=={r[0] for r in context_info} and idx['C14'][1]=='42361200'
for key,context,method,locator,finding in context_info:
    m=idx[key]
    sources.append([key,m[6],m[9],'https://pubmed.ncbi.nlm.nih.gov/'+m[1]+'/',context,method,'','methods' if key in ['C24','C25','C26'] else 'context',locator+'. '+finding])
advisor_refs=list(read('advisor_citations.csv',','))
advisor_methods=list(read('advisor_methods.psv'))[1:]
advisor_bench=list(read('advisor_evidence.psv'))[1:]
advisor_disease=list(read('advisor_context.psv'))[1:]
method_refs=[(m[0],ref) for m in advisor_methods for ref in m[10].split()]
assert len(advisor_methods)==18 and len(advisor_refs)==22
for m in advisor_refs:
    key=m[0]
    detail=next((b[3]+' '+b[4] for b in advisor_bench if b[5]==key),None)
    entry=next((a for a in advisor_methods if key in a[10].split()),None)
    category='Benchmark' if detail else 'Annotation method' if entry else 'Sample preparation'
    if not detail:
        detail=entry[7]+' '+entry[8] if entry else ('Sample processing can induce transcriptional responses. Audit dissociation and stress independently of identity.' if key=='A821' else 'Human photoaged skin. Differences in tissue processing affected the relative recovery of some immune subsets.')
    study_method=next((b[1]+' comparison' for b in advisor_bench if b[5]==key),entry[1] if entry else 'Tissue processing study')
    sources.append([key,m[6],m[9],'https://pubmed.ncbi.nlm.nih.gov/'+m[1]+'/',category,study_method,'','advisor',detail])
cells=list(read('cells.psv'))
loc={'S1':'Methods, population gene signatures','S2':'Results, Fig 1c and Supplementary Data 3','S3':'Epithelial spatial figure, panel D'}
panels=[(s,'identity',loc[s],l,p,g) for s,l,p,g in read('seed.psv')]+list(read('additional.psv'))+list(read('new_panels.psv'))
expanded=list(read('review_panels.psv'))
panels.extend(row[:6] for row in expanded)
assays={(s,role,label,pop,g):assay for s,role,where,label,pop,genes,assay in expanded for g in genes.split()}
events=[]
for s,role,where,label,pop,genes in panels:
    for gene in genes.split():
        key='|'.join([s,role,label,pop,gene])
        events.append(('AE-'+hashlib.sha256(key.encode()).hexdigest()[:16],s,role,where,label,pop,gene,'reported','pending',assays.get((s,role,label,pop,gene),'See original method')))
symbols={row[6] for row in events}
parents={e[5]:e[4] for e in events if e[2]=='subtype'}
assert len(parents)==len({(e[4],e[5]) for e in events if e[2]=='subtype'})==len(notes)==124
assert {p for p,_,_ in notes}==set(parents)
assert {x for _,refs,_ in notes for x in refs.split()}=={p[0] for p in paths}
assert {s for p in paths for s in p[-1].split() if s.startswith('C')}==set(idx)-{'C24','C25','C26'}
if '--refresh' in sys.argv:
    from scripts.compare import compare

    def write_source(name, rows):
        write(SOURCES / name, rows)

    compare([e[:9] for e in events],write_source,VALIDATION / 'panglao.gz')
    h=VALIDATION / 'hgnc.tsv'
    c=VALIDATION / 'cl.obo'
    fields='symbol hgnc_id ensembl_gene_id name locus_group alias_symbol prev_symbol date_modified'.split()
    with h.open(encoding='utf8') as f:
        genes=sorted([[row[k] for k in fields] for row in csv.DictReader(f,delimiter='\t') if row['status']=='Approved' and row['symbol'] in symbols])
    assert {g[0] for g in genes}==symbols,symbols-{g[0] for g in genes}
    write_source('gene_snapshot.csv',[fields,*genes])
    ont=dict(re.findall(r'id: (CL:\d+)\nname: (.+)',c.read_text(encoding='utf8')))
    write_source('ontology_snapshot.csv',[['cl_id','term']]+[[i,ont[i]] for _,_,i in cells[1:] if i])
    write_source('references.csv',[['reference','url','sha256','retrieved'],['HGNC','https://storage.googleapis.com/public-download-files/hgnc/tsv/tsv/hgnc_complete_set.txt',sha(h),'2026-12-12'],['CL 2026-11-13','https://purl.obolibrary.org/obo/cl/cl-basic.obo',sha(c),'2026-12-12']])
    if '--snapshots-only' in sys.argv: sys.exit(0)
schema="""
CREATE TABLE studies(id TEXT PRIMARY KEY,year INTEGER,title TEXT NOT NULL,url TEXT NOT NULL,context TEXT,method TEXT,dataset TEXT,decision TEXT,interpretation TEXT);
CREATE TABLE ontology(cl_id TEXT PRIMARY KEY,term TEXT NOT NULL);
CREATE TABLE cells(label TEXT PRIMARY KEY,compartment TEXT NOT NULL,cl_id TEXT REFERENCES ontology);
CREATE TABLE genes(symbol TEXT PRIMARY KEY,hgnc_id TEXT UNIQUE NOT NULL,ensembl_gene_id TEXT,name TEXT,locus_group TEXT,alias_symbol TEXT,prev_symbol TEXT,date_modified TEXT);
CREATE TABLE evidence(evidence_id TEXT PRIMARY KEY,source_id TEXT NOT NULL REFERENCES studies,role TEXT CHECK(role IN ('identity','subtype','state','caution','atlas')) NOT NULL,locator TEXT NOT NULL,label TEXT NOT NULL REFERENCES cells,population TEXT NOT NULL,symbol TEXT NOT NULL REFERENCES genes,direction TEXT NOT NULL,review TEXT NOT NULL,assay TEXT NOT NULL,UNIQUE(source_id,role,label,population,symbol));
CREATE TABLE staining(symbol TEXT REFERENCES genes,tissue TEXT,population TEXT,level TEXT,reliability TEXT,PRIMARY KEY(symbol,tissue,population));
CREATE TABLE drivers(symbol TEXT REFERENCES genes,model_label TEXT,position INTEGER CHECK(position BETWEEN 1 AND 100),PRIMARY KEY(symbol,model_label),UNIQUE(model_label,position));
CREATE TABLE links(symbol TEXT PRIMARY KEY REFERENCES genes,genecards TEXT,hpa TEXT,hgnc TEXT);
CREATE TABLE resources(resource TEXT PRIMARY KEY,url TEXT,usage_note TEXT,sha256 TEXT);
CREATE VIEW subtype_panels AS SELECT label,population,symbol,count(distinct source_id) as papers FROM evidence WHERE role='subtype' GROUP BY label,population,symbol;
CREATE INDEX marker_lookup ON evidence(symbol,label);
CREATE TABLE panglao(label TEXT REFERENCES cells,symbol TEXT REFERENCES genes,compared_to TEXT,matched_types TEXT,result TEXT NOT NULL,PRIMARY KEY(label,symbol));
CREATE VIEW audit AS SELECT e.*,g.hgnc_id,g.ensembl_gene_id,g.locus_group,c.compartment,c.cl_id,o.term,s.year,s.title,s.context,s.method,s.dataset,s.url,s.interpretation FROM evidence e JOIN studies s ON s.id=e.source_id JOIN genes g USING(symbol) JOIN cells c USING(label) LEFT JOIN ontology o USING(cl_id);
CREATE TABLE figures(source_id TEXT REFERENCES studies,figure TEXT,pdf_page INTEGER,inspection TEXT,observation TEXT,PRIMARY KEY(source_id,figure));
CREATE TABLE guide(label TEXT PRIMARY KEY REFERENCES cells,guidance TEXT);
CREATE TABLE publication_flags(id TEXT PRIMARY KEY REFERENCES studies,kind TEXT NOT NULL,local_study INTEGER NOT NULL);
CREATE TABLE citations(id TEXT PRIMARY KEY REFERENCES studies,pmid TEXT UNIQUE,pmcid TEXT,doi TEXT UNIQUE,journal TEXT,first_author TEXT,indexed_year INTEGER,cited_by INTEGER CHECK(cited_by>=0),retrieved TEXT,indexed_title TEXT,citation_url TEXT);
CREATE VIEW bibliography AS SELECT s.*,m.pmid,m.pmcid,m.doi,m.journal,m.first_author,m.indexed_year,m.cited_by,m.retrieved,m.citation_url,f.kind,f.local_study,(SELECT count(*) FROM evidence e WHERE e.source_id=s.id AND e.role='subtype') AS subtype_records FROM studies s JOIN publication_flags f USING(id) LEFT JOIN citations m USING(id) WHERE f.kind <> 'atlas';
CREATE VIEW subtype_evidence AS SELECT a.*,b.kind,b.local_study FROM audit a JOIN bibliography b ON a.source_id=b.id WHERE a.role='subtype';
CREATE VIEW subtype_summary AS SELECT label,population,count(distinct source_id) as sources,count(distinct symbol) as genes,count(distinct case when local_study=0 and kind='article' then source_id end) as other_article_sources FROM subtype_evidence GROUP BY label,population;
CREATE VIEW review_06 AS SELECT b.id,b.first_author,b.journal,b.indexed_year,b.title,b.pmid,b.doi,b.cited_by,b.retrieved,b.context,b.method,b.decision,b.dataset,b.local_study,b.interpretation,b.subtype_records,b.url,b.citation_url FROM bibliography b WHERE b.id LIKE 'R%';
CREATE VIEW panel_review AS SELECT label,population,
 count(distinct case when source_id not like 'R%' then source_id end) as prior_papers,
 count(distinct source_id) as current_papers,
 count(distinct case when kind='article' and local_study=0 then source_id end) as nonproject_articles,
 (select count(*) from subtype_panels p where p.label=e.label and p.population=e.population and p.papers>=2) as recurring_genes
 FROM subtype_evidence e GROUP BY label,population;
CREATE VIEW without_project_sources AS SELECT * FROM audit WHERE source_id NOT IN (SELECT id FROM publication_flags WHERE local_study=1);
CREATE TABLE pathways(id TEXT PRIMARY KEY,topic TEXT,title TEXT,model TEXT,basis TEXT,first_step TEXT,middle_step TEXT,last_step TEXT,genes TEXT,result TEXT,limit_text TEXT,next_check TEXT,refs TEXT);
CREATE TABLE pathway_refs(path_id TEXT REFERENCES pathways,source_id TEXT REFERENCES studies,PRIMARY KEY(path_id,source_id));
CREATE TABLE panel_notes(label TEXT REFERENCES cells,population TEXT,paths TEXT,reading TEXT,PRIMARY KEY(label,population));
CREATE TABLE panel_paths(label TEXT,population TEXT,path_id TEXT REFERENCES pathways,PRIMARY KEY(label,population,path_id),FOREIGN KEY(label,population) REFERENCES panel_notes);
CREATE TABLE context_info(source_id TEXT PRIMARY KEY REFERENCES studies,setting TEXT,design TEXT,locator TEXT,finding TEXT);
CREATE VIEW pathway_sources AS SELECT p.path_id,p.source_id,b.title,b.journal,b.pmid,b.doi,b.url,b.cited_by,b.retrieved,b.local_study,i.locator,b.interpretation FROM pathway_refs p JOIN bibliography b ON p.source_id=b.id LEFT JOIN context_info i ON p.source_id=i.source_id;
CREATE VIEW review_07 AS SELECT i.*,b.title,b.first_author,b.indexed_year,b.journal,b.pmid,b.doi,b.cited_by,b.retrieved,b.url FROM context_info i JOIN bibliography b ON b.id=i.source_id;
CREATE TABLE advisor_methods(id TEXT PRIMARY KEY,name TEXT UNIQUE,family TEXT,runtime TEXT,inputs TEXT,requirements TEXT,purpose TEXT,rationale TEXT,caveat TEXT,validation TEXT,sources TEXT,guide TEXT,url TEXT);
CREATE TABLE advisor_benchmarks(id TEXT PRIMARY KEY,lens TEXT,title TEXT,finding TEXT,boundary TEXT,source_id TEXT REFERENCES studies,resource TEXT);
CREATE TABLE advisor_context(id TEXT PRIMARY KEY,name TEXT,advice TEXT,sources TEXT);
CREATE TABLE method_references(method_id TEXT REFERENCES advisor_methods,source_id TEXT REFERENCES studies,PRIMARY KEY(method_id,source_id));
CREATE TABLE advisor_context_refs(context_id TEXT REFERENCES advisor_context,source_id TEXT REFERENCES studies,PRIMARY KEY(context_id,source_id));
CREATE VIEW method_evidence AS SELECT m.name AS method,m.rationale,m.caveat,m.validation,m.url AS implementation,s.id AS source_id,CASE WHEN s.context='Benchmark' THEN 'Benchmark context' WHEN s.context='Annotation method' THEN 'Method paper' ELSE 'Biological or reference context' END AS evidence_role,s.first_author,s.indexed_year,s.journal,s.title,s.pmid,s.doi,s.url AS paper_url FROM advisor_methods m JOIN method_references r ON r.method_id=m.id JOIN bibliography s ON s.id=r.source_id;
CREATE VIEW review_08 AS SELECT * FROM bibliography WHERE decision='advisor';
CREATE TABLE accessions(source_id TEXT REFERENCES studies, accession TEXT NOT NULL, PRIMARY KEY(source_id,accession));
CREATE TABLE screened(topic TEXT,title TEXT,year INTEGER,url TEXT PRIMARY KEY,reason TEXT);
CREATE VIEW markers AS SELECT label,symbol,count(DISTINCT source_id) AS papers,count(DISTINCT accession) AS known_datasets,count(DISTINCT CASE WHEN dataset IS NULL THEN source_id END) AS papers_unmapped FROM audit LEFT JOIN accessions USING(source_id) WHERE role='identity' GROUP BY label,symbol;
CREATE VIEW without_gse173706 AS SELECT * FROM audit WHERE role='identity' AND NOT EXISTS (SELECT 1 FROM accessions x WHERE x.source_id=audit.source_id AND accession='GSE173706');
"""
import json
ledger=json.loads((SOURCES / 'research.json').read_text(encoding='utf8'))
additional=[]
for r in ledger:
    key=r.get('key') or 'PM'+r['pmid']
    assert r['pmid'].isdigit() or (r.get('key') and r['doi'].startswith('10.') and r['lookup'].startswith('https://'))
    url='https://pubmed.ncbi.nlm.nih.gov/'+r['pmid']+'/' if r['pmid'] else r['lookup']
    if r.get('locator'):
        context_info.append([key,r['setting'],r['design'],r['locator'],r['finding']+' '+r['limit']])
    sources.append([key,r['year'],r['title'],url,r['topic'],r.get('design','Research update'),r.get('dataset',''),'research',r['finding']+' '+r['limit']])
    additional.append([key,r['pmid'],r['pmcid'],r['doi'],r['journal'],r['author'],r['year'],r['count'],r['date'],r['title'],r['lookup']])
db=sqlite3.connect(':memory:')
db.execute('PRAGMA foreign_keys=ON')
db.executescript(schema)
sql=['BEGIN;','CREATE SCHEMA anne_v14;','SET LOCAL search_path TO anne_v14;',schema]
def quote(x):
    return 'NULL' if x is None else "'"+x.replace("'","''")+"'"
for table,rows in [('studies',sources[1:]),('citations',list(read('citation_snapshot.csv',','))[1:]+context_refs+advisor_refs+additional),('advisor_methods',advisor_methods),('advisor_benchmarks',advisor_bench),('advisor_context',advisor_disease),('method_references',method_refs),('advisor_context_refs',[(d[0],k) for d in advisor_disease for k in d[3].split()]),('ontology',list(read('ontology_snapshot.csv',','))[1:]),('cells',cells[1:]),('genes',list(read('gene_snapshot.csv',','))[1:]),('pathways',paths),('pathway_refs',[(p[0],s) for p in paths for s in p[-1].split()]),('panel_notes',[(parents[p],p,k,v) for p,k,v in notes]),('panel_paths',[(parents[p],p,x) for p,k,v in notes for x in k.split()]),('context_info',context_info),('accessions',[(r[0],a) for r in sources[1:] for a in r[6].split(';') if a]),('screened',list(read('screened.csv',','))[1:]),('evidence',events),('publication_flags',[(r[0],'atlas' if r[0] in ('H1','H2','H3') else 'preprint' if r[0] in ('SK2','B03') else 'article',str(int(r[0] in ('L3','F12','F13','S2','D1','K01','R11','PM38051587','PM41442501')))) for r in sources[1:]]),('figures',list(read('figures.psv'))[1:]),('guide',list(read('guide.psv'))[1:]),*((n,list(read(n+'.csv',','))[1:]) for n in ['staining','drivers','links','resources']),('panglao',list(read('panglao.csv',','))[1:])]:
    for row in rows:
        values=[v or None for v in row]
        db.execute('INSERT INTO '+table+' VALUES ('+','.join('?' for v in values)+')',values)
        sql.append('INSERT INTO '+table+' VALUES ('+','.join(map(quote,values))+');')
sql.append('COMMIT;')
EXPORTS.mkdir(parents=True, exist_ok=True)
(EXPORTS / 'postgres.sql').write_text('\n'.join(sql)+'\n',encoding='utf8',newline='\n')
db.commit()
assert db.execute('pragma integrity_check').fetchone()==('ok',)
assert not db.execute('select label,symbol from markers except select label,symbol from panglao').fetchall()
assert not db.execute('select label,symbol from panglao except select label,symbol from markers').fetchall()
assert not db.execute('pragma foreign_key_check').fetchall()
assert db.execute("select papers,known_datasets from markers where label='Schwann' and symbol='MPZ'").fetchone()==(4,4)
assert not db.execute("select * from without_gse173706 where source_id in ('S2','D1')").fetchall()
assert not db.execute("select * from markers where symbol in ('IL24','WNT5A','CXCL10')").fetchall()
assert not db.execute("select * from evidence where source_id='T2'").fetchall()
assert {r[0] for r in db.execute('select symbol from genes')}==symbols
assert db.execute("select count(distinct url) from bibliography where kind='article' and subtype_records>0").fetchone()[0]>=50
assert not db.execute("select label from subtype_summary except select label from guide").fetchall()
assert not db.execute("select 1 from without_project_sources where source_id in ('F12','F13','L3','S2','D1','K01','R11','PM38051587','PM41442501')").fetchall()
assert db.execute("select count(*) from bibliography where kind='article' and ((pmid is null and (decision!='research' or doi is null)) or (cited_by is null and decision!='research'))").fetchone()[0]==0
assert not db.execute("select url from screened intersect select url from bibliography").fetchall()
assert not db.execute("select 1 from evidence where source_id in ('R08','R12','R13')").fetchall()
assert not db.execute("select * from evidence where source_id like 'C%'").fetchall()
assert db.execute('select count(*) from bibliography').fetchone()[0]==123+len(ledger)
assert db.execute('select count(*) from review_08').fetchone()[0]==22
assert not db.execute("select * from evidence where source_id LIKE 'A8%'").fetchall()
for name in ['advisor_methods','advisor_benchmarks','advisor_context','method_evidence','review_08','pathways','pathway_sources','panel_notes','panel_paths','review_07','review_06','panel_review','bibliography','subtype_evidence','subtype_summary','figures','without_project_sources','audit','markers','without_gse173706','studies','cells','subtype_panels']:
    cur=db.execute('SELECT * FROM '+name+' ORDER BY 1,2')
    write(EXPORTS / (name+'.csv'),[[v[0] for v in cur.description],*cur])
# Build a fresh SQLite file so reruns reproduce the same database bytes.
with TemporaryDirectory(dir=EXPORTS) as folder:
    database = Path(folder) / 'anne_v14.sqlite'
    with closing(sqlite3.connect(database)) as out:
        db.backup(out)
    database.replace(EXPORTS / database.name)
for query in ['select role,count(*) from audit group by role','select count(*),count(distinct symbol),count(distinct label) from markers','select count(*) from genes','select count(*) from without_gse173706']:
    print(db.execute(query).fetchall())
overview=[['label','population','papers','markers_multiple_papers','markers_one_paper','per_source','article_ids','preprint_ids','project_ids']]
for label,population,total in db.execute('SELECT label,population,sources FROM subtype_summary ORDER BY label,population'):
    srcs={}
    rec={}
    kinds={}
    project=set()
    for sym,source,kind,local in db.execute('SELECT symbol,source_id,kind,local_study FROM subtype_evidence WHERE label=? AND population=? ORDER BY source_id,symbol',(label,population)):
        srcs.setdefault(source,[]).append(sym)
        rec.setdefault(sym,set()).add(source)
        kinds[source]=kind
        if local:project.add(source)
    assert len(srcs)==total
    overview.append([label,population,total,' '.join(g for g in sorted(rec) if len(rec[g])>1),' '.join(g for g in sorted(rec) if len(rec[g])==1),' | '.join(k+' '+' '.join(v) for k,v in srcs.items()),' '.join(k for k in srcs if kinds[k]=='article'),' '.join(k for k in srcs if kinds[k]=='preprint'),' '.join(sorted(project))])
write(EXPORTS / 'subtype_guide.csv',overview)

if '--data-only' not in sys.argv:
    from scripts.browse import render

    render(db, ROOT / 'web' / 'src', ROOT / 'web' / 'dist')

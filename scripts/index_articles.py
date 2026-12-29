"""Reindex public Europe PMC search results by stable identifier, never by rank."""
from literature import PROJECT,root,queries,old
import csv,json,hashlib,re,html,sys
SOURCES = PROJECT / 'data' / 'sources'
def output(path,data,sep=','):
    with (SOURCES / path).open('w',newline='',encoding='utf8') as out:
        csv.writer(out,delimiter=sep,lineterminator='\n').writerows(data)
def load(i):
    f=root/(('q' if i<9 else 'ids')+str(i)+'.json')
    return json.loads(f.read_bytes())
if len(sys.argv)!=2:sys.exit('Supply the actual retrieval date YYYY-MM-DD')
date=sys.argv[1]
results={};log=[['query','terms','total','retrieved','sha256','date']]
for i,term in enumerate(queries):
    q=load(i);raw=q['resultList']['result']
    log.append([i,q['request']['queryString'],q['hitCount'],len(raw),hashlib.sha256((root/(('q' if i<9 else 'ids')+str(i)+'.json')).read_bytes()).hexdigest(),date])
    results.update({r['id']:r for r in raw})
output('search_log.csv',log)
def match(key):
    field,val=key.split(':')
    matches=[r for r in results.values() if r.get({'DOI':'doi','EXT_ID':'id','PMCID':'pmcid'}[field],'').lower()==val.lower()]
    assert len(matches)==1,key
    return matches[0]
def clean(t):return re.sub('<.*?>','',html.unescape(t)).rstrip('.')
def citation(k,r):
    return [k,r['id'],r.get('pmcid'),r['doi'],r['journalTitle'],r['authorString'].split(',')[0],r['pubYear'],r['citedByCount'],date,clean(r['title']),'https://europepmc.org/article/MED/'+r['id']]
refs=[['id','pmid','pmcid','doi','journal','first_author','indexed_year','cited_by','retrieved','indexed_title','citation_url']]+[citation(k,match(v)) for k,v in old.items()]
studies=[]
with (SOURCES / 'selection.psv').open(encoding='utf8', newline='') as selections:
    source_rows = list(csv.reader(selections,delimiter='|'))[1:]
for k,p,context,method,acc,decision,note in source_rows:
    r=results[p]
    refs.append(citation(k,r))
    studies.append([k,r['pubYear'],clean(r['title']),'https://pmc.ncbi.nlm.nih.gov/articles/'+r['pmcid']+'/',context,method,acc,decision,note])
assert len({r[1] for r in refs})==len(refs)==len({r[3] for r in refs})
output('citation_snapshot.csv',refs)
output('review_sources.psv',studies,'|')
print(len(results),'distinct search records including identifier queries')

"""Public literature search. Writes temporary retrievals outside the release."""
import urllib.request as net, urllib.parse as url, json, time, csv, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
PROJECT = Path(__file__).resolve().parents[1]
root = PROJECT / 'validation' / 'search06'
base='https://www.ebi.ac.uk/europepmc/webservices/rest/'
def fetch(pair):
    name,path=pair
    dest=root/name
    if dest.exists():return
    for i in range(3):
        try:
            data=net.urlopen(path if path.startswith('https://pmc-oa-opendata.s3.amazonaws.com/') else base+path,timeout=18).read()
            if data:dest.write_bytes(data)
            return
        except Exception as e:
            if i==2 or getattr(e,'code',0)==404:
                print(name,str(e));return
            time.sleep(1+i)
queries=[
'TITLE_ABS:(skin AND ("single-cell" OR "single cell") AND (psoriasis OR dermatitis OR lupus OR vitiligo OR scleroderma OR "systemic sclerosis" OR "alopecia areata"))',
'TITLE:(skin AND ("single-cell" OR "single cell" OR "T cells" OR fibroblasts OR "hair follicle" OR "resident memory"))',
'TITLE_ABS:(human AND skin AND (bulge OR "hair follicle stem cells" OR "dermal papilla" OR "smooth muscle" OR "lymphatic vessels") AND (markers OR transcriptome OR "single cell"))',
'TITLE:("human skin" AND ("T cells" OR "dendritic cells" OR macrophages OR "resident memory" OR stroma))',
'TITLE:("human" AND ("immune cell" OR "immune cells" OR "immune system" OR "T cells" OR "B cells") AND ("single-cell" OR "single cell" OR "across tissues"))']
queries.extend([
'TITLE:("Developmental cell programs" OR "Cross-tissue immune cell analysis" OR "Characterization and isolation of stem cell-enriched" OR "Human hair follicle" OR "human dermal papilla" OR "human scalp" OR "human lymphatic endothelial cells" OR "human dermal microvascular" OR "human skin" AND "fibroblasts" AND "single")',
'TITLE:(("skin" OR "cutaneous" OR "dermal") AND ("atlas" OR "single-cell" OR "single cell" OR "fibroblast heterogeneity")) AND FIRST_PDATE:[2017-01-01 TO 2026-12-13]',
'TITLE:(("vitiligo" OR "psoriasis" OR "atopic dermatitis" OR "cutaneous lupus" OR "systemic sclerosis") AND ("resident" OR "single-cell" OR "single cell" OR "skin T cells"))'])
queries.append('(DOI:10.1172/JCI26043 OR DOI:10.1126/science.aba6500 OR DOI:10.1126/science.abl5197 OR TITLE:"Developmental cell programs are co-opted" OR TITLE:"Cross-tissue immune cell analysis" OR TITLE:"human skin lymphatic" OR TITLE:"human dermal lymphatic" OR TITLE:"human dermal papilla" OR TITLE:"human scalp hair follicles")')
def ref(s):
    u=s['url'].rstrip('/')
    if 'PMC' in u:return 'PMCID:'+u.split('/')[-1]
    if 'pubmed.' in u:return 'EXT_ID:'+u.split('/')[-1]
    if 'nature.com' in u:return 'DOI:10.1038/'+u.split('/')[-1]
    if s['id']=='F1':return 'EXT_ID:34031030'
    if s['id']=='E04':return 'DOI:10.1084/jem.20242353'
    return 'DOI:10.'+u.split('/10.')[-1].replace('/full','')
with (PROJECT / 'data' / 'exports' / 'bibliography.csv').open(encoding='utf8', newline='') as bibliography:
    old={s['id']:ref(s) for s in csv.DictReader(bibliography) if s['kind']=='article' and not s['id'].startswith(('R','C','A8'))}
queries.extend('('+' OR '.join(list(old.values())[i:i+15])+')' for i in range(0,len(old),15))
if __name__=='__main__':
    root.mkdir(parents=True, exist_ok=True)
    if len(sys.argv)==1:
        jobs=[(('q' if i<9 else 'ids')+str(i)+'.json','search?'+url.urlencode(dict(query=q+(' AND SRC:MED NOT PUB_TYPE:Review sort_cited:y' if i<9 else ' AND SRC:MED'),format='json',pageSize=100))) for i,q in enumerate(queries)]
    elif sys.argv[1]=='pmc':
        jobs=[(s+'.nxml','https://pmc-oa-opendata.s3.amazonaws.com/'+s+'.1/'+s+'.1.xml') for s in sys.argv[2:] if s.startswith('PMC') and s[3:].isdigit()]
    else:
        jobs=[(s+'.xml',s+'/fullTextXML') for s in sys.argv[1:] if s.startswith('PMC') and s[3:].isdigit()]
    with ThreadPoolExecutor(4) as pool:list(pool.map(fetch,jobs))
    for p in sorted(root.glob('q*.json')):
        d=json.loads(p.read_bytes())
        print(p.name,d['hitCount'],d['resultList']['result'][0]['title'][:60])

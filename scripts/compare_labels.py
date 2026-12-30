"""python compare_labels.py markers.csv labels.csv output.csv
Labels CSV requires unique cluster and manual_label columns. Exact matching only.
"""
import csv,subprocess,sys,json
from pathlib import Path
markers,labels,out=map(Path,sys.argv[1:])
with labels.open(encoding='utf-8-sig',newline='') as f: rows=list(csv.DictReader(f))
truth={r['cluster'].strip():r['manual_label'].strip() for r in rows}
assert len(truth)==len(rows) and all(truth.values()),'Missing or duplicate label'
result=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('rank.mjs')),str(markers)]))
assert set(truth)=={r['cluster'] for r in result},'Cluster IDs differ'
for r in result:
    r['manual_label']=truth[r['cluster']]
    r['outcome']='unresolved' if r['label']=='Unresolved' else ('exact' if r['manual_label']==r['label'] else 'different')
    if r['cluster'].startswith(('=','+','-','@')):r['cluster']="'"+r['cluster']
    if r['manual_label'].startswith(('=','+','-','@')):r['manual_label']="'"+r['manual_label']
for mode in [20,25,'All']:
    block=[r for r in result if r['limit']==mode]
    print(mode,{k:sum(r['outcome']==k for r in block) for k in ['exact','different','unresolved']})
with out.open('x',encoding='utf-8-sig',newline='') as f:
    writer=csv.DictWriter(f,fieldnames=result[0].keys())
    writer.writeheader()
    writer.writerows(result)

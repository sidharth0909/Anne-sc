import csv,gzip,hashlib
from pathlib import Path
path=Path('../validation/panglao.gz')
def compare(events,write):
    crosswalk={'B cell':'B cells','T cell':'T cells','NK cell':'NK cells','Mast':'Mast cells','Plasma cell':'Plasma cells','Fibroblast':'Fibroblasts','Keratinocyte':'Keratinocytes','Melanocyte':'Melanocytes','Schwann':'Schwann cells','Endothelial':'Endothelial cells','Myeloid':'Macrophages;Dendritic cells;Monocytes','Mural':'Smooth muscle cells;Pericytes;Vascular smooth muscle cells'}
    with gzip.open(path,'rt',encoding='utf8') as f:
        allrows=list(csv.DictReader(f,delimiter='\t'))
    valid=[r for r in allrows if r['species'] in ('Hs','Mm Hs')]
    hits={(r['official gene symbol'],r['cell type']) for r in valid}
    rows=[['label','symbol','compared_to','matched_types','result']]
    for label,symbol in sorted({(e[4],e[6]) for e in events if e[2]=='identity'}):
        options=crosswalk.get(label,'')
        matches=';'.join(t for t in options.split(';') if (symbol,t) in hits)
        rows.append([label,symbol,options,matches,'overlap' if matches else 'no exact hit' if options else 'not mapped'])
    write('panglao.csv',rows)
    write('panglao_run.csv',[['url','sha256','rows','human_inclusive','accessed'],['https://panglaodb.se/markers/PanglaoDB_markers_27_Mar_2020.tsv.gz',hashlib.sha256(path.read_bytes()).hexdigest(),len(allrows),len(valid),'2026-12-12']])

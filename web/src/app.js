const $=s=>document.querySelector(s), app=$('#app'),dlg=$('dialog'),uniq=a=>[...new Set(a.filter(Boolean))],esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),cap=s=>s[0].toUpperCase()+s.slice(1)
const paths={Subtypes:'M5 3v14q0 3 3 3h8M5 7h11M16 4h6v6h-6zM16 17h6v6h-6z',Markers:'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm6-2 6 6M7 10h6m-3-3v6',Cells:'M8 15a6 6 0 1 1 .1 0M15 9a6 6 0 1 1-6 6M14 4a4 4 0 1 1 6 5',Studies:'M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',Sources:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',moon:'M21 14A9.3 9.3 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',search:'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm6-2 6 6',export:'M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2',arrow:'M9 5l7 7-7 7'}
const icon=k=>'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const color={Immune:'#6850cc',Epithelial:'#b04c18',Stromal:'#007963',Neural:'#a23d75',Vascular:'#2562b1',Melanocytic:'#88601e',Blood:'#ba354c',state:'#99580b',caution:'#b33849',atlas:'#16688c',identity:'#117465',subtype:'#7645cc'}
const pill=(v,k=v)=>'<span class="pill" style="--c:'+(color[k]||'#3268b6')+'">'+esc(v)+'</span>',link=(url,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(t)+' ↗</a>',chips=arr=>'<div class="chipset">'+arr.map(g=>'<button class="chip" data-gene="'+g+'">'+g+'</button>').join('')+'</div>'
paths.Advisor='M12 2a10 10 0 1 0 .01 0M8 16l2-6 6-2-2 6z'
paths.Visualize='M3 3v18h18M7 15h.1M12 9h.1M17 12h.1M20 5h.1'
paths.Annotate='M3 5h10M3 11h7M3 17h6M13 16l3 3 6-8'
const dict=(rows,key)=>Object.fromEntries(rows.map(x=>[x[key],x])),genes=dict(db.genes,'symbol'),types=dict(db.cells,'label'),links=dict(db.links,'symbol'),roles=['identity','subtype','state','caution','atlas'],nav=['Markers','Cells','Studies','Sources','Subtypes','Annotate','Advisor','Visualize']
const select=(id,items,name,all=true)=>'<select id="'+id+'" aria-label="'+name+'">'+(all?'<option value="">'+name+'</option>':'')+items.map(x=>'<option>'+esc(x)+'</option>').join('')+'</select>',search=title=>'<label class="search">'+icon('search')+'<input id="q" type="search" aria-label="'+title+'" placeholder="'+title+'"></label>'
const group=(arr,key)=>Object.groupBy?Object.groupBy(arr,r=>r[key]):arr.reduce((a,r)=>{(a[r[key]]??=[]).push(r);return a},Object.create(null))
const byGene=group(db.audit,'symbol'),stain=group(db.staining,'symbol'),drivers=group(db.drivers,'symbol')
let mode=0,filter='',page=0,rows=[],symbol='',sheet=0,studyTab=0
function theme(dark){document.documentElement.classList.toggle('dark',dark);$('#theme').innerHTML=icon(dark?'sun':'moon')}
theme(!!window.matchMedia?.('(prefers-color-scheme: dark)').matches)
$('#theme').onclick=()=>theme(!document.documentElement.classList.contains('dark'))
$('#numbers').innerHTML=[[db.genes.length,'Genes'],[db.cells.length,'Cell labels'],[db.audit.length,'Records'],[db.bibliography.length,'References']].map(([n,l])=>'<div><b>'+n+'</b>'+l+'</div>').join('')
function go(n){
 if(mode===8)leaveView10()
 if(mode===5&&analysis09)analysis09.scrollY=window.scrollY
 mode=n;filter='';page=studyTab=0;
 $('nav').innerHTML=nav.map((x,j)=>[x,j>=6?j+1:j]).map(([x,i])=>'<button class="'+((n===6?4:n)===i?'on':'')+'" aria-pressed="'+((n===6?4:n)===i)+'" onclick="go('+i+')">'+icon(x)+x+'</button>').join('')
 $('.hero').hidden=n!==0
 app.innerHTML='<div class="heading"><h2>'+['Marker explorer','Cell types','Study library','Data sources','Subtype atlas','Annotate clusters','Cell connections','ANNE-Advisor','Cell and marker maps'][n]+'</h2>'+(n===0?'<button class="primary" onclick="save(rows,\'evidence\')">'+icon('export')+'Export CSV</button>':'')+'</div>'
 if(!n){app.innerHTML+='<div class="card"><div class="filters">'+search('Gene, alias, disease or study')+select('cell',Object.keys(types).sort(),'All cells')+select('src',db.studies.filter(x=>db.audit.some(a=>a.source_id===x.id)).map(x=>x.id+' · '+x.context),'All studies')+'<button class="reset" onclick="go(0)">Reset</button></div><div class="item controls"><div class="seg"></div><span class="meta" id="count"></span></div><div id="out"></div></div>';draw()}
 if(n===1)cells()
 if(n===2){app.innerHTML+='<div class="stack"><div class="row">'+search('Author, journal, PMID or disease')+'<div class="seg" id="scope"></div></div><div class="item"><small id="libraryCount"></small><button id="bib" class="secondary">Export references</button></div><div class="grid" id="out"></div></div>';studies(0)}
 if(n===3)sources()
 if(n===4)subtypes()
 if(n===5)annotate()
 if(n===6)biology()
 if(n===7)advisor()
 if(n===8)visualize10()
 window.scrollTo(0,n===5?analysis09.scrollY:0)
}
app.oninput=e=>{if(e.target.id==='mobilePick')return;page=0;if(!mode)draw();if(mode===1)compare();if(mode===2)studies(studyTab);if(mode===4)paintSubtypes();if(mode===6)pickPaths()}
function changeRole(i){filter=roles[i]||'';page=0;draw()}
function turn(d){page+=d;draw();$('.heading').scrollIntoView({block:'start'})}
function draw(){
 const q=$('#q').value.toLowerCase().trim(),l=$('#cell').value,s=$('#src').value.split(' · ')[0]
 const pool=db.audit.filter(r=>(!l||r.label===l)&&(!s||s===r.source_id)&&[...Object.values(r),...Object.values(genes[r.symbol])].join(' ').toLowerCase().includes(q))
 rows=pool.filter(r=>!filter||r.role===filter)
 const groups=Object.entries(group(rows,'symbol')).sort(([a,x],[b,y])=>Number(b.toLowerCase()===q)-Number(a.toLowerCase()===q)||y.length-x.length||a.localeCompare(b))
 $('.seg').innerHTML=['',...roles].map((k,i)=>'<button class="'+(k===filter?'on':'')+'" onclick="changeRole('+(i-1)+')">'+(k?cap(k):'All')+'<span>'+pool.filter(r=>!k||r.role===k).length+'</span></button>').join('')
 $('#count').textContent=groups.length+' genes · '+rows.length+' records';$('.primary').disabled=!rows.length
 $('#out').innerHTML=!rows.length?'<div class="empty">No matching records. <button onclick="go(0)">Clear filters</button></div>':'<div class="gene title"><span>Gene</span><span>Cell label</span><span>Evidence</span><span>Records ↓</span><span></span></div>'+groups.slice(page*12,page*12+12).map(([g,a])=>{
 const labels=uniq(a.map(v=>v.label)),rr=uniq(a.map(v=>v.role)),ns=uniq(a.map(v=>v.source_id)).length
 return '<button class="gene" data-gene="'+g+'"><span><strong>'+g+'</strong><small>'+esc(genes[g].name)+'</small></span><span>'+labels.slice(0,2).map(t=>pill(t,types[t].compartment)).join('')+(labels.length>2?' +'+(labels.length-2):'')+'</span><span>'+rr.map(t=>pill(cap(t),t)).join('')+'</span><span><b>'+a.length+'</b><small>'+ns+' source'+(ns===1?'':'s')+'</small></span><span class="arrow">'+icon('arrow')+'</span></button>'}).join('')+'<div class="pager"><button '+(!page?'disabled':'')+' onclick="turn(-1)">‹ Previous</button><span>Page '+(page+1)+' of '+Math.ceil(groups.length/12)+'</span><button '+((page+1)*12>=groups.length?'disabled':'')+' onclick="turn(1)">Next ›</button></div>'
}
function save(data,name){
 if(!data.length)return
 let csv=[Object.keys(data[0]),...data.map(Object.values)].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='ANNE-sc-'+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function cells(){
 let list=Object.keys(types).sort()
 app.innerHTML+='<div class="stack"><button class="secondary" onclick="go(4)">Browse subtypes by lineage →</button><article><h3>Compare broad panels</h3><p>Differences reflect published coverage. Missing genes are not exclusion markers.</p><div class="row">'+select('left',list,'First cell',false)+select('right',list,'Second cell',false)+'</div><div id="out"></div></article><div class="grid">'+list.map(t=>{
 const sub=group(db.audit.filter(a=>a.role==='subtype'&&a.label===t),'population')
 return '<article>'+pill(types[t].compartment)+'<h3>'+t+'</h3><small>'+(types[t].cl_id||'Ontology mapping pending')+'</small>'+chips(panel(t))+(Object.keys(sub).length?'<details><summary>'+Object.keys(sub).length+' subtype panels</summary>'+Object.entries(sub).map(([p,a])=>'<b>'+esc(p)+'</b>'+chips(uniq(a.map(r=>r.symbol)))).join('')+'</details>':'')+'<button data-label="'+t+'">View evidence →</button></article>'}).join('')+'</div></div>'
 $('#left').value='Myeloid';$('#right').value='T cell';compare()
}
function panel(t){return uniq(db.audit.filter(r=>r.label===t&&r.role==='identity').map(r=>r.symbol)).sort()}
function compare(){const a=panel($('#left').value),b=panel($('#right').value)
 $('#out').innerHTML='<div class="grid">'+[[$('#left').value+' only',a.filter(g=>!b.includes(g))],['Shared',a.filter(g=>b.includes(g))],[$('#right').value+' only',b.filter(g=>!a.includes(g))]].map(([s,v])=>'<div><p>'+s+'</p>'+(v.length?chips(v):'—')+'</div>').join('')+'</div>'}
function citationLine(s){
 if(!s?.pmid&&s?.doi&&s.kind==='article')return '<div class="citeLine"><b>'+esc(s.first_author)+' · '+esc(s.journal)+'</b><br>'+link(s.url,'DOI '+s.doi)+'</div>'
 if(!s?.pmid)return s?.kind==='preprint'?pill('Preprint','state'):''
 return '<div class="citeLine"><b>'+esc(s.first_author)+' · '+esc(s.journal)+'</b><br>'+link(s.citation_url,s.cited_by==null?'PubMed record':s.cited_by+' citations')+' · '+link('https://pubmed.ncbi.nlm.nih.gov/'+s.pmid+'/','PMID '+s.pmid)+'</div>'
}
const studyLabels=['Included','Screened only','New in 0.6','100+ citations','0.7 biology','0.8 methods','Research updates']
function studies(i){studyTab=i
 $('#scope').innerHTML=studyLabels.map((t,j)=>'<button class="'+(j===i?'on':'')+'" onclick="studies('+j+')">'+t+'</button>').join('')
 const index=dict(db.bibliography,'id')
 const list=(i===1?db.screened:db.studies.map(r=>index[r.id]||r)).filter(s=>(i!==2||s.id.startsWith('R'))&&(i!==3||s.cited_by>=100)&&(i!==4||s.id.startsWith('C'))&&(i!==5||s.decision==='advisor')&&(i!==6||s.decision==='research')&&Object.values(s).join(' ').toLowerCase().includes($('#q').value.toLowerCase().trim()))
 if(i>=2)list.sort((a,b)=>b.cited_by-a.cited_by)
 $('#libraryCount').textContent=list.length+' records · Citation counts where available, 13–14 Dec 2026 · Counts do not measure marker specificity'
 const exportRows=i===1?list:list.filter(s=>s.kind)
 $('#bib').textContent=i===1?'Export screen':'Export references'
 $('#bib').disabled=!exportRows.length
 $('#bib').onclick=()=>save(exportRows,i===1?'screen':'references')
 $('#out').innerHTML=(i===6?db.resources.filter(r=>/Qwen|MiniLM/.test(r.resource)&&Object.values(r).join(' ').toLowerCase().includes($('#q').value.toLowerCase().trim())).map(r=>'<article class="study"><small>Local AI resource · excluded from paper counts</small><h3>'+esc(r.resource)+'</h3><p>'+esc(r.usage_note)+'</p>'+link(r.url,'Model version')+'</article>').join(''):'')+list.map(s=>{
 const hits=db.audit.filter(a=>a.source_id===s.id)
 return '<article class="study"><div>'+pill(cap(s.context||s.topic))+' '+(s.year||'Atlas')+'</div>'+citationLine(s)+'<h3>'+esc(s.title)+'</h3><p>'+esc(s.reason||s.interpretation)+'</p>'+(i===1?'<small>Abstract screen · No marker imports</small>':'<div class="meta">'+s.id+' · '+esc(s.method)+'<br>'+esc(s.dataset||'Accession unresolved')+'</div>'+((s.dataset||'').split(';').filter(Boolean).map(d=>{let other=db.studies.filter(x=>x.id!==s.id&&(x.dataset||'').split(';').includes(d));return other.length?pill(d+' shared with '+other.map(o=>o.id).join(', '),'state'):''}).join(''))+(hits.length?'<details><summary>'+hits.length+' records</summary>'+chips(uniq(hits.map(r=>r.symbol)).sort())+'</details>':'<small>Context only</small>'))+link(s.url,'Read source')+'</article>'}).join('')||'<p>No matching papers.</p>'}
function sources(){
 app.innerHTML+='<div class="stack"><article><h3>How to read the atlas</h3><p>Each observation connects a gene to one reported population within one source. Multiple papers may share a dataset. Counts show coverage, never confidence.</p><p>Only identity rows enter broad panels. Subtype, state, caution and atlas observations provide context. Protein staining and classifier ranks are separate comparisons.</p><div class="row">'+[['staining','HPA skin'],['drivers','CellTypist'],['panglao','PanglaoDB'],['bibliography','Bibliography'],['figures','Figure checks']].map(([k,t])=>'<button class="secondary" onclick="save(db.'+k+',\''+k+'\')">'+icon('export')+t+'</button>').join('')+'</div></article><div class="grid">'+db.resources.filter(r=>!r.resource.startsWith('Further reading')).map(r=>'<article class="study"><h3>'+r.resource+'</h3><p>'+r.usage_note+'</p>'+link(r.url,'Visit resource')+'</article>').join('')+'</div><article><h3>Further reading · tutorials</h3>'+db.resources.filter(r=>r.resource.startsWith('Further reading')).map(r=>link(r.url,r.resource.split(' · ').pop())+'<p>'+esc(r.usage_note)+'</p>').join('')+'</article><article><h3>Methods & limitations</h3><p>Targeted review of human skin research. 18 previously screened abstracts remain separate. R11 now includes results specific to human skin. SK2 and B03 use preprint versions. The 0.8 review adds 22 papers on annotation, benchmarking and sample preparation. They never enter identity scoring. Citation counts are a Europe PMC snapshot. Many identities overlap and four broad labels lack ontology mappings. 96 of 123 comparable broad pairs overlap PanglaoDB. Another 36 had no suitable mapping.</p><p>Study overlap checks cover listed accessions only. Check unresolved cohorts and shared controls before benchmarking. GeneCards provides external gene context. A link does not count as verification.</p></article></div>'
}

app.onclick=e=>{
 const label=e.target.closest('[data-label]')?.dataset.label
 if(label){go(0);$('#cell').value=label;draw();$('.heading').scrollIntoView();return}
 const gene=e.target.closest('[data-gene]')?.dataset.gene
 if(gene){symbol=gene;$('#profile').textContent=gene;show(0);dlg.showModal()}
}
function closeSheet(){dlg.close()}
dlg.onclick=e=>{if(e.target===dlg&&e.target.getBoundingClientRect().top>e.clientY)closeSheet()}
function show(i){
 sheet=i
 const g=symbol,a=byGene[g],v=genes[g],ref=links[g],ihc=(stain[g]||[]).slice(),rank=(drivers[g]||[]).slice().sort((a,b)=>a.position-b.position),levels=['High','Medium','Low','Not detected']
 ihc.sort((a,b)=>levels.indexOf(a.level)-levels.indexOf(b.level))
 const data=[a,ihc,rank][i]
 $('#share').disabled=!data.length;$('#share').onclick=()=>save(data,g+'-'+['evidence','staining','drivers'][i])
 let body=''
 if(!i)body='<small>All source records for '+g+', independent of the explorer filters.</small>'+a.slice().sort((x,y)=>Number(y.role==='caution')-Number(x.role==='caution')).map(r=>{
 const match=db.panglao.find(p=>p.label===r.label&&p.symbol===g)
 return '<article><div>'+pill(r.label,r.compartment)+pill(cap(r.role),r.role)+'</div><h3>'+esc(r.population)+'</h3><p>'+esc(r.context)+' · '+esc(r.method)+'</p>'+link(r.url,r.title)+'<p>'+r.source_id+' · '+esc(r.locator)+'</p><div class="meta">'+esc(r.dataset||'Accession unresolved')+'<br>'+r.evidence_id+'</div><details '+(r.role==='caution'?'open':'')+'><summary>Interpretation and cross-check</summary><p>'+esc(r.interpretation)+'</p>'+(r.role==='identity'?'PanglaoDB · '+match.result:'Excluded from broad panel')+'</details></article>'}).join('')
 if(i===1)body='<article><h3>Skin protein staining</h3><p>Human Protein Atlas v23 · Immunohistochemistry. Each row preserves the tissue label, staining level and reliability. Undetected staining does not rule out RNA expression.</p>'+(ihc.map(r=>'<div class="measure"><b>'+esc(cap(r.population))+'</b><span>'+r.level+'</span><small>'+r.tissue+'</small><span class="meta" style="grid-column:2">'+r.reliability+'</span></div>').join('')||'<p>No matching skin records in this release.</p>')+link(ref.hpa,'Human Protein Atlas')+'</article>'
 if(i===2)body='<article><h3>CellTypist · Adult Human Skin</h3><p>Position among the 100 largest positive gene weights for each model label. A smaller number means a higher rank in that label. No cell predictions were run.</p>'+(rank.map(r=>'<div class="measure"><b>'+esc(r.model_label)+'</b><span>#'+r.position+'</span><div class="rail"><i style="width:'+(101-r.position)+'%"></i></div></div>').join('')||'<p>No positive top-100 match. The gene may also be outside the feature set.</p>')+link('https://celltypist.org/models','Model registry')+'</article>'
 $('#inside').innerHTML='<div class="stack"><article><h3>'+esc(v.name)+'</h3><button class="askBio" data-explain-gene="'+esc(g)+'">Explain with ANNE ↗</button><p class="meta">'+v.hgnc_id+' · '+v.ensembl_gene_id+'</p><div class="inline">'+link(ref.genecards,'GeneCards')+link(ref.hpa,'Protein Atlas')+link(ref.hgnc,'HGNC')+'</div><small>Aliases · '+esc(([v.alias_symbol,v.prev_symbol].filter(Boolean).join('|')||'None recorded').replaceAll('|',', '))+'</small></article><div class="seg">'+['Papers & atlas','Protein','CellTypist'].map((t,j)=>'<button class="'+(i===j?'on':'')+'" onclick="show('+j+')">'+t+'</button>').join('')+'</div>'+body+'</div>'
 dlg.scrollTop=0
}

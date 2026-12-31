const routes=Object.fromEntries(db.pathways.map(p=>[p.id,p]))
const interpretations=Object.fromEntries(db.panel_notes.map(p=>[p.population,p]))
const bib07=Object.fromEntries(db.bibliography.map(p=>[p.id,p]))
const field07=Object.fromEntries(db.review_07.map(p=>[p.source_id,p]))
const pathWords=id=>routes[id].refs.split(' ').map(k=>bib07[k])
const contextPanels=id=>db.panel_notes.filter(n=>n.paths.split(' ').includes(id))
function readingCard(r){
 const note=interpretations[r.population]
 return '<p class="bioNote">'+esc(note.reading)+'</p><button class="pathChoice" onclick="openPanel(\''+esc(r.population)+'\')">Related biology · '+note.paths.split(' ').length+' <span>↗</span></button>'
}
const nodeArts={
 epi:'<g stroke="#b64554" stroke-width="1.5" fill="#ffc2ac"><path d="M3 44L7 25L23 23Q29 27 27 46Z"/><path d="M27 46L26 23L43 22L47 44Z"/><path d="M46 44L43 22L59 25L64 43Z"/><path fill="#ffdfae" d="M6 21L13 9L34 11L38 21ZM38 21L35 9L53 10L60 22Z"/></g><g fill="#a94966"><ellipse cx="16" cy="34" rx="4" ry="6"/><ellipse cx="36" cy="34" rx="4" ry="6"/><ellipse cx="54" cy="33" rx="4" ry="6"/></g>',
 vessel:'<g fill="none" stroke-linecap="round"><path d="M7 37Q30 38 38 24L51 7M37 25L61 31" stroke="#087f89" stroke-width="15"/><path d="M7 37Q30 38 38 24L51 7M37 25L61 31" stroke="#9ce6d9" stroke-width="11"/></g><path d="M20 31L24 41M39 12L49 21M51 23L48 35" stroke="#087f89" stroke-width="2" fill="none"/>',
 fiber:'<path d="M3 45Q15 27 28 22L21 3L39 17Q48 18 65 4Q58 21 43 28L59 44L34 34Z" fill="#86cfb7" stroke="#137564" stroke-width="2"/><ellipse cx="35" cy="25" rx="10" ry="6" fill="#147e77" transform="rotate(-25 35 25)"/>',
 immune:'<circle cx="32" cy="25" r="21" fill="#d1ccff" stroke="#7462d3" stroke-width="2"/><path d="M39 12Q19 6 18 25T39 39Q51 32 41 27Q33 25 41 21Z" fill="#8067c5"/><g fill="#aa8cea"><circle cx="46" cy="19" r="3"/><circle cx="28" cy="25" r="3"/><circle cx="35" cy="33" r="3"/></g>',
 hair:'<path d="M12 7Q12 41 27 45Q54 51 53 8" fill="#ffd6bc" stroke="#b65d56" stroke-width="3"/><path d="M23 2Q23 32 33 38Q49 36 40 3" stroke="#84475d" stroke-width="6" fill="none"/><ellipse cx="35" cy="41" rx="8" ry="5" fill="#339e94"/>',
 signal:'<g fill="#7aa7f6" stroke="#2c67b9" stroke-width="1.5"><circle cx="34" cy="24" r="8"/><circle cx="11" cy="10" r="6"/><circle cx="57" cy="10" r="5"/><circle cx="54" cy="41" r="5"/><circle cx="16" cy="40" r="5"/><path d="M16 13L27 20M41 19L53 13M40 29L50 38M21 37L27 30"/></g>'
}
function artType(t){
 if(/chemokin|signaling|expression|growth factor|cytokin|niche|angiop|VEGFR|CCL21|response|transcript|contact|matrix|laminin/i.test(t))return 'signal'
 if(/lymphatic|venul|vessel|drainage|endotheli/i.test(t))return 'vessel'
 if(/fibroblast|pericyte|glia|papilla|stroma/i.test(t))return 'fiber'
 if(/macrophage|dendritic|Treg|immune|lymphocyte|T cell|CD8|Langerhans|Th17/i.test(t))return 'immune'
 if(/follic|bulge/i.test(t))return 'hair'
 if(/epithe|epiderm|keratin|sebocyte|eccrine/i.test(t))return 'epi'
 return 'signal'
}
function wrap07(t,n){
 const a=['']
 for(const w of t.split(' ')){if(a.at(-1)&&a.at(-1).length+w.length>=n)a.push('');a[a.length-1]=(a.at(-1)+' '+w).trim()}
 return a
}
function chart07(id){
 const p=routes[id],seq=[p.first_step,p.middle_step,p.last_step]
 const dotted=['Marker overlap','Spatial observation','Spatial inference','Expression inference'].includes(p.basis)
 const key=dotted?'Dotted lines show associations or a review step.':'Arrows summarize the study sequence. They do not imply direct binding.'
 const title=wrap07(p.title,49),dy=(title.length-1)*29
 const ref=pathWords(id).map(s=>s.pmid?'PMID '+s.pmid:'DOI '+s.doi).join('   ·   ')
 function line(x,y,t,size,weight=500,col='#203354',anchor='start'){return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+col+'" font-size="'+size+'" font-weight="'+weight+'">'+esc(t)+'</text>'}
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 810 '+(346+dy)+'" role="img" aria-label="'+esc(p.title+'. '+seq.join('. ')+'. '+key)+'" font-family="Arial, sans-serif"><rect width="100%" height="100%" rx="23" fill="#f0f5ff"/>'+line(26,30,'ANNE-sc    /    '+id+'    ·    '+p.model+'    ·    '+p.basis,15,600,'#3d5f92')+title.map((s,i)=>line(26,68+i*29,s,25,700)).join('')+
 seq.map((t,i)=>{
 const x=25+i*264,y=89+dy,w=wrap07(t,17)
 return '<rect x="'+x+'" y="'+y+'" width="232" height="158" rx="18" fill="white"/><g transform="translate('+(x+81)+' '+(y+16)+')">'+nodeArts[artType(t)]+'</g>'+w.map((s,j)=>line(x+116,y+107-(w.length-1)*10+j*22,s,18,600,'#1d365d','middle')).join('')+(i<2?'<g transform="translate('+(x+236)+' '+(y+80)+')" fill="none" stroke="#4e6c97" stroke-width="2.5"><path d="M0 0H24" '+(dotted?'stroke-dasharray="3 4"':'')+'/>'+(dotted?'':'<path d="M17 -7L24 0 17 7"/>')+'</g>':'')
 }).join('')+line(26,277+dy,key,16)+line(26,303+dy,'Literature model only. A cluster marker list cannot show communication.',15,600,'#345487')+line(26,327+dy,ref,15,500,'#345487')+'</svg>'
}
function decision07(){
 const box=(x,y,t1,t2,bg='#fff',width=230)=>'<rect x="'+x+'" y="'+y+'" width="'+width+'" height="74" rx="15" fill="'+bg+'"/><text x="'+(x+width/2)+'" y="'+(y+31)+'" text-anchor="middle" font-weight="bold">'+t1+'</text><text x="'+(x+width/2)+'" y="'+(y+55)+'" text-anchor="middle" font-size="16">'+t2+'</text>'
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 810 454" role="img" aria-label="Decision tree for keratinocyte and lymphatic markers in one cluster. Compare individual cells, rule out artifacts and investigate spatial evidence." font-family="Arial, sans-serif" fill="#163354" font-size="17"><rect width="810" height="454" rx="22" fill="#edf4fc"/><text x="405" y="36" font-size="20" font-weight="bold" text-anchor="middle">Keratinocyte and lymphatic markers in one cluster</text>'+box(213,57,'Inspect individual cells','Where do the two programs appear?','#cce2ff',384)+'<g fill="none" stroke="#55789d" stroke-width="2.5"><path d="M405 131V158H140V190m265 -32H670V190M405 158V190 M140 264V307M405 264V307M670 264V307"/>'+[140,405,670].map(x=>'<path d="M'+(x-6)+' 181l6 8 6 -8 M'+(x-6)+' 298l6 8 6 -8"/>').join('')+'</g>'+box(25,190,'Scattered weak hits','Few unexpected reads')+box(290,190,'Same droplets','Two broad programs')+box(555,190,'Separate cells','Distinct marker sets')+box(25,307,'Check ambient RNA','Use raw droplets','#ffe8cc')+box(290,307,'Review doublets','Check depth by sample','#f5dcf0')+box(555,307,'Refine the clusters','Test spatial proximity','#cfefe5')+'<text x="405" y="409" font-size="15" text-anchor="middle">These checks can overlap. None establishes a signaling event.</text><text x="405" y="435" font-size="14" text-anchor="middle">ANNE-sc 0.7   ·   Methods   ·   PMID 33367645   ·   PMID 30954476   ·   PMID 35680885</text></svg>'
}
function saveChart(id){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([id==="QC"?decision07():chart07(id)],{type:'image/svg+xml'}))
 a.download='ANNE-sc-0.7-'+id+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function cite07(s){
 return '<div class="ref07">'+link(s.url,s.id+' · '+s.first_author+' · '+s.journal+' '+s.indexed_year)+'<p>'+esc(s.title)+'</p><small>'+esc(field07[s.id]?.locator||'Earlier atlas source · see original article')+(s.pmid?' · PMID '+s.pmid:' · DOI '+s.doi)+(s.cited_by==null?'':' · '+s.cited_by+' citations')+(s.local_study?' · Project overlap':'')+'</small></div>'
}
function pathBody(id,full=true){
 const p=routes[id]
 const svg=chart07(id)
 return '<div class="bioBody"><div class="item">'+pill(p.topic,'subtype')+'<button class="secondary" onclick="saveChart(\''+id+'\')">Save SVG ↓</button></div><div class="diagram07">'+svg+'</div><div class="smallFlow"><b>'+esc(p.title)+'</b><br>'+esc(p.model+' · '+p.basis)+'<p>'+esc([p.first_step,p.middle_step,p.last_step].join(p.basis.startsWith('Spatial')||p.basis==='Marker overlap'?' · ':' → '))+'</p></div><p>'+esc(p.result)+'</p>'+(p.genes?'<div class="signal07"><small>Context genes · no marker score</small><div class="chipset">'+p.genes.split(' ').map(g=>'<code>'+g+'</code>').join('')+'</div></div>':'')+'<div class="pair07"><section><b>Interpretation limit</b><p>'+esc(p.limit_text)+'</p></section><section><b>What to check</b><p>'+esc(p.next_check)+'</p></section></div><h3>Primary sources</h3>'+pathWords(id).map(cite07).join('')+'<small>Citation counts shown only where indexed</small>'+(full?'<div class="panelBack"><b>Related atlas panels</b><p>These links point to relevant biological contexts. Some papers studied a broader population or another species.</p><div class="chipset">'+contextPanels(id).map(n=>'<button class="chip" onclick="openPanel(\''+esc(n.population)+'\',\''+id+'\')">'+esc(n.label+' · '+n.population)+'</button>').join('')+'</div></div>':'')+'</div>'
}
function openPanel(pop,start){
 const note=interpretations[pop],ids=note.paths.split(' '),id=ids.includes(start)?start:ids[0]
 const sheet=$('#contextSheet')
 sheet.innerHTML='<div class="sheetbar"><button onclick="document.getElementById(\'contextSheet\').close()">Done</button><strong id="contextTitle">Subtype biology</strong></div><div class="panelDetail"><small>'+esc(note.label)+'</small><h2>'+esc(pop)+'</h2><p>'+esc(note.reading)+'</p><small>Marker sources · '+uniq(db.audit.filter(r=>r.role==="subtype"&&r.label===note.label&&r.population===pop).map(r=>r.source_id)).map(k=>link(bib07[k].url,k)).join(' · ')+'</small><p>Related studies may concern the wider lineage. They do not establish this interaction in your sample.</p><select id="panelPath" aria-label="Related study">'+ids.map(k=>'<option value="'+k+'" '+(k===id?'selected':'')+'>'+esc(routes[k].title)+'</option>').join('')+'</select><div id="contextResults">'+pathBody(id,false)+'</div></div>'
 $('#panelPath').onchange=e=>{$('#contextResults').innerHTML=pathBody(e.target.value,false)}
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0
}
function showReview07(){
 const d=$('#contextSheet')
 d.innerHTML='<div class="sheetbar"><button id="finishReview">Done</button><strong id="contextTitle">Mixed marker review</strong></div><div class="panelDetail">'+safeguard07()+pathBody('W3',false)+pathBody('W1',false)+'</div>'
 $('#finishReview').onclick=()=>d.close()
 d.showModal();d.scrollTop=0
}
function anatomy07(){
 const tiles=(n,y,h,offset,fill)=>Array.from({length:n},(_,i)=>{
  const x=16+i*31+offset
  return '<g transform="translate('+x+' '+(y+Math.sin(i)*3)+') rotate('+Math.sin(i)*6+')"><rect width="29" height="'+h+'" rx="9" fill="'+fill+'" stroke="#ffebd4" stroke-width="1.6"/><ellipse cx="14" cy="'+h/2+'" rx="5.8" ry="'+h*.24+'" fill="#954068" opacity=".75"/></g>'
 }).join('')
 return '<svg viewBox="0 0 460 252" role="img" aria-label="Illustration of a wound edge above a branching lymphatic capillary. A dashed line shows a possible signaling route, not a measured interaction."><rect width="460" height="252" fill="#e9f2fb" rx="19"/><path d="M0 100Q177 84 232 108T460 99V232Q460 252 440 252H20Q0 252 0 232Z" fill="#ffe9da"/>'+tiles(7,72,34,0,'#ed937c')+tiles(5,49,24,8,'#ffb88f')+tiles(4,35,15,0,'#ffd395')+tiles(4,72,32,304,'#ed937c')+tiles(3,48,23,328,'#ffb88f')+tiles(2,34,16,354,'#ffd395')+'<path d="M16 116Q95 99 184 113T312 112T444 112" fill="none" stroke="#c98886" stroke-width="3"/><path d="M48 176Q141 213 241 170T401 171M126 190L195 150M311 155L365 137" fill="none" stroke="#147d87" stroke-width="29" stroke-linecap="round"/><path d="M48 176Q141 213 241 170T401 171M126 190L195 150M311 155L365 137" fill="none" stroke="#98e4d8" stroke-width="21" stroke-linecap="round"/><path d="M199 106Q225 123 206 144" fill="none" stroke="#3648a4" stroke-width="3" stroke-dasharray="4 4"/><g fill="#233955" font-size="15" font-weight="600"><text x="17" y="23">Keratinocytes</text><text x="228" y="59">Wound edge</text><text x="238" y="136">VEGF-A?</text><text x="214" y="223">Lymphatic endothelium</text></g></svg>'
}
function safeguard07(){
 return '<div class="check07"><h3>Two lineages in one marker list?</h3><p>Inspect the original cells before proposing a signaling pathway.</p><div class="diagram07">'+decision07()+'</div><button class="secondary" onclick="saveChart(\'QC\')">Save decision tree ↓</button><ol><li><b>Check the two programs.</b> Compare KRT5, KRT14 and COL17A1 with PROX1, FLT4 and LYVE1. PDPN by itself is ambiguous.</li><li><b>Different cells in one cluster?</b> Inspect per-cell expression and re-cluster by sample. Check whether the apparent mixture disappears.</li><li><b>Both programs in the same droplets?</b> Review doublet scores, RNA content and ambient RNA. Recheck individual donors.</li><li><b>Two distinct populations remain?</b> Compare ligand and receptor localization, receiver response and spatial proximity. These support a hypothesis. Functional evidence is needed for causality.</li></ol><small>Methods · '+['C24','C25','C26'].map((k,i)=>link(bib07[k].url,['SoupX','Scrublet','Inference benchmark'][i])).join(' · ')+'</small></div>'
}
function biology(){
 app.innerHTML+='<div class="stack"><article class="hero07"><div><div class="caption">CELL BIOLOGY &nbsp; / &nbsp; '+db.pathways.length+' STUDY DIAGRAMS</div><h3>At the wound edge</h3><p>Could an epithelial signal reach a lymphatic vessel? Compare experimental evidence with other explanations for a mixed marker list.</p><div class="row"><button class="secondary" onclick="focus07(\'W1\')">VEGF-A</button><button class="secondary" onclick="focus07(\'W3\')">Why PDPN?</button><button class="secondary" onclick="go(4)">Subtype markers</button></div></div>'+anatomy07()+'</article><div class="card"><div class="filters">'+search('Gene, disease, cell or study')+select('bioTopic',uniq(db.pathways.map(p=>p.topic)),'All topics')+select('bioModel',uniq(db.pathways.map(p=>p.model)),'All models')+'<button class="reset" onclick="go(6)">Reset</button></div></div><div class="bioGrid"><aside id="studyPicker"></aside><article id="bioView"></article></div><div class="row"><button class="secondary" onclick="save(db.pathways,\'biology\')">Export '+db.pathways.length+' diagrams as data</button><button class="secondary" onclick="save(db.review_07,\'context-papers\')">New references ↓</button></div></div>'
 pickPaths()
}
function focus07(id){
 $('#q').value=$('#bioTopic').value=$('#bioModel').value=''
 pickPaths(id,true)
}
function pickPaths(choice,jump=false){
 const q=$('#q').value.trim().toLowerCase(),t=$('#bioTopic').value,m=$('#bioModel').value
 const list=db.pathways.filter(p=>(!t||p.topic===t)&&(!m||p.model===m)&&[...Object.values(p),...pathWords(p.id).flatMap(s=>[s.title,s.first_author,s.pmid,s.journal]),...contextPanels(p.id).map(n=>n.label+' '+n.population)].join(' ').toLowerCase().includes(q))
 const id=list.find(p=>p.id===choice)?.id||list[0]?.id
 $('#studyPicker').innerHTML='<button class="askBio" data-explain-path>Explain with ANNE ↗</button><div class="pickCount">'+list.length+' of '+db.pathways.length+' diagrams</div><select id="mobilePick" aria-label="Diagram">'+list.map(p=>'<option value="'+p.id+'" '+(p.id===id?'selected':'')+'>'+p.id+' · '+esc(p.title)+'</option>').join('')+'</select><div class="pickList">'+list.map(p=>'<button aria-pressed="'+(p.id===id)+'" onclick="pickPaths(\''+p.id+'\',true)"><small>'+p.id+' · '+esc(p.topic)+'</small><strong>'+esc(p.title)+'</strong></button>').join('')+'</div>'
 $('#mobilePick').onchange=e=>pickPaths(e.target.value,true)
 $('#bioView').innerHTML=id?pathBody(id)+safeguard07():'<h3>No diagrams found</h3><p>Try a broader search or clear the filters.</p>'
 const active=$('.pickList button[aria-pressed="true"]')
 if(active)active.parentElement.scrollTop=Math.max(0,active.offsetTop-120)
 if(jump)$('#bioView').scrollIntoView({block:'start'})
}

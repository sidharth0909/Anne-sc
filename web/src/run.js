let plan09=null
// Keep the current form and its results when switching atlas sections.
let analysis09=null
function replaceAnalysis09(plan){
 const root=analysis09?.root
 if(root&&(root.querySelector('#markerTable').value||root.querySelector('#bg09').value||
    [...root.querySelectorAll('input[type=file]')].some(input=>input.files.length))){
  if(!confirm('Clear current inputs and results? Download any results you want to keep first.'))return
 }
 analysis09=null
 plan09=plan
 go(5)
}
const live09=location.protocol==='http:'&&location.hostname==='127.0.0.1'
function supported09(q,ok){
 if(!['top','full','counts'].includes(q.input)||!['broad','subtype'].includes(q.goal))return []
 return ok.filter(m=>Object.hasOwn(engines09,m.id)&&(m.id!=='ora'||q.tissue==='skin'&&q.species!=='mouse'&&q.goal==='broad'))
}
function panel09(ok){
 const methods=supported09(case08,ok),rds=case08.input==='counts'
 $('#adOutput').insertAdjacentHTML('beforeend',`<article class="runner09">
 <div class="adEyebrow">LOCAL EXECUTION</div><h3>Send to Annotate</h3>
 ${methods.length?`<p>${rds?'Seurat RDS with raw RNA counts':'FindAllMarkers CSV or TSV'} · ${esc(text08('goal'))}. Select one or more workflows, or let Annotate use all compatible methods.</p>
 <div class="choose09">${methods.map(({id})=>`<label><input type="checkbox" value="${id}" ${id==="anne"?"":"checked"}>${engines09[id].name}</label>`).join('')}</div>
 <div class="row"><button class="primary" id="adSend">Use selected →</button><button class="secondary" onclick="pass09(null)">Automatic →</button></div>`:
 '<p>This setup is guidance only. Local runs support broad or within-lineage annotation from marker tables and raw RNA counts in Seurat RDS objects. Check the input, reference and goal.</p>'}
 <small>${ok.length-methods.length} eligible workflows available as guidance only. ${rds&&!live09?'Run python local/server.py to enable the local R worker.':''}</small></article>`)
 if($('#adSend')){
  const ids=()=>[...document.querySelectorAll('.choose09 input:checked')].map(x=>x.value)
  $('.choose09').onchange=()=>$('#adSend').disabled=!ids().length
  $('.choose09').onchange()
  $('#adSend').onclick=()=>pass09(ids())
 }
}
function pass09(ids){
 if(!ids||ids.every(k=>supported09(case08,advice08.available || advice08.ok).some(m=>m.id===k))){
  replaceAnalysis09({q:{...case08},ids})
 }
}
function restorePlan09(){
 if(!live09||!location.hash.startsWith('#plan='))return
 try{
  const {q,ids}=JSON.parse(decodeURIComponent(location.hash.slice(6)))
  if(!Object.keys(initial08).every(k=>typeof q[k]==='string'&&Object.hasOwn(fields08[k],q[k])))return
  const verified=Object.fromEntries(Object.keys(initial08).map(k=>[k,q[k]]))
  const eligible=supported09(verified,evaluate08(verified,db).ok)
  if(!eligible.length||ids!==null&&(!Array.isArray(ids)||!ids.every(k=>eligible.some(m=>m.id===k))))return
  case08=verified
  plan09={q:verified,ids}
  history.replaceState(null,'',location.pathname)
 }catch{}
}
function file09(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function safe09(rows){
 return rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='string'&&/^\s*[=@+\-\t\r]/.test(v)?"'"+v:v])))
}
async function request09(query,extra,cfg,exporting=false){
 const response=await fetch(exporting?'/api/export':'/api/run',{method:'POST',headers:{'X-Anne':'1.4','X-Setup':encodeURIComponent(JSON.stringify({...cfg,size:query.size}))},body:new Blob([query,...(extra?[extra]:[])])})
 if(!response.ok)throw Error((await response.json()).error||'The local worker rejected this request.')
 return exporting?response.blob():response.json()
}
function annotate(){
 if(analysis09){
  app.replaceChildren(analysis09.root)
  return
 }
 const q=plan09?.q,goal=q?.goal||'broad',rds=q?.input==='counts'
 const localLink='http://127.0.0.1:8770/Annotate.html'+(plan09?'#plan='+encodeURIComponent(JSON.stringify(plan09)):'')
 app.innerHTML=`<div id="run09">
 <div class="adTop"><div><div class="caption">ANNE-sc &nbsp; / &nbsp; 1.4 &nbsp; · &nbsp; LOCAL ANALYSIS</div><h2>Annotate clusters</h2><p>Upload a file, choose methods and run your analysis locally.</p></div>
 <svg aria-hidden="true" class="signature09" viewBox="0 0 290 152"><g stroke="#80e5ef" fill="none" stroke-width="1.6">${[28,74,120].map((y,i)=>`<path d="M40 ${y} C130 ${y} 121 74 219 74" opacity=".75"/><circle fill="${['#81efd8','#fff','#8cc4ff'][i]}" cx="40" cy="${y}" r="7"/>`).join('')}<circle cx="219" cy="74" r="42" stroke-dasharray="2 6"/><circle cx="219" cy="74" r="30" fill="#154685"/><path d="M205 74l10 10 18-21" stroke-linecap="round" stroke-width="5"/></g></svg></div>
 <div class="item setup09"><span>${q?`Advisor · ${esc(q.tissue==='skin'?fields08.disease[q.disease]:fields08.tissue[q.tissue])} · ${esc(fields08.species[q.species])} · ${esc(fields08.platform[q.platform])} · ${esc(fields08.goal[goal])}`:'Default · Adult human skin · Droplet RNA · Broad labels'}</span>
 <div class="row"><button id="clearRun09">Clear analysis</button>${q?'<button id="reset09">Clear plan</button>':''}<button onclick="go(7)">${q?'Edit in':'Open'} Advisor →</button></div></div>
 <div class="pair09">
 <article class="data09"><div class="adEyebrow">01 &nbsp; / &nbsp; DATA</div><h3>Upload data</h3>
 <div class="seg"><button id="csv09" ${q&&rds?'disabled':''}>FindAllMarkers</button><button id="rds09" ${q&&!rds?'disabled':''}>Seurat RDS</button></div>
 <div id="csvPane"><p>Use a CSV or TSV with <b>cluster</b> and <b>gene</b> columns. Optional columns include avg_log2FC and p_val_adj.</p>
 <input id="upload" type="file" accept=".csv,.tsv,.txt" aria-label="Marker file">
 <details id="paste12"><summary>Paste or inspect markers</summary><textarea aria-label="Marker table" id="markerTable" spellcheck="false" placeholder="cluster,gene,avg_log2FC,p_val_adj&#10;0,KRT14,2.8,0.0001"></textarea></details>
 <div class="row"><button class="secondary" id="example">Try sample data</button><button id="mixedExample">Mixed markers</button></div>
 <label class="check09"><input type="checkbox" id="full09" ${q?.input==='full'?'checked':''} ${q?'disabled':''}>Complete positive DEG list</label>
 <div id="bgPane"><label>Tested genes for enrichment<textarea id="bg09" placeholder="One symbol per line for a shared universe, or cluster,gene rows with a header"></textarea></label>
 <small>Include nonsignificant genes for each contrast. A top list cannot be used as the background.</small></div></div>
 <div id="rdsPane"><div class="notice09" id="local09">${live09?'Checking local installation…':`Run <code>python local/server.py</code> from the repository root. Keep the window open, then <a href="${esc(localLink)}">continue in the local app →</a>`}</div>
 <button class="secondary" id="demo09" hidden>Load synthetic query + reference</button>
 <label>Query · RNA counts<input id="query09" type="file" accept=".rds"></label>
 <details><summary>Cluster settings</summary>
 <label>Cluster metadata column<input id="cluster09" value="seurat_clusters" maxlength="120"></label>
 <small>Enter @idents for active identities. Use clustered, raw RNA counts.</small></details>
 <div id="refPane"><label>Independent reference · Optional<input type="file" id="reference09" accept=".rds"></label>
 <label>Reference label column<input id="label09" value="cell_type" maxlength="120"></label><small>Match tissue, assay, species and label depth. Use consistent label names. ${goal==='subtype'?'Restrict both objects to the same verified parent lineage.':''}</small></div>
 <label class="check09"><input id="trust09" type="checkbox">I trust the source of these RDS files.</label><small>R deserializes the files locally. Only use trusted objects. Combined limit 4 GiB.</small></div>
 </article>
 <article><div class="adEyebrow">02 &nbsp; / &nbsp; WORKFLOWS</div><h3>Select methods</h3>
 <div class="seg"><button id="best12">Recommended</button><button id="pick09">Custom</button><button id="auto09">All</button></div>
 <p id="intent09"></p><div id="methods09"></div>
 <div class="item"><label for="size">ANNE-sc markers</label>${select('size',['Top 20','Top 25','All markers'],'Markers per cluster',false)}</div>
 <button class="primary" id="run">Run annotation</button>
 <div role="status" aria-live="polite" id="feedback"></div></article></div>
 <div id="out"></div>
 <article><details><summary>How annotation and consensus work</summary>
 <p>ANNE-sc sorts positive fold changes and keeps adjusted p ≤ 0.05 when available. Otherwise use ranked positive symbols. Each matched gene receives 1 point or 1.5 with repeat paper support, divided by the number of competing panels using it. Require two hits, a repeated gene and a runner-up below 75% of the best score. Project sources, preprints and identified protein-only panels are excluded.</p>
 <p>Enrichment uses all qualifying positives regardless of the marker limit. One-sided hypergeometric P values are adjusted across panels per cluster by Benjamini–Hochberg. Require a single panel with q ≤ 0.05 and two hits. Both checks use the same skin evidence.</p>
 <p>Each cell classifier needs at least 60% of a cluster supporting one label. Seurat and SVM share the supplied reference. CellTypist classes are grouped by lineage. Consensus requires matching labels from at least two evidence sources and no contradictory call. Weak calls abstain. These cutoffs are exploratory. Review unresolved clusters, cell composition and donor effects.</p>
 <p>Data stay on your computer. ${link(live09?'RUN.md':'../../docs/RUN.md','Local workflow guide')}</p></details></article></div>`
 const root=app.querySelector('#run09')
 analysis09={root,scrollY:0}
 // Worker callbacks can finish while the form is detached.
 const $=selector=>root.querySelector(selector)
 const table=$('#markerTable'),feedback=$('#feedback'),out=$('#out')
 let isRDS=!!rds,best=!plan09,automatic=!!plan09&&!plan09.ids,chosen=new Set(plan09?.ids||Object.keys(engines09)),missing={r:live09?'Checking local worker…':'Start the local worker to run RDS files.'}
 let synthetic=false
 const file=k=>$('#'+k+'09').files?.[0]
 const clear=()=>{feedback.textContent='';out.chatRows=null;out.research13=null;out.innerHTML=''}
 const runKeys=()=>[...root.querySelectorAll('#methods09 input:checked')].map(x=>x.value)
 const all=q?supported09(q,evaluate08(q,db).ok).map(m=>m.id):Object.keys(engines09)
 function reason(k){
  if(!all.includes(k))return 'Outside the current Advisor plan.'
  if(!isRDS&&k!=='anne'&&k!=='ora')return 'Needs per-cell RNA counts in a Seurat RDS.'
  if(!isRDS&&k==='ora'&&(!$('#full09').checked||!$('#bg09').value.trim()))return 'Provide a complete DEG list and tested gene background.'
  if(isRDS){
   if(missing.r||missing[k])return missing.r||missing[k]
   if((k==='svm'||k==='seurat')&&!file('reference'))return 'Choose a labeled reference RDS.'
  }
  return ''
 }
 function refresh(){
  clear()
  for(const [id,on] of [['csv09',!isRDS],['rds09',isRDS],['best12',best],['auto09',automatic],['pick09',!automatic&&!best]]){
   $('#'+id).classList.toggle('on',on);$('#'+id).setAttribute('aria-pressed',on)
  }
  $('#demo09').hidden=!live09||!!q||!!file('query')||!!file('reference')||!!missing.r
  $('#csvPane').hidden=isRDS;$('#rdsPane').hidden=!isRDS
  $('#bgPane').hidden=!$('#full09').checked||!all.includes('ora')
  $('#refPane').hidden=!all.some(k=>k==='seurat'||k==='svm')
  const setup=q||{...initial08,disease:'other',input:isRDS?'counts':$('#full09').checked?'full':'top',ref:isRDS&&file('reference')?'match':'none',tested:isRDS||$('#bg09').value.trim()?'yes':'no'}
  const ranked=supported09(setup,evaluate08(setup,db).ok).map(m=>m.id).filter(k=>!reason(k))
  const picks=ranked.filter(k=>k!=='anne').slice(0,3)
  if(best)chosen=new Set(picks.length?picks:ranked)
  $('#intent09').textContent=best?(ranked.length?'Selected for your input and study settings. Change any checkbox to customize.':'Check the requirements below.') :automatic?'All compatible local methods will run.':'Check the methods to include in this run.'
  const off=[]
  const cards=uniq([...ranked,...Object.keys(engines09)]).map(k=>{
   const block=reason(k),m=engines09[k]
   const card=`<label class="method09 ${block?'off09':''}"><input type="checkbox" value="${k}" ${block||automatic?'disabled':''} ${!block&&(automatic||chosen.has(k))?'checked':''}><span><b>${m.name}</b><small>${esc(block||m.why)}</small></span></label>`
   if(block){off.push(card);return ''}
   return card
  })
  $('#methods09').innerHTML=cards.join('')+(off.length?'<details><summary>Unavailable methods ('+off.length+')</summary>'+off.join('')+'</details>':'')
  updateButton()
 }
 function updateButton(){
  const keys=runKeys()
  $('#size').closest('.item').hidden=!keys.includes('anne')
  $('#size').disabled=!keys.includes('anne')
  $('#run').textContent=keys.length?'Run '+keys.length+' method'+(keys.length===1?'':'s')+' →':'No compatible method selected'
  $('#run').disabled=!keys.length
 }
 if(q?.input==='full')$('#size').selectedIndex=2
 $('#clearRun09').onclick=()=>replaceAnalysis09(plan09)
 if(q)$('#reset09').onclick=()=>replaceAnalysis09(null)
 $('#methods09').onchange=e=>{chosen[e.target.checked?'add':'delete'](e.target.value);best=false;refresh()}
 $('#csv09').onclick=()=>{isRDS=false;refresh()}
 $('#rds09').onclick=()=>{isRDS=true;refresh()}
 $('#best12').onclick=()=>{best=true;automatic=false;refresh()}
 $('#auto09').onclick=()=>{best=false;automatic=true;refresh()}
 $('#pick09').onclick=()=>{best=false;automatic=false;refresh()}
 $('#full09').oninput=refresh
 $('#demo09').onclick=async()=>{
  const button=$('#demo09')
  button.disabled=true
  try{
   const demos=await Promise.all(['query','reference'].map(async key=>{
    const name='synthetic-'+key+'.rds',res=await fetch('/examples/'+name)
    if(!res.ok)throw Error('Demo files unavailable. Check the examples folder.')
    const files=new DataTransfer()
    files.items.add(new File([await res.blob()],name))
    return [key,files.files]
   }))
   if(analysis09?.root!==root||file('query')||file('reference'))return
   for(const [key,files] of demos)$('#'+key+'09').files=files
   $('#cluster09').value='seurat_clusters';$('#label09').value='cell_type'
   $('#trust09').checked=false
   refresh()
   feedback.textContent='Synthetic files loaded. Confirm file trust and press Run to try the local workflow.'
  }catch(e){feedback.textContent=e.message}finally{button.disabled=false}
 }
 function userTable(){
  if(synthetic){$('#bg09').value='';synthetic=false;refresh()}
  clear()
 }
 for(const id of ['query09','reference09'])$('#'+id).oninput=()=>{$('#trust09').checked=false;refresh()}
 table.oninput=userTable
 $('#bg09').oninput=()=>{synthetic=false;refresh()}
 for(const id of ['size','label09','cluster09','trust09'])$('#'+id).oninput=clear
 refresh()
 if(live09)fetch('/api/status').then(r=>r.json()).then(data=>{
  if(analysis09?.root!==root)return
  missing=data.missing;$('#local09').textContent=missing.r||'Local worker ready · R + Python';if(isRDS)refresh()
 }).catch(()=>{if(analysis09?.root===root){missing.r='Local worker unavailable. Restart python local/server.py.';$('#local09').textContent=missing.r;if(isRDS)refresh()}})
 $('#upload').onchange=async e=>{
  const control=e.target,f=control.files[0];userTable();table.value=''
  if(!f)return
  try{if(f.size>30000000)throw Error('Use a file under 30 MB.')
   const text=await f.text()
   if(control.files[0]===f){table.value=text;clear();feedback.textContent=f.name+' loaded'}
  }catch(e){feedback.textContent=e.message}
 }
 function sample(sets){
  $('#upload').value=''
  table.value='cluster,gene,avg_log2FC,p_val_adj\n'+sets.flatMap((set,i)=>set.split(' ').map((g,j)=>[i,g,4-j*.2,.001].join(','))).join('\n')
  synthetic=$('#full09').checked
  if(synthetic)$('#bg09').value=uniq([...sets.join(' ').split(' '),...db.genes.map(g=>g.symbol),...Array.from({length:5000},(_,i)=>'DEMO'+i)]).join('\n')
  refresh();$('#run').click();feedback.textContent='Synthetic example · '+feedback.textContent
 }
 $('#example').onclick=()=>sample(['KRT14 KRT5 COL17A1 DST KRT15','COL1A1 DCN LUM WIF1 APCDD1 COL18A1','VWF PECAM1 CDH5 CLDN5','CXCL10','KRT1 KRT10 KRT14 KRT5 KRT2','KRT14 COL17A1 KRT15 KRT5','DCN LUM COL1A1 COL1A2','COL3A1 DCN LUM WIF1','PECAM1 VWF KDR CLDN5','KDR CDH5 PECAM1 VWF'])
 $('#mixedExample').onclick=()=>sample(['KRT14 KRT5 COL17A1 PDPN','KRT14 KRT5 COL17A1 LYVE1 PROX1 FLT4 CCL21'])

 $('#run').onclick=async()=>{
  clear()
  const keys=runKeys(),limit=[20,25,0][$('#size').selectedIndex],query=file('query')
  let input,raw,background=new Map(),cfg
  try{
   if(!keys.length)throw Error('Choose at least one compatible method.')
   if(!isRDS){
    input=parseDEG(table.value)
    if(keys.includes('ora')){
     const bg=$('#bg09').value.trim()
     if(/^"?cluster"?[,\t]/i.test(bg))background=parseDEG(bg).data
     else{
      const shared=new Set(bg.toUpperCase().split(/[\s,]+/).filter(Boolean))
      for(const id of input.data.keys())background.set(id,shared)
     }
    }
   }else{
    if(!query)throw Error('Choose a query Seurat RDS.')
    if(!$('#trust09').checked)throw Error('Confirm that you trust the RDS files before continuing.')
    const ref=keys.some(k=>['svm','seurat'].includes(k))?file('reference'):null
    if(query.size+(ref?.size||0)>4*1024**3)throw Error('Combined RDS limit is 4 GiB.')
    cfg={cluster:$('#cluster09').value.trim(),label:$('#label09').value.trim(),methods:keys,trusted:true}
    if(!cfg.cluster||ref&&!cfg.label)throw Error('Check the cluster and reference fields.')
    $('.pair09').inert=true
    feedback.textContent='Running locally… Large datasets may take several minutes. Keep this tab open.'
    raw=await request09(query,ref,cfg)
    if(analysis09?.root!==root)return
    input=readMarkers11(raw,cfg.cluster,background)
   }
   const rows=analyze09(input,keys,goal,limit,background,raw)
   const failed=keys.filter(k=>rows.every(r=>r.calls[k].error))
   if(failed.length===keys.length)throw Error(failed.map(k=>engines09[k].name+' · '+rows[0].calls[k].detail).join(' / '))
   feedback.textContent=rows.length+' clusters · '+input.info
   showResults09(root,rows,keys,{input,raw,query,cfg,limit,goal,automatic,q,filters:input.info})
  }catch(e){feedback.textContent=e.message||'Run failed.'}
  finally{root.querySelector('.pair09').inert=false}
 }
}
function showResults09(root,rows,keys,opts){
 const $=selector=>root.querySelector(selector)
 const {raw,query,cfg,goal,limit,automatic,q,filters}=opts
 const count=rows.filter(r=>r.status==='Agreement').length
 const errors=uniq(rows.flatMap(r=>keys.filter(k=>r.calls[k].error).map(k=>engines09[k].name+' · '+r.calls[k].detail)))
 const summary=rows.map(r=>({cluster:r.cluster,consensus:r.consensus,status:r.status,candidate:r.candidate,
  ...Object.fromEntries(keys.map(k=>[k,r.calls[k].label])),reason:r.why,context:r.mixed,
  ...Object.fromEntries(keys.map(k=>[k+'_detail',r.calls[k].detail])),
  subtype:r.marker?.subtype||'',broad_evidence:r.marker?.broad_candidates||'',subtype_evidence:r.marker?.subtype_candidates||'',state:r.marker?.state_hits||'',
  goal,marker_limit:keys.includes('anne')?limit||'All':'',filters,version:'1.4'}))
 const el=$('#out')
 el.chatRows=summary
 const datasetKey=raw?.hashes?.query||$('#markerTable').value
 el.research13={markers:opts.input.data,hash:globalThis.crypto?.subtle?crypto.subtle.digest('SHA-256',new TextEncoder().encode(datasetKey+'\n'+JSON.stringify([keys,goal,limit,raw?.hashes,summary]))).then(bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')):Promise.resolve('temporary-'+Math.random())}
 const colorOf=s=>s==='Agreement'?'identity':s==='Conflict'||s==='Review'?'caution':s==='Unresolved'?'state':'atlas'
 const note=raw?.celltypist?`CellTypist matched ${raw.celltypist.features} of ${raw.celltypist.model_features} model genes. Verify coverage before interpreting labels.`:''
 const links=keys.map(k=>db.advisor_methods.find(m=>m.id===k))
 el.innerHTML=`<article class="results09"><div class="adEyebrow">03 &nbsp; / &nbsp; RESULTS</div>
 <div class="item"><h2>ANNE-Consensus</h2><div class="row"><button id="download" class="primary">Cluster CSV ↓</button>
 ${raw?'<button id="cells09" class="secondary">Cells CSV ↓</button><button id="object09" class="secondary">Annotated RDS ↓</button>':''}
 <button id="report09" class="secondary">Run report ↓</button><button id="visualize09" class="secondary">Visualize marker profiles</button></div></div>
 <div class="counts09">${[[rows.length,'Clusters'],[count,'Agreement'],[rows.length-count,'Need review'],[keys.length,'Methods requested']].map(([v,k])=>`<div><b>${v}</b>${k}</div>`).join('')}</div>
 <p>${esc(fields08.goal[goal])} · ${esc(filters)}. A candidate becomes a consensus label only with support from two evidence sources and no conflict.</p>
 ${note?'<p>'+esc(note)+'</p>':''}
 ${errors.length?'<div class="notice09"><b>Incomplete methods</b><p>'+errors.map(esc).join('<br>')+'</p></div>':''}
 <div class="scroll09"><table><thead><tr><th>Cluster</th>${keys.map(k=>'<th>'+engines09[k].name+'</th>').join('')}<th>Candidate</th><th>Consensus</th><th>Evidence</th></tr></thead>
 <tbody>${rows.map((r,i)=>`<tr><td><button data-review="${i}">${esc(r.cluster)} ↘</button></td>${keys.map(k=>'<td>'+esc(r.calls[k].error?'Failed':r.calls[k].label)+'</td>').join('')}<td>${esc(r.candidate)}</td><td><b>${esc(r.consensus)}</b></td><td>${pill(r.status,colorOf(r.status))}</td></tr>`).join('')}</tbody></table></div>
 <p id="exportStatus" role="status"></p>
 <details><summary>Methods and references</summary>${links.map(m=>`<p><b>${engines09[m.id].name}</b> · ${esc(m.rationale)} ${esc(m.caveat)}</p><div class="adRefs">${cite08(m.sources)}</div>`).join('')}</details></article>
 <div class="grid">${rows.map((r,i)=>{
 const m=r.marker
 return `<article id="detail09-${i}"><div class="item"><strong>Cluster ${esc(r.cluster)}</strong>${pill(r.status,colorOf(r.status))}</div>
 <h3>${esc(r.candidate)}</h3><p>${esc(r.why)}</p>
 ${m&&goal==='broad'&&m.subtype!==no09?'<small>ANNE-sc subtype candidate · '+esc(m.subtype)+'</small>':''}
 ${m?.state_hits?'<p>'+esc(m.state_hits)+'</p>':''}
 ${r.mixed?'<div class="mix07"><b>'+esc(r.mixed)+'</b><p>Inspect individual cells. This combination cannot demonstrate communication.</p><button class="pathChoice" onclick="showReview07()">Check the wound example →</button></div>':''}
 <button class="askBio" data-explain-cluster="${i}">Explain with ANNE ↗</button><details><summary>Review evidence</summary>
 ${keys.map(k=>`<p><strong>${engines09[k].name} · ${esc(r.calls[k].label)}</strong><br>${esc(r.calls[k].detail)}</p>`).join('')}
 ${m?'<p>'+esc(m.broad_candidates||'No broad marker match')+'</p><p>'+esc(m.subtype_candidates||'No subtype ranking')+'</p>':''}
 </details></article>`}).join('')}</div>`
 for(const b of el.querySelectorAll('[data-review]'))b.onclick=()=>{
  const target=$('#detail09-'+b.dataset.review)
  target.querySelector('details').open=true;target.scrollIntoView({block:'center'})
 }
 $('#download').onclick=()=>save(safe09(summary),'clusters')
 $('#visualize09').onclick=()=>{fromRun10(opts,rows,keys);go(8)}
 $('#report09').onclick=()=>download08('ANNE-run.json',JSON.stringify({version:'1.4',mode:automatic?'Automatic':'Selected',goal,advisor:q||null,assumption:q?undefined:'Adult human skin, droplet RNA',filters,limit,methods:links.map(m=>({id:m.id,why:engines09[m.id].why,source:engines09[m.id].family,limits:m.caveat,validation:m.validation,publications:m.sources.split(' ').map(k=>bib07[k].url)})),settings:cfg,versions:raw?.versions,hashes:raw?.hashes,issues:errors,results:rows},null,2))
 if(raw){
  const lookup=new Map(rows.map(r=>[r.cluster,r]))
  $('#cells09').onclick=()=>save(safe09(raw.cells.map((cell,i)=>{
   const cluster=raw.clusters[i],r=lookup.get(cluster)
   return {cell,cluster,...Object.fromEntries(keys.filter(k=>raw[k]).map(k=>[k,raw[k].label[i]])),seurat_score:raw.seurat?.score[i]??'',cluster_candidate:r.candidate,cluster_consensus:r.consensus,status:r.status}
  })),'cells')
  const btn=$('#object09'),msg=$('#exportStatus')
  btn.onclick=async()=>{
   btn.disabled=true;msg.textContent='Preparing a new Seurat object locally…'
   try{
    const blob=await request09(query,JSON.stringify({annotations:rows.map(({cluster,status,candidate,consensus})=>({cluster,status,candidate,consensus}))}),{...cfg,hash:raw.hashes.query},true)
    if(!el.contains(btn))return
    file09(blob,'ANNE-annotated.rds');msg.textContent='Added ANNE_candidate, ANNE_consensus and ANNE_status to a copy.'
   }catch(e){msg.textContent=e.message}finally{btn.disabled=false}
  }
 }
 if(root.isConnected)el.scrollIntoView?.({behavior:'smooth',block:'start'})
}

function readMarkers11(raw,field,background=new Map()){
    const input={detection:new Map(),data:new Map([...new Set(raw.clusters)].map(id=>[id,new Map()])),info:raw.cells.length+' cells · '+field,issues:new Map()}
    for(const m of raw.markers){
     if(m.error){input.issues.set(m.cluster,m.error);continue}
     input.data.set(m.cluster,new Map(m.genes.map((g,i)=>[g.toUpperCase(),m.fc[i]])))
     if(m.delta)input.detection.set(m.cluster,new Map(m.genes.map((g,i)=>[g.toUpperCase(),m.delta[i]])))
     if(m.background)background.set(m.cluster,new Set(m.background.map(g=>g.toUpperCase())))
    }
    return input
}

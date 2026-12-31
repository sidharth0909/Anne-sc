// Rule eligibility remains authoritative. Only display strings from study controls are sent.
function comparison12(m){
 const q=case08
 const id=m.id==='rctd'?'SP':q.input==='panel'?'XE':['anne','ora','sctype','sccatch'].includes(m.id)?'DE':
 q.goal==='rare'||q.tissue==='blood'||m.id==='scgate'?'IM':
 ['actinn','celltypist','scpred','scn'].includes(m.id)?'UN':['scanvi','seurat','scmap'].includes(m.id)?'OP':'AB'
 return bench08[id]
}
function block12(m){
 const b=comparison12(m)
 return '<section class="evidence12"><b>Relevant comparison · '+esc(b.lens)+'</b><p>'+esc(b.finding)+'</p><p>'+esc(b.boundary)+'</p>'+link(b.resource,b.title)+'<div id="rag-'+m.id+'"></div></section>'
}
function attach12(ok){
 if(!ok.length)return
 const area=$('#adOutput')
 area.insertAdjacentHTML('beforeend','<article class="hybrid12"><div class="adEyebrow">ANNE-ADVISOR · LOCAL AI</div><h3>Evidence behind your shortlist</h3><p id="status12" role="status"></p><details><summary>How this works</summary><p>Rules determine workflow compatibility and order. A logistic regression trained on curated paper links and a text search rank evidence. Qwen chooses a follow-up from the cited limitations and validation checks. No expression data are used. Scores do not measure annotation accuracy.</p>'+link('https://pubmed.ncbi.nlm.nih.gov/41045508/','Benchmark design review · Cao et al.')+'</details></article>')
 const status=$('#status12')
 if(!live09){status.innerHTML='Rules and citations available offline. <a href="http://127.0.0.1:8770/Advisor.html">Open the local advisor →</a>';return}
 status.textContent='Ranking local research…'
 const study=Object.fromEntries(visible08().map(k=>[k,text08(k)]))
 const methods=Object.fromEntries(ok.map(m=>[m.id,comparison12(m).id]))
 async function request(body){
  const res=await fetch('/api/advisor',{method:'POST',headers:{'Content-Type':'application/json','X-Anne':'1.4'},body:JSON.stringify({study,...body})})
  const data=await res.json()
  if(!res.ok)throw Error(data.error)
  return data
 }
 request({methods}).then(d=>{
  if(!status.isConnected)return
  status.textContent=d.papers+' papers · '+d.links+' training links · '+(d.installed?'Local Qwen model available on this computer':'Local model unavailable. Evidence ranking only.')
  if(d.installed&&ok.length>1){
   const short=ok.slice(0,3),panel=status.parentElement
   const btn=document.createElement('button'),note=document.createElement('div')
   btn.className='secondary';btn.textContent='Compare top '+short.length+' with Qwen'
   note.setAttribute('role','status');panel.append(btn,note)
   btn.onclick=async()=>{
    btn.disabled=true;note.textContent='Comparing linked evidence locally…'
    try{
     const reply=await request({compare:true,methods:Object.fromEntries(short.map(m=>[m.id,methods[m.id]]))})
     const pick=short.find(m=>m.id===reply.choice),b=comparison12(pick)
     if(!pick)throw Error()
     pick.second=true
     note.innerHTML='<h4>Qwen second opinion · '+esc(pick.name)+'</h4><p><b>Why it fits</b> · '+esc(pick.why+' '+pick.rationale)+'</p><p>'+esc(pick.caveat)+'</p><div class="adRefs">'+cite08(pick.sources)+'</div>'+benchBlock08(b,true)+'<small>Compared '+esc(short.map(m=>m.name).join(', '))+'. The rationale is curated. Your initial ranking and selections are unchanged.</small>'
     btn.hidden=true
    }catch{note.textContent='Comparison unavailable. The original shortlist remains active.';btn.disabled=false}
   }
  }
  for(const m of ok){
   const rec=m.retrieved=d.items[m.id],node=$('#rag-'+m.id)
   const best=bib07[rec.linked[0]]
   node.innerHTML='<h4>Highest-ranked linked paper</h4>'+link(best.url,best.title)+'<p>'+esc(best.first_author+' · '+best.journal+' · PMID '+best.pmid)+'</p>'+
    rec.context.map(id=>'<details><summary>Related reading · Search match</summary>'+link(bib07[id].url,bib07[id].title)+'<p>Context only. This result may cover a different method or tissue.</p></details>').join('')+
    (d.installed?'<button class="secondary">Prioritize a check with Qwen</button><p role="status"></p>':'')
   const button=node.querySelector('button')
   if(button)button.onclick=async()=>{
    button.disabled=true
    const note=button.nextElementSibling
    note.textContent='Reading the retrieved evidence locally…'
    try{
     const reply=await request({methods:{[m.id]:rec.benchmark},explain:m.id})
     rec.text=reply.items[m.id].text
     note.textContent='Qwen’s priority for this setup · '+rec.text
     button.hidden=true
    }catch{note.textContent='Local inference failed. Use the cited checks above.';button.disabled=false}
   }
  }
 }).catch(()=>{status.textContent='Evidence ranking unavailable. The rule-based recommendations and cited comparisons remain available.'})
}
function report12(parts,m){
 const b=comparison12(m)
 if(m.second)parts.push("**Qwen second opinion** Selected among the first three or fewer eligible workflows. Curated explanation above.")
 parts.push('**Benchmark context** ['+b.title+']('+b.resource+') '+b.finding+' '+b.boundary)
 if(m.retrieved){
  const r=m.retrieved
  parts.push('**ML-ranked linked papers** '+r.linked.map(id=>'['+id+']('+bib07[id].url+')').join(' · '))
  if(r.context.length)parts.push('**Related reading only** '+r.context.map(id=>'['+bib07[id].title+']('+bib07[id].url+')').join(' '))
  if(r.text)parts.push('**Local Qwen selection** '+r.text)
 }
}

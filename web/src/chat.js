;(()=>{
 const pages=['Markers','Cell types','Studies','Sources','Subtypes','Annotate','Biology','Advisor','Visualize']
 const box=document.createElement('aside')
 box.id='ask12'
 box.innerHTML=[
 '<button class="primary" id="toggle12" aria-expanded="false" aria-controls="talk12">Ask ANNE</button>',
 '<section hidden id="talk12" aria-label="Ask ANNE">',
 '<div class="item"><strong>Ask ANNE</strong><button id="prefs13">Settings</button><button id="close12" aria-label="Close chat">✕</button></div>',
 '<div class="seg nav13"><button class="on">Chat</button><button>History</button></div>',
 '<div id="preferences13" hidden><label>Research interest<input id="focus13" placeholder="e.g. autoimmune skin" maxlength="60"></label><label>Preferred workflow<select id="workflow13"><option>R / Seurat</option><option>Python / Scanpy</option><option>Either</option></select></label>',
 '<label><input type="checkbox" id="save13"> Save conversations in this browser</label>',
 '<small>Saved chats may include result summaries and stay in this browser. Omit identifiers.</small></div>',
 '<div class="item" id="control13"><small id="scope13"></small><select id="style13" aria-label="Explanation depth"><option>Simple</option><option selected>Research</option><option value="Critical">Critical review</option></select></div>',
 '<div role="log" aria-live="polite" id="log12"></div><div id="archive13" hidden></div>',
 '<div class="row" id="prompts13"><button id="simple12">Explain this page</button><button id="next12">What next?</button><button id="clear12">New chat</button></div>',
 '<form><input aria-label="Question" required maxlength="400" placeholder="Ask about a gene, paper or cluster"><button class="primary">Send</button></form>',
 '<small id="notice13">Local LLM · Check claims against linked evidence.</small></section>'
 ].join('')
 document.body.append(box)
 const panel=$('#talk12'),log=$('#log12'),input=panel.querySelector('form input'),toggle=$('#toggle12'),archive=$('#archive13')
 const pref=['focus13','workflow13','save13','style13']
 const prefix='anne13.thread.'
 let scope='',active,epoch=0,last,token=0,pending=false
 const out=()=>$('#out')
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 const notice=t=>$('#notice13').textContent=t
 function store(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{notice('Storage unavailable or full. Export this chat to keep it.')}}
 const settings=read('anne13.preferences')||{}
 for(const id of pref){
  const el=$('#'+id),prop=el.type==='checkbox'?'checked':'value'
  if(id in settings)el[prop]=settings[id]
  el.onchange=()=>{settings[id]=el[prop];store('anne13.preferences',settings);if(id==='save13')start()}
 }
 function threads(){
  try{return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(read).filter(Boolean).sort((a,b)=>b.modified-a.modified)}catch{return []}
 }
 function persist(){
  active.modified=Date.now()
  if($('#save13').checked&&active.turns.length)store(prefix+active.id,active)
 }
 function start(t){
  epoch++;busy(false)
  active=t||{id:Date.now()+'-'+Math.random(),scope,turns:[],memory:{}}
  input.value='';log.replaceChildren()
  for(const turn of active.turns)render(turn,log)
  log.scrollTop=log.scrollHeight
 }
 function sync(){
  const dataset=out()?.research13||null
  if(last!==dataset){
   last=dataset
   const id=++token
   const switchTo=k=>{
    if(token!==id)return
    scope=k
    start($('#save13').checked&&threads().find(t=>t.scope===k))
    show(0);label()
   }
   if(dataset){scope='';epoch++;busy(true);dataset.hash.then(switchTo)}
   else switchTo('project')
  }
  label()
 }
 function label(){
  $('#scope13').textContent=pages[mode]+' · '+(!scope?'Opening…':scope==='project'?'Project':'Run '+scope.slice(0,7))
  $('#simple12').textContent=out()?.chatRows?'Simplify results':'Explain this page'
 }
 function busy(v){pending=v;for(const b of panel.querySelectorAll('form button,#simple12,#next12'))b.disabled=v}
 function open(on){sync();panel.hidden=!on;toggle.hidden=on;toggle.setAttribute('aria-expanded',on);if(on)show(0);(on?input:toggle).focus()}
 toggle.onclick=()=>open(true)
 $('#close12').onclick=()=>open(false)
 $('#clear12').onclick=()=>start()
 $('#prefs13').onclick=()=>$('#preferences13').hidden=!$('#preferences13').hidden
 panel.onkeydown=e=>{if(e.key==='Escape')open(false)}
 new MutationObserver(sync).observe(app,{childList:true,subtree:true})
 function line(s,cls='',target=log){const el=document.createElement('div');el.className=cls;el.textContent=s;target.append(el);return el}
 function action(t,fn,parent){const b=document.createElement('button');b.textContent=t;b.onclick=fn;parent.append(b)}
 function link13(parent,text,url){
  if(!/^https?:\/\//i.test(url))return
  const a=document.createElement('a');a.href=url;a.textContent=text;a.target='_blank';a.rel='noopener noreferrer';parent.append(a)
 }
 function render(turn,parent){
  line(turn.question,'user12',parent)
  const el=line(turn.reply||'','response13',parent)
  const refs=turn.references||[]
  const papers=document.createElement('details')
  const title=document.createElement('summary')
  title.textContent=(turn.explicitCitations?'Sources for cited records':'Retrieved papers for review')+' · '+refs.length
  papers.append(title)
  const nodes=new Map()
  for(const r of refs){
   const div=line('','paper13',papers);nodes.set(r.id,div)
   link13(div,'['+r.id+'] '+r.title,r.url)
   line([r.first_author,r.journal,r.indexed_year||r.year,r.kind,r.local_study?'Project study':''].filter(Boolean).join(' · '),'meta13',div)
   if(r.pmid)link13(div,'PMID '+r.pmid,'https://pubmed.ncbi.nlm.nih.gov/'+r.pmid+'/')
   if(r.doi)link13(div,'DOI '+r.doi,'https://doi.org/'+r.doi)
   if(r.locations?.length)line(r.locations.join('\n'),'meta13',div)
  }
  for(const c of turn.cards||[]){
   const section=document.createElement('section')
   section.className='fact13'
   line(c.title,'title13',section);line(c.text,'body13',section)
   for(const k of c.ids||[])if(nodes.has(k))action('['+k+']',()=>{papers.open=true;nodes.get(k).scrollIntoView({block:'nearest'})},section)
   if(c.url)link13(section,'Open source ↗',c.url)
   el.append(section)
  }
  if(refs.length)el.append(papers)
  for(const src of turn.reading||[])link13(el,src.title+' ↗',src.url)
  if(turn.retrieval?.length){
   const info=document.createElement('details'),header=document.createElement('summary')
   header.textContent='Evidence inspected · '+turn.retrieval.length
   info.append(header)
   for(const item of turn.retrieval)line('['+item.number+'] '+item.title+(item.cited?' · cited':'')+(item.excerpt?' — '+item.excerpt:''),'meta13',info)
   el.append(info)
  }
  if(turn.trace)line(turn.trace,'meta13',el)
 }
 async function post(data){
  if(!live09)throw Error('Start the server with python local/server.py.')
  const res=await fetch('/api/chat',{method:'POST',headers:{'X-Anne':'1.4','Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!res.ok)throw Error((await res.json()).error||'Local service unavailable. Check the server terminal.')
  return res.json()
 }
 function show(i){
  panel.querySelectorAll('.nav13 button').forEach((b,j)=>b.classList.toggle('on',i===j))
  for(const e of [log,$('#control13'),$('#prompts13'),panel.querySelector('form')])e.hidden=i!==0
  archive.hidden=i===0;archive.replaceChildren()
  if(i===1){
   const all=threads()
   if(!all.length)line('No saved conversations yet.','meta13',archive)
   for(const t of all){
    const block=line('','paper13',archive)
    line(t.turns[0].question,'title13',block)
    line((t.scope==='project'?'Project':'Run '+t.scope.slice(0,7))+' · '+new Date(t.modified).toLocaleString(),'meta13',block)
    action(t.scope===scope?'Resume':'Read',()=>{
     if(t.scope===scope){start(t);show(0);persist()}
     else {archive.replaceChildren();line('Archived results · Read only. Load the same dataset and settings to resume.','meta13',archive);for(const x of t.turns)render(x,archive)}
    },block)
    action('Export',()=>download08('ANNE-chat.json',JSON.stringify(t,null,2)),block)
    action('Delete',()=>{if(!confirm('Delete this saved chat?'))return;localStorage.removeItem(prefix+t.id);if(t.id===active.id)start();show(1)},block)
   }
  }
 }
 panel.querySelectorAll('.nav13 button').forEach((b,i)=>b.onclick=()=>show(i))
 // The client supplies live facts only. All answers come from the local model.
 function snapshot(){
  const facts={page:pages[mode],controls:[],selected:[],counts:[]}
  const visible=e=>!e.closest('[hidden]')&&e.getClientRects().length>0
  const text=e=>e.textContent.replace(/\s+/g,' ').trim().slice(0,100)
  for(const el of app.querySelectorAll('select,button,summary,input[type=checkbox]')){
   if(!visible(el))continue
   if(el.tagName==='SELECT'){
    facts.selected.push([el.id,el.selectedOptions[0]?.textContent])
    continue
   }
   if(el.matches('[data-gene],[data-review],.askBio,.pathChoice,.pickList button'))continue
   const name=el.tagName==='INPUT'?text(el.closest('label')||el):text(el)
   if(!name)continue
   if(el.checked||el.classList.contains('on'))facts.selected.push(name)
   if(!facts.controls.includes(name)&&facts.controls.length<22)facts.controls.push(name)
  }
  for(const el of app.querySelectorAll('#count,#libraryCount,#out>.stack>.item b,.pickCount'))facts.counts.push(text(el))
  if(mode===7)facts.advisor={settings:Object.fromEntries(visible08().map(k=>[keys08[k],text08(k)])),eligible:advice08.ok.map(m=>m.name),blocked:advice08.blocked.map(m=>[m.name,m.blocked])}
  if(mode===6)facts.diagram=$('#mobilePick')?.value
  if(mode===5)facts.input=$('#csvPane').hidden?'Seurat RDS':'FindAllMarkers'
  return {page:facts.page,selected:facts.selected,counts:facts.counts,input:facts.input,diagram:facts.diagram,advisor:facts.advisor,controls:facts.controls}
 }
 async function resolve(question,custom){
  if(!live09)throw Error('Ask ANNE requires the local model. Run python local/server.py and open the loopback page.')
  const history=active.turns.slice(-5).map(t=>({question:t.question,answer:t.reply||t.cards?.map(c=>c.text).join(' '),page:t.page}))
  const el=out(),rows=el?.chatRows
  const request={question,history,page:snapshot(),style:$('#style13').value,workflow:$('#workflow13').value,focus:$('#focus13').value,...custom}
  if(rows){
   const ids=rows.map(r=>String(r.cluster))
   const priority=new Set([String(custom.rowId),...ids.filter(id=>question.split(/[^a-z0-9_.-]+/i).includes(id)),active.memory?.cluster])
   request.run={total:rows.length,agreement:rows.filter(r=>r.status==='Agreement').length,
    clusters:[...rows].sort((a,b)=>Number(priority.has(String(b.cluster)))-Number(priority.has(String(a.cluster)))).slice(0,50).map(r=>({
     id:String(r.cluster).slice(0,80),status:r.status,candidate:r.candidate,consensus:r.consensus,reason:r.reason?.slice(0,200),
     markers:[...(el.research13.markers.get(r.cluster)||[])].sort((a,b)=>b[1]-a[1]).slice(0,60).map(x=>x[0].slice(0,40)),
     methods:Object.fromEntries(Object.keys(engines09).filter(k=>k in r).map(k=>[k,r[k]]))
    }))}
  }
  return post(request)
 }
 async function ask(question,custom={}){
  if(!question.trim()||pending)return
  sync()
  if(!scope)return
  const current=epoch
  input.value='';line(question,'user12')
  const waiting=line('Reading context and generating locally…','meta13')
  log.scrollTop=log.scrollHeight;busy(true)
  const started=Date.now()
  const timer=setInterval(()=>{waiting.textContent='Generating locally · '+Math.floor((Date.now()-started)/1000)+'s'},1000)
  try{
   const data=await resolve(question,custom)
   if(current!==epoch)return
   const turn={question,page:pages[mode],...data}
   active.turns.push(turn)
   active.memory=data.memory||{}
   persist()
   waiting.previousElementSibling.remove();waiting.remove()
   render(turn,log)
   log.lastElementChild.scrollIntoView({block:'nearest'})
  }catch(e){waiting.textContent=e.message}
  finally{clearInterval(timer);if(epoch===current)busy(false)}
 }
 panel.querySelector('form').onsubmit=e=>{e.preventDefault();ask(input.value)}
 $('#simple12').onclick=()=>ask(out()?.chatRows?'Simplify results':'Explain this page in simple terms.')
 $('#next12').onclick=()=>ask('What should I check next on this page?')
 document.addEventListener('click',async e=>{
  const b=e.target.closest('.askBio')
  if(!b)return
  const d=b.dataset
  if(dlg.open)dlg.close()
  open(true)
  if(!scope&&last)await last.hash
  if(pending){notice('Please wait for the current answer.');return}
  if(d.explainGene)ask('What is '+d.explainGene+'?')
  if(d.explainPanel)ask('Explain '+d.explainPanel,{panel:[d.parent,d.explainPanel]})
  if(d.explainCluster!==undefined){
   const id=out().chatRows[Number(d.explainCluster)].cluster
   ask('Explain cluster '+id,{rowId:id})
  }
  if(d.explainPath!==undefined)ask('Explain this connection',{path:$('#mobilePick').value})
 })
 sync()
})()

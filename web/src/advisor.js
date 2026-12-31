let case08={...initial08},advice08
const keys08={disease:'Disease or context',tissue:'Tissue',species:'Organism and age',biopsy:'Biopsy',condition:'Sample status',input:'Available data',platform:'Technology',goal:'Annotation goal',ref:'Labeled reference',workflow:'Preferred workflow',panels:'Marker resources',tested:'DE test background'}
const bench08=Object.fromEntries(db.advisor_benchmarks.map(x=>[x.id,x]))
fields08.disease=Object.fromEntries(db.advisor_context.map(x=>[x.id,x.name]))
const text08=k=>fields08[k][case08[k]]
const evidence08=s=>s.context==='Benchmark'?'Benchmark context':s.context==='Annotation method'?'Method paper':'Reference context'
const cite08=ids=>ids.split(' ').map(k=>{const s=bib07[k];return '<a target="_blank" rel="noopener noreferrer" title="'+esc(s.title+' · PMID '+s.pmid)+'" href="'+esc(s.url)+'">'+esc(evidence08(s)+' - '+s.first_author+' · '+s.indexed_year)+' ↗</a>'}).join(' ')
function visible08(){
 const q=case08,spot=q.input==='spots',de=['top','full'].includes(q.input),isSkin=q.tissue==='skin'
 return ['input','goal','workflow','ref','tested','panels','platform','tissue','disease','species','biopsy','condition'].filter(k=>!((!isSkin&&['disease','biopsy','condition'].includes(k))||(['spots','panel'].includes(q.input)&&k==='platform')||(de&&k==='ref')||((q.input==='top'||q.input==='panel'||spot)&&['panels','tested'].includes(k))||q.goal==='rare'&&k==='tested'))
}
function compass08(){
 return '<svg viewBox="0 0 294 166" aria-hidden="true" class="compass"><defs><linearGradient id="a8glow" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#83f3df"/><stop offset="1" stop-color="#e9ffff"/></linearGradient></defs><g fill="none" stroke="#d2f7ff" opacity=".32">'+[45,61,78,104].map(r=>'<circle cx="146" cy="83" r="'+r+'"/>').join('')+'<path d="M146 6v154M69 83h154M0 99Q120 151 290 46M30 38Q140 9 260 119" stroke-dasharray="4 5"/></g><circle cx="146" cy="83" r="56" fill="#71cfff" fill-opacity=".13" stroke="#adebff" stroke-dasharray="1 7" stroke-width="5"/><path d="M108 124L132 66L187 42L160 100Z" fill="url(#a8glow)"/><path d="M108 124L132 66L160 100Z" fill="#739cf4"/><circle cx="146" cy="83" r="7" fill="#184479" stroke="white" stroke-width="3"/><g fill="#80f7de"><circle cx="208" cy="36" r="4"/><circle cx="68" cy="83" r="4"/><circle cx="235" cy="136" r="4"/></g></svg>'
}
function advisor(){
 app.innerHTML='<div id="advisor08"><div class="adTop"><div><div class="caption">ANNE-sc &nbsp; / &nbsp; METHOD SELECTION &nbsp; · &nbsp; 1.4</div><h2>ANNE-Advisor</h2><p>Find an annotation workflow for your sample and see why it fits.</p></div></div><div class="adExamples" id="adExamples"></div><div class="adColumns"><article id="adLeft"><div class="item"><h3>Study setup</h3><button class="reset" id="adReset">Reset</button></div><p class="adMicro">Results update as you choose. No upload needed.</p><div id="adForm"></div><button class="primary" id="adJump">View methods ↓</button></article><div id="adOutput"></div></div></div>'
 $('#adReset').onclick=()=>example08(0)
 $('#adJump').onclick=()=>$('#adOutput').scrollIntoView({block:'start'})
 $('#adForm').onchange=e=>{
  const k=e.target.dataset.field
  if(!k)return
  case08[k]=e.target.value
  if(case08.input==='spots')case08.goal='mixture'
  else if(case08.goal==='mixture')case08.goal='broad'
  if(k==='tissue'&&case08.tissue!=='skin'){case08.disease='other';case08.biopsy='unknown';case08.condition='unknown'}
  if(k==='input'&&['top','full'].includes(case08.input))case08.ref='none'
  paint08(k)
 }
 paint08()
}
function example08(i){case08={...initial08,...examples08[i][1]};paint08()}
function paint08(active){
 const q=case08,fields=visible08()
 $('#adExamples').innerHTML='<span>Examples</span>'+examples08.map(([name,v],i)=>'<button aria-pressed="'+(JSON.stringify({...initial08,...v})===JSON.stringify(q))+'" onclick="example08('+i+')">'+name+'</button>').join('')
 const expanded=$('#sample08')?.open
 $('#adForm').innerHTML=fields.map(k=>{
  const choices=Object.entries(fields08[k]).filter(([id])=>k!=='goal'||(id==='mixture')===(q.input==='spots'))
  const label=k==='ref'?'Matched means independent cells from a compatible tissue, assay and species, with the required label depth'+(q.input==='spots'?' and raw reference counts.':'.'):k==='panels'?'Select curated panels only if their types and markers cover this assay and goal.':k==='tested'?'All genes eligible for DE in each contrast, including nonsignificant genes.':''
  return (k==='platform'||(k==='tissue'&&!fields.includes('platform'))?'<details id="sample08" '+(expanded?'open':'')+'><summary>Sample details · '+esc(text08('tissue'))+'</summary>':'')+'<label for="ad-'+k+'">'+keys08[k]+'</label><select id="ad-'+k+'" data-field="'+k+'" '+(choices.length===1?'disabled':'')+'>'+choices.map(([id,name])=>'<option value="'+id+'" '+(q[k]===id?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select>'+(label?'<small>'+label+'</small>':'')
 }).join('')+'</details>'
 if(active)$('#ad-'+active)?.focus({preventScroll:true})
 advice08=evaluate08(q,db)
 advice08.available=advice08.ok
 if(advice08.ok.length>1) advice08.ok=advice08.ok.filter(m=>m.id!=='anne')
 else if(advice08.ok[0]?.id==='anne'){
  const m=advice08.ok[0]
  advice08.ok=[{...m,name:'Cluster annotation with marker genes',runtime:'Cluster level',
   why:['top','full'].includes(q.input)?'A ranked gene list can support cluster labels. Per-cell classifiers need an expression matrix.':'Compare cluster markers with published signatures when the reference lacks the labels you need.',
   rationale:'Check several markers together and leave conflicting labels unresolved.'}]
 }
 const {ok,blocked,context,lenses,next}=advice08
 const audits=lenses.map(k=>bench08[k])
 const intro=ok.length===1?'Suggested approach':ok.length?ok.length+' compatible methods':'No matching method'
 $('#adOutput').innerHTML='<div class="item adToolbar"><span role="status">'+intro+'</span><button id="adExport" class="secondary">'+icon('export')+'Save report</button></div>'+
 (ok.length?method08(ok[0],0):'<article class="adEmpty"><h3>More information needed</h3><p>'+esc(next)+'</p><p>No method in the reviewed set meets all the selected requirements. Open the exclusions below to see which input is missing.</p></article>')+
 ok.slice(1,3).map((m,i)=>method08(m,i+1)).join('')+
 (ok.length>3?'<details class="adMore"><summary>Show '+(ok.length-3)+' more methods</summary>'+ok.slice(3).map((m,i)=>method08(m,i+3)).join('')+'</details>':'')+
 '<details class="adMore"><summary>Sample context, exclusions and benchmarks</summary>'+
 '<article><div class="adEyebrow">BIOLOGICAL CONTEXT</div><h3>'+esc(q.tissue==='skin'?text08('disease'):text08('tissue'))+' · '+esc(text08('goal'))+'</h3>'+context.map((c,i)=>i===0?'<p class="adLead">'+esc(c.body)+'</p><div class="adRefs">'+cite08(c.refs)+'</div>':'<details class="adFold" '+(i===1||i===context.length-1?'open':'')+'><summary>'+esc(c.title)+'</summary><p>'+esc(c.body)+'</p><div class="adRefs">'+cite08(c.refs)+'</div></details>').join('')+'<small>Biology guides interpretation and validation. Disease names alone do not determine the method ranking.</small></article>'+
 '<article id="adBlocked"><h3>Why other methods were set aside</h3><p>These limits apply to the implementations reviewed here.</p><select id="adWhy" aria-label="Review a method">'+blocked.map(m=>'<option value="'+m.id+'">'+esc(m.name)+'</option>').join('')+'</select><div id="adGap"></div><details class="adFold"><summary>All exclusions · '+blocked.length+'</summary>'+blocked.map(m=>'<div class="adEx"><b>'+esc(m.name)+'</b><p>'+esc(m.blocked.join(' '))+'</p>'+resource08(m)+'</div>').join('')+'</details></article>'+
 '<article id="adBench"><div class="adEyebrow">EVIDENCE REVIEW</div><h3>What the benchmarks tested</h3><p>These comparisons inform the validation plan. Their scores cannot predict accuracy for this biopsy.</p>'+audits.map(b=>benchBlock08(b,true)).join('')+'<details class="adFold"><summary>Other benchmark settings</summary>'+db.advisor_benchmarks.filter(b=>!lenses.includes(b.id)).map(b=>benchBlock08(b,false)).join('')+'</details></article>'+
 '<article><details id="adRules"><summary>How the advisor decides</summary><p>'+esc(order08())+'</p><p>Choices reflect a curated workflow preference, not measured accuracy. Software preference is flexible. An unsupported configuration can produce no recommendation. Only methods listed under local execution can be run in Annotate.</p><div class="row"><button class="secondary" onclick="save(db.advisor_methods,\'methods\')">Method library ↓</button><button class="secondary" onclick="save(db.advisor_benchmarks,\'benchmarks\')">Benchmarks ↓</button></div></details></article></details>'
 panel09(advice08.available)
 attach12(ok)
 for(const [selector,title] of [['.hybrid12',ok.length>1?'Compare with local AI':'Local evidence ranking'],['.runner09','Run methods in Annotate']]){
  const panel=$('#adOutput '+selector)
  if(!panel)continue
  const fold=document.createElement('details')
  fold.className='adMore'
  fold.innerHTML='<summary>'+title+'</summary>'
  panel.replaceWith(fold)
  fold.append(panel)
 }
 const gap=()=>{const m=blocked.find(v=>v.id===$('#adWhy').value);if(m)$('#adGap').innerHTML='<div class="adGap"><b>'+esc(m.name)+'</b><p>'+esc(m.blocked.join(' '))+'</p>'+resource08(m)+'</div>'}
 $('#adWhy').value=blocked.find(m=>m.id==='seurat')?.id||blocked[0]?.id||'';gap();$('#adWhy').onchange=gap
 $('#adExport').onclick=()=>download08('ANNE-Advisor-v1.4.md',report08())
}
function order08(){
 const q=case08
 const first=q.input==='spots'?'Mixed spots require composition estimates. Only RCTD is reviewed here for this input.':q.input==='panel'?'Only SingleR is shortlisted for a targeted cell panel with a matching reference, drawing on a published Xenium comparison.':q.input==='top'||q.input==='full'?'A DEG table limits the shortlist to cluster-level marker review and, when a background exists, enrichment.':q.goal==='rare'?'Rare-target review prioritizes explicit marker gates or a reference projection with rejection.':'For whole-transcriptome profiles the default order favors matching reference transfer, followed by other suitable reference or marker workflows. Fine labels require a compatible subtype definition.'
 return first+' The advisor first checks input, goal, tissue scope and necessary resources. Among eligible routes it places the preferred language and browser tools before routes requiring another language. Within each group the order is a fixed, goal-specific preference. Paper counts never affect it.'
}
function reasonFirst08(m){
 const two=advice08.ok[1]
 if(!two)return 'Only this reviewed route meets the selected requirements. This does not establish accuracy on your sample.'
 if(m.native&&!two.native)return 'This route stays in your preferred workflow. '+two.name+' requires a switch to '+two.runtime+'.'
 return ({
 anne:'Marker interpretation is the remaining cluster-level approach.',
 ora:'The tested background makes a gene-set comparison possible without a per-cell classifier.',
 seurat:'With matching labels and a Seurat workflow, anchor transfer is the first in-platform comparison. Use an independent marker review to check disagreements.',
 singler:'Reference correlation is prioritized here because you can inspect individual score differences and ambiguous assignments.',
 scanvi:'For a Python count matrix with matched labels, the first option can model batch structure. Compare a simpler baseline if batches are limited.',
 celltypist:'This preset prioritizes an available pretrained skin model for broad labels. Check its healthy-skin vocabulary against your sample.',
 scmap:'For a rare target, explicit rejection is useful when a new cell does not resemble the reference.',
 scgate:'A defined marker gate can test a specific rare target before committing to a full taxonomy.',
 sctype:'In an R workflow with curated markers, inspectable positive and exclusion evidence is prioritized for comparing cluster identities.',
 svm:'A linear classifier is a simple baseline for checking a reference before investing in a complex model.',
 cellassign:'With raw counts and explicit markers, a count model can evaluate the supplied candidate sets without a labeled atlas.'
 })[m.id]||'This is the first compatible entry in the curated order for the selected goal and workflow.'
}
function resource08(m){
 const guide=m.id==='anne'&&!supported09(case08,advice08.ok).includes(m)?link(live09?'METHODS.md':'../../docs/METHODS.md','Scoring rules'):m.id==='anne'?'<button class="adLink" onclick="pass09([&quot;anne&quot;])">Open Annotate ↗</button>':link(m.url,m.guide)
 return '<div class="adRefs">'+cite08(m.sources)+guide+'</div>'
}
function method08(m,i){
 const sample=db.advisor_code[m.id],q=case08
 const special=m.id==='anne'&&['top','full'].includes(q.input)
 const prep=[...m.prep,special?'Open Annotate and supply a CSV or TSV with cluster and gene. Use only ranked positive genes if no fold change is provided.':how08[m.id]]
 const start='<div class="adEyebrow">'+esc(m.runtime)+'</div><h3 class="adName">'+esc(m.name)+'</h3><p>'+esc(m.id==='anne'?m.why:m.rationale||m.why)+'</p>'
 const body='<details class="adSteps"><summary>Steps, limitations and research</summary><p>'+esc(m.id==='anne'?m.rationale:m.why)+'</p>'+
 (!i?'<small class="adOrder">'+esc(reasonFirst08(m))+'</small>':'')+
 '<div class="adStep"><b>How to use it</b><p>'+esc(prep.join(' '))+'</p></div><div class="adDuo"><section><b>Watch for</b><p>'+esc(m.caveat)+'</p></section><section><b>How to check</b><p>'+esc(m.validation)+'</p></section></div>'+resource08(m)+block12(m)+
 (sample?'<details class="adCode"><summary>'+sample[0]+' starter'+(special?' · if starting from Seurat':'')+'</summary><p>Template only. Check package versions and the expected input objects before running.</p><pre><code>'+esc(sample[1])+'</code></pre><button class="secondary" onclick="getRecipe08(\''+m.id+'\')">Save script ↓</button></details>':'')
 return '<article class="'+(i?'adOption':'adFirst')+'" data-method="'+m.id+'">'+start+body+'</details></article>'
}
function benchBlock08(b,open){
 return '<details class="adFold" '+(open?'open':'')+'><summary>'+esc(b.lens)+'</summary><p>'+esc(b.finding)+'</p><p><b>Limit</b> · '+esc(b.boundary)+'</p><div class="adRefs">'+link(b.resource,b.title)+'</div></details>'
}
function download08(name,content){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function getRecipe08(id){const [suffix,script]=db.advisor_code[id];download08('ANNE-'+id+'.'+suffix,script)}
function report08(){
 const refs=ids=>ids.split(' ').map(k=>{const s=bib07[k];return '['+evidence08(s)+' - '+s.first_author+' ('+s.indexed_year+'), '+s.journal+', PMID '+s.pmid+']('+s.url+')'}).join(' · ')
 const {ok,blocked,context,next,lenses}=advice08
 const parts=['# ANNE-Advisor · 1.4','Research planning only. No classifier was run. Evidence snapshot 14 December 2026.','## Study setup',visible08().map(k=>'- '+keys08[k]+' — '+text08(k)).join('\n'),order08(),'## Recommended workflows']
 if(!ok.length)parts.push('No eligible workflow. '+next)
 else parts.push('**Why first** '+reasonFirst08(ok[0]))
 for(const [i,m] of ok.entries()){
  parts.push('### '+(i+1)+'. '+m.name+' · '+m.runtime,'**Why** '+m.why+' '+m.rationale,'**Preparation** '+[...m.prep,how08[m.id]].join(' '),'**Limitation** '+m.caveat,'**Validation** '+m.validation,refs(m.sources)+' · ['+m.guide+']('+m.url+')')
  if(typeof report12==="function")report12(parts,m)
  const code=db.advisor_code[m.id]
  if(code)parts.push('Starter template, requires prepared objects.','~~~'+code[0]+'\n'+code[1]+'\n~~~')
 }
 parts.push('## Biological context and validation')
 for(const c of context)parts.push('**'+c.title+'** '+c.body+' '+refs(c.refs))
 parts.push('## Benchmark scope')
 for(const k of lenses){const b=bench08[k];parts.push('['+b.title+']('+b.resource+') · '+b.finding+' '+b.boundary)}
 parts.push('## Other methods considered')
 for(const m of blocked)parts.push('**'+m.name+'** '+m.blocked.join(' ')+' '+refs(m.sources))
 return parts.join('\n\n')+'\n'
}

// The same pure decision functions are used by the local and file-based pages.
const engines09={
 anne:{name:'ANNE-sc',family:'Skin panels',why:'Ranks positive markers by specificity and support across papers.'},
 ora:{name:'Enrichment',family:'Skin panels',why:'Checks the full positive list against all genes tested, using the same identity panels.'},
 seurat:{name:'Seurat transfer',family:'Your reference',why:'Transfers labels through anchors to an independent, matched Seurat reference.'},
 svm:{name:'Linear SVM',family:'Your reference',why:'Fits a supervised baseline on genes shared by the query and reference.'},
 celltypist:{name:'CellTypist',family:'Adult skin model',why:'Applies the local Adult Human Skin classifier to droplet profiles. Check model coverage in diseased skin.'}
}
const no09='Unresolved'
const skinLabels09={}
for(const [name,keys] of Object.entries({
 'Keratinocyte':'Differentiated_KC Undifferentiated_KC','Endothelial':'LE1 LE2 VE1 VE2 VE3','Fibroblast':'F1 F2 F3','Melanocyte':'Melanocyte',
 'Myeloid':'DC1 DC2 Inf_mac LC Macro_1 Macro_2 MigDC Mono_mac migLC moDC','Mast':'Mast_cell','Mural':'Pericyte_1 Pericyte_2',
 'T cell':'Tc Th Treg','NK cell':'NK','Plasma cell':'Plasma','Schwann':'Schwann_1 Schwann_2','Lymphoid':'ILC1_3 ILC1_NK ILC2'
}))for(const k of keys.split(' '))skinLabels09[k]=name
function normalize09(label,method,goal){
 const raw=String(label??'').trim()
 if(!raw||/^(unknown|unassigned|unresolved|na|other|unclassified|ambiguous|doublet|mixed|uncertain|none|nan)$/i.test(raw))return no09
 if(method==='celltypist')return Object.hasOwn(skinLabels09,raw)?skinLabels09[raw]:no09
 const equal=s=>s.toLowerCase()===raw.toLowerCase()
 if(goal==='subtype')return db.audit.find(r=>r.role==='subtype'&&equal(r.population))?.population||raw
 return db.cells.find(c=>equal(c.label)||equal(c.label+'s'))?.label||raw
}
function cellCalls09(data,k,goal){
 const groups=new Map()
 data.clusters.forEach((id,i)=>{
  if(!groups.has(id))groups.set(id,{raw:new Map(),votes:new Map(),n:0})
  const g=groups.get(id),label=data[k].label[i]||no09,key=normalize09(label,k,goal)
  g.n++
  for(const [m,v] of [[g.raw,label],[g.votes,key]])m.set(v,(m.get(v)||0)+1)
 })
 return new Map([...groups].map(([id,g])=>{
  const sorted=m=>[...m].sort((a,b)=>b[1]-a[1])
  const [top,count]=sorted(g.votes)[0],share=count/g.n
  const label=share>=.6&&top!==no09?top:no09
  return [id,{label,detail:count+' of '+g.n+' cells for '+top+' · '+(label===no09?'No resolved 60% majority. ':'')+sorted(g.raw).map(([name,n])=>name+' × '+n).join(', '),share}]
 }))
}
// Right tail P(X >= x). Sum the mass on a log scale.
function hyper09(N,K,n,x){
 if(x<=Math.max(0,n+K-N))return 1
 if(x>Math.min(K,n))return 0
 function choose(s,t){let sum=0;for(let i=1;i<=Math.min(t,s-t);i++)sum+=Math.log((s-i+1)/i);return sum}
 let p=choose(n,x)+choose(N-n,K-x)-choose(N,K),s=0
 for(let i=x;i<=Math.min(K,n);i++){
  s+=Math.exp(p)
  p+=Math.log((K-i)*(n-i)/((i+1)*(N-K-n+i+1)))
 }
 return Math.min(1,s)
}
function enrich09(hit,bg){
 if(!bg||!bg.size)throw Error('Provide every tested gene for each cluster, including nonsignificant genes.')
 if([...hit.keys()].some(g=>!bg.has(g)))throw Error('The tested background is missing positive genes. Check the contrast and gene identifiers.')
 if(hit.size>=bg.size)throw Error('The tested background must include more than the positive genes.')
 const rows=Object.entries(group(eligible09(true).filter(r=>r.role==='identity'),'label')).map(([name,rows])=>{
  const available=uniq(rows.map(r=>r.symbol)).filter(g=>bg.has(g)),genes=available.filter(g=>hit.has(g))
  return {name,genes,p:hyper09(bg.size,available.length,hit.size,genes.length),papers:uniq(rows.filter(r=>genes.includes(r.symbol)).map(r=>r.source_id))}
 }).sort((a,b)=>a.p-b.p)
 let q=1
 for(let i=rows.length-1;i>=0;i--)rows[i].q=q=Math.min(q,rows[i].p*rows.length/(i+1))
 const good=rows.filter(r=>r.q<=.05&&r.genes.length>=2)
 return {label:good.length===1?good[0].name:no09,detail:hit.size+' positives / '+bg.size+' tested · '+good.length+' qualifying panels · '+rows.filter(r=>r.genes.length).slice(0,5).map(r=>r.name+' q='+r.q.toPrecision(3)+' · '+r.genes.join(' ')+' ['+r.papers.join(', ')+']').join(' / '),tests:rows}
}
function decide09(calls,mixed){
 const voters=Object.entries(calls).filter(([,v])=>v.label!==no09)
 const names=uniq(voters.map(([,v])=>v.label)),families=uniq(voters.map(([k])=>engines09[k].family))
 let status='Unresolved',why='No method produced a qualifying label.'
 if(mixed){status='Review';why='Mixed lineage markers need cell-level review.'}
 else if(names.length>1){status='Conflict';why='Methods disagree. Check label depth, marker evidence and reference coverage.'}
 else if(families.length>=2){status='Agreement';why='Concordant calls across '+families.length+' evidence sources. Shared cohorts may still affect them.'}
 else if(names.length){status=voters.length>1?'Shared evidence':'Single source';why=voters.length>1?'These methods use the same panels or reference.':'Only one method supplied a label.'}
 const candidate=names.length===1?names[0]:no09
 return {status,why,candidate,consensus:status==='Agreement'?candidate:no09,families}
}
function analyze09(input,methods,goal,limit,background,raw){
 const ids=[...input.data.keys()]
 const ranked=methods.includes('anne')?rankDEG(input,limit,true):[]
 const predictions={}
 for(const k of methods)if(raw?.[k])predictions[k]=cellCalls09(raw,k,goal)
 return ids.map((cluster,i)=>{
  const r=ranked[i],calls={},set=input.data.get(cluster)
  for(const k of methods){
   const err=raw?.errors?.[k]||(['anne','ora'].includes(k)&&input.issues?.get(cluster))
   if(err)calls[k]={label:no09,detail:err,error:true}
   else if(k==='anne')calls[k]={label:goal==='subtype'?r.subtype:r.label,detail:r.review+' · '+r.in_atlas+' of '+r.used+' genes in atlas'}
   else if(k==='ora'){
    try{calls[k]=enrich09(set,background.get(cluster))}
    catch(e){calls[k]={label:no09,detail:e.message,error:true}}
   }else calls[k]=predictions[k]?.get(cluster)||{label:no09,detail:'No predictions returned',error:true}
  }
  const mixed=r?.context_review||mixtureReview(set)
  return {cluster,calls,marker:r,mixed,...decide09(calls,mixed)}
 })
}

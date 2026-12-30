function mixtureReview(hit){
 const ker=['KRT5','KRT14','KRT1','KRT10','COL17A1','KRT15','KRT2','KRTDAP'].filter(g=>hit.has(g))
 const lec=['PROX1','FLT4','LYVE1','CCL21','PDPN','MMRN1'].filter(g=>hit.has(g))
 if(ker.length<2||!lec.length)return ''
 const reason=lec.length>=2?'Review mixed lineage markers':lec[0]==='PDPN'?'Shared wound-edge marker':'Isolated lymphatic-associated marker'
 return reason+' · '+ker.join(', ')+' / '+lec.join(', ')
}
// Offline exploratory ranking. Evidence filters are applied before marker counts.
function parseDEG(raw){
 const text=raw.replace(/^\uFEFF/,'').trimEnd()
 if(text.length>30000000)throw Error('Please use a file under 30 MB.')
 const head=text.split(/\r?\n/,1)[0],sep=head.includes('\t')?'\t':','
 const data=new Map(),detection=new Map()
 let cells=[],field='',quoted=false,header,fc,hasP,idx=0
 function finish(){
  const row=cells.concat(field.trim());cells=[];field='';idx++
  if(row.every(x=>!x))return
  if(!header){
   header=row.map(v=>v.toLowerCase())
   if(!header.includes('cluster')||!header.includes('gene'))throw Error('Include columns named cluster and gene in a comma- or tab-separated file.')
   fc=['avg_log2fc','avg_logfc'].map(n=>header.indexOf(n)).find(i=>i>=0)
   hasP=header.indexOf('p_val_adj')
   return
  }
  const id=row[header.indexOf('cluster')],g=row[header.indexOf('gene')]?.toUpperCase()
  if(!id||!g||row.length!==header.length)throw Error('Check missing fields or column count in record '+idx+'.')
  const val=fc===undefined?1:Number(row[fc]),p=hasP<0?0:Number(row[hasP])
  if(!Number.isFinite(val)||!Number.isFinite(p)||p<0||p>1||(fc!==undefined&&!row[fc])||(hasP>=0&&!row[hasP]))throw Error('Invalid fold change or adjusted p-value in record '+idx+'.')
  if(!data.has(id))data.set(id,new Map())
  const set=data.get(id)
  if(val>0&&p<=0.05&&(!set.has(g)||set.get(g)<val)){
   set.set(g,val)
   const a=row[header.indexOf('pct.1')],b=row[header.indexOf('pct.2')]
   if(a&&b&&+a>=0&&+a<=1&&+b>=0&&+b<=1){
    if(!detection.has(id))detection.set(id,new Map())
    detection.get(id).set(g,+a-b)
   }else detection.get(id)?.delete(g)
  }
 }
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}
  else if(!quoted&&c===sep){cells.push(field.trim());field=''}
  else if(!quoted&&c==='\n')finish()
  else if(c!=='\r')field+=c
 }
 if(quoted)throw Error('Unclosed quotation mark.')
 finish()
 if(!data.size)throw Error('No marker rows found.')
 return {data,detection,info:(fc===undefined?'Input order assumed positive':'Positive fold changes')+' · '+(hasP<0?'No adjusted p-value column':'Adjusted p ≤ 0.05')}
}
function eligible09(exclude){
 const papers=dict(db.bibliography,'id')
 return db.audit.filter(r=>papers[r.source_id]?.kind==='article'&&(!exclude||!papers[r.source_id].local_study)&&r.assay!=='Protein'&&!['T04','G01','G02','G03','G04','N01','P02'].includes(r.source_id))
}
function rankDEG(parsed,limit,exclude){
 const base=eligible09(exclude)
 function rank(input,field,hit){
  const panels=group(input,field),freq=new Map()
  for(const a of Object.values(panels))for(const g of uniq(a.map(r=>r.symbol)))freq.set(g,(freq.get(g)||0)+1)
  return Object.entries(panels).map(([name,a])=>{
   const perGene=group(a.filter(r=>hit.has(r.symbol)),'symbol'),matches=Object.keys(perGene)
   const score=matches.reduce((s,g)=>s+(perGene[g].length>=2?1.5:1)/freq.get(g),0)
   const ids=uniq(Object.values(perGene).flat().map(r=>r.source_id))
   const repeated=matches.some(g=>perGene[g].length>=2)
   return {name,score,matches,ids,repeated}
  }).filter(x=>x.matches.length).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name))
 }
 function reason(a,b){
  if(!a||a.matches.length<2)return 'Fewer than two marker hits'
  if(!a.repeated)return 'No marker repeated across papers'
  if(b&&b.score>=0.75*a.score)return 'Competing panels'
  return ''
 }
 const broad=base.filter(r=>r.role==='identity'),sub=base.filter(r=>r.role==='subtype')
 const detail=a=>a.slice(0,3).map(v=>v.name+' ('+v.score.toFixed(2)+') · '+v.matches.join(' ')+' ['+v.ids.join(', ')+']').join(' / ')
 return Array.from(parsed.data,([cluster,set])=>{
  const hit=new Set([...set].sort((a,b)=>b[1]-a[1]).slice(0,limit||set.size).map(([g])=>g))
  const a=rank(broad,'label',hit),issue=reason(...a.slice(0,2))
  const label=issue?'Unresolved':a[0].name
  const b=issue?[]:rank(sub.filter(r=>r.label===label),'population',hit),why=issue||reason(...b.slice(0,2))
  const states=base.filter(r=>r.role==='state'&&hit.has(r.symbol)&&r.label===label)
  return {cluster,label,context_review:mixtureReview(hit),subtype:why?'Unresolved':b[0].name,review:issue?'Broad label · '+issue:why?'Subtype · '+why:'Candidate only',used:hit.size,in_atlas:[...hit].filter(g=>Object.hasOwn(genes,g)).length,broad_candidates:detail(a),subtype_candidates:detail(b),state_hits:uniq(states.map(r=>r.population+' · '+r.symbol)).join(' / '),scope:exclude?'Project sources excluded':'All eligible articles',limit:limit||'All',filters:parsed.info,version:'1.4'}
 })
}

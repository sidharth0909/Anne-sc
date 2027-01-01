// ANNE-Visualize. Keep expression-derived coordinates and marker-space points separate.
let view10=null, cleanup10=null
function leaveView10(){
 cleanup10?.();cleanup10=null
}
function clearView10(){
 leaveView10();view10=null
}
async function coordinates10(file){
 if(!file||file.size>100000000)throw Error('Choose a coordinate file up to 100 MB.')
 const text=(await file.text()).replace(/^\uFEFF/,'')
 const sep=text.split(/\r?\n/,1)[0].includes('\t')?'\t':','
 const seen=new Set(),points=[]
 let cols,indices,line=0,row=[],value='',quote=false
 function finish(){
  row.push(value.trim());value='';line++
  const r=row;row=[]
  if(r.every(x=>!x))return
  if(!cols){
   cols=r.map(x=>x.toLowerCase().replace(/[ ._-]/g,''))
   indices=[['barcode','cell','cellid','cellbarcode'],['cluster','seuratclusters','clusterid'],['umap1'],['umap2']].map(names=>cols.findIndex(n=>names.includes(n)))
   if(indices.includes(-1))throw Error('Coordinate columns must include barcode, cluster, UMAP_1 and UMAP_2.')
   return
  }
  const [cell,id,x,y]=indices.map(i=>r[i])
  if(r.length!==cols.length||!cell||!id||!x||!y||!Number.isFinite(+x)||!Number.isFinite(+y))throw Error('Check cell, cluster and numeric coordinates in row '+line+'.')
  if(seen.has(cell))throw Error('Duplicate barcode in row '+line+'. Use sample-specific cell IDs.')
  seen.add(cell);points.push({cell,id,x:+x,y:+y})
 }
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(c==='"'){if(quote&&text[i+1]==='"'){value+='"';i++}else quote=!quote}
  else if(!quote&&c===sep){row.push(value.trim());value=''}
  else if(!quote&&c==='\n')finish()
  else if(c!=='\r')value+=c
 }
 if(quote)throw Error('Unclosed quote in coordinates.')
 finish()
 if(!points.length)throw Error('No cell coordinates found.')
 return {kind:'cells',source:'Imported coordinates',name:file.name,points,info:'Original cell positions · Coordinate CSV / TSV'}
}
function match10(plot,data){
 const ids=new Set(plot.points.map(p=>p.id))
 const extra=[...ids].filter(id=>!data.has(id)),missing=[...data.keys()].filter(id=>!ids.has(id))
 if(extra.length===ids.size)throw Error('No matching cluster IDs between markers and coordinates. Check the cluster columns.')
 if(extra.length||missing.length)plot.warning=extra.length+' coordinate clusters have no marker row and remain unassigned. '+missing.length+' marker clusters have no coordinates.'
}
function cellPlot10(raw){
 const g=raw.geometry
 if(!g||g.error)return null
 const computed=g.source==='computed'
 const points=raw.cells.map((cell,i)=>({cell,id:raw.clusters[i],x:g.x[i],y:g.y[i],i}))
 if(!points.length||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw Error('The reduction contains incomplete coordinates.')
 return {points,kind:'cells',name:g.name,source:raw.demo?'Synthetic demo':computed?'Computed from RNA':'Saved reduction',settings:g.settings,
 info:computed?'Seurat · '+g.settings.pcs+' PCs · '+g.settings.neighbors+' neighbors · cosine · seed 42':'Original Seurat positions · '+g.name}
}
// Exact sparse cosine similarities, then deterministic UMAP on the precomputed neighbor graph.
function clusterPlot10(data,limit,detection){
 let weighted=0
 const signatures=[]
 for(const [id,set] of data){
  const genes=[...set].sort((a,b)=>b[1]-a[1]).slice(0,limit||set.size)
  if(!genes.length)continue
  let sum=0
  const values=new Map(genes.map(([g,v],i)=>{
   const delta=detection?.get(id)?.get(g)
   if(Number.isFinite(delta))weighted++
   const w=Math.log1p(v)/Math.sqrt(i+1)*(1+Math.max(0,delta||0))
   sum+=w*w;return [g,w]
  }))
  signatures.push({id,values,norm:Math.sqrt(sum)})
 }
 const n=signatures.length
 if(n<3)throw Error('Cluster UMAP needs at least three clusters with positive markers. Add cell coordinates to display smaller datasets.')
 if(n>500||signatures.reduce((s,x)=>s+x.values.size,0)*n>40000000)throw Error('For this many markers choose Top 20 or 25, or supply original coordinates.')
 const k=Math.min(12,n-1,Math.max(3,Math.round(Math.sqrt(n))))
 let seed=42,isolated=0,variable=false
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const model=new UMAP.UMAP({nNeighbors:k,nComponents:2,minDist:.25,random})
 const indices=[],distances=[]
 signatures.forEach((a,i)=>{
  const pairs=signatures.map((b,j)=>{
   if(i===j)return [j,0]
   let dot=0
   for(const [g,w] of a.values)dot+=w*(b.values.get(g)||0)
   const d=Math.max(0,1-dot/(a.norm*b.norm))
   if(d>1e-9)variable=true
   return [j,d]
  }).sort((a,b)=>a[1]-b[1]||Number(b[0]===i)-Number(a[0]===i)||a[0]-b[0]).slice(0,k)
  if(pairs[1][1]===1)isolated++
  indices.push(pairs.map(x=>x[0]));distances.push(pairs.map(x=>x[1]))
 })
 if(!variable||isolated===n)throw Error('These profiles are identical or have no shared positive markers. A meaningful similarity layout is unavailable. Try more markers or add cell coordinates.')
 model.setPrecomputedKNN(indices,distances)
 const xy=model.fit(signatures.map((_,i)=>[i]))
 if(xy.some(r=>!r.every(Number.isFinite)))throw Error('The cluster layout could not be estimated for these profiles.')
 const notes=[]
 const connected=new Set([0]),stack=[0]
 const edges=indices.map(()=>new Set())
 indices.forEach((group,i)=>group.forEach((j,l)=>{if(distances[i][l]<1){edges[i].add(j);edges[j].add(i)}}))
 while(stack.length)for(const j of edges[stack.pop()])if(!connected.has(j)){connected.add(j);stack.push(j)}
 if(connected.size!==n)notes.push('Separate marker neighborhoods. Distances between disconnected groups have no quantitative meaning.')
 if(n<10)notes.push('Few clusters. Distances can be unstable.')
 if(isolated)notes.push(isolated+' profiles have no overlap. Their placement is arbitrary.')
 if(data.size>n)notes.push((data.size-n)+' empty profiles omitted.')
 return {kind:'clusters',source:'Marker similarity',name:'Cluster UMAP',info:'One point per cluster · '+(limit?'Top '+limit:'All positive')+' markers · cosine · '+k+' neighbors · seed 42',warning:notes.join(' '),
 settings:{neighbors:k,seed:42,minDist:.25,limit,weighted,metric:'cosine',engine:'umap-js 1.4.0'},
 points:signatures.map(({id},i)=>({id,x:xy[i][0],y:xy[i][1]}))}
}
function fromRun10(opts,rows,keys){
 const {raw,coords,input,limit}=opts
 const vis={input:input?.data,rows:new Map(rows.map(r=>[r.cluster,r])),keys,raw,plots:[],active:0,layer:'cluster',selected:null,warning:'',source:opts.q?.disease||''}
 const cells=coords||raw&&cellPlot10(raw)
 if(cells)vis.plots.push(cells)
 if(raw?.geometry?.error)vis.warning=raw.geometry.error
 if(input&&(!raw||raw.markers?.length)&&opts.cfg?.view!=='skip'){
  try{vis.plots.push(clusterPlot10(input.data,limit,input.detection))}
  catch(e){if(!cells)vis.warning=[vis.warning,e.message].filter(Boolean).join(' ')}
 }
 if(rows.length&&cells){
  for(const p of cells.points)if(!vis.rows.has(p.id))vis.rows.set(p.id,{cluster:p.id,calls:{},candidate:no09,consensus:no09,status:'No marker row',why:'No matching marker cluster.'})
 }
 addStyles11(vis,opts)
 view10=vis
 return vis
}
function describe10(vis){
 return {style:vis.plots[vis.active]?.kind,layer:vis.layer,options:vis.options,maps:vis.plots.map(({kind,source,name,info,warning,settings,points})=>({kind,source,name,info,warning,settings,count:points.length})),warning:vis.warning}
}
function demo10(){
 const raw=db.mapdemo
 const input={data:new Map(raw.markers.map(m=>[m.cluster,new Map(m.genes.map((g,i)=>[g,m.fc[i]]))])),info:'Synthetic counts'}
 return fromRun10({raw,input,limit:20},analyze09(input,['anne'],'broad',20,new Map(),raw),['anne'])
}
function visualize10(){
 $('.heading').remove()
 app.innerHTML=`<section class="space10"><div class="top10"><div><div class="caption">ANNE-sc &nbsp; / &nbsp; 1.4</div><h2>ANNE-Visualize</h2></div>
 <div class="row"><button class="secondary" id="back10">Annotate</button><button class="primary" id="open10">＋ Load data</button></div></div>
 <article id="load10" hidden><div class="seg"><button id="files10" class="on">CSV / TSV</button><button id="object10">Seurat RDS</button></div>
 <div id="csv10"><p>Use markers for clouds and islands. Add coordinates for Seurat contours. You can also open a coordinate table on its own.</p>
 <div class="loadGrid10"><label>FindAllMarkers · cluster, gene<input type="file" id="marker10" accept=".csv,.tsv,.txt"></label>
 <label>Cell coordinates · barcode, cluster, UMAP_1, UMAP_2<input type="file" id="cell10" accept=".csv,.tsv,.txt"></label>
 <label>Markers per cluster<select id="n10"><option value="20">Top 20</option><option value="25">Top 25</option><option value="0">All positive markers</option></select></label></div>
 <small>Marker files use the human skin panels. To compare annotation methods, run Annotate.</small></div>
 <div id="seurat10" hidden>${live09?`<p>Read a saved UMAP or generate one locally. Use Annotate to include per-method labels and consensus.</p><div class="loadGrid10">
 <label>Trusted Seurat object<input type="file" id="file10" accept=".rds"></label><label>Cluster field or @idents<input id="id10" value="seurat_clusters"></label>
 <label>Source<select id="mode10"><option value="auto">Saved or compute from counts</option><option value="saved">Saved only</option><option value="new">Compute new from counts</option></select></label>
 <label>Reduction name · Optional<input id="name10" placeholder="umap"></label></div><label class="check10"><input id="compute11" type="checkbox">Compute top 20 positive markers for clouds and islands · Requires RNA counts</label><label class="check10"><input id="trust10" type="checkbox">I trust the source of this RDS file.</label>`:'<p>Run <code>python local/server.py</code> and <a href="http://127.0.0.1:8770/Visualize.html">continue in the local app →</a></p>'}</div>
 <div class="row loadButtons10"><button class="primary" id="draw10">Create map</button><button class="secondary" id="demo10">Cell demo</button><button class="secondary" id="profiles11">Marker demo</button><button id="clear10">Clear session</button></div><p id="msg10" role="status"></p></article>
 <div id="spacePlot10"></div></section>`
 let object=false
 const root=$('#spacePlot10'),load=$('#load10'),msg=$('#msg10'),draw=$('#draw10')
 $('#back10').onclick=()=>go(5)
 $('#open10').onclick=()=>{load.hidden=!load.hidden}
 function tab(on){
  object=on;$('#csv10').hidden=on;$('#seurat10').hidden=!on
  $('#files10').classList.toggle('on',!on);$('#object10').classList.toggle('on',on)
  draw.disabled=on&&!live09;msg.textContent=''
 }
 $('#files10').onclick=()=>tab(false);$('#object10').onclick=()=>tab(true)
 if($('#file10'))$('#file10').onchange=()=>$('#trust10').checked=false
 $('#clear10').onclick=()=>{clearView10();go(8);$('#clear10').closest('article').hidden=false}
 const display=vis=>{load.hidden=true;msg.textContent='';mount10(root,vis,false)}
 $('#demo10').onclick=()=>display(demo10())
 function loadProfiles11(kind='cloud'){
  const input=parseDEG(db.profiledemo)
  const rows=analyze09(input,['anne'],'broad',20,new Map(),null)
  const vis=fromRun10({input,limit:20},rows,['anne'])
  vis.warning='Synthetic marker profiles.'
  vis.active=vis.plots.findIndex(p=>p.kind===kind)
  display(vis)
 }
 $('#profiles11').onclick=()=>loadProfiles11()
 draw.onclick=async()=>{
  load.inert=true;msg.textContent='Preparing the map locally…'
  try{
   if(object){
    const f=$('#file10').files[0]
    if(!f||!$('#trust10').checked)throw Error('Choose a Seurat RDS and confirm you trust it.')
    const withProfiles=$('#compute11').checked
    const field=$('#id10').value.trim()
    const raw=await request09(f,null,{trusted:true,viewOnly:!withProfiles,withProfiles,view:$('#mode10').value,reduction:$('#name10').value.trim(),cluster:field,label:'',methods:['anne']})
    if(!root.isConnected)return
    if(!raw.geometry||raw.geometry.error)throw Error(raw.geometry?.error||'No reduction returned.')
    const loaded=(raw.restored||[]).map(r=>({...r,calls:{},why:'Saved ANNE metadata from this object. Run Annotate to refresh the evidence.'}))
    const input=withProfiles?readMarkers11(raw,field):null
    const vis=fromRun10({raw,input,limit:20},loaded,[])
    if(withProfiles){
     const errors=[raw.errors?.anne,...input.issues.values()].filter(Boolean)
     if(errors.length)vis.warning='Some marker contrasts failed. '+errors[0]
     else if(!vis.plots.some(p=>p.kind==='cloud'))vis.warning='No qualifying positive markers available for clouds.'
    }
    display(vis)
   }else{
    const m=$('#marker10').files[0],c=$('#cell10').files[0],limit=+$('#n10').value
    if(!m&&!c)throw Error('Choose a marker file, coordinate file or both.')
    if(m?.size>30000000)throw Error('Use a marker file under 30 MB.')
    const input=m?parseDEG(await m.text()):null,coords=c?await coordinates10(c):null
    if(!root.isConnected)return
    if(m&&c)match10(coords,input.data)
    const rows=m?analyze09(input,['anne'],'broad',limit,new Map(),null):[]
    display(fromRun10({input,coords,limit},rows,m?['anne']:[]))
   }
  }catch(e){msg.textContent=e.message}
  finally{load.inert=false}
 }
 if(!view10&&['#cloud','#islands'].includes(location.hash))loadProfiles11(location.hash.slice(1))
 else display(view10||demo10())
}

const colors10=['#0079d5','#dc5f35','#009778','#8354d5','#cf4283','#419eac','#9d7236','#839a3a','#505dc8','#b65e9b','#137497','#e0951c']
function mount10(host,vis,embedded){
 cleanup10?.();cleanup10=null
 if(!vis.plots.length){
  host.innerHTML=vis.warning?`<article><b>UMAP unavailable</b><p>${esc(vis.warning)}</p>${!embedded?'<button onclick="document.querySelector(\'#load10\').hidden=false">Choose data →</button>':''}</article>`:''
  return
 }
 const plot=vis.plots[vis.active],pts=plot.points,cell=['cells','contours'].includes(plot.kind),schematic=!!plot.network
 const menu={cluster:'Original cluster'}
 if(vis.rows.size){
  Object.assign(menu,{candidate:'Candidate label',consensus:'ANNE-Consensus',status:'Evidence status',conflict:'Method disagreements',unresolved:'Unresolved consensus'})
  if(vis.keys.includes('anne'))Object.assign(menu,{broad:'ANNE-sc · Broad label',subtype:'ANNE-sc · Subtype'})
  for(const k of vis.keys){
   menu[k]=engines09[k].name+' · Cluster'
   if(cell&&vis.raw?.[k]?.label)menu['cell_'+k]=engines09[k].name+' · Cell'
  }
 }
 if(!menu[vis.layer])vis.layer='cluster'
 const title=styles11[plot.kind]
 const ids=uniq(pts.map(p=>p.id)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
 const stats=new Map()
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
 for(const p of pts){
  x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)
  if(!stats.has(p.id))stats.set(p.id,{x:0,y:0,n:0})
  const s=stats.get(p.id);s.x+=p.x;s.y+=p.y;s.n++
 }
 if(!stats.has(vis.selected))vis.selected=null
 const kind=cell?'cells':plot.kind==='cloud'?'marker entries':'clusters'
 const warnings=[vis.warning,plot.warning,vis.raw?.demo?'Simulated RNA counts for testing. No patient data.':''].filter(Boolean)
 host.innerHTML=`<article class="map10">
 <div class="mapHead10"><div><div class="eyebrow10">${embedded?'ANNE-VISUALIZE &nbsp; / &nbsp; ':''}${esc(plot.source)}</div><h3>${title}</h3></div>
 <div class="row">${embedded?'<button class="secondary full10">Open Visualize ↗</button>':''}<button class="download10">PNG ↓</button><button class="table10">${schematic?(plot.kind==="cloud"?"Markers":"Profiles"):"Coordinates"} ↓</button></div></div>
 <div class="mapTools10">${selectStyles11(vis,plot)}
 <label>Color by <select class="color10">${Object.entries(menu).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
 <label class="check10"><input type="checkbox" class="names10" ${(vis.options.labels??(ids.length<=24))?'checked':''}>Labels</label></div>
 <div class="grid10"><div class="plot10">
 <canvas aria-label="${title}, ${pts.length} ${kind}. Select a cluster in the details panel." role="img"></canvas>
 <div class="mapNav10"><button title="Zoom in" aria-label="Zoom in" class="plus10">＋</button><button title="Zoom out" aria-label="Zoom out" class="minus10">−</button><button class="reset10">Reset</button></div>
 <div class="tip10" hidden></div></div>
 <aside class="aside10"><div class="mapCount10"><b>${pts.length.toLocaleString()} ${kind}</b>${cell||plot.kind==='cloud'?' · '+ids.length+' clusters':''}</div>
 <div class="legend10"></div>
 <label class="field10">Inspect a cluster<select class="pick10"><option value="">All clusters</option>${ids.map((id,i)=>`<option value="${i}">Cluster ${esc(id)}</option>`).join('')}</select></label><div class="inspect10"></div></aside></div>
 <div class="info10">${esc(plot.info)} · ${esc(plot.name)}<br>${warnings.map(esc).join(' ')}
 ${plot.kind==='contours'?'<span class="densityNote11"></span>':''}
 ${Object.keys(vis.reasons).some(k=>vis.reasons[k])?`<details><summary>Style availability</summary>${Object.entries(vis.reasons).filter(([k,msg])=>msg).map(([k,msg])=>'<p>'+styles11[k]+' · '+esc(msg)+'</p>').join('')}</details>`:''}</div>
 </article>`
 const $v=s=>host.querySelector(s),canvas=$v('canvas'),ctx=canvas.getContext('2d'),box=$v('.plot10'),tip=$v('.tip10'),pick=$v('.pick10')
 const layer=$v('.color10'),names=$v('.names10')
 layer.value=vis.layer
 let layout=null,geometryKey=null
 let zoom=1,dx=0,dy=0,W,H,scale,pan=null,legend=null,palette=new Map(),focus=null,labels=[],frame
 const project=(x,y)=>[W/2+dx+(x-(x0+x1)/2)*scale,H/2+dy-(y-(y0+y1)/2)*scale]
 function value(p,k){
  const r=vis.rows.get(p.id)
  if(k==='cluster')return p.id
  if(k.startsWith('cell_'))return vis.raw[k.slice(5)]?.label[p.i]||no09
  if(!r)return 'Unassigned'
  if(k==='conflict')return r.status==='Conflict'?'Conflict':'Other'
  if(k==='unresolved')return r.consensus===no09?'Unresolved':'Agreement'
  if(k==='broad')return r.marker?.label||no09
  if(k==='subtype')return r.marker?.subtype||no09
  return r.calls[k]?.label||r[k]||no09
 }
 function style(){
  const counts=new Map()
  for(const p of pts){p.key=value(p,vis.layer);counts.set(p.key,(counts.get(p.key)||0)+1)}
  if(schematic)for(const p of pts)plot.network.byId.get(p.id).key=p.key
  if(plot.kind==='contours'){
   const sparse=[...counts.values()].filter(n=>n<5).length
   $v('.densityNote11').textContent=sparse?' Bands omitted for '+sparse+' groups with fewer than five cells.':''
  }
  legend=[...counts].sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}))
  const fixed={Unresolved:vis.layer==='unresolved'?'#d46915':'#929aaa',Other:'#cdd3df',Conflict:'#d53858',Review:'#d46915',Agreement:'#00846b',Unassigned:'#929aaa'}
  palette=new Map(legend.map(([k],i)=>[k,Object.hasOwn(fixed,k)?fixed[k]:colors10[i]||'hsl('+((i*137.508)%360)+' 62% 43%)']))
  $v('.legend10').innerHTML=legend.map(([k,n],i)=>`<button data-legend="${i}"><i style="background:${palette.get(k)}"></i><span>${esc(vis.layer==='cluster'?'Cluster '+k:k)}</span><b>${n.toLocaleString()}</b></button>`).join('')
  for(const b of host.querySelectorAll('[data-legend]'))b.onclick=()=>{
   const k=legend[+b.dataset.legend][0]
   if(vis.layer==='cluster'){vis.selected=vis.selected===k?null:k;focus=null}
   else{focus=focus===k?null:k;vis.selected=null}
   inspect();paint()
  }
 }
 function inspect(){
  pick.value=vis.selected===null?'':String(ids.indexOf(vis.selected))
  const id=vis.selected,r=vis.rows.get(id),section=$v('.inspect10')
  for(const b of host.querySelectorAll('[data-legend]'))b.setAttribute('aria-pressed',legend[+b.dataset.legend][0]===(vis.layer==='cluster'?id:focus))
  if(id===null){
   section.innerHTML=`<p>${focus===null?'Select a point or cluster to see the evidence. Drag to pan and use + or − to zoom.':'Highlighting '+esc(focus)+'. Select its legend entry again to clear.'}</p>${vis.layer==='consensus'||vis.layer==='unresolved'?'<small>Consensus requires two sources. Marker-only calls appear under Candidate label.</small>':''}`
   return
  }
  const cellCount=stats.get(id).n
  const hit=vis.input?.get(id)
  const top=hit?[...hit].sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[0]):[]
  const refs=uniq([...(r?.marker?.broad_candidates||'').matchAll(/\[([^\]]+)\]/g)].flatMap(m=>m[1].split(', '))).filter(k=>Object.hasOwn(bib07,k))
  section.innerHTML=`<small>${cell?cellCount+' cells':'One marker profile'}</small>${r?`<h3>${esc(r.candidate)}</h3><b>${esc(r.status)}</b><p>${esc(r.why)}</p>
  ${r.marker?.subtype&&r.marker.subtype!==no09?'<p>Subtype · '+esc(r.marker.subtype)+'</p>':''}
  ${vis.keys.map(k=>`<details><summary>${engines09[k].name} · ${esc(r.calls[k]?.label||no09)}</summary><p>${esc(r.calls[k]?.detail)}</p></details>`).join('')}
  ${top.length?'<p><b>Top markers</b><br>'+esc(top.join(' · '))+'</p>':''}
  ${features11(plot,vis)}${r.mixed?'<p>'+esc(r.mixed)+'</p>':''}
  ${refs.length?'<details><summary>Marker evidence</summary><p>'+esc(r.marker.broad_candidates)+'</p><div class="adRefs">'+cite08(refs.join(' '))+'</div></details>':''}`:features11(plot,vis)+(top.length?'<p><b>Top markers</b><br>'+esc(top.join(' · '))+'</p>':'')+'<p>Open this dataset in Annotate to compare biological labels.</p>'}`
 }
 function paint(){
  if(!host.isConnected)return
  const dpr=Math.min(3,Math.max(2,window.devicePixelRatio||1))
  W=box.clientWidth||620;H=box.clientHeight||430
  canvas.width=W*dpr;canvas.height=H*dpr
  ctx.scale(dpr,dpr)
  const dark=document.documentElement.classList.contains('dark')
  ctx.fillStyle=dark?'#13171e':'#f8fafc';ctx.fillRect(0,0,W,H)
  if(schematic){
   const signature=[W,H,vis.layer].join('|')
   if(signature!==geometryKey){layout=markerLayout11(plot,W,H);geometryKey=signature}
   labels=[]
   const at=(x,y)=>[W/2+dx+x*zoom,H/2+21+dy+y*zoom]
   drawProfiles11({ctx,vis,plot,layout,zoom,project:at,labels,palette,focus,names:names.checked,dark,W,H})
   return
  }
  scale=Math.min((W-78)/Math.max(.000001,x1-x0),(H-84)/Math.max(.000001,y1-y0))*zoom
  if(plot.kind==='contours')scale*=.88
  if(plot.kind==='contours'&&vis.options.density){
   const groups=density11(plot,vis.layer,Math.max(x1-x0,y1-y0))
   const selectedKeys=vis.selected===null?null:new Set(pts.filter(p=>p.id===vis.selected).map(p=>p.key))
   for(const [key,paths] of groups){
    const dim=focus!==null&&focus!==key||selectedKeys&&!selectedKeys.has(key)
    drawContours11(ctx,paths,project,palette.get(key),dim?.12:1)
   }
  }
  const r=cell?Math.max(1.25,Math.min(5.2,65/Math.sqrt(pts.length))):Math.max(3,Math.min(6,34/Math.sqrt(pts.length)))
  for(const p of pts){
   const [x,y]=project(p.x,p.y);p.px=x;p.py=y
   if(x< -r||y< -r||x>W+r||y>H+r)continue
   const muted=vis.selected!==null&&p.id!==vis.selected||focus!==null&&p.key!==focus
   ctx.fillStyle=palette.get(p.key);ctx.globalAlpha=muted?.10:cell?.82:1
   ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
   if(!cell||pts.length<500){ctx.strokeStyle=dark?'#13171e':'white';ctx.lineWidth=cell?.8:2;ctx.stroke()}
  }
  ctx.globalAlpha=1
  labels=[]
  if(names.checked){
   const used=[]
   ctx.font='600 12px "Segoe UI", sans-serif';ctx.textAlign='center'
   for(const [id,s] of stats){
    if(vis.selected!==null&&vis.selected!==id)continue
    const [x,y]=project(s.x/s.n,s.y/s.n),str=id.length>22?id.slice(0,20)+'…':id,w=ctx.measureText(str).width+16
    if(x<0||x>W||y<0||y>H)continue
    let xx=x,yy=y
    if(!cell){
     let found=false
     for(let t=0;t<32;t++){
      const a=(t%8)*Math.PI/4-Math.PI/2,d=30+Math.floor(t/8)*24
      xx=x+Math.cos(a)*d;yy=y+Math.sin(a)*d
      if(xx<w/2+3||xx>W-w/2-3||yy<13||yy>H-13||xx>W-167&&yy<65||xx<92&&yy>H-78)continue
      if(used.some(([a,b,c])=>Math.abs(a-xx)<(w+c)/2+3&&Math.abs(b-yy)<26))continue
      if(pts.some(p=>Math.abs(p.px-xx)<w/2+7&&Math.abs(p.py-yy)<19))continue
      found=true;break
     }
     if(!found)continue
     ctx.strokeStyle=palette.get(pts.find(p=>p.id===id).key)
     ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke()
    }else if(used.some(([a,b,c])=>Math.abs(a-xx)<(w+c)/2&&Math.abs(b-yy)<23))continue
    used.push([xx,yy,w]);labels.push({xx,yy,w,id});ctx.fillStyle=dark?'#0c1226ee':'#ffffffef'
    ctx.beginPath();ctx.roundRect(xx-w/2,yy-11,w,22,9);ctx.fill()
    if(!cell)ctx.stroke()
    ctx.fillStyle=dark?'#fff':'#172d48';ctx.fillText(str,xx,yy+4)
   }
  }
  ctx.strokeStyle=ctx.fillStyle=dark?'#abb9cc':'#62738a';ctx.lineWidth=1.3
  ctx.beginPath();ctx.moveTo(22,H-68);ctx.lineTo(22,H-25);ctx.lineTo(70,H-25);ctx.stroke()
  ctx.font='10px "Segoe UI", sans-serif';ctx.textAlign='left';ctx.fillText('UMAP 1',23,H-10)
  ctx.save();ctx.translate(15,H-24);ctx.rotate(-Math.PI/2);ctx.fillText('UMAP 2',0,0);ctx.restore()
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)}
 function changeZoom(z){
  const next=Math.max(.5,Math.min(18,z))
  dx*=next/zoom;dy*=next/zoom;zoom=next;paint()
 }
 function nearest(e){
  const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top
  let best=null,d=17*17
  for(const p of pts){const ds=(p.px-x)**2+(p.py-y)**2;if(ds<d){d=ds;best=p}}
  return best
 }
 canvas.onpointerdown=e=>{tip.hidden=true;pan={x:e.clientX,y:e.clientY,dx,dy};canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(pan){dx=pan.dx+e.clientX-pan.x;dy=pan.dy+e.clientY-pan.y;schedule();return}
  const p=nearest(e)
  tip.hidden=!p
  if(p){tip.textContent=(p.gene?p.gene+' · Rank '+p.rank+' · ':'')+(p.cell?p.cell+' · ':'')+'Cluster '+p.id+(vis.layer==='cluster'?'':' · '+p.key);tip.style.left=Math.max(6,Math.min(p.px+12,W-210))+'px';tip.style.top=Math.max(5,p.py-54)+'px'}
 }
 canvas.onpointerleave=()=>tip.hidden=true
 canvas.onpointercancel=()=>pan=null
 canvas.onpointerup=e=>{
  if(pan&&Math.hypot(e.clientX-pan.x,e.clientY-pan.y)<5){
   const rect=canvas.getBoundingClientRect()
   const label=labels.find(l=>Math.abs(e.clientX-rect.left-l.xx)<l.w/2&&Math.abs(e.clientY-rect.top-l.yy)<11)
   vis.selected=label?.id??nearest(e)?.id??null;focus=null;inspect();paint()
  }
  pan=null
 }
 layer.onchange=()=>{vis.layer=layer.value;focus=null;style();inspect();paint()}
 pick.onchange=()=>{vis.selected=pick.value===''?null:ids[+pick.value];focus=null;inspect();paint()}
 names.onchange=()=>{vis.options.labels=names.checked;paint()}
 const toggle=$v('.toggle11')
 if(toggle)toggle.onchange=()=>{vis.options[toggle.dataset.extra]=toggle.checked;paint()}
 $v('.plus10').onclick=()=>changeZoom(zoom*1.4)
 $v('.minus10').onclick=()=>changeZoom(zoom/1.4)
 $v('.reset10').onclick=()=>{zoom=1;dx=dy=0;focus=null;vis.selected=null;inspect();paint()}
 $v('.style11').onchange=e=>{
  const index=vis.plots.findIndex(p=>p.kind===e.target.value)
  if(index<0)return
  vis.active=index
  mount10(host,vis,embedded)
  $v('.style11').focus({preventScroll:true})
 }
 if(embedded)$v('.full10').onclick=()=>go(8)
 $v('.table10').onclick=()=>schematic?exportProfiles11(plot,vis):save(safe09(pts.map(p=>({...(cell?{barcode:p.cell}:{}),cluster:p.id,UMAP_1:p.x,UMAP_2:p.y,unit:cell?'cell':'cluster',source:plot.source,...Object.fromEntries(Object.keys(menu).slice(1).map(k=>[k,value(p,k)]))}))),'UMAP-'+kind)
 $v('.download10').onclick=()=>{
  const image=document.createElement('canvas'),c=image.getContext('2d'),cols=Math.max(1,Math.floor(Math.max(680,W)/215))
  const width=Math.max(680,W),height=H+132+Math.ceil(legend.length/cols)*25
  image.width=width*2;image.height=height*2;c.scale(2,2)
  c.fillStyle='white';c.fillRect(0,0,width,height);c.fillStyle='#192744';c.font='bold 21px Segoe UI'
  c.fillText(title+' · '+menu[vis.layer],20,30,width-40)
  c.font='14px Segoe UI';c.fillText(plot.source+' · '+pts.length+' '+kind+' · '+plot.info,20,55,width-40)
  c.drawImage(canvas,(width-W)/2,69,W,H)
  legend.forEach(([name,n],i)=>{
   const x=20+(i%cols)*width/cols,y=H+96+Math.floor(i/cols)*25
   c.fillStyle=palette.get(name);c.beginPath();c.arc(x,y-4,5,0,Math.PI*2);c.fill()
   c.fillStyle='#233954';c.fillText(name+' ('+n+')',x+12,y,width/cols-34)
  })
  c.fillText('ANNE-sc 1.4 · '+(vis.selected!==null?'Cluster '+vis.selected+' highlighted · ':focus?'Highlight '+focus+' · ':'')+(zoom!==1||dx||dy?'Zoomed view · ':'')+'Counts refer to the full map.',20,height-14,width-40)
  image.toBlob(b=>file09(b,'ANNE-'+plot.kind+'.png'))
 }
 style();inspect();paint()
 const resize=typeof ResizeObserver!=='undefined'?new ResizeObserver(schedule):null
 resize?.observe(box)
 const theme=new MutationObserver(schedule);theme.observe(document.documentElement,{attributes:true,attributeFilter:['class']})
 cleanup10=()=>{theme.disconnect();resize?.disconnect();if(frame)cancelAnimationFrame(frame)}
}

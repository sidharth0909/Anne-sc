// Local visual encodings. Only the cell and cluster UMAP views use embedding coordinates.
const styles11={cloud:'Marker clouds',islands:'Cluster islands',contours:'Seurat contours',cells:'Cell UMAP',clusters:'Cluster similarity UMAP'}
function addStyles11(vis,opts){
 const base=vis.plots.find(p=>p.kind==='cells')
 const profiles=[]
 vis.options={genes:true,links:true,density:true,labels:null}
 const limit=opts.limit||0
 if(opts.cfg?.view!=='skip'&&vis.input){
  for(const [id,set] of vis.input){
   if(!set.size)continue
   const values=[...set].sort((a,b)=>b[1]-a[1]).slice(0,limit||set.size)
   profiles.push({id,values,genes:new Set(values.slice(0,25).map(v=>v[0]))})
  }
 }
 const total=profiles.reduce((s,p)=>s+p.values.length,0)
 vis.reasons={}
 if(!base)vis.reasons.contours=vis.reasons.cells='Supply cell coordinates or a Seurat UMAP.'
 if(!profiles.length)vis.reasons.islands=vis.reasons.cloud='Supply positive markers or run a marker workflow in Annotate.'
 else if(profiles.length>500)vis.reasons.islands=vis.reasons.cloud='Use 500 or fewer marker profiles.'
 else{
  const network=overlap11(profiles)
  const nodes=profiles.map(p=>({id:p.id,x:0,y:0}))
  const settings={limit,linkLimit:25,minShared:2,minJaccard:.2}
  const omitted=vis.input.size-profiles.length
  const warning=omitted?omitted+' empty marker profiles omitted.':''
  const shared={source:'Marker schematic',network,warning,settings}
  if(total<=100000){
   const points=profiles.flatMap(p=>p.values.map(([gene,score],i)=>({id:p.id,gene,rank:i+1,score,x:0,y:0})))
   vis.plots.push({...shared,kind:'cloud',name:'Ranked markers',points,
    info:'One dot per gene in a cluster · '+(limit?'Top '+limit:'All positive')+' · Schematic marker positions'})
  }else vis.reasons.cloud='Choose Top 20 or 25 to stay under 100,000 markers.'
  vis.plots.push({...shared,kind:'islands',name:'Shared markers',points:nodes,
    info:'One node per cluster · Links require ≥2 shared genes and ≥20% Jaccard overlap in the top '+Math.min(limit||25,25)})
 }
 if(base)vis.plots.push({...base,kind:'contours',info:'One dot per cell · Relative density within each color group · '+base.info})
 const first=vis.plots.findIndex(p=>p.kind===(base?'contours':'cloud'))
 if(first>=0)vis.active=first
 if(!base&&profiles.length&&[...vis.rows.values()].some(r=>r.candidate&&r.candidate!==no09))vis.layer='candidate'
 vis.reasons.clusters=vis.plots.some(p=>p.kind==='clusters')?'':'Requires at least three distinct, overlapping marker profiles.'
 if(!base&&vis.plots.length&&vis.warning&&!opts.raw?.geometry?.error){
  vis.reasons.clusters=vis.warning
  vis.warning=''
 }
}
function overlap11(profiles){
 const byId=new Map(profiles.map(p=>[p.id,p])),links=[],adj=new Map(),neighbors=new Map()
 for(const p of profiles){adj.set(p.id,[]);neighbors.set(p.id,[])}
 for(let i=0;i<profiles.length;i++){
  const a=profiles[i]
  for(let j=0;j<i;j++){
   const b=profiles[j],genes=[]
   for(const g of a.genes)if(b.genes.has(g))genes.push(g)
   const score=genes.length/(a.genes.size+b.genes.size-genes.length)
   if(genes.length<2||score<.2)continue
   links.push({a:a.id,b:b.id,score,genes})
   adj.get(a.id).push(b.id);adj.get(b.id).push(a.id)
   neighbors.get(a.id).push({id:b.id,score,genes})
   neighbors.get(b.id).push({id:a.id,score,genes})
  }
 }
 const seen=new Set(),components=[]
 for(const p of profiles){
  if(seen.has(p.id))continue
  const ids=[p.id];seen.add(p.id)
  for(const id of ids)for(const next of adj.get(id))if(!seen.has(next)){seen.add(next);ids.push(next)}
  components.push(ids)
 }
 components.sort((a,b)=>b.length-a.length)
 for(const group of neighbors.values())group.sort((a,b)=>b.score-a.score)
 return {byId,links,components,neighbors}
}
// Pack connected components together. Spacing is reserved for legibility only.
function layout11(net,w,h){
 const blocks=net.components.map(ids=>{
  const cols=Math.ceil(Math.sqrt(ids.length))
  return {ids,cols,rows:Math.ceil(ids.length/cols)}
 })
 const gap=.38
 let best=null
 for(let count=1;count<=blocks.length;count++){
  const rows=[]
  for(let i=0;i<blocks.length;i+=count){
   const b=blocks.slice(i,i+count)
   rows.push({b,width:b.reduce((s,p)=>s+p.cols,0)+gap*(b.length-1),height:Math.max(...b.map(p=>p.rows))})
  }
  const width=Math.max(...rows.map(r=>r.width)),height=rows.reduce((s,r)=>s+r.height,0)+gap*(rows.length-1)
  const unit=Math.min(w/width,h/height)
  const quality=unit*(1+.1*Math.min(w/width,h/height)/Math.max(w/width,h/height))
  if(!best||quality>best.quality)best={quality,width,height,rows,unit}
 }
 const {rows,height,width,unit}=best
 const sx=Math.min(unit*1.45,w/width),sy=Math.min(unit*1.24,h/height)
 const centers=new Map()
 let y=-height/2
 for(const row of rows){
  let x=-row.width/2
  for(const block of row.b){
   block.ids.forEach((id,i)=>{
    const last=Math.floor(i/block.cols),n=Math.min(block.cols,block.ids.length-last*block.cols)
    const shift=Math.sin((i+1)*3.83+centers.size)*.055
    centers.set(id,{x:(x+.5+i%block.cols+(block.cols-n)/2+shift)*sx,
                    y:(y+.5+last+(row.height-block.rows)/2+Math.cos(centers.size*3.5)*.055)*sy})
   })
   x+=block.cols+gap
  }
  y+=row.height+gap
 }
 return {centers,unit}
}
// Trace the three relative density levels from a gridded Gaussian kernel estimate.
// The outer zero-padded grid closes the contours even at the map boundary.
function levelPaths11(points,sigma){
 const step=sigma/5,rad=16
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
 for(const p of points){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
 x0-=(rad+2)*step;y0-=(rad+2)*step
 const nx=Math.ceil((x1-x0)/step)+rad+4,ny=Math.ceil((y1-y0)/step)+rad+4
 if(nx*ny>600000)return []
 const bins=new Float64Array(nx*ny),tmp=new Float64Array(bins.length),field=new Float64Array(bins.length)
 for(const p of points){
  const x=(p.x-x0)/step,y=(p.y-y0)/step,i=Math.floor(x),j=Math.floor(y),idx=j*nx+i,u=x-i,v=y-j
  bins[idx]+=(1-u)*(1-v);bins[idx+1]+=u*(1-v);bins[idx+nx]+=(1-u)*v;bins[idx+nx+1]+=u*v
 }
 const kernel=Array.from({length:2*rad+1},(_,i)=>Math.exp(-((i-rad)**2)/50))
 for(let i=0;i<bins.length;i++)if(bins[i])for(let k=-rad;k<=rad;k++)tmp[i+k]+=bins[i]*kernel[k+rad]
 for(let i=0;i<tmp.length;i++)if(tmp[i])for(let k=-rad;k<=rad;k++)field[i+k*nx]+=tmp[i]*kernel[k+rad]
 let peak=0
 for(const z of field)peak=Math.max(peak,z)
 const paths=[]
 for(const fraction of [.16,.46,.76]){
  const t=peak*fraction,adj=new Map(),loc=new Map()
  const point=(i,d)=>{
   const key=2*i+Number(d===nx)
   if(!loc.has(key)){
    const z=(t-field[i])/(field[i+d]-field[i])
    loc.set(key,[x0+step*(i%nx+(d===1?z:0)),y0+step*(Math.floor(i/nx)+(d===nx?z:0))])
   }
   return key
  }
  function connect(i,j){
   if(!adj.has(i))adj.set(i,[])
   if(!adj.has(j))adj.set(j,[])
   adj.get(i).push(j);adj.get(j).push(i)
  }
  for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
   const i=y*nx+x,a=field[i]>=t,b=field[i+1]>=t,c=field[i+1+nx]>=t,d=field[i+nx]>=t
   if(a===b&&b===c&&c===d)continue
   const e=[]
   if(a!==b)e.push(point(i,1))
   if(b!==c)e.push(point(i+1,nx))
   if(c!==d)e.push(point(i+nx,1))
   if(d!==a)e.push(point(i,nx))
   if(e.length===4){
    if(a===((field[i]+field[i+1]+field[i+nx]+field[i+nx+1])/4<t))e.push(e.shift())
    connect(e[2],e[3])
   }
   connect(e[0],e[1])
  }
  const loops=[]
  for(const key of adj.keys()){
   const loop=[]
   let i=key
   while(adj.has(i)){
    const around=adj.get(i)
    adj.delete(i);loop.push(loc.get(i))
    i=adj.has(around[0])?around[0]:around[1]
   }
   if(loop.length>2)loops.push(loop)
  }
  paths.push(loops)
 }
 return paths
}
function drawContours11(ctx,shapes,project,hue,opacity){
 shapes.forEach((loops,l)=>{
  ctx.beginPath()
  for(const loop of loops){
   for(let i=0;i<loop.length;i++){
    const [x,y]=project(...loop[i])
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
   }
   ctx.closePath()
  }
  ctx.fillStyle=hue;ctx.strokeStyle=hue;ctx.lineWidth=1
  ctx.globalAlpha=opacity*[.075,.092,.13][l];ctx.fill('evenodd')
  ctx.globalAlpha=opacity*.45;ctx.stroke()
 })
 ctx.globalAlpha=1
}
function byKey11(pts){
 const groups=new Map()
 for(const p of pts){
  if(!groups.has(p.key))groups.set(p.key,[])
  groups.get(p.key).push(p)
 }
 return groups
}
function density11(plot,layer,span){
 if(plot.cached?.layer===layer)return plot.cached.groups
 const groups=new Map()
 if(span>0)for(const [key,points] of byKey11(plot.points)){
  if(points.length>=5)groups.set(key,levelPaths11(points,span*.064))
 }
 plot.cached={layer,groups}
 return groups
}
function markerLayout11(plot,W,H){
 const network=plot.network
 const {centers,unit}=layout11(network,W-Math.min(86,W*.108),H-98)
 const cloud=plot.kind==='cloud'
 for(const p of plot.points){
  const center=centers.get(p.id)
  const n=network.byId.get(p.id).values.length
  const angle=(p.rank||1)*2.39996+center.x*.009
  const radius=cloud?.25*unit*Math.sqrt((p.rank-.5)/n):0
  p.x=center.x+Math.cos(angle)*radius
  p.y=center.y+Math.sin(angle)*radius
 }
 const shapes=[]
 if(centers.size<=90){
  for(const ids of network.components){
   for(const [key,points] of byKey11(ids.map(id=>({...centers.get(id),key:network.byId.get(id).key})))){
    shapes.push({key,ids,paths:levelPaths11(points,unit*.325)})
   }
  }
 }
 return {centers,unit,shapes}
}

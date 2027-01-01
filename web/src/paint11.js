function drawProfiles11({ctx,vis,plot,project,layout,zoom,labels,palette,focus,names,dark,W,H}){
 const {centers,unit,shapes}=layout
 const {byId,links}=plot.network
 const cloud=plot.kind==='cloud'
 const selected=vis.selected
 const muted=(id,key)=>selected!==null&&selected!==id||focus!==null&&focus!==key
 const radius=unit*zoom
 const size=Math.min(23,Math.max(4,radius*.19))
 const paper=dark?'#13171e':'#ffffff'
 const ink=dark?'#f2f7ff':'#183150'
 for(const {key,paths,ids} of shapes){
  const dim=selected!==null&&!ids.includes(selected)||focus!==null&&focus!==key
  drawContours11(ctx,paths,project,palette.get(key),dim?.14:.73)
 }
 if(!cloud&&vis.options.links){
  const active=selected===null?links:links.filter(l=>l.a===selected||l.b===selected)
  for(const e of active){
   const a=centers.get(e.a),b=centers.get(e.b)
   const from=byId.get(e.a),to=byId.get(e.b)
   const hue=from.key===to.key?palette.get(from.key):dark?'#a9bed8':'#59718e'
   ctx.globalAlpha=focus!==null&&from.key!==focus&&to.key!==focus?.05:Math.min(.65,18/Math.sqrt(active.length))
   ctx.strokeStyle=hue;ctx.lineWidth=(.65+e.score*4)*Math.min(1,zoom)
   ctx.beginPath();ctx.moveTo(...project(a.x,a.y));ctx.lineTo(...project(b.x,b.y));ctx.stroke()
  }
 }
 ctx.textAlign='center'
 for(const p of plot.points){
  const [x,y]=project(p.x,p.y)
  p.px=x;p.py=y
  const length=byId.get(p.id).values.length
  const r=cloud?Math.max(1.3,Math.min(9,radius*.205/Math.sqrt(length)))*(1-.28*(p.rank-1)/length):size
  if(x< -r||y< -r||x>W+r||y>H+r)continue
  ctx.globalAlpha=muted(p.id,p.key)?.16:cloud?.94-.28*(p.rank-1)/length:1
  ctx.fillStyle=palette.get(p.key)
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  if(r>3){ctx.strokeStyle=paper;ctx.lineWidth=cloud?1:2;ctx.stroke()}
  if(!cloud&&r>10&&names&&p.id.length<=4){
   ctx.fillStyle='#fff';ctx.font='bold 13px "Segoe UI",sans-serif'
   ctx.fillText(p.id,x,y+4,r*1.7)
  }
 }
 ctx.globalAlpha=1
 const used=[]
 function tag(id,text,x,y,dim,hue){
  ctx.font='600 12px "Segoe UI",sans-serif'
  const w=ctx.measureText(text).width+14
  if(x<w/2+1||x>W-w/2-1||y<12||y>H-12||used.some(t=>Math.abs(t.xx-x)<(w+t.w)/2+2&&Math.abs(t.yy-y)<24))return
  const tag={id,xx:x,yy:y,w}
  labels.push(tag);used.push(tag)
  ctx.globalAlpha=dim?.28:1
  ctx.fillStyle=paper;ctx.beginPath();ctx.roundRect(x-w/2,y-11,w,22,9);ctx.fill()
  ctx.fillStyle=hue||ink;ctx.fillText(text,x,y+4)
  ctx.globalAlpha=1
 }
 for(const [id,center] of centers){
  if(radius<40&&selected!==id)continue
  const [x,y]=project(center.x,center.y)
  const row=byId.get(id),dim=muted(id,row.key)
  const label=id.length>14?id.slice(0,13)+'…':id
  if(cloud&&names)tag(id,(/^[0-9]+$/.test(id)?'C':'')+label,x,y+radius*.408,dim)
  if(cloud&&vis.options.genes){
   const name=row.values[0][0]
   tag(id,name.length>15?name.slice(0,14)+'…':name,x,y-radius*.40,dim)
  }
  if(!cloud&&names&&(id.length>4||size<=10))tag(id,label,x,y+size+14,dim)
 }
}
function selectStyles11(vis,plot){
 const choices=Object.entries(styles11).map(([k,name])=>{
  const disabled=!vis.plots.some(p=>p.kind===k)
  return '<option value="'+k+'" '+(disabled?'disabled':'')+(plot.kind===k?' selected':'')+'>'+name+(disabled?' · '+(k==='cells'||k==='contours'?'needs cells':k==='clusters'?'unavailable':'needs markers'):'')+'</option>'
 }).join('')
 const toggles={cloud:['genes','Gene labels'],islands:['links','Connections'],contours:['density','Density bands']}
 const extra=toggles[plot.kind]
 return '<label>Style <select class="style11" aria-label="Visualization style">'+choices+'</select></label>'+
  (extra?'<label class="check10"><input type="checkbox" class="toggle11" data-extra="'+extra[0]+'" '+(vis.options[extra[0]]?'checked':'')+'>'+extra[1]+'</label>':'')
}
function features11(plot,vis){
 if(!plot.network)return ''
 const id=vis.selected
 if(id===null)return ''
 const profile=plot.network.byId.get(id)
 const neighbors=plot.network.neighbors.get(id)
 const list=neighbors.slice(0,8).map(({id,genes,score})=>'<p><strong>Cluster '+esc(id)+' · '+Math.round(score*100)+'%</strong><br>'+esc(genes.join(', '))+'</p>').join('')
 return '<p><b>'+profile.values.length+' marker genes</b> · '+neighbors.length+' linked clusters</p>'+(list?'<details open><summary>Shared markers · Jaccard</summary>'+list+'</details>':'')
}
function exportProfiles11(plot,vis){
 const cloud=plot.kind==='cloud'
 const data=cloud?plot.points.map(p=>({cluster:p.id,gene:p.gene,rank:p.rank,marker_weight_input:p.score,group:p.key})):
 plot.points.map(p=>({cluster:p.id,group:p.key,markers:plot.network.byId.get(p.id).values.map(v=>v[0]).join(' '),neighbors:JSON.stringify(plot.network.neighbors.get(p.id))}))
 save(safe09(data),cloud?'marker-clouds':'cluster-islands')
}

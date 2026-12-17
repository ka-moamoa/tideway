import * as T from 'three'

// Small, illustrative lots screened against the six study blocks' mapped
// footprints, roads and water. Offset from the district centre, street angle
// in degrees, then half-extents in metres. No land ownership is implied.
// Keeping these fixed preserves a site's identity across upgrades and rewinds.
const blocks={
 savannah:[
  {park:[-41,27,-73,17.1,8.1],market:[63,10,-73,16.8,8.4],hub:[-13,97,15,14.3,6.6]},
  {park:[57.5,27.5,15,25.2,16.8],market:[17.5,-55,15,20.4,13.2],hub:[52.5,-32.5,-75,19.2,10.8]},
  {park:[-77.5,57.5,15,25.2,16.8],market:[-20,-27.5,-15,20.4,13.2],hub:[-67.5,12.5,15,19.2,10.8]}
 ],
 pin:[
  {park:[-42.5,32.5,15,25.2,16.8],market:[-27.5,-30,0,20.4,13.2],hub:[50,27.5,15,19.2,10.8]},
  {park:[50,62.5,-15,25.2,16.8],market:[-85,107.5,15,20.4,13.2],hub:[-5,-57.5,15,19.2,10.8]},
  {park:[42.5,-2.5,-60,25.2,16.8],market:[75,-42.5,15,20.4,13.2],hub:[-50,10,0,19.2,10.8]}
 ]
}
const tau=2*Math.PI,oak=0x83553b,limestone=0xf3dfb0,white=0xfff4d8,ink=0x203943
const sun=0xffb82a,lagoon=0x19aa9d,red=0xe8533f,slate=0x375771

function layout(pin,list){
 const result=[],sites=[],repairs=new Set()
 const table=blocks[pin?'pin':'savannah']
 for(const {x,z,i,kind,age=0,recovery,visit} of list){
   const name=kind==='canopy'||kind==='repair'?'park':kind
   const dims=table[i]?.[name]
   if(!dims)continue
   if(recovery||kind==='repair')repairs.add(i)
   if(kind==='repair'&&list.some(a=>a.i===i&&a.kind!=='repair'))continue
   if(kind==='canopy'&&list.some(a=>a.i===i&&a.kind==='park'))continue
   const [dx,dz,angle,w,h]=dims,a=angle*Math.PI/180
   const point={x:x+dx,z:z+dz}
   sites.push({...point,kind,i,age,visit,w,h,c:Math.cos(a),s:Math.sin(a)})
   const lots=result[i]?.lots||{}
   lots[kind]=point
   result[i]={...point,lots}
 }
 for(const i of repairs){
   const site=sites.findLast(a=>a.i===i)
   if(site){
     site.repair=true
     result[i].lots.repair={x:site.x,z:site.z}
   }
 }
 return {result,sites}
}

// Hide procedural background trees whose crowns overlap the site. The
// shared grove uses radii up to 8.6 m. Undo and exit restore each tree.
function clearLots(trees,sites){
 const hidden=[]
 for(const mesh of trees.children){
   const m=mesh.instanceMatrix.array
   const saved=[]
   for(let j=0;j<mesh.count*16;j+=16){
     for(const lot of sites){
       const dx=m[j+12]-lot.x,dz=m[j+14]-lot.z
       if(Math.abs(dx*lot.c+dz*lot.s)>lot.w+8||Math.abs(-dx*lot.s+dz*lot.c)>lot.h+8)continue
       // Outside both the camera and shadow frusta. Keep a nonsingular
       // transform so the instanced normal calculation stays well-defined.
       saved.push([j+13,m[j+13]])
       m[j+13]=-16000
       break
     }
   }
   if(saved.length){mesh.instanceMatrix.needsUpdate=true;hidden.push([mesh,saved])}
 }
 return ()=>{
   for(const [mesh,saved] of hidden){
     for(const [j,y] of saved)mesh.instanceMatrix.array[j]=y
     mesh.instanceMatrix.needsUpdate=true
   }
 }
}

// One instanced batch for structures and a second for all vegetation. Local
// dimensions use a 40 × 24 plan fitted to the actual block. A shallow sloping
// base follows the DEM, including a skirt below grade on the downhill edge.
function drawLot(g,lot,solid,leaves,people){
 const {x,z,w,h,c,s,kind,age,repair}=lot
 const sx=w/20,sz=h/12
 const ground=(u,v)=>g.height(x+c*u*sx-s*v*sz,z+s*u*sx+c*v*sz)
 const slopeX=(ground(20,0)-ground(-20,0))/40
 const slopeZ=(ground(0,12)-ground(0,-12))/24
 let y=-Infinity
 for(let i=-20;i<=20;i+=4)for(let j=-12;j<=12;j+=4)
   y=Math.max(y,ground(i,j)-slopeX*i-slopeZ*j)
 const frame=new T.Matrix4().set(
   c*sx,0,-s*sz,x,
   slopeX,1,slopeZ,y+.23,
   s*sx,0,c*sz,z,
   0,0,0,1)
 if(kind==='hub')lot.fixtureFrame=frame
 if(lot.visit)visitors(people,lot,frame)
 const body=new T.Object3D()
 function part(batch,u,v,e,width,depth,height,color,yaw,tilt){
   body.position.set(u,e,v)
   body.scale.set(width,height,depth)
   body.rotation.set(tilt,-yaw,0,'YXZ')
   body.updateMatrix()
   batch.push([new T.Matrix4().multiplyMatrices(frame,body.matrix),color])
 }
 const box=(u,v,e,width,depth,height,color,yaw=0,tilt=0)=>part(solid,u,v,e,width,depth,height,color,yaw,tilt)
 const crown=(u,v,e,r,depth,height,color,a=0)=>part(leaves,u,v,e,r,depth,height,color,a,0)
 function line(u,v,a,b,e,width,height,color){
   box((u+a)/2,(v+b)/2,e,Math.hypot(a-u,b-v),width,height,color,Math.atan2(b-v,a-u))
 }
 function tree(u,v,k,leaf=0x6aa941){
   const radius=(2.45+Math.min(age,5)*.41)*k
   const top=(4.55+Math.min(age,5)*1.03)*k
   box(u,v,top*.41,.46*k,.46*k,top*.82,oak)
   crown(u,v,top*.91,radius,radius*.93,radius*.86,0x29744b,.7)
   for(let j=0;j<4;j++){
     const a=j*2.4+u
     crown(u+radius*.49*Math.cos(a),v+radius*.49*Math.sin(a),top*(.94+.08*j),
       radius*.72,radius*.71,radius*.71,[0x478d38,leaf,0x70aa43,0xa3cd58][j],a)
   }
 }
 function bench(u,v){
   box(u,v,.64,3,.8,.22,oak)
   box(u,v-.38,1,3,.15,.7,oak)
   for(const side of [-1,1])box(u+side*1.1,v,.28,.27,.7,.56,ink)
 }
 function banner(u,v,color){
   box(u,v,3.85,.2,.2,7.7,ink)
   box(u+1.3,v,6.4,2.6,.12,2.6,color)
   box(u+1.3,v,6.5,1.7,.15,.45,white)
 }
 box(0,0,-.92,40,24,1.8,0xb49570)
 const green=kind==='park'||kind==='canopy'
 box(0,0,-.06,39.9,23.9,.16,green?0x93be55:0xd9c5a7)
 if(green){
   const open=kind==='park'
   // A winding gravel path and a planted swale. The wetland widens when
   // the garden becomes a public park, adding shade and a small play deck.
   const path=[[-20,6],[-12,3],[-4,5],[5,4],[13,1],[20,1]]
   for(let i=1;i<path.length;i++)line(...path[i-1],...path[i],.075,open?3.4:2.25,.12,limestone)
   const reach=open?9.4:6.5
   crown(-6,-2,.16,reach+1,5.6,.46,0x4c8243)
   crown(-6,-2,.27,reach,4.8,.50,open?0x219ea0:0x648e4c)
   crown(-6,-2,.34,reach*.81,3.8,.52,open?0x49d1cc:0x518971)
   for(let i=0;i<22;i++){
     const a=tau*i/22,u=-6+reach*Math.cos(a),v=-2+4.65*Math.sin(a)
     crown(u,v,.52,1.28,.74,.7,[0x578339,0x688d33,0x79b538][i%3],a+1.57)
     if(i%3)crown(u,v,.99,.8,.67,.45,[0xffcc45,0xec604b,0xfff1c1,0xbb8bec][i%4],a)
   }
   // Keep a lower foreground canopy and a clear view of the swale even
   // where the long side of a narrow in-town lot faces the camera.
   for(const [u,v,k] of [[-17,-7,.92],[-11,-9,.80],[-17,9,.60],[1,-8,1],[16,7,1.05],[5,8,.67]])
     tree(u,v,k*(open?1.24:1))
   for(let i=0;i<6;i++)crown(8+1.75*i,10,.63,1.55,1.03,.97,i%2?0x438752:0x3e7540)
   bench(-3,7.7)
   if(open){
     // Boardwalk, small shaded play pavilion, yellow slide.
     box(-5,-2,1.08,2.3,11,.34,oak)
     for(let i=-7;i<4;i++)box(-5,i,1.29,2.4,.87,.11,0xce9d64)
     for(const a of [-6.1,-3.9])for(const b of [-6.5,-1.6,2.7])box(a,b,.95,.2,.2,1.9,oak)
     for(const a of [-6.1,-3.9])box(a,-2,1.9,.11,9.3,.19,0x976436)
     box(10,-4,.14,12,9,.24,0xdf915c)
     for(const u of [7,13])for(const v of [-7,-2])box(u,v,2.55,.34,.34,5.1,lagoon)
     box(10,-4.5,2.23,6.5,5.4,.44,oak)
     box(10,-.2,1.25,1.8,4.65,.32,sun,0,.52)
     for(const sign of [-1,1])box(10,-4.5+sign*1.85,5.36,9,4.2,.27,sign<0?red:0xff7d45,0,sign*.4)
   }else{
     for(let j=0;j<3;j++){
       box(10,-7+j*2.95,.34,12,2.34,.68,oak)
       for(let k=0;k<6;k++)crown(5+k*2,-7+j*2.95,.81,1.04,1.1,.87,[0xb4d73f,0xe58984,0x75b54b][j])
     }
   }
 }else if(kind==='market'){
   box(0,0,.09,37,5,.15,0xc57756)
   for(let n=-4;n<=4;n++)box(n*4,0,.18,.18,5,.04,0xfbd4a2)
   for(const side of [-1,1])for(let i=0;i<4;i++){
     const u=-12.5+8.35*i,v=side*5.8
     const color=[red,lagoon,sun,0x6070b9][(i+(side<0?1:0))%4]
     for(const a of [-1,1])for(const b of [-1,1])box(u+2.87*a,v+2.5*b,1.93,.22,.22,3.86,white)
     box(u,v-side*1.98,.78,5,1.2,1.56,oak)
     for(let j=-1;j<=1;j++)box(u+1.6*j,v-side*1.98,1.7,1.5,1.1,.43,[sun,0xa4c742,red][j+1])
     for(let j=-2;j<=2;j++)for(const a of [-1,1])
       box(u+j*1.48,v+1.66*a,4.39,1.49,3.57,.2,j%2?white:color,0,a*.36)
   }
   for(const u of [-17,17]){
     tree(u,0,.85)
     for(const v of [-6,6]){
       box(u,v,.43,1.9,3.5,.86,0xac7b5e)
       crown(u,v,1.03,1.24,2.1,.96,0x67a94c)
     }
   }
   banner(-18,9,red);banner(15,-10,lagoon)
 }else if(kind==='hub'){
   // A transit canopy with a gridded PV roof, waiting benches, and shuttle.
   box(0,5.55,.09,39.8,8.45,.15,0x48595b)
   box(0,1.3,.22,39,.44,.37,sun)
   for(const u of [-12,0,12])for(const v of [-8,-1])box(u,v,3.21,.62,.62,6.42,lagoon)
   box(0,-8,2.34,23,.44,4.5,slate)
   for(const u of [-8,0,8])bench(u,-5)
   box(0,-4.5,6.2,29,11.5,.95,sun)
   for(let col=0;col<8;col++)for(const row of [-1,1]){
     const u=-11.76+col*3.36,v=-4.5+row*2.3
     box(u,v,6.84,3.17,4.32,.34,0x214b80)
     box(u,v-.54,7.03,3.15,.2,.08,0x79c6da)
   }
   box(-3,5,2.04,15,3.8,3.18,lagoon)
   box(-3,5,2.61,15.15,3.93,1.47,ink)
   box(-3,5,3.66,15.1,3.97,.42,white)
   box(-3,5,4.1,6,2.4,.5,slate)
   for(const u of [-8.2,2.2])box(u,5,.68,1.65,4.09,1.26,ink)
   for(const u of [-9,-6,-3,0,3])box(u,5,2.6,.16,4,1.51,white)
   tree(-17,-5,.83);tree(17,-5,.83);banner(15,0,lagoon)
   for(let i=0;i<5;i++)box(13,2.6+i*1.4,.19,4.6,.70,.06,white)
 }else{
   box(-3,-2,2.5,21,10,5,0xb86d4e)
   box(-3,-2,5.28,22,11,.63,slate)
   box(-8,-2,5.67,8,10,.19,0x198ac6)
   for(const u of [-11,-5])box(u,-2,5.79,.2,10.2,.12,white)
   for(const u of [-10,-4,2])box(u,3,2.15,3,.17,2.81,ink)
   for(const u of [-15,-8,-1,6])box(u,5,4,.37,.37,8,sun)
   for(const e of [1.9,4.5,7])box(-4.5,5,e,22,1.4,.41,sun)
   for(const v of [-6,1])for(let i=0;i<4;i++)box(14,v,.52+i,7,3,.9,oak)
   banner(17,6,sun)
 }
 if(repair){
   // Temporary safety fence and roadwork lamps, removed on recovery.
   for(const u of [-9,0,9]){
     for(const a of [-3,3])box(u+a,10.6,1.45,.33,.38,2.9,ink)
     for(let j=-2;j<=2;j++)box(u+j*1.65,10.6,2.02,1.65,.4,1.23,j%2?white:0xff6d18)
     crown(u+3,10.6,3.2,.47,.47,.53,sun)
   }
   banner(-18,10,0xff6d18)
 }
}

// Each path stays on a walkable part of the miniature, including its local
// slope. Resolve the endpoints once. People keep human proportions even on
// the narrower lots and move in metres per second, independent of frame rate.
function visitors(people,lot,frame){
 const {kind,repair,i}=lot
 const add=(u,v,x,z,y,shirt,role='walk',size=1)=>{
   const start=new T.Vector3(u,y,v).applyMatrix4(frame),end=new T.Vector3(x,y,z).applyMatrix4(frame)
   const id=people.length+3*i,pace=1.18+(id%5)*.079
   people.push({start,end,shirt,role,id,size,pace,time:start.distanceTo(end)/pace,
     heading:-Math.atan2(end.z-start.z,end.x-start.x)})
 }
 if(kind==='market'){
   add(-14,.27,12,.27,.19,sun,'shop')
   add(11,-1.55,-10,-1.55,.19,0x70daff)
   if(!repair)add(4,2.1,4,3.2,.19,red,'wait')
 }else if(kind==='hub'){
   add(11,-.82,2,-.82,.04,red,'shop')
   add(7,.56,7,1,.04,sun,'wait')
   if(!repair)add(12.5,9.3,12.5,2.6,.22,0x85ecdf)
 }else if(kind!=='repair'){
   add(-12,3,-4,5,.15,red)
   add(12,1.4,5,4,.15,0x48bef8,'walk',.86)
   if(kind==='park'&&!repair)add(-5,-6,-5,2.4,1.35,sun)
 }
 if(repair){
   const lane=kind==='repair'?8:11.52
   add(-11,lane,11,lane,.04,0xff712f,'crew')
   if(kind==='repair')add(6,6.8,6,5.2,.04,0xff9222,'worker')
 }
}

// One small dynamic batch for all visitors, limited to calm album views.
// Plant each foot during the support half of a stride, flex the knee during
// swing and let the opposite arm follow through. Pause and turn at each end.
function walkers(layer,people){
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),people.length*16)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;mesh.receiveShadow=true
 layer.add(mesh)
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 const person=new T.Object3D(),piece=new T.Object3D(),paint=new T.Color(),matrix=new T.Matrix4()
 let count=0,last=-1,initial=true
 function part(x,y,z,w,h,d,color,angle=0){
   piece.position.set(x,y,z);piece.scale.set(w,h,d);piece.rotation.z=angle
   piece.updateMatrix()
   mesh.setMatrixAt(count,matrix.multiplyMatrices(person.matrix,piece.matrix))
   if(initial)mesh.setColorAt(count,paint.set(color))
   count++
 }
 function figure(p,t){
   const {id,role,size,shirt,time,pace}=p
   const duty=role==='crew'||role==='worker',idle=role==='wait'||role==='worker'
   const pause=1.25,span=time+pause
   const clock=(t+(id*.347+.22)*span)%(2*span),back=clock>=span
   const travel=clock%span,f=idle?0:Math.min(1,travel/time)
   const turn=Math.max(0,(travel-time)/pause)
   const speed=idle?0:Math.max(0,Math.min(1,travel*4,(time-travel)*4))
   const angle=idle?0:Math.PI*((back?1:0)+turn*turn*(3-2*turn))
   const scale=size*1.24,phase=(travel*pace/(1.48*scale))%1
   const hip=.96-.045*speed*Math.cos(phase*tau*2)
   person.position.lerpVectors(p.start,p.end,back&&!idle?1-f:f)
   person.rotation.y=p.heading+angle
   person.scale.setScalar(scale)
   person.updateMatrix()
   const skin=[0x925638,0xd79463,0x74432e,0xf4bd8b][id%4]
   const pants=duty?slate:0x293959
   part(0,hip+.29,0,.39,.65,.53,shirt)
   part(0,hip+.84,0,.395,.44,.4,skin)
   part(-.025,hip+1.03,0,.46,.18,.47,duty?sun:0x402b2a)
   if(duty){
     part(.08,hip+.97,0,.57,.065,.5,sun)
     part(0,hip+.21,0,.41,.09,.54,white)
   }else if(role==='shop')part(-.25,hip+.29,0,.21,.47,.37,lagoon)
   for(const sign of [-1,1]){
     const step=(phase+(sign<0?.5:0))%1
     const swing=Math.max(0,step*2-1)
     const footX=speed*(step<.5?.37-1.48*step:-.37*Math.cos(Math.PI*swing))
     const footY=.105+.22*Math.sin(Math.PI*swing)*speed
     const length=Math.hypot(hip-footY,footX)
     const bend=Math.sqrt(Math.max(0,.465**2-length*length*.25))
     const kneeX=footX*.5+bend*(hip-footY)/length,kneeY=(hip+footY)*.5+bend*footX/length
     const z=sign*.145
     part(kneeX*.5,(hip+kneeY)*.5,z,.208,.51,.2,pants,Math.atan2(kneeX,hip-kneeY))
     part((kneeX+footX)*.5,(kneeY+footY)*.5,z,.17,.49,.17,pants,Math.atan2(footX-kneeX,kneeY-footY))
     part(footX+.052,footY-.024,z,.32,.155,.22,ink)
     const reach=idle&&sign>0?.95+.36*Math.sin(3*t+id):.10-footX*1.21
     const dx=Math.sin(reach),dy=Math.cos(reach)
     part(dx*.26,hip+.48-dy*.26,sign*.34,.18,.53,.19,shirt,reach)
     part(dx*.6,hip+.48-dy*.6,sign*.34,.16,.24,.17,skin,reach)
   }
 }
 function update(t){
   if(!initial&&(reduced?.matches||Math.abs(t-last)<1/30))return
   count=0;last=t
   for(const p of people)figure(p,t)
   mesh.count=count;mesh.instanceMatrix.needsUpdate=true;initial=false
 }
 update(0)
 return update
}

export function neighborhoodLayer(scene,g,trees,changed){
 let key='',positions=[],restoreTrees,plots=[],obstacles=[],roadKey=''
 // Both layers can occupy the same footprint. Rebuild a single foliage mask
 // when the lots or blocked roads change, so leaving restores all trees.
 function updateCanopy(){
   restoreTrees?.()
   const areas=plots.concat(obstacles)
   restoreTrees=areas.length?clearLots(trees,areas):null
 }
 neighborhoods.hubFrame=i=>plots.find(p=>p.kind==='hub'&&p.i===i)?.fixtureFrame
 neighborhoods.roadView=(blocked=[])=>{
   const next=blocked.map(t=>t.link).join(',')
   if(roadKey===next)return
   roadKey=next
   obstacles=blocked.map(({x,z,angle})=>({x,z,c:Math.cos(angle),s:Math.sin(angle),w:11,h:12}))
   updateCanopy();changed()
 }
 const layer=new T.Group()
 scene.add(layer)
 function batch(records,shape){
   const model=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),records.length)
   const paint=new T.Color()
   records.forEach(([matrix,color],i)=>{
     model.setMatrixAt(i,matrix);model.setColorAt(i,paint.set(color))
   })
   model.castShadow=model.receiveShadow=true
   layer.add(model)
 }
 function neighborhoods(list){
   const next=list.map(a=>[a.i,a.x,a.z,a.kind,a.age,+!!a.recovery,+!!a.visit].join(',')).join(';')
   if(next===key)return positions
   key=next;neighborhoods.tick=undefined
   for(const mesh of layer.children){mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}
   layer.clear()
   const {sites,result}=layout(g.pin,list)
   positions=result;plots=sites;updateCanopy()
   if(sites.length){
     const solid=[],leaves=[],people=[]
     for(const lot of sites)drawLot(g,lot,solid,leaves,people)
     if(solid.length)batch(solid,new T.BoxGeometry())
     if(leaves.length)batch(leaves,new T.IcosahedronGeometry(1,0))
     if(people.length)neighborhoods.tick=walkers(layer,people)
   }
   changed()
   return positions
 }
 return neighborhoods
}

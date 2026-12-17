import * as T from 'three'
import {centroid,clamp} from './model.js'

// Illustrative campaign incidents. Only the caller decides whether a street
// is blocked or a neighborhood has power. No edits to the shared basemap.
const wood=0x755039,steel=0x364950,cream=0xffeed4,safety=0xff711d,gold=0xffbc32
const halfTurn=Math.PI,up=new T.Vector3(0,1,0)

// Battery floodlights share one additive pass with their pavement pools.
// Depth testing keeps the glow behind buildings and off deep floodwater.
export function backupLights(group,p,heads){
 const positions=[],coords=[],indices=[]
 function grid(n,lens,point){
   const first=positions.length/3
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
     const u=2*i/n-1,v=2*j/n-1,q=point(u,v)
     positions.push(q.x,q.y,q.z)
     coords.push(u,v,lens)
     const k=first+j*(n+1)+i
     if(i&&j)indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
   }
 }
 for(const {u,head} of heads){
   grid(1,1,()=>head)
   grid(8,0,(x,z)=>p(u+x*11,2.3+z*7.5,.09))
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('beam',new T.Float32BufferAttribute(coords,3))
 geo.setIndex(indices)
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`
    attribute vec3 beam;
    varying vec3 local;
    void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      if(beam.z>.5){
        view.xy+=beam.xy*clamp(-view.z*.016,5.,13.);
        view.z+=.86;
      }
      local=beam;
      gl_Position=projectionMatrix*view;
    }`,
   fragmentShader:`
    varying vec3 local;
    void main(){
      float r=dot(local.xy,local.xy);
      vec3 light=vec3(.58,.31,.086)*pow(max(0.,1.-r),3.);
      if(local.z>.5)light=vec3(1.,.99,.84)*exp2(-102.*r)
        +vec3(1.,.66,.19)*(.78*exp2(-25.*r)+.31*exp2(-5.*r));
      gl_FragColor=vec4(light,1.);
    }`
 })
 material.forceSinglePass=true
 const mesh=new T.Mesh(geo,material)
 mesh.name='Backup lighting'
 group.add(mesh)
 return mesh
}

function scenery(group,g,hubFrame){
 const batch={box:[],branch:[],crown:[]}
 const body=new T.Object3D(),delta=new T.Vector3()
 function store(type,color){
   body.updateMatrix()
   batch[type].push([body.matrix.clone(),color])
 }
 function box(x,y,z,w,h,d,heading,color){
   body.position.set(x,y,z)
   body.rotation.set(0,-heading,0)
   body.scale.set(w,h,d)
   store('box',color)
 }
 function beam(a,b,width,color,square=false){
   delta.subVectors(b,a)
   const length=delta.length()
   if(!length)return
   body.position.lerpVectors(a,b,.5)
   body.scale.set(width,length,width)
   body.quaternion.setFromUnitVectors(up,delta.divideScalar(length))
   store(square?'box':'branch',color)
 }
 function crown(p,w,h,d,angle,color){
   body.position.copy(p);body.scale.set(w,h,d)
   body.rotation.set(0,-angle,0)
   store('crown',color)
 }
 // x along the road, z across it. Follow the local grade even on a ramp.
 function axes({x,z,angle=0}){
   const c=Math.cos(angle),s=Math.sin(angle)
   return (u,v,e)=>{
     const X=x+c*u-s*v,Z=z+s*u+c*v
     return new T.Vector3(X,g.height(X,Z)+e,Z)
   }
 }
 function fallen(tree){
   const p=axes(tree),angle=tree.angle
   // A broken live oak, its root plate tipped up and crown splayed across
   // the other lane. The link picks a deterministic side of the road.
   const sign=tree.link%2?1:-1,at=(x,z,y)=>p(x,z*sign,y)
   const root=at(1.3,-8.7,1.55),fork=at(-.34,1.6,1.25)
   crown(root,2.3,2.8,.97,angle,0x5b4232)
   for(let j=0;j<9;j++){
     const th=j*2.399
     beam(root,at(1.3+Math.cos(th)*3.7,-9.4,1.5+Math.sin(th)*2.3),.25,wood)
   }
   beam(root,fork,1.05,wood)
   beam(fork,at(.95,7.5,2.45),.65,wood)
   for(let j=0;j<7;j++){
     const k=j%2?1:-1
     const elbow=at(k*(2.8+j%3),1.8+j,1.6+j%3*.63)
     const upper=at(k*(4.1+j%3),4.5+j,1.98+j%3*.9)
     beam(j<2?at(.23,-2.1,1.36):fork,elbow,.44,wood)
     beam(elbow,upper,.29,wood)
     crown(upper,3.8,2.55,3.2,angle+j,[0x476b35,0x507538,0x33613e][j%3])
     crown(at(k*(3+j%3),5+j,3+j%3*.95),2.7,2.14,3.2,angle-j,0x769338)
   }
   // Two striped barricades bracket the obstruction in both directions.
   for(const k of [-1,1]){
     const u=8.7*k
     for(const v of [-2,2]){
       beam(p(u,v,.04),p(u,v,1.94),.17,steel,true)
       crown(p(u,v,2.1),.33,.32,.33,0,gold)
     }
     for(let j=-3;j<=3;j++){
       const a=p(u,j*.91,1.44)
       box(a.x,a.y,a.z,.22,1.03,.92,angle,j%2?safety:cream)
     }
   }
 }
 function power(point){
   const angle=point.angle??g.network.nearest(point.x,point.z,false)?.angle??0
   const p=axes({...point,angle})
   // A curbside transformer and its supporting crossarm. A microgrid
   // changes the local service marker, not power on the wider network.
   beam(p(0,5.2,-.35),p(0,5.2,11.3),.39,wood)
   for(const e of [8.9,10.8])beam(p(0,2.4,e),p(0,8,e),.26,steel,true)
   for(const v of [2.7,4,6.4,7.7])beam(p(0,v,10.95),p(0,v,11.64),.21,cream)
   beam(p(.86,5.2,6),p(.86,5.2,8.47),.79,0x91adb8)
   beam(p(.86,5.2,7.15),p(.86,5.2,7.69),.82,point.backup?0x8ee157:safety)
   if(point.backup){
     const block=(u,v,e,w,h,d,color)=>{
       const a=p(u,v,e)
       box(a.x,a.y,a.z,w,h,d,angle,color)
     }
     block(-4.3,5.75,.59,4.45,.38,2.1,steel)
     block(-4.3,5.75,1.48,3.95,1.56,1.87,0x20665d)
     block(-4.3,5.75,2.30,4.1,.19,2,cream)
     block(-4.3,4.78,1.54,3.88,.37,.07,0xbdf47a)
     for(const v of [4.68,6.82])beam(p(-4.3,v-.18,.47),p(-4.3,v+.18,.47),.5,0x192735)
     const heads=[-4.3,-10.2].map((u,i)=>{
       // One mast is attached to the trailer, one stands down the curb.
       if(i)block(u,5,.17,1.65,.36,1.41,steel)
       beam(p(u,5,i ? .1 : 2.3),p(u,5,5.62),.16,gold)
       block(u,5,5.62,2.2,1.26,.58,steel)
       block(u,4.66,5.62,2,1,.16,cream)
       return {u,head:p(u,4.66,5.62)}
     })
     backupLights(group,p,heads)
     const site=hubFrame?.(point.i)
     if(site){
       // The PV shelter is set back from the dispatch point, sometimes by
       // an entire block. Use its built grade rather than the road grade.
       const stand=(u,v,h)=>new T.Vector3(u,h+.54,v).applyMatrix4(site)
       backupLights(group,stand,[-11,10].map(u=>({u,head:stand(u,1.65,5.24)})))
     }
   }
   return p(0,5.2,11.64)
 }
 function scaffold(a,b,top,progress){
   const length=Math.hypot(b[0]-a[0],b[1]-a[1])
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
   const c=Math.cos(angle),s=Math.sin(angle)
   const midX=(a[0]+b[0])/2,midZ=(a[1]+b[1])/2
   const at=(u,v,h)=>new T.Vector3(midX+u*c-v*s,h,midZ+u*s+v*c)
   function block(u,v,h,w,d,e,color){
     const {x,z}=at(u,v,h)
     box(x,h,z,w,e,d,angle,color)
   }
   const bays=Math.max(2,Math.floor(Math.min(length,26)/3.65))
   const w=Math.min(length,26)/bays
   const bottom=g.height(midX,midZ)
   // Braced staging wraps the street-facing edge. As work is completed
   // the outer bays and their weather sheeting come down.
   const end=Math.max(1,Math.ceil(bays*(1-progress)))
   for(let j=0;j<=end;j++){
     const u=w*(j-bays/2),base=at(u,-1.6,0)
     beam(at(u,-1.6,g.height(base.x,base.z)-.2),at(u,-1.6,top+1.8),.19,gold,true)
     if(j===end)break
     const levels=Math.max(1,Math.ceil((top-bottom)/3.8))
     for(let f=0;f<levels;f++){
       const floor=bottom+f*(top-bottom)/levels,h=bottom+(f+1)*(top-bottom)/levels
       beam(at(u,-1.6,floor),at(u+w,-1.6,h),.14,gold,true)
       block(u+w/2,-.77,h,w,1.8,.24,safety)
       block(u+w/2,-1.6,h+1.06,w,.14,.14,cream)
     }
     block(u+w/2,-1.7,top-.94,w-.22,.14,1.65,0x2184cf)
     // A temporary blue awning with white tie downs over the eaves.
     block(u+w/2,-.52,top+1.58,w,3.35,.22,0x1676c5)
     block(u,-.52,top+1.74,.18,3.42,.13,cream)
   }
 }
 function finish(){
   for(const [name,list] of Object.entries(batch)){
     if(!list.length)continue
     const geo=name==='box'?new T.BoxGeometry():name==='branch'?new T.CylinderGeometry(.72,1,1,7):new T.IcosahedronGeometry(1,0)
     const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),list.length)
     const paint=new T.Color()
     list.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,paint.set(col))})
     mesh.receiveShadow=true
     group.add(mesh)
   }
 }
 return {fallen,power,scaffold,finish}
}

// Find a small set of nearby, ordinary facades per district. These serve
// as a visual metaphor for district work, not field observations.
function facades(point,buildings,eaves){
 const rows=[]
 for(let j=0;j<buildings.length;j++){
   const b=buildings[j],p=b.p,top=eaves[j]
   if(b.n||!Number.isFinite(top)||Math.hypot(p[0][0]-point.x,p[0][1]-point.z)>135)continue
   const [x,z]=centroid(p),distance=Math.hypot(x-point.x,z-point.z)
   if(distance>88)continue
   let signed=0,max=0,a,b2
   p.forEach(([u,v],k)=>{
     const [U,V]=p[(k+1)%p.length]
     signed+=u*V-v*U
     const len=Math.hypot(u-U,v-V)
     if(len>max){max=len;a=[u,v];b2=[U,V]}
   })
   if(max<8||Math.abs(signed)<120||Math.abs(signed)>1600)continue
   rows.push({distance,a:signed>0?a:b2,b:signed>0?b2:a,top})
 }
 return rows.sort((a,b)=>a.distance-b.distance).slice(0,3)
}

const styles={
 tree:['Tree down','#ff8a63'],out:['Grid out','#ffd160'],backup:['Stop on backup','#bdf47a'],
 work:['Repairs','#92d8ff'],open:['Ready','#73e8d1']
}
// Clear labels are independent of street width and camera altitude. They
// never enter reflections or participate in the static shadow pass.
function badge(mark,focus){
 const {kind,p,progress}=mark,[name,color]=styles[kind]
 const big=focus==null||focus===mark.i
 const w=big?(kind==='backup'?136:kind==='tree'?104:91):30,h=48
 const canvas=document.createElement('canvas')
 canvas.width=3*w;canvas.height=3*h
 const c=canvas.getContext('2d')
 c.scale(3,3)
 c.lineJoin=c.lineCap='round'
 const line=(a,ink,width)=>{
   c.strokeStyle=ink;c.lineWidth=width;c.beginPath()
   for(let j=0;j<a.length;j+=2)c.lineTo(a[j],a[j+1])
   c.stroke()
 }
 const dot=(x,y,r,paint)=>{c.beginPath();c.arc(x,y,r,0,2*halfTurn);c.fillStyle=paint;c.fill()}
 const dark='#0e202a'
 line([w/2,25,w/2,43],dark,3.6)
 line([w/2,25,w/2,43],color,1.5)
 dot(w/2,43,4,dark);dot(w/2,43,2.65,color)
 c.fillStyle=dark;c.strokeStyle=color;c.lineWidth=1.25
 c.beginPath();c.roundRect(1,1,w-2,27,13.5);c.fill();c.stroke()
 if(big){
   c.fillStyle='#f8ffff';c.font='800 12px Manrope, sans-serif'
   c.textBaseline='middle';c.fillText(name,31,14.6)
 }
 c.translate(big?16:15,14.5)
 if(kind==='work'){
   c.strokeStyle='#39586d';c.lineWidth=2.8
   c.beginPath();c.arc(0,0,7,0,2*halfTurn);c.stroke()
   c.strokeStyle=color;c.beginPath();c.arc(0,0,7,-halfTurn*.5,halfTurn*(2*progress-.5));c.stroke()
   dot(0,0,2,color)
 }else if(kind==='tree'){
   // The crossbar has the same contrasting stripes as the road barriers.
   line([-6,0,-6,6],color,2);line([6,0,6,6],color,2)
   c.fillStyle=color;c.fillRect(-9,-5,18,7)
   for(const k of [-5,1,7])line([k-2,1,k,-4],dark,2.2)
 }else if(kind==='open')line([-7,0,-2,5,7,-5],color,3)
 else{
   c.fillStyle=color;c.beginPath()
   c.moveTo(1,-9);c.lineTo(-6,1);c.lineTo(-1,1);c.lineTo(-2,9);c.lineTo(6,-2);c.lineTo(1,-2);c.fill()
   if(kind==='out'){
     line([-7,-7,7,7],dark,4.8)
     line([-7,-7,7,7],color,1.9)
   }
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,sizeAttenuation:false,depthTest:false,depthWrite:false,fog:false}))
 sprite.renderOrder=14;sprite.position.copy(p)
 return {sprite,w,h,big}
}

export function incidentLayer(scene,g,geo,eaves,hubFrame){
 const layer=new T.Group(),labels=new T.Group(),fronts=new Map(),anchor=new T.Vector3()
 scene.add(layer,labels)
 let key='',markers=[]
 // Ten work stages, plus finished. Keep the last bay in place until the
 // final day. The campaign can advance many days without changing meshes.
 const stage=a=>clamp(Math.ceil(10*a.remaining/Math.max(1,a.total)),0,10)
 function incidents({trees=[],outages=[],repairs=[],focus}={}){
   const has=trees.length+outages.length+repairs.length
   // Callers can supply a fresh array for every hour. Do no GPU work if
   // the affected links, pickup, construction stage and focus are unchanged.
   const id=has?JSON.stringify([focus,trees.map(t=>t.link),
      outages.map(a=>[a.x,a.z,a.i,!!a.backup]),repairs.map(a=>[a.x,a.z,a.i,stage(a)])]):''
   if(key===id)return
   key=id
   for(const m of layer.children){m.geometry.dispose();m.material.dispose();m.dispose?.()}
   for(const {sprite} of markers){sprite.material.map.dispose();sprite.material.dispose()}
   layer.clear();labels.clear();markers=[]
   if(!has)return
   const draw=scenery(layer,g,hubFrame),marks=[]
   for(const t of trees){
     draw.fallen(t)
     marks.push({kind:'tree',i:t.i,p:new T.Vector3(t.x,g.height(t.x,t.z)+2.1,t.z)})
   }
   for(const a of outages)marks.push({kind:a.backup?'backup':'out',i:a.i,p:draw.power(a)})
   for(const a of repairs){
     const progress=1-stage(a)/10
     if(a.remaining>0){
       const k=a.x+','+a.z
       if(!fronts.has(k))fronts.set(k,facades(a,geo.buildings,eaves))
       const rows=fronts.get(k)
       for(let i=0;i<rows.length;i++){
         const done=clamp(progress*rows.length-i,0,1)
         if(done<1)draw.scaffold(rows[i].a,rows[i].b,rows[i].top,done)
       }
     }
     marks.push({kind:a.remaining?'work':'open',i:a.i,p:new T.Vector3(a.x,g.height(a.x,a.z)+7,a.z),progress})
   }
   draw.finish()
   markers=marks.map(m=>badge(m,focus)).sort((a,b)=>Number(b.big)-Number(a.big))
   for(const m of markers)labels.add(m.sprite)
 }
 // The sprite shader uses a fixed perspective height. Reserve label space
 // in screen coordinates and stack collocated pickup and tree markers.
 incidents.tick=(cam,width,height)=>{
   if(!markers.length)return
   const units=2*Math.tan(cam.fov*halfTurn/360)/height
   for(let i=0;i<markers.length;i++){
     const m=markers[i],{sprite,w,h}=m
     anchor.copy(sprite.position).project(cam)
     sprite.visible=anchor.z>0&&anchor.z<1&&Math.abs(anchor.x)<1&&Math.abs(anchor.y)<1
     if(!sprite.visible)continue
     const x=(1+anchor.x)*width*.5,y=(1-anchor.y)*height*.5
     let top=y-h
     for(let j=0;j<i;j++){
       const other=markers[j]
       if(!other.sprite.visible||Math.abs(other.x-x)>(w+other.w)/2+3)continue
       if(Math.abs(other.top-top)<31){top=other.top-32;j=-1}
     }
     if(top<0||y-top>h+96){sprite.visible=false;continue}
     m.x=x;m.top=top
     sprite.center.set(.5,1-(y-top)/h)
     sprite.scale.set(w*units,h*units,1)
   }
 }
 incidents.labels=labels
 return incidents
}

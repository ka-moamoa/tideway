import * as T from 'three'
import earcut from 'earcut'
import {layerColor} from './community.js'
import {carLights} from './carLights.js'
import {boxes} from './geometry.js'
export function districtMap(scene,grid){
 const group=new T.Group();scene.add(group)
 return (key,features)=>{
  for(const m of group.children){m.geometry.dispose();m.material.dispose()}
  group.clear()
  if(!features)return
  const pos=[],colors=[],edges=[]
  for(let part of features){
   let p=part.p,color=new T.Color(layerColor(key,part))
   const at=([x,z])=>[x,15,z]
   for(let i of earcut(p.flat())){pos.push(...at(p[i]));colors.push(color.r,color.g,color.b)}
   p.forEach((v,i)=>edges.push(...at(v),...at(p[(i+1)%p.length])))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const fill=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,depthTest:false,depthWrite:false,transparent:true,opacity:.52,fog:false}))
  const top=new T.BufferGeometry()
  top.setAttribute('position',new T.Float32BufferAttribute(edges,3))
  const stroke=new T.LineSegments(top,new T.LineBasicMaterial({depthTest:false,depthWrite:false,transparent:true,opacity:.92,fog:false}))
  fill.renderOrder=10;stroke.renderOrder=11;group.add(fill,stroke)
 }
}
// Two draw calls for the whole drill. Road ribbons are rebuilt from distance
// along the actual trip, so reversing the clock never leaves a stale trail.
export function fleet(scene,g){
 const group=new T.Group();scene.add(group)
 const pool=[],car=new T.Object3D(),part=new T.Object3D(),paint=new T.Color()
 const ink=new T.Color(0x072636),blue=new T.Color(0x43e4ff),gold=new T.Color(0xffcf43)
 let fleetMesh,marks,pos,col,n,glow
 function vertex(x,y,z,c,a){
   pos.setXYZ(n,x,y,z);col.setXYZW(n++,c.r,c.g,c.b,a)
 }
 function trail({path,meters,bus},k,dist,scale,tone){
   // Stop just behind the vehicle. Walk the polyline in reverse, clipping
   // both ends and sharing a bounded miter across consecutive road links.
   const head=dist-(bus?7:3)*scale,span=(bus?30:23)*scale,tail=Math.max(0,head-span)
   if(head<=0)return
   let front=head,px,pz,py,pw,pa,nx,nz
   while(k>1&&meters[k-1]>=head)k--
   for(;k>0&&front>tail;k--){
     const [x,z]=path[k-1],len=meters[k]-meters[k-1]
     if(!len)continue
     const ux=(path[k][0]-x)/len,uz=(path[k][1]-z)/len
     const back=Math.max(tail,meters[k-1]),bx=x+ux*(back-meters[k-1]),bz=z+uz*(back-meters[k-1])
     const by=g.height(bx,bz)+1.4
     const width=(bus?1.55:1.2)*scale
     if(px===undefined){
       px=x+ux*(front-meters[k-1]);pz=z+uz*(front-meters[k-1]);py=g.height(px,pz)+1.4
       nx=-uz;nz=ux;pw=width;pa=1
     }
     let mx=-uz,mz=ux
     if(k>1&&back>tail){
       const l=meters[k-1]-meters[k-2]
       if(l>0){
         const dx=(x-path[k-2][0])/l,dz=(z-path[k-2][1])/l
         const denom=Math.max(.6,1+dx*ux+dz*uz)
         mx-=dz;mz+=dx;mx/=denom;mz/=denom
       }
     }
     const alpha=(back-tail)/(head-tail),bw=width*alpha
     for(const edge of [true,false]){
       const w=edge?1.4:1,c=edge?ink:tone
       const a=side=>vertex(px+side*nx*pw*w,py,pz+side*nz*pw*w,c,pa*.91)
       const b=side=>vertex(bx+side*mx*bw*w,by,bz+side*mz*bw*w,c,alpha*.91)
       a(-1);a(1);b(1);b(1);b(-1);a(-1)
     }
     px=bx;py=by;pz=bz;pw=bw;pa=alpha;nx=mx;nz=mz;front=back
   }
 }
 return {set(trips){
   for(const m of group.children){m.geometry.dispose();m.material.dispose();m.dispose?.()}
   group.clear();pool.length=0;glow=null
   let capacity=0
   for(const {bus,path,start,end} of trips){
     if(path.length<2)continue
     const meters=[0]
     for(let j=1;j<path.length;j++)meters.push(meters[j-1]+Math.hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
     pool.push({bus,path,meters,start,end})
     capacity+=12*path.length
   }
   if(!pool.length)return
   fleetMesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({fog:false}),8*pool.length)
   fleetMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   const geo=new T.BufferGeometry()
   pos=new T.BufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage)
   col=new T.BufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage)
   geo.setAttribute('position',pos);geo.setAttribute('color',col)
   marks=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthTest:false,depthWrite:false,fog:false}))
   marks.renderOrder=12
   marks.frustumCulled=fleetMesh.frustumCulled=false
   marks.visible=fleetMesh.visible=false
   group.add(fleetMesh,marks)
 },draw(t,d,lights=0){
   if(!pool.length)return
   // The larger drill cars and shuttles keep their normal route arrows.
   // Share the ambient car lighting pass without changing a single trip.
   const amount=lights*Math.min(1,Math.max(0,(1050-d)/320))
   if(amount&&!glow){
     glow=carLights(Math.min(96,pool.length),(x,z)=>g.height(x,z))
     group.add(glow.mesh)
   }
   if(glow)glow.mesh.visible=amount>0
   let lit=0
   const scale=Math.min(3.6,Math.max(1.3,d/410))
   n=0
   let count=0
   for(const trip of pool){
     const {bus,path,meters,start,end}=trip
     if(!(t>=start&&t<end))continue
     const dist=(t-start)/(end-start)*meters.at(-1)
     let k=1
     while(k<path.length-1&&meters[k]<dist)k++
     const a=path[k-1],b=path[k],p=(dist-meters[k-1])/Math.max(.01,meters[k]-meters[k-1])
     const x=a[0]+(b[0]-a[0])*p,z=a[1]+(b[1]-a[1])*p,y=g.height(x,z)+.6
     const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),tone=bus?gold:blue,l=bus?14:6,w=bus?4.2:3
     car.position.set(x,y,z);car.rotation.y=-angle;car.scale.setScalar(scale);car.updateMatrix()
     if(amount&&lit<96)glow.car(lit++,car.matrix,Math.cos(angle),Math.sin(angle),amount,l/2+.18,w*.32,1.6,scale)
     function block(dx,h,length,height,width,c){
       part.position.set(dx,h,0);part.scale.set(length,height,width);part.updateMatrix()
       fleetMesh.setMatrixAt(count,part.matrix.premultiply(car.matrix))
       fleetMesh.setColorAt(count++,paint.set(c))
     }
     block(0,.6,l+.28,.84,w+.4,ink)
     block(0,1.4,l,1.75,w,tone)
     block(bus?0:-.35,2.85,bus?l-.9:3.8,1.5,w-.24,ink)
     block(bus?-.35:-.5,3.65,bus?l-2.5:2.65,.35,w-.13,tone)
     block(l/2,1.64,.15,.47,w*.9,0xffffe2)
     block(-l/2,1.5,.2,.5,w*.83,0xe13c21)
     if(bus)for(const dx of [-3.2,2.2])block(dx,3.9,1.45,.32,w*.55,0xfff8d9)
     trail(trip,k,dist,scale,tone)
     // A dark-edged heading mark stays readable over trees and rooftops.
     const ux=Math.cos(angle)*scale,uz=Math.sin(angle)*scale
     for(const edge of [true,false]){
       const r=edge?1:.64,c=edge?ink:tone
       const point=(u,v)=>vertex(x+ux*(l/2+3+u*r)-uz*v*r,y+3*scale,z+uz*(l/2+3+u*r)+ux*v*r,c,1)
       point(-2.5,-3.3);point(2.8,0);point(-.8,0)
       point(-.8,0);point(2.8,0);point(-2.5,3.3)
     }
   }
   if(amount)glow.finish(lit)
   marks.visible=fleetMesh.visible=!!count
   if(!count)return
   fleetMesh.count=count
   fleetMesh.instanceMatrix.needsUpdate=fleetMesh.instanceColor.needsUpdate=true
   marks.geometry.setDrawRange(0,n)
   for(const a of [pos,col]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
 }}
}
export function props(list,g){
 const batch=[]
 for(let {x,z,type} of list){
  const y=g.height(x,z)
  const add=(dx,dz,h,w,v,d,c)=>batch.push([x+dx,y+h,z+dz,w,v,d,-.26,c])
  if(type==='plaza'||type==='vault'){
   for(let k=0;k<4;k++)add(0,0,.55+k*.44,24-k*3,.54,20-k*3,k===3?0x1cb8d3:0xe9dbc0)
   if(type==='vault')for(let k=-2;k<=2;k++)add(3*k,0,2.59,.9,.5,12,0x273a67)
  }
  if(type==='backup'||type==='barrel'){
   for(let i=0;i<4;i++){add(i*3-4.5,0,2,2.7,4,4,type==='backup'?0x264876:0x24959f);add(i*3-4.5,0,4.2,2.65,.5,4,0x9af7b7)}
  }
  if(type==='swarm'){
    for(let i=-1;i<=1;i++){
      add(i*15,i*-4,22,6,2,3,0xff9f39)
      for(let j of [-1,1])add(i*15+j*4,i*-4,23,4,.55,4,0x183348)
    }
  }
  if(type==='float'){
    add(0,0,2,16,3,14,0x11a2af);add(0,0,7,11,8,10,0xffe1ac);add(0,0,11.5,13,1.5,12,0x237185)
    for(let j of [-1,1])add(7*j,0,7,1,14,1,0xb7a987)
  }
 }
 if(batch.length){let m=boxes(batch);m.castShadow=false;return m}
}

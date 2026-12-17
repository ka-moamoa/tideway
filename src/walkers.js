import * as T from 'three'
import {roadWidth} from './streets.js'

// Ambient pedestrians use the scene clock, never the evacuation solver.
const capacity=84, horizon=490
const fade=t=>Math.max(0,Math.min(1,t))
function random(n){
 let x=Math.imul(n^0xf204b1d7,0x45d9f3b)
 x=Math.imul(x^(x>>>16),0x45d9f3b)
 return ((x^(x>>>16))>>>0)/4294967296
}

// Each figure is a single instance. Pivot the knees, hips and shoulders
// in the vertex shader so even a busy park takes a single draw call.
function figures(){
 const points=[],tones=[],parts=[]
 const box=new T.BoxGeometry().toNonIndexed().attributes.position
 const round=new T.IcosahedronGeometry(1,0).attributes.position
 const tint=new T.Color()
 // material index, limb direction, pivot height and knee flag
 function part(shape,x,y,z,l,h,w,color,kind=0,swing=0,pivot=0,knee=0,opacity=1){
   tint.set(color)
   for(let i=0;i<shape.count;i++){
     const factor=shape===box?1:.55
     points.push(x+shape.getX(i)*l*factor,y+shape.getY(i)*h*factor,z+shape.getZ(i)*w*factor)
     tones.push(tint.r,tint.g,tint.b,opacity)
     parts.push(kind,swing,pivot,knee)
   }
 }
 const pale=0xffffff
 part(round,-.13,.012,0,1.42,.012,.90,0x111a1c,0,0,0,0,.43)
 part(box,0,1.135,0,.36,.64,.53,pale,1)
 part(round,0,1.43,0,.43,.27,.65,pale,1)
 part(box,0,1.55,0,.2,.16,.22,pale,2)
 part(round,.02,1.76,0,.435,.47,.43,pale,2)
 part(round,-.028,1.876,0,.46,.315,.48,0x382b27)
 part(round,-.015,1.95,0,.52,.26,.52,0xfce4af,3)
 part(box,.137,1.935,0,.38,.043,.45,0xffe3aa,3)
 part(box,-.218,1.24,0,.21,.49,.405,0x274155,4)
 part(box,-.322,1.16,0,.058,.22,.29,0xc78c52,4)
 for(const s of [-1,1]){
   const leg=s*.126,arm=s*.32
   part(box,0,.695,leg,.219,.46,.198,0x303952,0,s,.90)
   part(box,0,.304,leg,.193,.394,.176,0x374660,0,s,.90,1)
   part(box,.048,.105,leg,.321,.155,.202,0xece7da,0,s,.90,1)
   part(box,0,1.295,arm,.194,.334,.157,pale,1,-s,1.45)
   part(box,.055,1.03,arm,.148,.348,.147,pale,2,-s,1.45)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(tones,4))
 geo.setAttribute('limb',new T.Float32BufferAttribute(parts,4))
 for(const name of ['shirt','skin','gait']){
   geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage))
 }
 geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,transparent:true})
 mat.onBeforeCompile=shader=>{
   shader.vertexShader=`attribute vec4 limb,shirt,skin,gait;
     vec2 flex(vec2 p,float y,float a){
       p.y-=y;
       float c=cos(a),s=sin(a);
       return vec2(c*p.x-s*p.y,s*p.x+c*p.y+y);
     }
   `+shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
     if(limb.x==1.)vColor.rgb*=shirt.rgb;
     if(limb.x==2.)vColor.rgb*=skin.rgb;
     vColor.a*=shirt.a;
   `).replace('#include <begin_vertex>',`#include <begin_vertex>
     if(limb.x==3.&&skin.a<.5||limb.x==4.&&gait.w<.5)transformed=vec3(0.,1.,0.);
     if(limb.w>0.)transformed.xy=flex(transformed.xy,.48,-.37*max(0.,limb.y*gait.y));
     if(limb.y!=0.)transformed.xy=flex(transformed.xy,limb.z,limb.y*gait.x*(limb.z>1. ? .31 : .46));
     if(position.y>.03)transformed.y+=gait.z;
   `)
 }
 const people=new T.InstancedMesh(geo,mat,capacity)
 people.instanceMatrix.setUsage(T.DynamicDrawUsage)
 people.receiveShadow=true;people.frustumCulled=false
 people.count=0
 return people
}

// Share a bounded miter at bends, rather than shifting abruptly to the
// next segment's normal. Measure travel along the actual offset line.
function sidewalk(p,side){
 const result=[]
 let ax=0,az=0
 for(let j=1;j<p.length;j++){
   const [x,z]=p[j-1],[u,v]=p[j]
   const span=Math.hypot(u-x,v-z)
   if(span<.01)continue
   const dx=(u-x)/span,dz=(v-z)/span
   const offset=side/Math.max(1,1+ax*dx+az*dz)
   result.push([x-offset*(az+dz),z+offset*(ax+dx)])
   ax=dx;az=dz
 }
 if(result.length)result.push([p.at(-1)[0]-side*az,p.at(-1)[1]+side*ax])
 return result
}

function route(points,width,id,side,ordinal){
 const p=side?sidewalk(points,side):points
 const segments=[]
 let length=0,x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
 for(let j=1;j<p.length;j++){
   const [x,z]=p[j-1],[u,v]=p[j]
   const span=Math.hypot(u-x,v-z)
   if(span<.01)continue
   const dx=(u-x)/span,dz=(v-z)/span
   segments.push({x,z,dx,dz,start:length,end:length+span})
   x0=Math.min(x0,x,u);x1=Math.max(x1,x,u)
   z0=Math.min(z0,z,v);z1=Math.max(z1,z,v)
   length+=span
 }
 const park=id<0
 const pad=park?1:7.7
 if(length<2*pad+(park?7:13))return
 const seed=ordinal*419+31
 const distance=length-2*pad
 const spacing=distance/Math.ceil(distance/(park?54:99))
 const sign=side===0?(random(seed)>.5?1:-1):Math.sign(side)
 return {segments,x0,x1,z0,z1,width,id,seed,pad,spacing,distance,
   speed:(1.04+.44*random(seed+1))*sign,phase:spacing*random(seed+2)}
}

function makeRoutes(g,geo,walks){
 const paths=[]
 function add(p,width,id=-1,side=0){
   const path=route(p,width,id,side,paths.length)
   if(path)paths.push(path)
 }
 for(const walk of walks)add(walk.p,walk.width||2.8)
 for(const way of geo.paths||[])if(way.k==='pedestrian'&&!way.b)add(way.p,2.8)
 g.network.links.forEach((road,id)=>{
   if(road.b||!['primary','secondary','tertiary','residential','unclassified'].includes(road.k))return
   // Pin Point has modeled shoulders rather than sidewalks. Limit walking
   // to local streets there and keep companions in single file.
   if(g.pin&&road.k!=='residential')return
   const side=roadWidth(road)*.5+(g.pin ? .76 : 1.02)
   // The left edge of a divided one-way avenue is usually its median.
   if(road.o&&roadWidth(road)>9){add(road.p,1.82,id,side);return}
   const both=!g.pin&&random(id+100)<.43
   add(road.p,g.pin?1.2:1.82,id,random(id)>.5&&!both?-side:side)
   if(both)add(road.p,1.82,id,-side)
 })
 return paths
}

// Index building footprints and street widths so curves and crossing
// driveways cannot send the groups into walls or across moving traffic.
function obstacles(g,geo){
 const cells=new Array(g.N)
 function insert(item,x0,z0,x1,z1){
   const a=g.cell(x0,z0),b=g.cell(x1,z1)
   for(let z=Math.floor(a/g.w);z<=Math.floor(b/g.w);z++)
     for(let x=a%g.w;x<=b%g.w;x++){
       const i=z*g.w+x
       if(!cells[i])cells[i]=[]
       cells[i].push(item)
     }
 }
 for(const {p} of geo.buildings||[]){
   let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
   for(const [x,z] of p){
     minX=Math.min(minX,x);maxX=Math.max(maxX,x)
     minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z)
   }
   insert({p},minX-.32,minZ-.32,maxX+.32,maxZ+.32)
 }
 g.network.links.forEach((road,id)=>{
   if(road.b)return
   const r=roadWidth(road)*.5+.35
   for(let j=1;j<road.p.length;j++){
     const [x,z]=road.p[j-1],[u,v]=road.p[j]
     const dx=u-x,dz=v-z,len=dx*dx+dz*dz
     if(!len)continue
     insert({x,z,dx,dz,len,r,id},Math.min(x,u)-r-2,Math.min(z,v)-r-2,Math.max(x,u)+r+2,Math.max(z,v)+r+2)
   }
 })
 return function clear(x,z,blocked){
   const at=g.cell(x,z)
   if(g.wet[at])return false
   const near=cells[at]
   if(!near)return true
   for(const item of near){
     const p=item.p
     if(!p){
       const rx=x-item.x,rz=z-item.z
       const q=fade((rx*item.dx+rz*item.dz)/item.len)
       if((rx-q*item.dx)**2+(rz-q*item.dz)**2<(item.r+(blocked[item.id]?2:0))**2)return false
       continue
     }
     let inside=false
     for(let i=0,j=p.length-1;i<p.length;j=i++){
       const a=p[j],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],rx=x-a[0],rz=z-a[1]
       if((a[1]>z)!==(b[1]>z)&&rx<dx*rz/dz)inside=!inside
       const t=fade((dx*rx+dz*rz)/Math.max(.0001,dx*dx+dz*dz))
       if((rx-t*dx)**2+(rz-t*dz)**2<.10)return false
     }
     if(inside)return false
   }
   return true
 }
}

export function createWalkers(scene,g,geo,parkWalks=[]){
 const group=new T.Group()
 group.name='People walking';group.visible=false;scene.add(group)
 const blocked=new Uint8Array(g.network.links.length)
 const colors=values=>values.map(v=>new T.Color(v))
 const shirts=colors([0xf5d47e,0xe55941,0x67c8bf,0xfff7da,0x4678a3,0xd25d75,0x77ad5c,0xff9552,0xa587d3])
 const complexions=colors([0x693d2e,0x9e5843,0x573328,0xd08d65,0x885036,0xf3bc8e])
 const transform=new T.Object3D(),queue=[],ranges=new Float32Array(capacity)
 let frame,next,people,paths,clear
 function prepare(current,following){
   frame=current;next=following||frame
   for(let i=0;i<blocked.length;i++)blocked[i]=frame.blocked?.[i]||next.blocked?.[i]||0
 }
 function draw(time,[x,z,d,yaw,pitch],detail,enabled,activity=1){
   group.visible=false
   if(!enabled||!frame||d>=horizon||activity<=0)return 0
   if(!people){
     people=figures();group.add(people)
     clear=obstacles(g,geo)
     paths=makeRoutes(g,geo,parkWalks)
   }
   const shift=.35*d*fade((48-pitch)/30)
   x+=shift*Math.sin(yaw*Math.PI/180)
   z+=shift*Math.cos(yaw*Math.PI/180)
   const radius=Math.min(detail?340:230,d*1.12+24)
   const max=detail?capacity:36
   const alpha=fade((horizon-d)/145)
   const {shirt,skin,gait}=people.geometry.attributes
   // A group's route, companions and gait stay fixed when the clock changes.
   // Fade whole groups at staggered thresholds. Above baseline, draw extra
   // groups halfway between regular arrivals without moving regular walkers.
   const busy=activity>1,share=busy?Math.min(activity-1,.25):activity
   const feather=Math.min(.055,share,1-share)
   let n=0,count=0
   // Sort candidate groups, not people, so a pair stays together as the
   // camera moves. Only the near field needs obstacle and flood checks.
   for(const path of paths){
     const {x0,x1,z0,z1,segments,pad,id,distance,phase,speed}=path
     if(blocked[id]||x0>x+radius||x1<x-radius||z0>z+radius||z1<z-radius)continue
     const t=phase+speed*time,spacing=busy?path.spacing*.5:path.spacing
     let seq=Math.floor(t/spacing),k=0
     for(let at=t-seq*spacing;at<distance;at+=spacing,seq--){
       const extra=busy&&seq%2!==0
       const seed=path.seed+(busy?Math.floor(seq*.5):seq)*19+(extra?104729:0)
       const presence=(extra||activity<1)?fade(.5+(share-random(seed+3))/(2*feather)):1
       if(!presence)continue
       while(k<segments.length-1&&segments[k].end<at+pad)k++
       const s=segments[k],u=at+pad-s.start
       const cx=s.x+u*s.dx,cz=s.z+u*s.dz
       const range=Math.hypot(cx-x,cz-z)
       if(range>radius)continue
       const q=queue[n]??={}
       q.path=path;q.x=cx;q.z=cz;q.range=range;q.seed=seed
       // Ease shoulders around bends, including curved park paths.
       const v=s.end-at-pad,near=u<v?segments[k-1]:segments[k+1]
       const turn=near ? .5*fade(1-Math.min(u,v)/1.7) : 0
       q.yaw=Math.atan2(s.dz,s.dx)+(turn?turn*Math.atan2(s.dx*near.dz-s.dz*near.dx,s.dx*near.dx+s.dz*near.dz):0)
       q.fade=presence*fade(Math.min(at,distance-at)/3.4)
       n++
     }
   }
   queue.length=n
   queue.sort((a,b)=>a.range-b.range)
   for(const q of queue){
     const {path,seed}=q
     const size=random(seed+4),friends=size<.21?1:size<.72?2:3
     if(count+friends>max){
       // In a busy square the capacity limit can lie inside the viewport.
       // Let the outermost groups fade before they drop out on a pan.
       for(let i=count-1;i>=0&&ranges[i]>q.range-18;i--)
         shirt.setW(i,shirt.getW(i)*fade((q.range-ranges[i])/18))
       break
     }
     const sign=Math.sign(path.speed),dx=sign*Math.cos(q.yaw),dz=sign*Math.sin(q.yaw)
     const opacity=alpha*q.fade*fade((radius-q.range)/38)
     if(opacity<.07)continue
     for(let j=0;j<friends;j++){
       const id=seed+17*j,paired=friends>1&&path.width>1.6
       const across=paired?(j===2?0:(j===0?-.415:.415)):0
       const back=paired?(j===2?1.32:j===0?0:.36):1.18*j
       const px=q.x-dz*across-dx*back,pz=q.z+dx*across-dz*back
       if(!clear(px,pz,blocked))continue
       // Match the triangular terrain exactly. Water can cover a shoulder
       // well before the entire street reaches its closure threshold.
       const u=Math.min(g.w-1.001,Math.max(0,(px-g.x0)/g.S))
       const v=Math.min(g.h-1.001,Math.max(0,(pz-g.z0)/g.S))
       const a=u%1,b=v%1,i=Math.floor(v)*g.w+Math.floor(u)
       const sample=values=>a+b<1 ? values[i]*(1-a-b)+values[i+1]*a+values[i+g.w]*b
         : values[i+g.w+1]*(a+b-1)+values[i+1]*(1-b)+values[i+g.w]*(1-a)
       if(sample(frame.depth)>.023||sample(next.depth)>.023)continue
       let overlap=false
       const m=people.instanceMatrix.array
       for(let k=0;k<count;k++)if((m[k*16+12]-px)**2+(m[k*16+14]-pz)**2<.58){overlap=true;break}
       if(overlap)continue
       const scale=.93+.15*random(id+5)
       transform.position.set(px,sample(g.ground)+.048,pz)
       transform.rotation.y=-Math.atan2(dz,dx)
       transform.scale.setScalar(scale)
       transform.updateMatrix();people.setMatrixAt(count,transform.matrix)
       const cloth=shirts[Math.floor(random(id+6)*shirts.length)]
       const tone=complexions[Math.floor(random(id+7)*complexions.length)]
       ranges[count]=q.range
       shirt.setXYZW(count,cloth.r,cloth.g,cloth.b,opacity)
       skin.setXYZW(count,tone.r,tone.g,tone.b,random(id+8)<.3?1:0)
       const step=time*Math.abs(path.speed)*4.14/scale+random(id+9)*6.28
       gait.setXYZW(count,Math.sin(step),Math.cos(step),.032*(1+Math.cos(2*step)),random(id+10)<.32?1:0)
       count++
     }
   }
   people.count=count;group.visible=count>0
   if(count)shirt.needsUpdate=skin.needsUpdate=gait.needsUpdate=people.instanceMatrix.needsUpdate=true
   return count
 }
 return {prepare,draw,get count(){return group.visible?people.count:0}}
}

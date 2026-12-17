import * as T from 'three'
import {carLights} from './carLights.js'
import {trafficProfile} from './trafficVolume.js'
import {roadWidth} from './streets.js'

// Street life only. These cars cannot create trips, change access or affect
// evacuation results. Their positions are a pure function of the scene clock.
const capacity=96, cycle=21, horizon=800
const fade=k=>Math.max(0,Math.min(1,k))
const hash=i=>((Math.imul(i^(i>>>13),0x9e3779b1)>>>0)/4294967296)
function routes(links){
 const arcs=[],out=new Map()
 function add(link,id,reverse,passing=false){
   const p=reverse?link.p.slice().reverse():link.p
   const from=reverse?link.to:link.from,to=reverse?link.from:link.to
   const angle=j=>Math.atan2(p[j+1][1]-p[j][1],p[j+1][0]-p[j][0])
   const arc={id,from,to,p,passing,name:link.n,width:roadWidth(link),start:angle(0),end:angle(p.length-2)}
   arcs.push(arc)
   if(!out.has(from))out.set(from,[])
   out.get(from).push(arc)
 }
 links.forEach((link,id)=>{
   if(link.b||link.k==='service')return
   add(link,id,false)
   if(!link.o)add(link,id,true)
   else if(roadWidth(link)>9)add(link,id,false,true)
 })
 // Pair the straightest compatible approaches before tracing the chains.
 // The inside lanes of divided avenues get their own faster stream. Only
 // join those lanes to other mapped, wide, one-way approaches.
 for(const a of arcs){
   let best=0
   for(const b of out.get(a.to)||[]){
     if(a.id===b.id||a.passing!==b.passing)continue
     const dot=Math.cos(a.end-b.start)
     if(dot<.48)continue
     const score=dot+(a.name===b.name ? .4 : 0)+(a.width===b.width ? .15 : 0)
     if(score>best&&score>(b.score||0)){
       if(a.next)a.next.prev=null
       if(b.prev)b.prev.next=null
       a.next=b;b.prev=a;b.score=best=score
     }
   }
 }
 const lanes=[]
 function trace(first){
   if(first.used)return
   const segments=[],crossings=[]
   let distance=0,minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
   for(let a=first;a&&!a.used;a=a.next){
     a.used=true
     crossings.push({node:a.from,angle:a.start,distance})
     for(let i=1;i<a.p.length;i++){
       const [x,z]=a.p[i-1],[endX,endZ]=a.p[i]
       const length=Math.hypot(endX-x,endZ-z)
       if(length<.01)continue
       minX=Math.min(minX,x,endX);minZ=Math.min(minZ,z,endZ)
       maxX=Math.max(maxX,x,endX);maxZ=Math.max(maxZ,z,endZ)
       const dx=(endX-x)/length,dz=(endZ-z)/length,offset=a.width*(a.passing?-.25:.25)
       const last=segments.at(-1)
       const s={id:a.id,x:x-dz*offset,z:z+dx*offset,dx,dz,offset,
         ex:endX-dz*offset,ez:endZ+dx*offset,start:distance,end:distance+length}
       // Share a right-hand lane joint through bends and width changes.
       if(last){
         const m=(last.offset+offset)/2/Math.max(1.35,1+last.dx*dx+last.dz*dz)
         last.ex=s.x=x-(last.dz+dz)*m
         last.ez=s.z=z+(last.dx+dx)*m
       }
       segments.push(s)
       distance+=length
     }
   }
   if(distance<40)return
   const major=first.width>9
   const speed=first.passing?12:major?10.4:7.3
   lanes.push({segments,crossings,minX,maxX,minZ,maxZ,distance,speed,spacing:speed*cycle/(major&&!first.passing?2:1),seed:lanes.length+1})
 }
 for(const a of arcs)if(!a.prev)trace(a)
 for(const a of arcs)trace(a) // closed loops
 // Give crossing streets different arrival times. This is choreography,
 // independent of the drill. Do the scheduling once, never in the frame loop.
 const schedule=new Map()
 lanes.sort((a,b)=>b.speed-a.speed||b.distance-a.distance)
 for(const lane of lanes){
   const {crossings,speed,spacing,seed}=lane
   const period=spacing/speed
   let min=Infinity
   for(let i=0;i<16;i++){
     const phase=(hash(seed)+i/16)%1*period
     let penalty=0
     for(const {node,angle,distance} of crossings){
       const others=schedule.get(node)
       if(!others)continue
       const t=distance/speed-phase
       for(const other of others){
         if(Math.abs(Math.sin(other.angle-angle))<.4)continue
         const dt=Math.abs(t-other.t)%Math.min(other.period,period)
         penalty+=Math.max(0,1.35-Math.min(dt,Math.min(other.period,period)-dt))
       }
     }
     if(penalty<min){min=penalty;lane.phase=phase}
     if(!min)break
   }
   for(const {node,angle,distance} of crossings){
     if(!schedule.has(node))schedule.set(node,[])
     schedule.get(node).push({angle,t:distance/speed-lane.phase,period})
   }
   delete lane.crossings
 }
 return lanes
}

// A single instanced draw, including contact shadows, windows and lamps.
// Paint is varied per instance, keeping the glass and lights independent.
function cars(brightness){
 const pos=[],col=[],paint=[],tint=new T.Color()
 const shape=new T.BoxGeometry().toNonIndexed().attributes.position
 function box(x,y,z,l,h,w,color,body=0,taper=1,lean=0,opacity=1){
   tint.set(color)
   for(let i=0;i<shape.count;i++){
     const top=shape.getY(i)>0
     pos.push(x+shape.getX(i)*l*(top?taper:1)+(top?lean:0),y+shape.getY(i)*h,z+shape.getZ(i)*w*(top ? .5+.5*taper : 1))
     col.push(tint.r,tint.g,tint.b,opacity)
     paint.push(body)
   }
 }
 const dark=0x182633
 box(0,.38,0,4.4,.32,1.83,dark)
 box(0,.75,0,4.64,.74,1.98,0xffffff,1,.97)
 box(-.24,1.39,0,3.36,.62,1.84,0x28475a,0,.62,-.15)
 box(-.39,1.74,0,2.17,.16,1.58,0xffffff,1,.96)
 for(const s of [-1,1]){
   for(const x of [-1.45,1.45])box(x,.34,s*.94,.69,.64,.19,0x17222b)
   box(2.28,.89,s*.65,.23,.31,.54,0xfff9cb,2)
   box(-2.28,.87,s*.68,.23,.36,.55,0xff482d,3)
 }
 box(0,.014,0,5.06,.02,2.33,0x0b141d,0,1,0,.48)
 box(0,0,0,5.64,.01,2.94,0x0b141d,0,1,0,.17)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,4))
 geo.setAttribute('paint',new T.Float32BufferAttribute(paint,1))
 geo.setAttribute('finish',new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage))
 geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,transparent:true})
 mat.onBeforeCompile=shader=>{
   shader.uniforms.lampLevel=brightness
   shader.vertexShader='attribute float paint; attribute vec4 finish; varying vec3 lamp;\n'+shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
     lamp = paint==2. ? vec3(2.,1.52,.82) : paint==3. ? vec3(1.6,.032,.008) : vec3(0.);
     if(paint==1.)vColor.rgb *= finish.rgb;
     vColor.a *= finish.a;`)
   shader.fragmentShader='uniform float lampLevel; varying vec3 lamp;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance += lamp*lampLevel;`)
 }
 const mesh=new T.InstancedMesh(geo,mat,capacity)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.receiveShadow=true;mesh.frustumCulled=false
 mesh.renderOrder=-1;mesh.count=0
 return mesh
}

export function createTraffic(scene,g,archive){
 const group=new T.Group()
 group.name='Street traffic';group.visible=false;scene.add(group)
 const {links}=g.network,blocked=new Uint8Array(links.length)
 const pool=[],palette=[0xf6f4da,0xacd2de,0xba482e,0x379693,0xf4e5d1,0x416284,0xd0bca3,0xdbc076,0xe6edf1,0x627889].map(c=>new T.Color(c))
 const body=new T.Object3D(),brightness={value:0}
 let frame,next,lanes,mesh,glow,profile,dirty=true
 function prepare(current,following,year){
   if(archive&&profile?.year!==(year||archive.year)){
     profile=trafficProfile(g.network,archive,g.pin?'pin':'savannah',year||archive.year)
   }
   frame=current;next=following||current;dirty=true
 }
 function update(){
   if(!lanes){
     lanes=routes(links);mesh=cars(brightness);group.add(mesh)
   }
   for(let i=0;i<links.length;i++){
     blocked[i]=frame.blocked?.[i]||next.blocked?.[i]||0
   }
   // Fade each stream at the ends of its open stretch. Do not let a short
   // graph link make a car disappear in the middle of a continuous street.
   for(const lane of lanes){
     const parts=lane.segments
     // The station total influences spacing, never speed or access. Keep
     // the same vehicles through bends and vary density only at link joins.
     lane.frequency=profile?0:1
     if(profile)for(const s of parts)lane.frequency=Math.max(lane.frequency,profile.weights[s.id])
     let cut=0
     for(const s of parts){
       if(blocked[s.id])cut=s.end
       s.lo=cut
     }
     cut=lane.distance
     for(let i=parts.length-1;i>=0;i--){
       const s=parts[i]
       if(blocked[s.id])cut=s.start
       s.hi=cut
     }
   }
   dirty=false
 }
 // Match the two triangles of the rendered terrain, including on slopes.
 // Avoid the painted flood edge even before a whole link closes.
 function sample(values,x,z){
   const u=Math.min(g.w-1.001,Math.max(0,(x-g.x0)/g.S))
   const v=Math.min(g.h-1.001,Math.max(0,(z-g.z0)/g.S))
   const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*g.w+i
   return a+b<1 ? values[k]*(1-a-b)+values[k+1]*a+values[k+g.w]*b
     : values[k+g.w+1]*(a+b-1)+values[k+1]*(1-b)+values[k+g.w]*(1-a)
 }
 function draw(time,pose,detail,enabled,activity=1,lights=0){
   const [x,z,d,yaw,pitch]=pose
   group.visible=false
   if(!enabled||!frame||d>=horizon||activity<=0)return 0
   if(dirty)update()
   brightness.value=fade(lights)
   if(brightness.value&&!glow){
     glow=carLights(capacity,(x,z)=>sample(g.ground,x,z))
     mesh.add(glow.mesh)
   }
   if(glow)glow.mesh.visible=brightness.value>0
   // Activity never scales a moving car's distance. Fade individual cars
   // in place and unlock the gaps between regular slots at rush hour.
   const slots=activity>1?2:1
   const bias=.35*d*fade((48-pitch)/30),az=yaw*Math.PI/180
   const cx=x+bias*Math.sin(az),cz=z+bias*Math.cos(az)
   const radius=Math.min(detail?525:355,d*1.25+40)
   let n=0
   for(const lane of lanes){
     const {minX,maxX,minZ,maxZ,speed,frequency,segments,distance,phase,seed}=lane
     if(minX>cx+radius||maxX<cx-radius||minZ>cz+radius||maxZ<cz-radius)continue
     const head=(time+phase)*speed,spacing=lane.spacing/frequency/slots
     let seq=Math.floor(head/spacing),i=0
     for(let at=head-seq*spacing;at<distance;at+=spacing,seq--){
       while(segments[i].end<at)i++
       const s=segments[i]
       if(blocked[s.id])continue
       const extra=slots===2&&seq%2!==0
       const ticket=extra?(seq-1)/2+1000003:seq/slots
       const level=extra?activity-1:activity
       const presence=level>=1?1:fade((level-.94*hash(Math.imul(ticket,113)+seed*5417))/.06)
       if(!presence)continue
       const t=(at-s.start)/(s.end-s.start)
       let px=s.x+(s.ex-s.x)*t,pz=s.z+(s.ez-s.z)*t,dx=s.dx,dz=s.dz
       // Blend headings and round each joint over the last few metres.
       // Limit the radius on short bends so adjacent corners never overlap.
       const edge=Math.min(at-s.start,s.end-at),step=t<.5?-1:1
       const neighbor=segments[i+step]
       let density=1
       if(profile){
         const cutoff=hash(ticket+seed*541)*frequency
         density=+(profile.weights[s.id]>cutoff)
         if(edge<12&&neighbor){
           const adjacent=+(profile.weights[neighbor.id]>cutoff)
           const span=Math.min(12,(s.end-s.start)*.5,(neighbor.end-neighbor.start)*.5)
           if(edge<span)density+=(adjacent-density)*.5*(1-edge/span)
         }
         if(!density)continue
       }
       if(edge<4&&neighbor&&!blocked[neighbor.id]){
         const r=Math.min(4,(s.end-s.start)/2,(neighbor.end-neighbor.start)/2)
         if(edge<r){
           const w=(r-edge)/(2*r),bendX=(neighbor.dx-dx)*w,bendZ=(neighbor.dz-dz)*w
           px+=step*bendX*(r-edge)*.5;pz+=step*bendZ*(r-edge)*.5
           dx+=bendX;dz+=bendZ
           const len=Math.hypot(dx,dz)
           if(len){dx/=len;dz/=len}
         }
       }
       const dist2=(px-cx)**2+(pz-cz)**2
       if(dist2>radius*radius||g.wet[g.cell(px,pz)])continue
       const alpha=presence*density*fade((Math.min(at-s.lo,s.hi-at)-3)/13)*fade((radius-Math.sqrt(dist2))/65)*fade((horizon-d)/170)
       if(alpha<.04||sample(frame.depth,px,pz)>.06||sample(next.depth,px,pz)>.06)continue
       const item=pool[n]??={}
       item.x=px;item.z=pz;item.dx=dx;item.dz=dz
       item.id=seed*37+ticket;item.dist2=dist2;item.alpha=alpha
       n++
     }
   }
   const limit=detail?capacity:36
   // Only sort if the neighborhood is denser than this device's budget.
   if(n>limit){
     pool.length=n
     pool.sort((a,b)=>a.dist2-b.dist2)
   }
   const cutoff=n>limit?Math.sqrt(pool[limit].dist2):radius
   const finish=mesh.geometry.attributes.finish
   let count=0
   for(let i=0;i<n&&count<limit;i++){
     const {x,z,dx,dz,id,alpha,dist2}=pool[i]
     const opacity=alpha*fade((cutoff-Math.sqrt(dist2))/25)
     if(opacity<.04)continue
     const m=mesh.instanceMatrix.array
     let near=false
     for(let j=0;j<count;j++){
       // The independent phase schedules can still coincide. Check the
       // first car's projected half-extents in this car's lane coordinates.
       const k=j*16,rx=m[k+12]-x,rz=m[k+14]-z
       if(rx*rx+rz*rz>36)continue
       const forward=Math.abs(dx*m[k]+dz*m[k+2]),side=Math.abs(dx*m[k+2]-dz*m[k])
       if(Math.abs(rx*dx+rz*dz)<2.6+2.32*forward+side&&
          Math.abs(rz*dx-rx*dz)<1.1+2.32*side+forward){near=true;break}
     }
     if(near)continue
     const y=sample(g.ground,x,z),grade=(sample(g.ground,x+2*dx,z+2*dz)-sample(g.ground,x-2*dx,z-2*dz))/4
     const tone=palette[Math.floor(hash(id)*palette.length)]
     const tall=hash(id+71)>.71
     body.position.set(x,y+.09,z)
     body.rotation.set(0,-Math.atan2(dz,dx),Math.atan(grade),'YXZ')
     body.scale.set(tall?1.1:1, tall?1.19:1, tall?1.05:1)
     body.updateMatrix()
     mesh.setMatrixAt(count,body.matrix)
     if(brightness.value)glow.car(count,body.matrix,dx,dz,brightness.value*opacity)
     finish.setXYZW(count++,tone.r,tone.g,tone.b,opacity)
   }
   mesh.count=count;group.visible=count>0
   if(brightness.value)glow.finish(count)
   if(count)finish.needsUpdate=mesh.instanceMatrix.needsUpdate=true
   return count
 }
 return {prepare,draw,reading:id=>profile?.nearest(id),get count(){return group.visible?mesh.count:0}}
}

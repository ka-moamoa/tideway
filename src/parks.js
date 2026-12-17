import * as T from 'three'
import {boxes} from './geometry.js'

// Tile a handful of local plans in one texture. Paths and grass are sampled
// by the terrain itself, underneath the flood shader, on both comparison sides.
// The historic street grid runs about 17.4 degrees clockwise on this map.
const angle=.304,c=Math.cos(angle),s=Math.sin(angle),tau=2*Math.PI
const local=([x,z])=>[x*c+z*s,z*c-x*s]
const world=(x,z)=>[x*c-z*s,x*s+z*c]
const rect=(x,z,w,h)=>[[x,z],[x+w,z],[x+w,z+h],[x,z+h]]
const iron=0x273c39,bronze=0x33635a,stone=0xd5c5a2,white=0xf5e7c9,brick=0xa45b40
function bounds(p){
 const x=p.map(v=>v[0]),z=p.map(v=>v[1])
 return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]
}
function distance(x,z,lines){
 let nearest=Infinity
 for(const p of lines)for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],dx=p[i][0]-a,dz=p[i][1]-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   nearest=Math.min(nearest,Math.hypot(x-a-dx*t,z-b-dz*t))
 }
 return nearest
}
export function createParks(g,geo){
 let seed=7731
 const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const lamps=[],riverLights=[],bridgeLights=[],walks=[],trees=[],tiles=[],solid=[],round=[],group=new T.Group()
 group.name='Park landmarks'
 const atlas=document.createElement('canvas')
 atlas.width=atlas.height=g.pin?512:2048
 const ctx=atlas.getContext('2d')
 const paths=geo.paths.map(a=>a.p.map(local))
 let lines
 function path(p,closed=false){
   ctx.beginPath()
   ctx.moveTo(...p[0])
   for(let i=1;i<p.length;i++)ctx.lineTo(...p[i])
   if(closed)ctx.closePath()
 }
 function disc(x,z,r,tint){
   ctx.fillStyle=tint;ctx.beginPath();ctx.arc(x,z,r,0,tau);ctx.fill()
 }
 function stroke(p,w,tint){
   path(p);ctx.lineWidth=w;ctx.strokeStyle=tint;ctx.stroke()
 }
 function walk(p,width=2.9,tint='#dac49f',active=true){
   lines.push(p)
   stroke(p,width+.66,'#817a4e')
   stroke(p,width+.37,'#b79770')
   stroke(p,width,tint)
   if(active)walks.push({p:p.map(pt=>world(...pt)),width})
 }
 function garden(x,z,r,flowers=true){
   disc(x,z,r+.36,'#7b6943')
   disc(x,z,r+.15,'#d7c69b')
   disc(x,z,r,'#355324')
   for(let k=0;k<r*r*3;k++){
     const a=rand()*tau,q=Math.sqrt(rand())*r*.93
     disc(x+Math.sin(a)*q,z+Math.cos(a)*q,.18+rand()*.43,
       flowers&&rand()<.53?['#fede77','#fff0de','#de7d73'][k%3]:'#63863c')
   }
 }
 function park(name,p,tile,paint){
   const [tx,ty,w,h]=tile,[x0,z0,x1,z1]=bounds(p)
   const scale=Math.min((w-10)/(x1-x0),(h-10)/(z1-z0))
   const frame={name,x0,z0,x1,z1,tx:tx+5,ty:ty+5,scale}
   tiles.push(frame);lines=[]
   ctx.save()
   ctx.setTransform(scale,0,0,scale,tx+5-x0*scale,ty+5-z0*scale)
   ctx.lineJoin=ctx.lineCap='round'
   path(p,true);ctx.clip()
   const historic=name==='Colonial Park Cemetery'
   ctx.fillStyle=historic?'#9da258':'#89a44e'
   ctx.fillRect(x0,z0,x1-x0,z1-z0)
   for(let i=0;i<(x1-x0)*(z1-z0)/29;i++){
      const x=x0+rand()*(x1-x0),z=z0+rand()*(z1-z0)
      disc(x,z,1+rand()*6,rand()>.55?'#465e2411':'#f8de6110')
   }
   if(!historic)for(let x=x0;x<x1;x+=8){
     ctx.fillStyle='#254c2b0e';ctx.fillRect(x,z0,4,z1-z0)
   }
   paint(x0,z0,x1,z1)
   ctx.restore()
 }
 function tree(x,z,kind='oak',size=7){
   const [wx,wz]=world(x,z)
   trees.push({x:wx,z:wz,kind,size})
   const shade=ctx.createRadialGradient(x,z,0,x,z,size*.94)
   shade.addColorStop(0,'#1b3415a1');shade.addColorStop(1,'#23331700')
   disc(x,z,size,shade);disc(x,z,Math.max(.75,size*.16),'#60472f')
 }
 function box(x,z,height,w,h,d,color,yaw=0){
   const [u,v]=world(x,z)
   solid.push([u,g.height(u,v)+height,v,w,h,d,-angle-yaw,color])
 }
 function cylinder(x,z,height,r,h,color){
   const [u,v]=world(x,z)
   round.push([u,g.height(u,v)+height,v,r,h,color])
 }
 function bench(x,z,a){
   for(let side of [-1,1])box(x+.93*side*Math.cos(a),z+.93*side*Math.sin(a),.32,.17,.81,.71,iron,a)
   box(x,z,.55,2.65,.17,.76,0xae6735,a)
   box(x-.33*Math.sin(a),z+.33*Math.cos(a),1.03,2.67,.67,.12,0x845132,a)
 }
 function lamp(x,z){
   lamps.push(world(x,z))
   cylinder(x,z,.32,.25,.83,iron)
   cylinder(x,z,2,.09,3.6,iron)
   cylinder(x,z,3.82,.26,.61,white)
   cylinder(x,z,4.2,.34,.14,iron)
 }
 function border(a,b,step,work){
   const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),n=Math.ceil(length/step)
   for(let i=0;i<n;i++)work(a[0]+dx*(i+.5)/n,a[1]+dz*(i+.5)/n,Math.atan2(dz,dx),length/n,i)
 }
 function fountain(x,z){
   disc(x,z,5.35,'#ede4cc')
   cylinder(x,z,.26,4.7,.65,stone)
   cylinder(x,z,.62,4.33,.19,0x4fabae)
   cylinder(x,z,2.5,.46,4.3,bronze)
   for(const [y,r] of [[1.8,2.7],[3.31,1.65],[4.55,.98]]){
     cylinder(x,z,y-.16,r*.67,.3,bronze)
     cylinder(x,z,y,r,.22,bronze)
     cylinder(x,z,y+.115,r*.92,.066,0x80c6bf)
   }
   cylinder(x,z,4.98,.24,.9,bronze)
 }
 function cemetery(){
   // The western and northern gates, rear wall and diagonal paths give the
   // burial ground its character. Markers evoke groups, never individual plots.
   const outline=[[143,238],[156,227],[301,229],[299,394],[143,397]]
   // The little green south of the south fence is Davant Park. It
   // shares a tile but stays outside the burial ground.
   park('Colonial Park Cemetery',[[142,226],[301,228],[299,409],[142,409]],[704,0,672,672],()=>{
     path([[142,226],[162,226],[142,245]],true);ctx.fillStyle='#cdb99c';ctx.fill()
     stroke([[143,397],[300,395]],2.7,'#ccae81')
     stroke([[143,407],[299,407]],2.35,'#ceb898')
     for(let i=0;i<10;i++){
       const u=150+i*15.7
       if(Math.abs(u-249)>7)tree(u,402.6,i%2?'shade':'oak',5.1+rand()*2)
     }
     lamp(155.4,231.5);lamp(148,239)
     const historic=paths.filter(p=>p.some(([x,z])=>x>145&&x<298&&z>230&&z<392))
     for(const p of historic)walk(p,p.length>10?3.15:2.55,'#dfcca8',p.length>10)
     walk([[146,388],[238,389],[293,387]],2.5,'#d3bf91',false)
     for(const [a,b,rear] of [[outline[1],outline[2]],[outline[2],outline[3],true],[outline[3],outline[4]],[outline[4],outline[0]]]){
       border(a,b,4.2,(x,z,yaw,len,i)=>{
         if(distance(x,z,lines)<3)return
         if(rear){
           box(x,z,.88,len+.06,2.44,.55,brick,yaw)
           box(x,z,2.15,len+.06,.2,.72,stone,yaw)
           if(i%3)box(x-.52,z,.71,.28,1.61,1.03,stone)
         }else{
           for(const h of [.37,1.73])box(x,z,h,len+.09,.12,.13,iron,yaw)
           for(let j=0;j<6;j++){
             const shift=len*(j/6-.5)
             box(x+shift*Math.cos(yaw),z+shift*Math.sin(yaw),.91,j?.068:.17,2.14,.1,iron,yaw)
           }
         }
       })
     }
     // A granite arch with an eagle silhouette at Abercorn and Oglethorpe.
     const gate=(u,v)=>[150+.74*u-.67*v,233-.67*u-.74*v]
     for(const side of [-1,1]){
       const [x,z]=gate(3.45*side,0)
       box(x,z,2.62,1.6,5.8,1.42,stone,-.735)
       for(const y of [.6,4.7,5.38])box(x,z,y,2,.42,1.77,white,-.735)
     }
     for(let i=-9;i<=9;i++){
       const a=i*Math.PI/19,[x,z]=gate(3.42*Math.sin(a),0)
       box(x,z,5+2.45*Math.cos(a),.88,.95,1.37,stone,-.735)
     }
     box(150,233,8,1.8,.37,1.37,white,-.735)
     box(150,233,8.46,2.95,.32,.73,iron,-.735)
     box(150,233,8.65,.61,1.06,.57,bronze)
     const planted=[]
     // Uneven clusters leave the historic footways and open lawns clear.
     for(let i=0;i<135;i++){
       const x=150+rand()*141,z=237+rand()*146
       if(distance(x,z,lines)<4.3||planted.some(([u,v])=>Math.hypot(u-x,v-z)<13))continue
       if(x<220&&z>331&&rand()<.71)continue
       planted.push([x,z])
       tree(x,z,i%8===0?'cypress':i%5===0?'shade':'oak',i%8===0?3.6:5.5+rand()*4.9)
     }
     const taken=[]
     for(let i=0;i<106;i++){
       const x=151+rand()*136,z=237+rand()*142
       if(distance(x,z,lines)<5.5||planted.some(([u,v])=>Math.hypot(u-x,v-z)<4)||taken.some(([u,v])=>Math.hypot(u-x,v-z)<9))continue
       taken.push([x,z])
       if(i%3===0){
         box(x,z,.59,4.45,1.53,2.65,brick)
         box(x,z,1.36,4.78,.17,2.83,stone)
         box(x,z,1.64,4.4,.5,2.19,0xb57252)
         box(x-2.29,z,.68,.12,1.2,1.38,iron)
       }else{
         for(let j=-1;j<=1;j++){
           const a=x+rand()*.64,b=z+j*2.47,h=.8+.9*rand()
           box(a,b,.16,.67,.38,1.34,stone)
           box(a,b,h*.5,.21,h,1.03,j?0xaea394:white)
         }
       }
     }
     for(const [x,z] of [[167,274],[202,311],[271,257],[184,367]])bench(x,z,-.96)
   })
 }
 function forsyth({n,p}){
   park(n,p.map(local),[0,0,704,2048],()=>{
     const basin=geo.water.find(w=>w.n==='Forsyth Park Fountain').p
     const [x,z]=local(basin.reduce(([x,z],[u,v])=>[x+u/basin.length,z+v/basin.length],[0,0]))
     const onAxis=p=>p.every(([u])=>Math.abs(u-x)<4)
     const parkPaths=paths.filter(p=>p.every(([u,v])=>u>=-195&&u<21&&v>=985&&v<=1610))
     for(const p of parkPaths){
       const ring=p.length>15&&Math.hypot(p[0][0]-x,p[0][1]-z)<19
       walk(p,ring?6:onAxis(p)?6.6:3.8,ring?'#ce9e75':'#e4cda1',p.length>1)
     }
     // Keep the fountain centered on the mapped basin.
     // Low flowers and ironwork inside the circular promenade.
     for(const [r,tint] of [[19.4,'#ac734e'],[18.6,'#e9c89a'],[14,'#9e7252'],[13.5,'#405a2b'],[10.4,'#f3dfb4']])disc(x,z,r,tint)
     for(let i=0;i<96;i++){
       const a=i*tau/96,dx=Math.sin(a),dz=Math.cos(a)
       if(i%12>1&&i%12<11){
         for(let j=0;j<7;j++){
           const r=11.1+rand()*1.74
           disc(x+dx*r+rand()*.71,z+dz*r+rand()*.71,.42,['#e9c04c','#ffe992','#fffcea'][j%3])
         }
       }
       if(i%12===6){
         bench(x+20*dx,z+20*dz,-a)
         lamp(x+20.6*Math.sin(a+.14),z+20.6*Math.cos(a+.14))
       }
       box(x+13.62*dx,z+13.62*dz,.82,.11,1.78,.12,iron)
       box(x+13.62*dx,z+13.62*dz,1.41,.95,.095,.095,iron,-a)
     }
     for(let side of [-1,1]){
       for(let v=1012;v<=1572;v+=16){
         const u=x+side*9.1-(v-1050)*.005
         if(Math.abs(v-z)<24||Math.abs(v-1335)<32||distance(u,v,lines)<4)continue
         tree(u,v,rand()<.19?'shade':'oak',7.8+rand()*3.4)
         if(Math.round(v/16)%2===0){lamp(u-side*4.8,v+2);bench(u-side*4.8,v-2,-side*Math.PI*.5)}
       }
       for(let v=1016;v<1578;v+=18){
         const u=x+side*94-(v-1050)*.005
         if(distance(u,v,lines)>3.8)tree(u,v,rand()<.13?'pine':'oak',5.5+rand()*3.4)
       }
     }
     for(let i=0;i<135;i++){
       const u=-171+rand()*165,v=1016+rand()*182
       if(Math.abs(u-x)<20||Math.hypot(u-x,v-z)<26||distance(u,v,lines)<5.75)continue
       if(trees.some(t=>{const [a,b]=local([t.x,t.z]);return Math.hypot(u-a,v-b)<14}))continue
       tree(u,v,i%11===2?'flower':i%6===0?'palm':'oak',i%6===0?4.1:6.7+rand()*3.8)
     }
     for(let i=0;i<8;i++){
       const a=(i+.5)*tau/8
       garden(x+23.6*Math.cos(a),z+23.6*Math.sin(a),2.4)
     }
     // South recreation lawns, paired tennis court blocks and service paths.
     for(const u of [-157,-25]){
       ctx.fillStyle='#54907a';ctx.fillRect(u-21,1553,42,42)
       for(const side of [-1,1]){
         const v=u+side*9
         ctx.fillStyle='#528493';ctx.fillRect(v-8.3,1556,16.6,36)
         for(let w of [5.5,4.1])stroke([...rect(v-w,1562,w*2,24),[v-w,1562]],.23,'#fff4db')
         for(let a of [1567.5,1580.5])stroke([[v-4.1,a],[v+4.1,a]],.21,'#fff4db')
         stroke([[v,1567.5],[v,1580.5]],.21,'#fff4db')
         box(v,1574,.54,13.1,1.12,.1,iron)
         box(v,1574,1.15,13.1,.1,.13,white)
       }
     }
     for(const [u,v] of [[-91,1336],[-143,1255]]){
       disc(u,v,6.6,'#d9c496');cylinder(u,v,.51,3.4,1.22,stone)
       box(u,v,1.77,3.5,1.63,3.5,stone)
       cylinder(u,v,5.1,.82,5.4,white);cylinder(u,v,8.05,1.18,.56,stone)
     }
   })
 }
 function square({n,p},index){
   const i=index%4,j=Math.floor(index/4)
   const tile=[704+i*336,j*336,336,336]
   park(n,p.map(local),tile,(x0,z0,x1,z1)=>{
     const x=(x0+x1)*.5,z=(z0+z1)*.5,w=x1-x0,h=z1-z0
     const large=w>=55,plaza=n==='Ellis Square'
     const paved=n==='Lafayette Square'||plaza||n==='Madison Square'
     const tint=paved?'#c98e68':'#dec8a2'
     if(plaza){ctx.fillStyle='#c9b897';ctx.fillRect(x0,z0,w,h)}
     walk([[x0,z],[x1,z]],3.25,tint,false)
     walk([[x,z0],[x,z1]],3.25,tint,false)
     // Bend the walking lines around each central pool or memorial.
     const radius=large?7.46:6.1
     const arc=(start,end)=>Array.from({length:15},(_,i)=>{
       const a=start+(end-start)*i/14
       return [x+radius*Math.cos(a),z+radius*Math.sin(a)]
     })
     for(const line of [
       [[x0,z],...arc(Math.PI,0),[x1,z]],
       [[x,z0],...arc(-Math.PI/2,-Math.PI*1.5),[x,z1]]
     ])walks.push({p:line.map(pt=>world(...pt)),width:2.8})
     for(let side of [-1,1]){
       if(large)walk([[x0,z+side*h*.5],[x,z],[x1,z-side*h*.5]],2.57,tint,false)
       for(let v of [-1,1]){
         const a=x+side*w*.37,b=z+v*h*.36
         tree(a,b,(index+side+v)%7?'oak':'shade',large?7.6:5.5)
         if(large){
           tree(x+side*w*.159,z+v*h*.346,'oak',6.7+rand()*2.6)
           tree(x+side*w*.37,z+v*h*.146,(v+side===0?'flower':'palm'),4.95)
           garden(x+side*5.4,z+v*11.1,2.15)
         }
         lamp(x+side*3.3,z+v*(large?10.5:9.4))
         bench(x+side*3,z+v*(large?16:13),-side*Math.PI*.5)
       }
     }
     if(n==='Lafayette Square'){
       for(const sign of [-1,1]){
         tree(x+sign*19,z+9,'oak',8.1)
         tree(x+sign*18,z-9,'oak',8.3)
       }
     }
     const size=large?9.8:7.3
     disc(x,z,size+.49,'#8c674a');disc(x,z,size,'#ddbc90');disc(x,z,size-1.12,tint)
     disc(x,z,size-1.66,paved?'#c38c68':'#d5be95')
     if(['Lafayette Square','Orleans Square','Columbia Square'].includes(n))fountain(x,z)
     else if(['Johnson Square','Monterey Square','Madison Square','Chippewa Square','Wright Square'].includes(n)){
       box(x,z,.61,6,1.34,6,stone);box(x,z,2.03,3.87,1.84,3.87,stone)
       box(x,z,5.82,1.95,5.91,1.95,white)
       box(x,z,9.01,2.41,.58,2.41,stone)
     }else if(!plaza)garden(x,z,3.45)
   })
 }
 if(!g.pin){
   cemetery()
   forsyth(geo.parks.find(a=>a.n==='Forsyth Park'))
   let slot=0
   for(const a of geo.parks){
     if(!a.n.endsWith(' Square')||a.p[0][1]<-400||a.n==='Elbert Square')continue
     if(slot===0||slot===4)slot+=2 // first 2×2 block is the cemetery
     if(slot<24)square(a,slot++)
   }
 }else{
   const a=geo.parks.find(a=>a.n==='Pin Point Neighborhood Park')
   if(a)park(a.n,a.p.map(local),[0,0,512,512],()=>{
     // The county lists a basketball court here. Use a compact illustrative
     // half court on the clearing beside the existing mapped building.
     const x=-112,z=265,r=-angle
     ctx.save()
     ctx.translate(x,z);ctx.rotate(r)
     ctx.fillStyle='#a99779';ctx.fillRect(-9,-8.7,18,17.4)
     ctx.fillStyle='#487e75';ctx.fillRect(-8.6,-8.3,17.2,16.6)
     ctx.fillStyle='#bb744b';ctx.fillRect(-2.5,-7,5,5.8)
     ctx.lineWidth=.18;ctx.strokeStyle='#fff4d7'
     ctx.strokeRect(-7.5,-7,15,14);ctx.strokeRect(-2.5,-7,5,5.8)
     for(const [v,radius,start,end] of [[-1.2,1.8,0,tau],[-5.5,6.6,0,Math.PI],[7,1.8,Math.PI,tau]]){
       ctx.beginPath();ctx.arc(0,v,radius,start,end);ctx.stroke()
     }
     for(const u of [-6.6,6.6])stroke([[u,-7],[u,-5.5]],.18,'#fff4d7')
     ctx.restore()
     const goal=(d,h,w,b,l,t)=>box(x-s*d,z-c*d,h,w,b,l,t,r)
     goal(8.1,1.85,.22,3.7,.22,iron)
     goal(7,3.56,.18,.19,2.35,iron)
     goal(5.85,3.63,2.15,1.35,.13,white)
     goal(5.49,3.08,.64,.1,.64,0xdf5527)
     walk([[-98,290],[-103,279],[-108,275],[-121,280],[-126,277],[-130,267],[-127,259],[-122,255],[-115,253]],2.4)
     walk([[-108,275],[-109,273]],2.4,'#d0b58e',false)
     bench(-118,281,.06);bench(-127,266,Math.PI*.48)
     lamp(-105,276);lamp(-124,259)
     for(const [u,v,k] of [[-137,273,'oak'],[-134,253,'pine'],[-125,248,'oak'],[-113,283,'oak'],[-103,257,'palm'],[-77,270,'pine'],[-71,273,'shade']])
       tree(u,v,k,k==='palm'?4.3:6.9)
   })
 }
 if(solid.length)group.add(boxes(solid))
 if(round.length){
   const mesh=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,16),new T.MeshLambertMaterial(),round.length)
   const obj=new T.Object3D()
   for(const [i,[x,y,z,r,h,tint]] of round.entries()){
     obj.position.set(x,y,z);obj.scale.set(r,h,r);obj.updateMatrix()
     mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(tint))
   }
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
 function inside(x,z){
   const u=c*x+s*z,v=c*z-s*x
   return tiles.some(t=>u>=t.x0&&u<=t.x1&&v>=t.z0&&v<=t.z1)
 }
 const map=new T.CanvasTexture(atlas)
 map.colorSpace=T.SRGBColorSpace
 map.flipY=false;map.anisotropy=4
 return {map,group,trees,tiles,walks,lamps,riverLights,bridgeLights,inside,basis:new T.Vector2(c,s)}
}

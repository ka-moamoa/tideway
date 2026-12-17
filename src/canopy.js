import * as T from 'three'
import {roadWidth} from './streets.js'
import {centroid} from './model.js'

const tau=Math.PI*2
const radial=(radius,a,y)=>[radius*Math.cos(a),y,radius*Math.sin(a)]
function generator(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}

// Each prototype includes its own trunk, branches and crown. Its origin is
// the root, so campaign projects can hide or restore a whole tree at once.
function specimen(kind){
 const rand=generator(514)
 const vertices=[],colors=[],smooth=[]
 const color=new T.Color()
 function face(a,b,c,tint,core=null){
   color.set(tint)
   for(const p of [a,b,c]){
     vertices.push(...p)
     colors.push(color.r,color.g,color.b)
     if(core){
       const v=new T.Vector3(...p).sub(core).normalize()
       smooth.push(v.x,v.y,v.z)
     }else smooth.push(0,0,0)
   }
 }
 // Open-ended, tapered boughs. Both ends terminate inside another volume.
 function wood(start,end,r1,r2,tint=0x66513c,n=3){
   const a=new T.Vector3(...start),b=new T.Vector3(...end)
   const d=b.clone().sub(a).normalize()
   const u=d.clone().cross(new T.Vector3(1,0,0)).normalize()
   const v=d.clone().cross(u)
   const axis=i=>u.clone().multiplyScalar(Math.cos(i*tau/n)).addScaledVector(v,Math.sin(i*tau/n))
   for(let i=0;i<n;i++){
     const p=axis(i),q=axis(i+1)
     const x=a.clone().addScaledVector(p,r1).toArray(),y=a.clone().addScaledVector(q,r1).toArray()
     const j=b.clone().addScaledVector(p,r2).toArray(),k=b.clone().addScaledVector(q,r2).toArray()
     face(x,y,k,tint);face(k,j,x,tint)
   }
 }
 // A skewed pair of irregular rings gives the canopy a soft outline at
 // distance. Offset lobes on park trees break up the skyline at low angles.
 function crown(origin,r,h,tint,n=5,pointed=false){
   const [x,y,z]=origin,core=new T.Vector3(x,y,z)
   const a=[],b=[],phase=rand()*tau
   const top=[x+r*(rand()-.5)*.42,y+h,z+r*(rand()-.5)*.42],base=[x,y-h,z]
   const ring=(t,rad,dy)=>[x+rad*r*Math.cos(t),y+h*(dy+.21*(rand()-.5)),z+rad*r*Math.sin(t)]
   for(let i=0;i<n;i++){
     const t=i*tau/n+phase
     a.push(ring(t,.82+rand()*.25,pointed?-.58:-.26))
     b.push(ring(t+Math.PI/n,pointed ? .34+rand()*.27 : .66+rand()*.27,pointed ? .24 : .48))
   }
   for(let i=0;i<n;i++){
     const j=(i+1)%n
     face(base,a[i],a[j],tint,core)
     face(a[i],b[i],a[j],tint,core)
     face(b[i],b[j],a[j],tint,core)
     face(top,b[j],b[i],tint,core)
   }
 }
 if(kind==='oak'||kind==='flower'){
   const oak=kind==='oak',fork=[.02,.49,-.05]
   wood([0,-.16,0],fork,oak ? .1 : .074,.056,0x604936,6)
   wood(fork,[-.14,1.18,.06],.071,.03)
   crown([-.06,1.27,.03],.68,.48,oak?0x769846:0xf2a6a4,7)
   for(let i=0;i<6;i++){
     const a=i*tau/6+.06*rand(),height=.86+rand()*.32
     const joint=radial(.41,a+.14,.64+rand()*.135),center=radial(.56+rand()*.05,a,height)
     wood(fork,joint,.05,.038);wood(joint,center,.043,.024)
     const tint=oak?[0x49703b,0x648d43,0x5d8336][i%3]:[0xc35c78,0xe88889,0x799b49][i%3]
     crown(center,.44+rand()*.08,.32+rand()*.08,tint)
     if(oak){
       // Sparse grey-green Spanish moss beneath the outer branches.
       for(let j=0;j<3;j++){
         const angle=a+(j-1)*.128
         const p=radial(.75,angle,height-.16),q=radial(.756,angle+.046,height-.16)
         const tip=radial(.75+rand()*.06,angle+.02,height-.4-rand()*.29)
         face(p,q,tip,0x8f9d75);face(q,p,tip,0x9da57e)
       }
     }
   }
 }else if(kind==='palm'){
   wood([0,-.25,0],[.05,2.69,.05],.083,.061,0x96744e,5)
   for(let i=0;i<14;i++){
     const t=i*2.4,r=i<8?1:.72,h=i<8?2.49:2.91
     const base=[.05,2.65,.05],tip=radial(r,t,h-.18*rand())
     const ridge=radial(.55*r,t,h+.32),tint=i<8?0x527c3b:0x8da43d
     for(const s of [-1,1]){
       const p=radial(r*.6,t+s*.29,h+.17)
       const a=s>0?base:tip,b=s>0?tip:base
       face(a,p,ridge,tint);face(ridge,p,b,tint)
       face(p,a,ridge,0x456c33);face(p,ridge,b,0x456c33)
     }
   }
 }else if(kind==='pine'){
   wood([0,-.25,0],[.03,3.08,0],.082,.047,0x714c32)
   crown([0,2.87,0],1,.74,0x355e40)
   crown([-.16,3.53,.07],.74,.81,0x547c40,4,true)
 }else if(kind==='cypress'){
   wood([0,-.25,0],[0,1.37,.03],.127,.044)
   crown([0,2.1,0],1,1.87,0x437859,6,true)
 }else{
   wood([0,-.19,0],[.04,1.25,0],.066,.047)
   crown([0,1.31,0],1,.85,0x618439,6)
   if(kind==='shade'){
     crown([-.38,1.71,.11],.64,.54,0x80a344)
     crown([.48,1.47,-.29],.55,.46,0x52713c)
   }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 const normals=geometry.attributes.normal
 for(let i=0;i<smooth.length;i++)if(smooth[i])normals.array[i]=normals.array[i]*.33+smooth[i]*.67
 geometry.normalizeNormals()
 return geometry
}

// A temporary three-metre occupancy grid keeps imagery-derived trees off
// roads, roofs, paths and other trunks. No tree changes a model cell.
function sites(data){
 const width=1600,mask=new Uint8Array(width*1467)
 const col=x=>Math.floor((x+2400)/3),row=z=>Math.floor((z+2000)/3)
 function fill(x,z,u,v){
   const c=Math.max(0,col(x)),end=Math.min(width,col(u)+1)
   if(c>=end)return
   const last=Math.min(1466,row(v))
   for(let j=Math.max(0,row(z));j<=last;j++)mask.fill(1,j*width+c,j*width+end)
 }
 for(const {p} of data.buildings){
   let x=Infinity,z=Infinity,u=-Infinity,v=-Infinity
   for(const [a,b] of p){x=Math.min(x,a);u=Math.max(u,a);z=Math.min(z,b);v=Math.max(v,b)}
   fill(x-1,z-1,u+1,v+1)
 }
 for(const r of data.roads.concat(data.paths||[])){
   const side=r.k==='footway'||r.k==='path'?1:roadWidth(r)*.5+.8
   for(let j=1;j<r.p.length;j++){
     const [x,z]=r.p[j-1],dx=r.p[j][0]-x,dz=r.p[j][1]-z
     const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/3))
     for(let i=0;i<=n;i++){
       const a=x+dx*i/n,b=z+dz*i/n
       fill(a-side,b-side,a+side,b+side)
     }
   }
 }
 return (x,z)=>{
   if(mask[row(z)*width+col(x)])return false
   fill(x-3,z-3,x+3,z+3)
   return true
 }
}

function foliage(uniforms){
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.onBeforeCompile=shader=>{
   shader.uniforms.detail=uniforms.detail
   shader.vertexShader='varying vec3 foliagePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   foliagePoint=(instanceMatrix*vec4(transformed,1.)).xyz;`)
   shader.fragmentShader=`
   uniform float detail;
   varying vec3 foliagePoint;
   float fleck(vec2 p){
     vec3 a=fract(vec3(p.xyx)*.1031);
     a+=dot(a,a.yzx+33.33);
     return fract((a.x+a.y)*a.z);
   }
   float foliageNoise(vec2 p){
     vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
     return mix(mix(fleck(a),fleck(a+vec2(1,0)),b.x),mix(fleck(a+vec2(0,1)),fleck(a+1.),b.x),b.y);
   }
   `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(detail>.5){
     vec2 p=foliagePoint.xz+foliagePoint.y*vec2(.37,.63);
     float nearLeaves=1.-smoothstep(.29,1.15,length(fwidth(p)));
     float n=foliageNoise(p*1.26)*.64+foliageNoise(p*3.4)*.36;
     diffuseColor.rgb*=mix(.96+.16*foliageNoise(p*.44),.61+1.48*n*n,nearLeaves);
   }`)
 }
 return mat
}

export function grove(g,pixels,data,uniforms,parks){
 const rand=generator(2512),open=sites(data),batches=new Map()
 function plant(x,z,kind,radius){
   // Match the exact triangular surface under each trunk, even on slopes.
   const u=Math.min(g.w-1.001,Math.max(0,(x-g.x0)/g.S)),v=Math.min(g.h-1.001,Math.max(0,(z-g.z0)/g.S))
   const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+j*g.w,d=g.ground
   const y=a+b<=1?d[k]*(1-a-b)+a*d[k+1]+b*d[k+g.w]:d[k+g.w+1]*(a+b-1)+d[k+1]*(1-b)+d[k+g.w]*(1-a)
   if(!batches.has(kind))batches.set(kind,[])
   batches.get(kind).push({x,y,z,radius})
 }
 for(const {x,z,kind,size} of parks?.trees||[])plant(x,z,kind,size)
 function scatter(x,z){
   if(g.wet[g.cell(x,z)]||parks?.inside(x,z)||!open(x,z))return
   const r=rand()
   if(g.height(x,z)<2.3&&r<.39)plant(x,z,'cypress',3.3+rand()*1.9)
   else if(r<(g.pin ? .27 : .14))plant(x,z,'pine',3.85+rand()*1.64)
   else if(r<(g.pin ? .47 : .32))plant(x,z,'shade',5.3+rand()*2.7)
   else plant(x,z,'forest',5.25+rand()*3.45)
 }
 for(let i=0;i<145000;i++){
   const core=i<36000
   const x=(rand()-.5)*(core?1820:4700),z=core?rand()*1840-660:rand()*4300-1950
   if(Math.hypot(x,z)>1700&&rand()<.52)continue
   const off=4*(Math.floor((z+2000)*3755/4400)*4096+Math.floor((x+2400)*4096/4800))
   const r=pixels[off],v=pixels[off+1],b=pixels[off+2]
   if(g.pin&&g.height(x,z)<1.6)continue
   if(v<25||v>144||v<r*(core ? .96 : 1.04)||v<b*(core?1.065:1.16)||v-r<(core?-2:5))continue
   if(v>112&&rand()>.19||core&&rand()>.42)continue
   scatter(x,z)
 }
 for(const {p,n} of data.parks){
   if(!/Square|Park/.test(n))continue
   const [cx,cz]=centroid(p)
   if(Math.hypot(cx,cz)>1850||parks?.inside(cx,cz))continue
   for(let i=0;i<p.length;i++){
     const [x,z]=p[i],[u,v]=p[(i+1)%p.length],length=Math.hypot(u-x,v-z)
     for(let j=0;j<length;j+=10+rand()*8){
       scatter((x+(u-x)*j/length)*.87+cx*.13,(z+(v-z)*j/length)*.87+cz*.13)
     }
   }
 }
 const group=new T.Group(),obj=new T.Object3D(),material=foliage(uniforms),tint=new T.Color()
 for(const [kind,trees] of batches){
   const mesh=new T.InstancedMesh(specimen(kind),material,trees.length)
   mesh.name='Canopy · '+kind
   trees.forEach(({x,y,z,radius},i)=>{
     obj.position.set(x,y,z)
     obj.rotation.y=rand()*tau
     obj.scale.set(radius,radius*(.84+rand()*.35),radius*(.86+rand()*.17))
     obj.updateMatrix()
     const light=.67+rand()*.56
     mesh.setMatrixAt(i,obj.matrix)
     mesh.setColorAt(i,tint.setRGB(light*(.62+rand()*.58),light,light*(.7+rand()*.62)))
   })
   mesh.castShadow=mesh.receiveShadow=true
   group.add(mesh)
 }
 return group
}

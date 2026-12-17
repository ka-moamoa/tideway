import {roadWidth,hasShoulder,streetShader} from './streets.js'
import {optics,floodOptics} from './water.js'
import * as T from 'three'
import earcut from 'earcut'
import {centroid,clamp} from './model.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
let seed=728
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const choice=a=>a[Math.floor(rand()*a.length)]
export function bitmap(images,geo){
 const c=document.createElement('canvas');c.width=4096;c.height=3755
 const ctx=c.getContext('2d',{willReadFrequently:true})
 for(let i=0;i<2;i++)for(let j=0;j<3;j++){
   const y=geo.pin?[0,1536,3140,3755]:[0,1536,3221,3755]
   ctx.drawImage(images[3*i+j],i*2048,y[j],2048,y[j+1]-y[j])
 }
 const map=new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const pixels=ctx.getImageData(0,0,c.width,c.height).data

 // Keep the ortho layer under the road paint so that its natural variation
 // and the shadows of real trees remain visible in the street texture.
 ctx.scale(4096/4800,3755/4400);ctx.translate(2400,2000)
 function path(p){
   ctx.beginPath();ctx.moveTo(...p[0])
   for(let i=1;i<p.length;i++)ctx.lineTo(...p[i])
 }
 ctx.lineCap=ctx.lineJoin='round'
 for(let pass=0;pass<3;pass++)for(let road of geo.roads){
    if(road.b)continue
    const w=roadWidth(road)
    if(pass===2&&(w<9||road.o))continue
    path(road.p)
    const gravel=hasShoulder(road,geo.pin)
    ctx.lineWidth=pass===0?w+(gravel?2.2:3.7):pass===1?w:.67
    ctx.strokeStyle=pass===0?(gravel?'#9d917c77':'#cfc2ab98'):pass===1?'#45494fc8':'#f9dc8ccd'
    ctx.stroke()
 }
 for(let b of geo.buildings){
   path(b.p);ctx.closePath()
   ctx.strokeStyle='#251c1e31';ctx.lineWidth=4;ctx.stroke()
   ctx.strokeStyle='#1c141535';ctx.lineWidth=1.8;ctx.stroke()
 }
 return {map,pixels}
}
export function terrain(g,map,uniforms){
 const geo=new T.PlaneGeometry(4800,4400,240,220).rotateX(-Math.PI/2)
 geo.translate(0,0,200)
 const pos=geo.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,g.wet[i]===2?-2:g.ground[i])
 geo.computeVertexNormals()
 const rise=new T.BufferAttribute(new Float32Array(pos.count),1)
 geo.setAttribute('rise',rise)
 const mat=new T.MeshLambertMaterial({map})
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms)
   shader.vertexShader='attribute float rise; uniform float blendTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=rise*blendTime;')
   shader.fragmentShader=patch(shader.fragmentShader).replace('#include <common>',`#include <common>
   uniform vec2 pixels; uniform float groundPlane,inland,blendTime;
   uniform sampler2D envMapWater,motion;
   float hash(vec2 p);
   ${optics}`).replace('#include <map_pars_fragment>',`#include <map_pars_fragment>
   ${streetShader}`).replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 source=diffuseColor.rgb;
      float grey=dot(source,vec3(.212,.715,.073));
      source=max(vec3(0.),mix(vec3(grey),source,1.36)*1.03-.031);
      source=streets(source,vMapUv,length(vViewPosition));
      grey=dot(source,vec3(.212,.715,.073));
      vec4 d=readGrid(vMapUv);
      float water=d.r;
      if(mode<.5 && blendTime>0.)water=mix(water,texture2D(motion,(vec2(vMapUv.x,1.-vMapUv.y)*vec2(240.,220.)+.5)/vec2(241.,221.)).b,blendTime);
      ${floodOptics}else{
        vec3 sky=vec3(.30,.65,.78);
        float rip=noise(vMapUv*vec2(1490.,4020.)+clock*.72);
        vec3 glaze=mix(vec3(.014,.145,.175),sky,.19+rip*.31);
        vec3 flood=mix(glaze,vec3(.021,.267,.344),smoothstep(.1,.48,water));
        float cover=mode<.5?smoothstep(.021,.127,water):smoothstep(.04,.19,water);
        source=mix(source,flood,cover*.97);
      }
      if(mode>.5){
        source=mix(vec3(grey*.32),source,.19);
        if(mode<1.5){
          vec3 risk=mix(vec3(.03,.68,.89),vec3(.99,.61,.085),smoothstep(.12,.17,water));
          risk=mix(risk,vec3(.97,.112,.074),smoothstep(.4,.5,water));
          source=mix(source,risk,smoothstep(.018,.055,water)*.93);
        }
      }
      diffuseColor.rgb=source;
   `)
 }
 const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true
 mesh.userData.water=(depth,mode,next)=>{
   for(let i=0;i<pos.count;i++){
     pos.setY(i,g.wet[i]===2?-2:g.ground[i]+(mode===0?depth[i]:0))
     rise.array[i]=(mode===0&&g.wet[i]!==2)?next[i]-depth[i]:0
   }
   rise.needsUpdate=pos.needsUpdate=true
 }
 return mesh
}
export const common=`
uniform sampler2D depths;
uniform float mode,clock;
vec4 readGrid(vec2 uv){return texture2D(depths,(vec2(uv.x,1.-uv.y)*vec2(240.,220.)+.5)/vec2(241.,221.));}
float hash(vec2 p) {
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
`
// Keep these material uniforms separate from the sky and river's shared code.
export function patch(s){return s.replace('#include <common>','#include <common>\n'+common+'uniform float detail, change, storm; uniform vec3 zone;\n')}
// Aggregate facades and roof triangles. Each wall has local coordinates in
// metres for doors, window bays, parapets and stonework at any viewing angle.
export function city(data,g,uniforms,eaves){
 const pos=[],idx=[],attr=[],col=[],xy=[],anchor=[],color=new T.Color()
 const roofColors=[0x796b60,0x93806d,0xa26347,0xa8a7a5,0x85817a,0xbdb7aa,0x868583,0xaf9f90,0x697479,0xbaa998,0xa29584]
 const brick=[0x955942,0xa9644c,0xb47250,0xc4916d,0xa45542,0xab6d4b,0x965343,0xc69571,0xb8835e]
 const stucco=[0xf1ce9b,0xe4d2b9,0xeadfc8,0xe4b581,0xd2c6ab,0xcdb49f,0xc49775,0xe1d8c9,0xc4bbaa,0xecdfa9,0xd2b58e,0xe9c2a7]
 let ax,az
 function point(x,y,z,u,v,id,h,cx,cz){
   anchor.push(ax,az)
   pos.push(x,y,z);attr.push(u,v,id,h);col.push(color.r,color.g,color.b);xy.push(cx,cz)
 }
 const extras=[]
 for(const [buildingIndex,b] of data.buildings.entries()){
   const p=b.p, [x,z]=centroid(p),len=p.length
   if(len<3)continue
   let area=0
   for(let i=0;i<len;i++){
    const a=p[i],c=p[(i+1)%len];area+=a[0]*c[1]-c[0]*a[1]
   }
   const cw=area>0
   area=Math.abs(area*.5)
   if(area<4)continue
   ax=x;az=z
   const core=!g.pin&&Math.abs(x)<740&&z<230&&z>-800
   const hotel=/Hotel|Marriott|Savannah Riverfront|Resort|Suites/.test(b.n)||b.k==='hotel'
   const industrial=area>1900&&!core&&!hotel
   let h=b.h|| (hotel?23:industrial?10:area<48?3.4:core?choice([9.5,10,12,13,14,17,19]):choice([5,6,7.5,8,8,10,11]))
   if(/Convention Center/.test(b.n))h=22
   if(b.n==='Marriott Savannah Riverfront')h=28
   if(b.n==='The Cathedral of Saint John the Baptist')h=23
   if(!g.pin&&z<-680&&x>0&&x<400&&area>1500)h=48
   const index=g.cell(x,z),u=(index%g.w+.5)/g.w,v=(Math.floor(index/g.w)+.5)/g.h
   const base=g.height(x,z),top=base+h,seed=rand()*100+1
   // Keep the actual rendered elevation, including seeded and landmark heights.
   if(eaves)eaves[buildingIndex]=top
   const style=industrial||h<4?-1:seed
   const pitched=area<360&&len<=6&&!core&&h>4&&rand()<.78
   color.set(choice(industrial?[0x989892,0xb8b8b5,0xc3bcad]:rand()<(core?.6:.32)?brick:stucco))
   if(b.n==='Savannah City Hall')color.set(0xe1d1bd)
   for(let i=0;i<len;i++){
     const a=p[i],c=p[(i+1)%len],l=Math.hypot(a[0]-c[0],a[1]-c[1])
     if(l<.01)continue
     const steps=Math.max(1,Math.round(l/(industrial?5.5:3.2))),off=pos.length/3
     const a0=g.height(...a)-1.2,a1=g.height(...c)-1.2
     point(a[0],a0,a[1],0,a0-base,style,h,u,v);point(c[0],a1,c[1],steps,a1-base,style,h,u,v)
     point(a[0],top,a[1],0,h,style,h,u,v);point(c[0],top,c[1],steps,h,style,h,u,v)
     if(cw)idx.push(off,off+2,off+1,off+2,off+3,off+1)
     else idx.push(off,off+1,off+2,off+2,off+1,off+3)
   }
   color.set(choice(pitched?[0x655f5b,0x566268,0x78655d,0x786057,0x874d3e]:roofColors))
   const off=pos.length/3
   for(const a of p)point(a[0],top,a[1],a[0],a[1],0,h,u,v)
   if(pitched){
     point(x,top+Math.min(3,Math.sqrt(area)*.2),z,x,z,0,h,u,v)
     for(let i=0;i<len;i++)idx.push(off+i,off+len,off+(i+1)%len)
     if(!cw)for(let k=idx.length-len*3;k<idx.length;k+=3)[idx[k],idx[k+1]]=[idx[k+1],idx[k]]
   }else{
     const triangles=earcut(p.flat())
     for(let i=0;i<triangles.length;i+=3)idx.push(off+triangles[i],off+triangles[i+2],off+triangles[i+1])
     if(area>165&&Math.hypot(x,z)<1550){
       if(area>280&&Math.hypot(x,z)<1050)for(let i=0;i<p.length;i++){
         const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
         if(len>2)extras.push([(a[0]+b[0])/2,top+.39,(a[1]+b[1])/2,len,.9,.59,-Math.atan2(dz,dx),0xdbc7a9])
       }
       for(let j=0;j<Math.min(6,Math.ceil(area/350));j++) {
         const size=1.2+rand()*2.45
         extras.push([x+(rand()-.5)*Math.sqrt(area)*.5,top+.57,z+(rand()-.5)*Math.sqrt(area)*.5,size,1.25,size*.78,-.34,choice([0xc7c5b7,0x555b5e,0xb7b1a5,0x8d9394])])
       }
     }
   }
 }
 const geo=new T.BufferGeometry()
 for(let [key,vals,n] of [['position',pos,3],['color',col,3],['vwall',attr,4],['centerUV',xy,2],['anchor',anchor,2]])
  geo.setAttribute(key,new T.Float32BufferAttribute(vals,n))
 geo.setIndex(idx);geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms)
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
     attribute vec4 vwall; attribute vec2 centerUV; attribute vec2 anchor;
     varying vec4 feature; varying vec2 sampleUV; varying vec2 buildingCenter;`).replace('#include <begin_vertex>',`
     #include <begin_vertex>
     feature=vwall; sampleUV=centerUV; buildingCenter=anchor;`)
   shader.fragmentShader=patch(shader.fragmentShader).replace('#include <color_fragment>',`
     #include <color_fragment>
     float kind=feature.z, h=feature.w;
     vec3 baseColor=diffuseColor.rgb;
     if(kind>0.){
       float levels=max(1.,floor(h/3.62+.5));
       vec2 grid=vec2(feature.x,feature.y*levels/h);
       vec2 edge=abs(fract(grid)-.5);
       vec2 aa=max(fwidth(grid)*.54,vec2(.008));
       vec2 pane=1.-smoothstep(vec2(.218,.28)-aa,vec2(.218,.28)+aa,edge);
       float light=hash(floor(grid)+vec2(kind));
       float top=h-feature.y;
       vec3 glass=mix(vec3(.025,.047,.061),vec3(.117,.192,.205),light);
       if(mode<.5 && detail>.5){
         // The wall is parameterized in bays and floors. Suppress fine trim
         // when the projected bay is too small to sample it consistently.
         float closeUp=1.-smoothstep(.037,.14,max(aa.x,aa.y));
         float glow=smoothstep(.90-.035*storm,.98-.035*storm,light);
         float facing=clamp(abs(dot(normalize(vViewPosition),normalize(vNormal))),0.,1.);
         glass+=vec3(.10,.18,.225)*pow2(1.-facing);
         glass=mix(glass,vec3(.81,.42,.125),glow);
         if(closeUp>.005){
           if(baseColor.r>1.82*baseColor.g){
             vec2 brick=vec2(feature.x*9.,feature.y*6.25);
             brick.x+=.5*mod(floor(brick.y),2.);
             vec2 joint=smoothstep(vec2(.33,.30),vec2(.50),abs(fract(brick)-.5));
             float relief=1.-smoothstep(.015,.05,max(aa.x,aa.y));
             vec3 clay=baseColor*(.86+.28*hash(floor(brick)+kind));
             vec3 stone=mix(clay,vec3(.62,.49,.37),.19*max(joint.x,joint.y));
             baseColor=mix(baseColor,stone,relief);
           }
           vec2 bars=1.-smoothstep(vec2(.013,.019),vec2(.013,.019)+aa,edge);
           float sash=max(bars.x,bars.y)*closeUp;
           glass=mix(glass,vec3(.51,.47,.37),sash*.77);
           glow*=1.-sash;
           float lintel=(1.-smoothstep(.25,.28,edge.x))*
             (1.-smoothstep(.025,.06,abs(fract(grid.y)-.82)));
           baseColor=mix(baseColor,vec3(.79,.70,.53),lintel*.55*closeUp);
           float shutter=smoothstep(.24,.275,edge.x)*(1.-smoothstep(.35,.375,edge.x))*
             (1.-smoothstep(.26,.3,edge.y))*step(.56,fract(kind))*(1.-step(21.,h));
           baseColor=mix(baseColor,vec3(.037,.082,.069),shutter*closeUp*.87);
         }
         totalEmissiveRadiance+=vec3(.66,.32,.08)*glow*pane.x*pane.y*step(0.,feature.y);
       }else{
         glass=mix(glass,vec3(1.,.66,.28),step(.92,light)*.82);
       }
       vec2 sill=1.-smoothstep(vec2(.25,.305)-aa,vec2(.25,.305)+aa,edge);
       baseColor=mix(baseColor,vec3(.64,.58,.48),sill.x*sill.y*.66);
       baseColor=mix(baseColor,glass,pane.x*pane.y*step(0.,feature.y));
       baseColor*=.63+.37*smoothstep(0.,6.,feature.y);
       if(top<.39)baseColor=mix(baseColor,vec3(.8,.74,.65),.59);
       else if(top<.74)baseColor*=.48;
       if(edge.y>.463)baseColor*=.89;
     }else if(kind==0.){
       baseColor*=.84+.16*noise(feature.xy*.52);
       if(mode<.5 && detail>.5){
         // Standing seams on larger roofs. Fade distant lines to avoid shimmer.
         vec2 sheet=mat2(.94868,-.31623,.31623,.94868)*feature.xy;
         float seam=abs(fract(sheet.x*.72)-.5);
         float width=max(.01,fwidth(sheet.x)*.38);
         float seamFade=1.-smoothstep(.045,.18,width);
         float roofing=1.-smoothstep(.014,.014+width,seam);
         baseColor*=1.+seamFade*(roofing*.32+.08*hash(floor(sheet*vec2(.72,.10)))-.04);
       }
     }
     if(mode>.5){
       vec4 impact=texture2D(depths,sampleUV);
       float dep=impact.g;
       vec3 risk=mix(vec3(1.,.62,.08),vec3(1.,.12,.048),smoothstep(.36,.51,dep));
       baseColor=mix(vec3(dot(baseColor,vec3(.2,.6,.2))*.52),baseColor,.25);
       if(mode<1.5&&impact.a>.5)baseColor=mix(baseColor,risk,.92);
       if(mode<1.5&&impact.b>.5)baseColor=vec3(.32,1.,.14);
     }else if(change>.5 && (zone.z<0. || distance(buildingCenter,zone.xy)<=zone.z)){
       // The flags encode exact exposure comparisons before depth quantization.
       vec4 impact=texture2D(depths,sampleUV);
       if(impact.a>.5 || impact.b>.5){
         vec3 accent=impact.a>.5?vec3(1.,.305,.045):vec3(.51,1.,.16);
         float roof=kind==0.?1.:.26;
         baseColor=mix(baseColor,accent*.52,roof);
         totalEmissiveRadiance+=accent*.69*roof;
       }
     }
     diffuseColor.rgb=baseColor;
   `).replace('#include <common>',`#include <common>
   varying vec4 feature; varying vec2 sampleUV; varying vec2 buildingCenter;`)
 }
 const group=new T.Group(),mesh=new T.Mesh(geo,mat)
 mesh.castShadow=mesh.receiveShadow=true;group.add(mesh,boxes(extras))
 return group
}
// One illustrative story on the original footprint. The new deck is above
// both the pitched ridges (at most 3 m) and the flat-roof equipment.
export function rooftopStories(data,eaves,indices,natural=false){
 const pos=[],colors=[],faces=[],color=new T.Color()
 function vertex(x,y,z){
   pos.push(x,y,z);colors.push(color.r,color.g,color.b)
 }
 for(const id of indices){
   const y=eaves[id]
   if(!Number.isFinite(y))continue
   const p=data.buildings[id].p,top=y+4.35
   const off=pos.length/3
   color.set((natural?[0x77655a,0x8b5641,0x6b7575]:[0x19c4b4,0x20bbae,0x23cabb])[id%3])
   for(const [x,z] of p)vertex(x,top,z)
   for(const i of earcut(p.flat()))faces.push(off+i)
   for(let i=0;i<p.length;i++){
     const [x,z]=p[i],[u,v]=p[(i+1)%p.length],dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
     if(len<.01)continue
     // Baked facade contrast and alternating lit bays need no texture or
     // per-window lights. No random draws, so replaying a turn is stable.
     const light=.65+.35*Math.abs(dz+.4*dx)/(len*Math.hypot(1,.4))
     function panel(a,b,bottom,roof,tint,shade=1){
       const k=pos.length/3
       color.set(tint).multiplyScalar(shade)
       vertex(x+dx*a,y+bottom,z+dz*a);vertex(x+dx*b,y+bottom,z+dz*b)
       vertex(x+dx*a,y+roof,z+dz*a);vertex(x+dx*b,y+roof,z+dz*b)
       faces.push(k,k+1,k+2,k+2,k+1,k+3)
     }
     panel(0,1,0,.87,natural?0xaf775b:0x124552,light)
     panel(0,1,3.24,3.91,natural?0x976048:0x135865,light)
     panel(0,1,3.91,4.35,natural?0xe3c598:0x92ffee)
     const bays=Math.max(1,Math.round(len/3.4))
     for(let j=0;j<bays;j++){
       panel(j/bays,(j+.16)/bays,.87,3.24,natural?0xc78c62:0x0a3443,light)
       panel((j+.16)/bays,(j+1)/bays,.87,3.24,
         (id+i+j*7)%5===0?(natural?0xe8c785:0xc6fff1):(natural?0x365560:0x32cfc4),light)
     }
   }
 }
 if(!faces.length)return null
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(faces)
 return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}
export function boxes(items){
 const inst=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),items.length)
 const obj=new T.Object3D()
 items.forEach(([x,y,z,w,h,d,r,c],i)=>{
   obj.position.set(x,y,z);obj.rotation.y=r;obj.scale.set(w,h,d);obj.updateMatrix()
   inst.setMatrixAt(i,obj.matrix);inst.setColorAt(i,new T.Color(c))
 })
 inst.castShadow=inst.receiveShadow=true
 return inst
}
export function grove(g,pixels,geoData,uniforms){
 const trees=[],trunks=[]
 for(let i=0;i<145000;i++){
   let x=(rand()-.5)*4700,z=rand()*4300-1950
   const core=i<36000
   if(core){x=(rand()-.5)*1820;z=rand()*1840-660}
   if(Math.hypot(x,z)>1700&&rand()<.52)continue
   let ix=Math.floor((x+2400)*4096/4800),iz=Math.floor((z+2000)*3755/4400)
   let off=4*(iz*4096+ix),r=pixels[off],v=pixels[off+1],b=pixels[off+2]
   if(g.pin&&g.height(x,z)<1.6)continue
   if(g.wet[g.cell(x,z)]||v<25||v>144||v<r*(core?.96:1.04)||v<b*(core?1.065:1.16)||v-r<(core?-2:5))continue
   if(v>112&&rand()>.19)continue
   if(core&&rand()>.42)continue
   let y=g.height(x,z),h=rand()*7+9
   const tint=choice([0x44612d,0x456131,0x698238,0x496930,0x2b5333,0x597838,0x385a26,0x759141,0x3b5424,0x28553d])
   let radius=rand()*3.3+5.3
   trunks.push([x,y+h*.35,z,.64,h*.73,.64,0,0x5a4a31])
   trees.push([x,y+h*.8,z,radius,h*.47,tint])
   if(Math.hypot(x,z)<1400)trees.push([x+radius*.5,y+h*.7,z-2,radius*.77,h*.35,tint])
 }
 for(let {p,n} of geoData.parks){
   if(!n||!(/Square|Park/.test(n)))continue
   const [cx,cz]=centroid(p)
   if(Math.hypot(cx,cz)>1850)continue
   for(let i=0;i<p.length;i++){
     let a=p[i],b=p[(i+1)%p.length],d=Math.hypot(a[0]-b[0],a[1]-b[1])
     for(let j=0;j<d;j+=10+rand()*8){
       let x=(a[0]+(b[0]-a[0])*j/d)*.87+cx*.13,z=(a[1]+(b[1]-a[1])*j/d)*.87+cz*.13
       let y=g.height(x,z),h=rand()*6+11
       if(g.wet[g.cell(x,z)]||rand()<.12)continue
       trunks.push([x,y+h*.35,z,.74,h*.73,.74,0,0x52452e])
       for(let k=0;k<3;k++)
          trees.push([x+rand()*6-3,y+h*.78+rand()*3,z+rand()*6-3,5.1+rand()*3,h*.36,choice([0x698d38,0x518038,0x406227,0x4b6926])])
     }
   }
 }
 const geo=new T.IcosahedronGeometry(1,0)
 const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),trees.length)
 const obj=new T.Object3D()
 trees.forEach(([x,y,z,r,h,tint],i)=>{
   obj.position.set(x,y,z);obj.rotation.set(rand()*.52,rand()*6,rand()*.35)
   obj.scale.set(r,h,r*.94);obj.updateMatrix()
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(tint))
 })
 mesh.castShadow=mesh.receiveShadow=true
 // Cluster the foliage visually without multiplying the tree triangle count.
 mesh.material.onBeforeCompile=shader=>{
   shader.uniforms.detail=uniforms.detail
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   varying vec3 leafPosition;`).replace('#include <begin_vertex>',`#include <begin_vertex>
   leafPosition=(instanceMatrix*vec4(transformed,1.)).xyz;`)
   shader.fragmentShader=patch(shader.fragmentShader).replace('#include <common>',`#include <common>
   varying vec3 leafPosition;`).replace('#include <color_fragment>',`#include <color_fragment>
   if(detail>.5){
     vec2 p=leafPosition.xz+leafPosition.y*vec2(.34,.68);
     float n=noise(p*.8)*.6+.4*noise(leafPosition.xy*1.8);
     diffuseColor.rgb*=.62+n*n*1.75;
   }`)
 }
 const group=new T.Group();group.add(mesh,boxes(trunks));return group
}
// Single merged mesh for the cable stayed bridge, City Hall cupola,
// Plant Riverside chimneys and the cathedral spires.
export function landmarks(g){
 const parts=[],up=new T.Vector3(0,1,0)
 function put(geo,color,x,y,z){
   if(geo.index)geo=geo.toNonIndexed()
   geo.deleteAttribute('uv')
   geo.translate(x,y,z)
   const attr=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3),c=new T.Color(color)
   for(let i=0;i<attr.count;i++)attr.setXYZ(i,c.r,c.g,c.b)
   geo.setAttribute('color',attr);parts.push(geo)
 }
 const tower=0xdfdac9,metal=0xb1b6ae
 function beam(a,b,w,d,c=tower){
   let dir=new T.Vector3(...b).sub(new T.Vector3(...a))
   let geo=new T.BoxGeometry(w,dir.length(),d)
   geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
   put(geo,c,...a.map((v,i)=>(v+b[i])*.5))
 }
 function cylinder(x,y,z,r1,r2,h,c){
   put(new T.CylinderGeometry(r2,r1,h,16),c,x,y+h/2,z)
 }
 function bridge(t,y,side=0){return [-745.5+.573*t+.819*side,y,-1107-.819*t+.573*side]}
 const grade=t=>61-.000050*t*t
 for(let t=-900;t<1000;t+=20){
   const y=grade(t),y2=grade(t+20)
   beam(bridge(t,y),bridge(t+20,y2),28,4,metal)
   for(let s of [-13,0,13])beam(bridge(t,y+2.4,s),bridge(t+20,y2+2.4,s),.95,1.15)
   for(let s of [-6,6])beam(bridge(t,y+2.2,s),bridge(t+20,y2+2.2,s),12,.25,0x616a6f)
   if(Math.abs(t)>350&&t%80===0)
    for(let s of [-8,8])beam(bridge(t,-2,s),bridge(t,y,s),4.2,5.7)
 }
 for(let t of [-168,168]){
   for(let side of [-1,1]){
     beam(bridge(t,-3,side*17),bridge(t,64,side*16),6,5)
     beam(bridge(t,64,side*16),bridge(t,129,side*5),5.6,4.8)
     for(let n=1;n<16;n++)for(let dir of [-1,1]){
       let to=t+dir*n*10.6
       beam(bridge(t,87+n*2.6,side*(12-n*.43)),bridge(to,grade(to)+2,side*12.6),.36,.36,0xeee7d6)
     }
   }
   for(let [y,d] of [[15,18],[58,18],[123,7]])beam(bridge(t,y,-d),bridge(t,y,d),4.8,5)
 }
 let y=g.height(7,-293)+20
 cylinder(7,y,-293,8,7,5,0xdac9ab);cylinder(7,y+5,-293,6.3,6.3,6,0x746354)
 for(let i=0;i<12;i++)cylinder(7+6.5*Math.cos(i*.524),y+5,-293+6.5*Math.sin(i*.524),.74,.74,6,0xffebcb)
 cylinder(7,y+11,-293,7.8,7.8,1.5,0xeac384)
 put(new T.SphereGeometry(7.2,24,12,0,Math.PI*2,0,Math.PI/2),0xffbb38,7,y+12,-293)
 cylinder(7,y+18,-293,1.55,1,3.7,0xffce54)
 cylinder(7,y+21,-293,1.2,.09,4.5,0xd69729)
 for(let i=0;i<2;i++){
   const x=-410+i*31,z=-539+i*17
   cylinder(x,12,z,5,3.8,38,0x89432b); cylinder(x,50,z,4.35,4.35,1.6,0x413938)
 }
 for(const [x,z] of [[-1.3,554.2],[-6.6,571.3]]){
    put(new T.BoxGeometry(8,27,8).rotateY(-.30),0xffedd6,x,34,z)
    cylinder(x,47,z,6,.2,23,0x377b70)
    cylinder(x,70,z,.34,.34,3,0xd5b47e)
 }
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}))
 mesh.castShadow=mesh.receiveShadow=true;return mesh
}

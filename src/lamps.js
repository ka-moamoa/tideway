import * as T from 'three'
import {roadWidth} from './streets.js'
import {gridShader} from './gridLight.js'

// A single channel follows the same 4.8 × 4.4 km UVs as the terrain.
// Shading the terrain itself keeps pools on hillsides and rising water,
// including both halves of a comparison. No shadow maps per streetlight.
export const lampGround=`
uniform sampler2D lampMap;
uniform float lampLevel;
vec3 lampGlow(vec2 uv,float water,float dist){
  if(lampLevel<=0.)return vec3(0.);
  // This surface is shared by both plans and all hours. Never bake a
  // temporary outage into the atlas or leave its glow on the water.
  float pool=texture2D(lampMap,uv).r*gridSupply(vec2(4800.*uv.x-2400.,2400.-4400.*uv.y));
  float wet=smoothstep(.025,.18,water);
  float strength=pool*lampLevel*(1.-.52*wet)*(1.-.32*smoothstep(750.,2350.,dist));
  return vec3(.154,.074,.019)*strength*(.62+.38*pool);
}
vec3 lampGlow(vec2 uv,float water,float dist,vec3 surface){
  // Keep pale crosswalks and the verge brighter than asphalt. Once a
  // road goes underwater its submerged paint no longer drives the light.
  float albedo=dot(surface,vec3(.28,.6,.12));
  float reflectance=.79+1.23*smoothstep(0.,.63,albedo);
  return lampGlow(uv,water,dist)*mix(reflectance,1.,smoothstep(.015,.1,water));
}
`

// Keep a temporary spatial index for rejecting poles in cross streets,
// occupied lots and water, and for spacing out successive short links.
function clearance(g,geo){
 const bins=new Array(g.N)
 function index(value,x,z,u,v,pad){
   const a=g.cell(Math.min(x,u)-pad,Math.min(z,v)-pad)
   const b=g.cell(Math.max(x,u)+pad,Math.max(z,v)+pad)
   for(let j=Math.floor(a/g.w);j<=Math.floor(b/g.w);j++)
     for(let i=a%g.w;i<=b%g.w;i++)(bins[i+j*g.w]??=[]).push(value)
 }
 for(const {p} of geo.buildings){
   let x=Infinity,z=Infinity,u=-Infinity,v=-Infinity
   for(const [a,b] of p){x=Math.min(x,a);z=Math.min(z,b);u=Math.max(u,a);v=Math.max(v,b)}
   if(p.length)index({p},x,z,u,v,0)
 }
 function occupied(p,x,z){
   let inside=false
   for(let i=0,j=p.length-1;i<p.length;j=i++){
     const [a,b]=p[i],[u,v]=p[j]
     if((z<b)!==(z<v)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
   }
   return inside
 }
 for(const road of g.network.links){
   if(road.b)continue
   const r=roadWidth(road)*.5+.21
   for(let i=1;i<road.p.length;i++){
     const [x,z]=road.p[i-1],[u,v]=road.p[i],dx=u-x,dz=v-z
     index({x,z,dx,dz,r2:r*r,len:dx*dx+dz*dz},x,z,u,v,r)
   }
 }
 return (x,z)=>{
   const at=g.cell(x,z)
   if(g.wet[at]||x<g.x0||z<g.z0||x>g.x0+(g.w-1)*g.S||z>g.z0+(g.h-1)*g.S)return false
   for(const b of bins[at]||[]){
     if(b.p){if(occupied(b.p,x,z))return false;continue}
     const a=x-b.x,c=z-b.z
     const q=b.len?Math.min(1,Math.max(0,(a*b.dx+c*b.dz)/b.len)):0
     if((a-q*b.dx)**2+(c-q*b.dz)**2<b.r2)return false
   }
   index({x,z,dx:0,dz:0,r2:13**2},x,z,x,z,13)
   return true
 }
}

function streetLights(g,geo,parks){
 const clear=clearance(g,geo)
 const poles=[],points=[],power=[]
 // At 2.5 m per sample the mask costs 3.2 MiB before mipmaps.
 const w=1920,h=1760,mask=new Uint8Array(w*h)
 function lamp(x,y,z,level,radius,dx=1,dz=0,offset=0){
   points.push(x,y,z)
   power.push(level,0)
   // Bias the pool slightly from curb to road, with its long axis along
   // the carriageway. Store row zero at the south edge, like vMapUv.
   const u=(x-dz*offset+2400)/2.5-.5,v=(2400-z-dx*offset)/2.5-.5
   const size=radius/2.5
   for(let j=Math.max(0,Math.ceil(v-size));j<=v+size&&j<h;j++){
     for(let i=Math.max(0,Math.ceil(u-size));i<=u+size&&i<w;i++){
       const cross=(u-i)*dz+(v-j)*dx
       const r2=((i-u)**2+(j-v)**2+.62*cross*cross)/(size*size)
       if(r2>=1)continue
       const k=i+j*w
       mask[k]=Math.min(255,mask[k]+Math.round(246*level*(1-r2)**3))
     }
   }
 }
 for(const [x,z] of parks?.lamps||[])lamp(x,g.height(x,z)+3.82,z,.81,10)
 for(const [x,y,z] of parks?.riverLights||[])lamp(x,y,z,1,12)
 // The elevated deck and tower beacons share the sprite pass but never
 // cast a road-shaped pool directly onto the river below.
 for(const [x,y,z,level] of parks?.bridgeLights||[]){
   points.push(x,y,z)
   power.push(Math.abs(level),Math.sign(level))
 }
 // The presence, side and spacing of lamps are illustrative. Use existing
 // map geometry for placement, without modifying road links or incidents.
 for(const [id,link] of g.network.links.entries()){
   if(link.b||link.k==='service')continue
   const {p}=link,half=roadWidth(link)*.5,major=half>5
   let length=0
   for(let i=1;i<p.length;i++)length+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])
   const spacing=g.pin?(major?49:72):(major?29:36)
   const n=Math.round(length/spacing)
   let along=0,k=0
   for(let i=1;i<p.length&&k<n;i++){
     const [x,z]=p[i-1],a=p[i][0]-x,b=p[i][1]-z,len=Math.hypot(a,b)
     if(!len)continue
     const dx=a/len,dz=b/len
     while(k<n&&(k+.5)*length/n<=along+len){
       const t=(k+.5)*length/n-along
       const side=link.o||((id+k)&1)?1:-1
       k++
       for(const sign of [side,-side]){
         const u=x+t*dx-sign*(half+.55)*dz,v=z+t*dz+sign*(half+.55)*dx
         if(!clear(u,v))continue
         const y=g.height(u,v),height=major?6.58:4.86
         poles.push(u,y,v,height)
         const energy=(major?1:.80)+.08*Math.sin(id*31+k*9)
         lamp(u,y+height,v,energy,major?18:14,dx,dz,-sign*(major?2.4:1.5))
         break
       }
     }
     along+=len
   }
 }
 const map=new T.DataTexture(mask,w,h,T.RedFormat)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return {map,poles,points,power}
}

// One sprite batch covers both nearby lanterns and distant bands of light.
// Move the glowing center to the front of the glass, never through a wall.
function flares(points,power,level,gridUniforms){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('lamp',new T.Float32BufferAttribute(power,2))
 const viewport=new T.Vector4(),rows={value:800}
 const mat=new T.ShaderMaterial({
   uniforms:{rows,level,...gridUniforms},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
   ${gridShader}
   attribute vec2 lamp;
   uniform float rows,level;
   varying vec3 light;
   void main(){
     float supply=gridSupply(position.xz);
     if(supply<=0.){
       gl_Position=vec4(2.,2.,2.,1.);
       gl_PointSize=1.;
       return;
     }
     vec4 p=modelViewMatrix*vec4(position,1.);
     float range=length(p.xyz);
     p.z+=.66;
     gl_Position=projectionMatrix*p;
     float scale=rows*.5*projectionMatrix[1].y/max(1.,-p.z);
     float bridge=abs(lamp.y);
     float size=clamp(9.*scale,12.+bridge*4.,102.);
     float fogDistance=range-max(0.,abs(cameraPosition.y)-430.);
     float fog=1.-smoothstep(450.+930.*bridge,2770.+530.*bridge,fogDistance);
     float power=mix(.55+.45*smoothstep(.15,1.5,scale),1.,bridge);
     light=vec3(lamp.x*level*supply*fog*power,min(1.,size/(24.+7.*bridge)),lamp.y);
     gl_PointSize=size;
   }`,
   fragmentShader:`
   varying vec3 light;
   void main(){
     vec2 q=gl_PointCoord*2.-1.;
     float r=dot(q,q);
     float core=exp2(-r*190.*light.y*light.y);
     float halo=.43*exp2(-r*38.)+.18*exp2(-r*6.);
     vec3 c=vec3(1.,.85,.54)*core+vec3(1.,.53,.14)*halo;
     if(light.z<0.)c=vec3(1.,.12,.05)*core+vec3(1.,.04,.012)*halo;
     gl_FragColor=vec4(c*light.x,1.);
   }`
 })
 const mesh=new T.Points(geo,mat)
 mesh.onBeforeRender=renderer=>{rows.value=renderer.getCurrentViewport(viewport).w}
 mesh.renderOrder=1
 return mesh
}

// Turn a compact radial profile into one tapered post and lantern.
function posts(capacity,level,gridUniforms){
 const coords=[],indices=[],colors=[]
 const profile=[[.26,-.1],[.26,.09],[.18,.14],[.12,.15],[.085,.91],[.25,.93],[.34,1.069],[.47,1.07],[.04,1.134]]
 for(let i=0;i<profile.length;i++)for(let j=0;j<6;j++){
   const [r,y]=profile[i],angle=j*Math.PI/3
   coords.push(r*Math.cos(angle),y,r*Math.sin(angle))
   const k=i*6+j,l=i*6+(j+1)%6
   if(i>0)indices.push(k-6,k,l,l,l-6,k-6)
   if(i===5||i===6)colors.push(.99,.72,.37)
   else colors.push(.047,.075,.083)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,gridUniforms,{lightOn:level})
   // All vertices of a lantern use its pole base, even at a circuit edge.
   shader.vertexShader=gridShader+'\nvarying float postSupply;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     postSupply=gridSupply(instanceMatrix[3].xz);
   `)
   shader.fragmentShader='uniform float lightOn; varying float postSupply;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float lampGlass=lightOn*smoothstep(.4,.9,vColor.r);
     diffuseColor.rgb*=1.-.8*lampGlass*(1.-postSupply);
     totalEmissiveRadiance+=lampGlass*postSupply*vec3(.75,.44,.12);
   `)
 }
 const mesh=new T.InstancedMesh(geo,mat,capacity)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 return mesh
}

export function createLamps(scene,g,geo,parks,gridUniforms={}){
 const {map,poles,points,power}=streetLights(g,geo,parks)
 const group=new T.Group(),level={value:0},capacity=512
 const heads=flares(points,power,level,gridUniforms),stems=posts(capacity,level,gridUniforms)
 group.name='Streetlights';group.visible=false
 group.add(stems,heads);scene.add(group)
 const transform=new T.Matrix4()
 let lastX,lastZ,lastY,lastRadius
 function draw([x,z,d,yaw,pitch],detail,amount,visible=amount>0){
   group.visible=visible
   if(!visible)return
   level.value=amount
   heads.visible=amount>0
   // Poles below a pixel at this distance need only their glowing heads.
   const a=yaw*Math.PI/180,b=pitch*Math.PI/180
   const cx=x+d*Math.sin(a)*Math.cos(b),cz=z+d*Math.cos(a)*Math.cos(b),cy=d*Math.sin(b)
   const radius=detail?420:290
   stems.visible=cy<radius
   if(!stems.visible||cx===lastX&&cz===lastZ&&cy===lastY&&radius===lastRadius)return
   lastX=cx;lastZ=cz;lastY=cy;lastRadius=radius
   const maxR2=radius*radius-cy*cy
   let n=0
   for(let i=0;i<poles.length&&n<capacity;i+=4){
     const dx=poles[i]-cx,dz=poles[i+2]-cz
     if(dx*dx+dz*dz>=maxR2)continue
     transform.makeScale(1,poles[i+3],1).setPosition(poles[i],poles[i+1],poles[i+2])
     stems.setMatrixAt(n++,transform)
   }
   stems.count=n
   if(n)stems.instanceMatrix.needsUpdate=true
 }
 return {draw,map}
}

import {gridLighting} from './gridLight.js'
import {atmosphere} from './atmosphere.js'
import {createLamps} from './lamps.js'
import {grove} from './canopy.js'
import {createParks} from './parks.js'
import {createWalkers} from './walkers.js'
import trafficArchive from '../data/traffic.json'
import {createTraffic} from './traffic.js'
import {streetAtlas} from './streets.js'
import {fleet,districtMap,props} from './props.js'
import {neighborhoodLayer} from './neighborhoods.js'
import {incidentLayer,backupLights} from './incidentView.js'
import {details} from './details.js'
import {optics,riverOptics,waveTile} from './water.js'
import * as T from 'three'
import earcut from 'earcut'
import {bitmap,terrain,city,rooftopStories,landmarks,common,rand,boxes} from './geometry.js'
import {makeShip} from './ship.js'
import {tools,clamp} from './model.js'
const V=T.Vector3
const rad=Math.PI/180
const vertex=`
varying vec3 world;
varying vec4 projected;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 projected=projectionMatrix*viewMatrix*vec4(world,1.);
 gl_Position=projected;
}`
// Use the same atmospheric color at the sky, river and fog horizon.
const skyShader=`
varying vec3 world;
uniform float storm,detail;
uniform vec3 haze;
`+common+`
void main(){
  vec3 d=normalize(world-cameraPosition);
  float y=max(d.y,0.);
  vec2 uv=d.xz/(y+.072)*.62+vec2(clock*.024,clock*.006);
  float sun=max(dot(d,skySun),0.);
  float moon=max(dot(d,moonDir),0.);
  vec3 zenith=mix(vec3(.23,.57,.8),vec3(.094,.183,.267),storm);
  zenith=mix(zenith,vec3(.38,.32,.57),twilight*.83);
  zenith=mix(zenith,vec3(.018,.047,.124),afterDark);
  vec3 col=mix(haze,zenith,smoothstep(.0,.40,y));
  col+=vec3(.68,.24,.11)*twilight*pow(sun,8.);
  float cloud=0.;
  if(detail>.5){
    float fn=0.;
    float weight=.5;
    uv+=noise(.52*uv);
    for(int i=0;i<5;i++){
      fn+=weight*noise(uv);
      uv=mat2(1.6,1.2,-1.2,1.6)*uv+vec2(7.3,12.1);
      weight*=.5;
    }
    float cover=smoothstep(.34,.63,fn+storm*.13);
    vec3 soft=mix(vec3(1.,.952,.84),vec3(.67,.77,.86),smoothstep(.23,.76,fn));
    vec3 dark=mix(vec3(.64,.73,.79),vec3(.096,.181,.255),smoothstep(.22,.81,fn));
    cloud=cover*smoothstep(.004,.083,y);
    vec3 vapor=mix(soft,dark,storm);
    vapor=mix(vapor,vec3(.85,.37,.33)+vec3(.26,.28,.16)*sun,twilight*(.68+.23*sun));
    vapor=mix(vapor,vec3(.095,.143,.234)*(.63+.45*fn+.7*pow(moon,6.)),afterDark);
    col=mix(col,vapor,cloud);
    if(afterDark>.03){
      vec2 stars=d.xz*236./(1.+y);
      float star=hash(floor(stars));
      col+=vec3(.69,.81,1.)*smoothstep(.987,1.,star)*afterDark*(1.-storm)*(1.-cloud)
        *smoothstep(.065,.32,y)*(1.-smoothstep(.0,.24,length(fract(stars)-.5)));
    }
  }
  col+=smoothstep(0.,.05,y)*(1.-afterDark)*vec3(1.,.71,.32)*(pow(sun,10.)*.22+pow(sun,210.)*.4+smoothstep(.99974,.9999,sun))*(1.-storm);
  col+=vec3(.76,.86,1.)*afterDark*(1.-.89*storm)*(1.-.9*cloud)*
       (.11*pow(moon,18.)+.24*pow(moon,320.)+.89*smoothstep(.99976,.99985,moon));
  gl_FragColor=vec4(col,1.);
}`
const riverShader=`
varying vec3 world;
varying vec4 projected;
uniform sampler2D reflected;
uniform float storm,detail,inland;
uniform vec3 haze;
`+common+optics+riverOptics
function river(data,uniforms){
 const pos=[],indices=[]
 for(const {p,k} of data.water){
   if(k!=='river')continue
   const off=pos.length/3
   for(const [x,z] of p)pos.push(x,0,z)
   for(const i of earcut(p.flat()))indices.push(i+off)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(indices)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:vertex,fragmentShader:riverShader})
 return new T.Mesh(geo,mat)
}
function streetMap(g){
 const points=[],indices=[],colors=[],group=new T.Group()
 const links=g.network.links
 let start=[]
 for(let l of links){
   start.push(points.length/3)
   const p=l.p,w=l.k==='motorway'?5:3.2
   for(let j=1;j<p.length;j++){
     const [x,z]=p[j-1],dx=p[j][0]-x,dz=p[j][1]-z,d=Math.hypot(dx,dz)
     if(!d)continue
     const n=Math.ceil(d/10)
     for(let i=0;i<=n;i++){
       const a=x+dx*i/n,b=z+dz*i/n,h=g.height(a,b)+1.45,from=points.length/3
       points.push(a-w*dz/d,h,b+w*dx/d,a+w*dz/d,h,b-w*dx/d)
       if(i)indices.push(from-2,from-1,from,from,from+1,from-1)
     }
   }
 }
 start.push(points.length/3)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const color=new T.BufferAttribute(new Float32Array(points.length),3)
 geo.setAttribute('color',color);geo.setIndex(indices)
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.88,depthTest:false}))
 mesh.renderOrder=5;group.add(mesh)
 const pts=new T.BufferGeometry()
 const dots=new T.BufferAttribute(new Float32Array(g.network.nodes.length*3),3)
 pts.setAttribute('position',dots)
 const dotMesh=new T.Points(pts,new T.PointsMaterial({size:4.5,color:0xffdc77,depthTest:false,depthWrite:false,transparent:true,sizeAttenuation:false}))
 dotMesh.renderOrder=6;dotMesh.frustumCulled=false;group.add(dotMesh)
 let prev
 const tint=[0x69f6d6,0xff522c,0x9aa8b2].map(c=>new T.Color(c))
 function update(frame){
   if(frame===prev)return
   prev=frame
   for(let i=0;i<links.length;i++){
     const c=tint[links[i].b?2:frame.blocked[i]]
     for(let k=start[i];k<start[i+1];k++)color.setXYZ(k,c.r,c.g,c.b)
   }
   color.needsUpdate=true
   let count=0
   for(const i of frame.lost){const {x,z}=g.network.nodes[i];dots.setXYZ(count++,x,g.height(x,z)+2,z)}
   pts.setDrawRange(0,count);dots.needsUpdate=true
 }
 return {group,update}
}
function rainSystem(){
 const geo=new T.BufferGeometry(),v=[]
 for(let i=0;i<3300;i++){
  const x=rand()*420-210,y=rand()*300-150,z=rand()*420-210
  v.push(x,y,z,x,y,z)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 const mat=new T.LineBasicMaterial({color:0xdceffe,opacity:0,transparent:true,depthWrite:false,fog:false})
 const fall={value:0}
 mat.onBeforeCompile=shader=>{
   shader.uniforms.fall=fall
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
    uniform float fall;`).replace('#include <begin_vertex>',`#include <begin_vertex>
    float stepY=mod(150.-position.y+fall*51.,300.);
    stepY+=float(gl_VertexID%2)*3.65;transformed.x+=.264*stepY;
    transformed.y=150.-stepY;
    transformed.z+=.042*stepY;`)
 }
 const rain=new T.LineSegments(geo,mat)
 return {rain,update(cam,time,amount){
   rain.visible=amount>.015
   if(!rain.visible)return
   rain.position.copy(cam.position)
   rain.position.addScaledVector(cam.getWorldDirection(new V()),85)

   rain.material.opacity=Math.min(.28,amount*.28);fall.value=time
 }}
}
const downtown=[-98,-350,810,52,14.55]
const tourCity=[downtown,[-52,-399,545,67,11.75],[34,-302,406,119,17],[-337,345,712,203,28],[-551,730,490,192,54],[-119,793,1120,79,31],[95,-182,695,2,23]]
const tween=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f)
export function createScene(el,g,geo,images,cb){
 // Keep flights, shader time and the simulation clock on the same timeline.
 let heldAt=null,excluded=0
 const start=()=>((heldAt??performance.now())-excluded)/1000
 function hold(paused){
   if(paused&&heldAt===null)heldAt=performance.now()
   if(!paused&&heldAt!==null){
     excluded+=performance.now()-heldAt
     heldAt=null
   }
 }
 const home=g.pin?[-272,381,1170,32,24]:downtown
 const shots=g.pin?[home,[-430,355,875,62,28],[8,440,405,111,26],[68,849,630,162,16],[606,452,1020,228,29],[-680,303,1310,303,48]]:tourCity
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 el.append(renderer.domElement)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,2,13000)
 const mobile=matchMedia('(max-width:730px)').matches
 const mirror=cam.clone(),target=new T.WebGLRenderTarget(mobile?384:768,mobile?256:448)
 function field(){
   const raw=new Uint8Array(g.N*4),tex=new T.DataTexture(raw,g.w,g.h,T.RGBAFormat)
   tex.magFilter=tex.minFilter=T.LinearFilter
   const mv=new Uint8Array(g.N*4),motion=new T.DataTexture(mv,g.w,g.h,T.RGBAFormat)
   motion.magFilter=motion.minFilter=T.LinearFilter
   return {raw,tex,mv,motion}
 }
 const right=field()
 let left=null,divide=null,quality='auto',automatic=!mobile
 const parks=createParks(g,geo)
 const accents=details(g,geo,parks.riverLights)
 const skyline=g.pin?new T.Group():landmarks(g,parks.bridgeLights)
 const gridLights=gridLighting()
 const lamps=createLamps(scene,g,geo,parks,gridLights.uniforms)
 const uniforms={...gridLights.uniforms,lampMap:{value:lamps.map},lampLevel:{value:0},afterDark:{value:0},twilight:{value:0},occupancy:{value:0},skySun:{value:new V()},moonDir:{value:new V()},
   parkMap:{value:parks.map},parkBasis:{value:parks.basis},streetData:{value:streetAtlas(g.network,g.pin,parks)},waves:{value:waveTile()},motion:{value:right.motion},inland:{value:0},envMapWater:{value:target.texture},pixels:{value:new T.Vector2()},groundPlane:{value:0},bow:{value:new V(1e5,1e5,0)},streaks:{value:1},blendTime:{value:0},clock:{value:0},depths:{value:right.tex},reflected:{value:target.texture},
   mode:{value:0},storm:{value:.55},zone:{value:new V(0,0,-1)},detail:{value:+automatic},change:{value:0},haze:{value:new T.Color(.76,.83,.85)}}
 const sky=new T.Mesh(new T.SphereGeometry(9500,36,16),new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:skyShader,side:T.BackSide,depthWrite:false}))
 sky.renderOrder=-100
 scene.fog=new T.Fog(0xc0d3d7,505,2990)
 const hemi=new T.HemisphereLight(0xfff6ea,0x8eabcb,1.28)
 const sun=new T.DirectionalLight(0xffe4bb,2.28)
 sun.position.set(-780,605,370);sun.target.position.set(-50,0,-120)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-1670,right:1670,bottom:-1530,top:1530,near:8,far:3100})
 sun.shadow.mapSize.setScalar(mobile?2048:4096)
 sun.shadow.normalBias=.35;sun.shadow.bias=-.00012;sun.shadow.radius=1.55
 sun.shadow.camera.updateProjectionMatrix()
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 const {map,pixels}=bitmap(images,{...geo,pin:g.pin})
 const land=right.land=terrain(g,map,uniforms),water=river(geo,uniforms),roads=right.roads=streetMap(g),trees=grove(g,pixels,geo,uniforms,parks)
 function baselineField(){
   if(left)return left
   left=field()
   left.land=terrain(g,map,uniforms);left.roads=streetMap(g)
   left.land.visible=left.roads.group.visible=false
   scene.add(left.land,left.roads.group)
   return left
 }
 const sea=new T.Mesh(new T.PlaneGeometry(18000,18000).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x9bb1ac}));sea.position.y=-12
 const ship=g.pin?new T.Group():makeShip()
 const rain=rainSystem(),actions=new T.Group()
 const eaves=new Float32Array(geo.buildings.length).fill(NaN)
 scene.add(hemi,sun,sun.target,sky,sea,land,city(geo,g,uniforms,eaves),trees,parks.group,skyline,accents,ship,water,roads.group,rain.rain,actions)
 const vehicles=fleet(scene,g),district=districtMap(scene,g)
 const traffic=createTraffic(scene,g,trafficArchive),walkers=createWalkers(scene,g,geo,parks.walks)
 let trafficOn=true,walking=true,hasTrips=false,overlay=false
 function layer(key,features){
   overlay=!!key
   district(key,features)
 }
 function setTrips(trips){
   hasTrips=trips.length>0
   vehicles.set(trips)
 }
 const incidents=incidentLayer(scene,g,geo,eaves,i=>neighborhoods.hubFrame(i))
 let vehicleTime=-1
 const qualityDetail=()=>quality==='auto'?automatic:quality==='high'
 const ceiling=()=>Math.min(devicePixelRatio,qualityDetail()?(mobile?1.4:1.55):1)
 let width,height,scale=ceiling()
 function graphics(k){
   quality=k;automatic=!mobile;slow=0;scale=ceiling()
   uniforms.detail.value=+qualityDetail()
   dirty=true;resize()
 }
 function resize(){
   width=el.clientWidth;height=el.clientHeight
   cam.aspect=width/height;cam.updateProjectionMatrix()
   renderer.setPixelRatio(scale);renderer.setSize(width,height);renderer.getDrawingBufferSize(uniforms.pixels.value)
 }
 resize();window.addEventListener('resize',resize)
 let pose=home.slice(),flight=null,anim=null,mirrorTime=-100,dirty=true,mode=0,raining=0,tide=0,tideStart=0,tideRise=0,last=0,lastTime=0,slow=0
 // These buildings and planted lots belong to the selected year on both
 // sides of the comparison. Refresh static shadows only when a lot changes.
 const neighborhoods=neighborhoodLayer(scene,g,trees,()=>{
   dirty=true;renderer.shadowMap.needsUpdate=true
 })
 // Growth belongs to the year on both sides of the comparison. It is
 // independent of project previews and never obscures impact-map colors.
 let stories=null,developed=new Set()
 let calmRoofs=false
 function growth(indices,natural=false){
   const next=new Set(indices)
   if(natural===calmRoofs&&next.size===developed.size&&indices.every(i=>developed.has(i)))return
   if(stories){
     scene.remove(stories)
     stories.geometry.dispose();stories.material.dispose()
   }
   developed=next;calmRoofs=natural
   stories=next.size?rooftopStories(geo,eaves,next,natural):null
   if(stories){stories.visible=mode===0;scene.add(stories)}
   dirty=true
 }
 if(mobile&&!g.pin){pose[2]=1160;pose[0]=20;pose[1]=-335}
 function position(){
   const [x,z,d,yaw,pitch]=pose,a=yaw*rad,b=pitch*rad
   const t=new V(x,9,z)
   cam.position.set(x+Math.sin(a)*Math.cos(b)*d,t.y+Math.sin(b)*d,z+Math.cos(a)*Math.cos(b)*d)
   cam.lookAt(t);cam.updateMatrixWorld();dirty=true
 }
 position()
 function screen(x,z,h=0){
    const v=new V(x,g.height(x,z)+h,z).project(cam)
    return {x:(v.x+1)*.5*width,y:(1-v.y)*.5*height,visible:v.z>0&&v.z<1}
 }
 function point(x,y){
   const dir=new V(x/width*2-1,1-y/height*2,.5).unproject(cam).sub(cam.position).normalize()
   if(dir.y>-.01)return
   let p=cam.position.clone()
   for(let i=0;i<3;i++)p.copy(cam.position).addScaledVector(dir,(g.height(p.x,p.z)-cam.position.y)/dir.y)
   return {x:p.x,z:p.z}
 }
 function stop(){anim=null;if(flight!==null){flight=null;cb.endFlight()}}
 function fly(end,span=1){
   stop();const dest=end.slice()
   if(span===0){pose=dest;position();return}
   dest[3]=pose[3]+(((end[3]-pose[3])%360+540)%360-180)
   anim={from:pose.slice(),end:dest,t:start(),span:matchMedia('(prefers-reduced-motion: reduce)').matches?.02:span}
 }
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
 function followBus(x,z,dt){
   if(anim||reducedMotion.matches)return
   const k=1-Math.exp(-12*dt)
   pose=[pose[0]+(x-pose[0])*k,pose[1]+(z-pose[1])*k,...pose.slice(2)]
   position()
 }
 function tour(){
    if(flight!==null){stop();return false}
    stop()
    // Start a comparison over the selected intervention, then widen out
    // and join the waterfront route without a cut or a change in storm time.
    let route=[...shots.slice(1),home]
    if(areaSelected){
      const {p,radius}=areaSelected
      const d=Math.max(365,radius*3.52,radius*3.3*height/width)
      route=[[p.x,p.z,d,pose[3]+43,52],[p.x,p.z,d*.75,pose[3]+99,31],
        [p.x*.58,p.z*.58,Math.max(860,d),pose[3]+144,39],home,...route]
    }
    let yaw=pose[3]
    const frames=route.map(([x,z,d,a,b])=>{
      yaw+=((a-yaw)%360+540)%360-180
      return [x,z,d,yaw,b]
    })
    flight={t:start(),frames:[pose.slice(),...frames]};return true
 }
 function zoom(amount){
   stop();pose[2]=clamp(pose[2]*amount,125,3300);position()
 }
 function pan(dx,dy){
   const a=pose[3]*rad,px=dx*pose[2]*.83/height,pz=dy*pose[2]*.83/height/Math.max(.33,Math.sin(pose[4]*rad))
   pose[0]=clamp(pose[0]-px*Math.cos(a)-pz*Math.sin(a),-2395,2395)
   pose[1]=clamp(pose[1]+px*Math.sin(a)-pz*Math.cos(a),-1995,2395)
   position()
 }
 const cvs=renderer.domElement,held=new Map()
 let ox,oy,began,moved=false
 cvs.addEventListener('contextmenu',e=>e.preventDefault())
 cvs.onpointerdown=e=>{
   stop();held.set(e.pointerId,[e.clientX,e.clientY])
   cvs.setPointerCapture(e.pointerId);began=start();ox=e.clientX;oy=e.clientY;moved=held.size>1
   cvs.classList.add('dragging')
 }
 cvs.onpointermove=e=>{
   const x=e.clientX,y=e.clientY,old=held.get(e.pointerId)
   if(!old){cb.move(point(x,y));return}
   const dx=x-old[0],dy=y-old[1]
   held.set(e.pointerId,[x,y])
   if(held.size===2){
      const other=Array.from(held.values()).find(v=>v!==held.get(e.pointerId))
      zoom(Math.hypot(other[0]-old[0],other[1]-old[1])/Math.max(1,Math.hypot(other[0]-x,other[1]-y)))
   }else if(e.buttons===2||e.shiftKey||e.ctrlKey){
     moved=true;pose[3]-=dx*.3;pose[4]=clamp(pose[4]-dy*.21,9,87);position()
   }else if(Math.abs(x-ox)+Math.abs(y-oy)>4||moved){moved=true;pan(dx,dy)}
 }
 cvs.onpointerleave=()=>cb.move(null)
 cvs.onpointerup=e=>{
   held.delete(e.pointerId);cvs.classList.remove('dragging')
   if(e.button===0&&!moved&&start()-began<1.25)cb.click(point(e.clientX,e.clientY))
 }
 cvs.onpointercancel=()=>{held.clear();cvs.classList.remove('dragging')}
 cvs.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0015,-.27,.27)))},{passive:false})
 // Only the flood surface, road overlay and depth texture vary across the seam.
 // Prepare both once per hour. Camera movement never reruns the flow model.
 function prepare(side,frame,run,reference){
   const {raw,tex,mv}=side,next=run.frames[Math.min(24,frame.hour+1)].depth,values=mode===1?run.peak:frame.depth
   side.land.userData.water(values,mode,next)
   for(let i=0;i<g.N;i++){
     const remaining=values[i]-run.deck[i]
     raw[i*4]=Math.min(255,Math.round(values[i]*255))
     raw[i*4+1]=clamp(Math.round(remaining*255),0,255)
     raw[i*4+2]=(reference[i]>=.15&&remaining<.15)?255:0
     raw[i*4+3]=remaining>=.15?255:0
     mv[4*i]=frame.flow[2*i];mv[4*i+1]=frame.flow[2*i+1];mv[4*i+2]=Math.min(255,Math.round(255*next[i]))
   }
   if(mode===2)side.roads.update(frame)
   side.motion.needsUpdate=tex.needsUpdate=true
 }
 const illuminate=atmosphere(scene,sun,hemi,sea,renderer,uniforms,mobile)
 const backupPumps=[]
 let fault=null
 function updatePumps(){
   for(const {a,lights} of backupPumps){
     lights.visible=!!fault&&Math.hypot(a.x-fault.x,a.z-fault.z)<=fault.radius
   }
 }
 let localTime=14,fixedTime=false
 function display(frame,run,newMode,showRain,original,referenceFrame,year,hour=frame.hour,locked=false){
   localTime=hour;fixedTime=locked
   gridLights.update(newMode===0?frame:null,run,!reducedMotion.matches)
   fault=newMode===0?frame.blackout:null
   updatePumps()
   mode=newMode;uniforms.mode.value=mode
   const weather=mode===0?Math.min(frame.rain/24,1):0
   uniforms.streaks.value=showRain?1:0
   raining=showRain?weather:0
   const ref=mode===1||!referenceFrame?original.peak:referenceFrame.depth
   prepare(right,frame,run,ref)
   const next=run.frames[Math.min(24,frame.hour+1)]
   traffic.prepare(frame,next,year)
   walkers.prepare(frame,next)
   if(referenceFrame)prepare(baselineField(),referenceFrame,original,ref)
   uniforms.change.value=referenceFrame?1:0
   tide=mode===1?Math.max(...run.frames.map(f=>f.tide)):frame.tide
   tideStart=tide;tideRise=mode===0?run.frames[Math.min(24,frame.hour+1)].tide-tide:0
   water.position.y=tide+.12
   trees.visible=parks.group.visible=mode===0
   if(stories)stories.visible=mode===0
   uniforms.storm.value=weather
   scene.fog.near=mode===0?485:1700;scene.fog.far=mode===0?3000-410*weather:6400
   dirty=true
 }
 let areaSelected=null
 const rim=new T.Mesh(new T.RingGeometry(.995,1,144).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,opacity:.94,side:T.DoubleSide,depthTest:false,depthWrite:false}))
 rim.renderOrder=9;rim.visible=false;scene.add(rim)
 function area(next){
   areaSelected=next;rim.visible=!!next
   if(!next){uniforms.zone.value.z=-1;return}
   const {p,radius}=next
   uniforms.zone.value.set(p.x,p.z,radius)
   rim.scale.setScalar(radius);rim.position.set(p.x,g.height(p.x,p.z)+4,p.z)
 }
 function show(side){
   if(areaSelected)rim.material.color.set(side===left?0xf8f8ee:0xc4ff79)
   for(const state of [left,right])if(state){
     state.land.visible=side===state
     state.roads.group.visible=side===state&&mode===2
   }
   uniforms.depths.value=side.tex;uniforms.motion.value=side.motion
   actions.visible=side===right
 }
 function draw(){
   if(divide===null||!left||!uniforms.change.value){
     show(right);renderer.render(scene,cam);return
   }
   // The view and projection stay full size. Scissoring limits shading to
   // each side without allocating two additional full-resolution buffers.
   const edge=Math.round(width*divide*scale)/scale
   renderer.setScissorTest(true)
   renderer.setScissor(0,0,edge,height);show(left);renderer.render(scene,cam)
   renderer.setScissor(edge,0,width-edge,height);show(right);renderer.render(scene,cam)
   renderer.setScissorTest(false)
 }
 // A compact illustrative pump house built from one instanced group.
 function pumps(list){
   const items=[]
   backupPumps.length=0
   for(const a of list)if(a.type==='pump'){
     const y=g.height(a.x,a.z)
     function block(x,h,z,w,b,d,color){
       items.push([a.x+x,y+h,a.z+z,w,b,d,0,color])
     }
     // Only active, colocated campaign microgrids power a pump beacon.
     if(a.i!=null&&list.some(b=>b.type==='backup'&&b.i===a.i)){
       const local=(x,z,h)=>new V(a.x+x,y+h,a.z+z)
       const lights=backupLights(actions,local,[{u:-1.6,head:local(-1.6,3.8,5.86)}])
       backupPumps.push({a,lights})
     }
     block(0,.43,0,12,.86,10,0xd6d8cb)
     block(-1.6,3.1,0,7,4.7,7,0x306367)
     block(-1.6,5.6,0,7.8,.42,7.8,0xe1ede1)
     for(const x of [-3.2,.1]){
       block(x,6.18,0,2.4,.75,2.5,0x234244)
       block(x,6.61,0,1.63,.14,1.61,0x85b6a4)
     }
     for(const z of [-2,2]){
       block(3,3,z,3,1.4,1.4,0x99d584)
       block(4,1.8,z,1.4,3.7,1.4,0x99d584)
     }
   }
   if(items.length){
     const model=boxes(items);model.castShadow=false
     actions.add(model)
   }
 }
 function projects(list,preview){
   for(let m of actions.children){m.geometry.dispose();m.material.dispose();m.dispose?.()}
   actions.clear()
   function place(a,ghost=false){
     const r=tools[a.type].r,line=a.type==='wall'||a.type==='road'
     const y=g.height(a.x,a.z)+4
     const road=a.type==='road',color=ghost?0xffeca3:0xc0fc72
     const geom=road ? new T.PlaneGeometry(r*2,16).rotateX(-Math.PI/2)
       : line ? new T.BoxGeometry(r*2,5,7)
       : new T.RingGeometry(r-(divide===null?3:1.1),r,96).rotateX(-Math.PI/2)
     const opacity=road ? (ghost ? .50 : .25) : (ghost ? .74 : .96)
     const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthTest:false,depthWrite:false})
     const m=new T.Mesh(geom,mat);m.position.set(a.x,y,a.z);m.rotation.y=-a.angle;m.renderOrder=7;actions.add(m)
     // Keep the project extent visible without masking the water or street status.
     if(road){
       const edge=new T.LineSegments(new T.EdgesGeometry(geom),new T.LineBasicMaterial({color,transparent:true,opacity:.90,depthTest:false,depthWrite:false}))
       edge.position.copy(m.position);edge.rotation.copy(m.rotation);edge.renderOrder=8;actions.add(edge)
     }
     if(!line){
       const fill=new T.Mesh(new T.CircleGeometry(r,48).rotateX(-Math.PI/2),mat.clone())
       fill.position.copy(m.position);fill.material.opacity=divide===null?.16:.042;fill.renderOrder=6;actions.add(fill)
     }
   }
   pumps(list);updatePumps()
   const extra=props(list,g);if(extra)actions.add(extra)
   for(let a of list)place(a)
   if(preview)place(preview,true)
 }
 const path=new T.CatmullRomCurve3([new V(-680,0,-1080),new V(-468,0,-820),new V(-138,0,-610),new V(250,0,-440),new V(700,0,-305),new V(1070,0,-153),new V(1450,0,-85)])
 const epoch=start()
 function render(now){
   requestAnimationFrame(render)
   if(heldAt!==null||document.hidden)return
   const t=(now-excluded)*.001
   if(t-last<.014)return
   const delta=Math.min(.15,t-last);last=t
   cb.tick(delta)
   if(anim){
      const p=clamp((t-anim.t)/anim.span,0,1)
      pose=tween(anim.from,anim.end,p*p*(3-2*p));position();if(p===1)anim=null
   }else if(flight){
      const d=(t-flight.t)/6,i=Math.max(0,Math.floor(d)),k=d-i
      if(i>=flight.frames.length-1){stop()}else{
        const a=flight.frames[i],b=flight.frames[i+1]
        pose=tween(a,b,k*k*(3-2*k));position()
      }
   }
   if(quality==='auto'&&t-epoch>2){
     // A single slow shader compile or tab switch must not lower quality.
     slow=delta>.038?slow+1:Math.max(0,slow-.7)
     if(slow>26){
       slow=0
       if(scale>.94){scale=Math.max(.91,scale*.8);resize()}
       else if(automatic){automatic=false;uniforms.detail.value=0}
       else if(scale>.8){scale=.78;resize()}
     }
   }
   // Preserve the horizontal haze but keep ground readable from high overhead.
   if(mode===0){
     const climb=Math.max(0,cam.position.y-535)
     scene.fog.near=485+.966*climb
     scene.fog.far=3000-410*uniforms.storm.value+1.12*climb
   }
   tide=tideStart+tideRise*uniforms.blendTime.value
   water.position.y=tide+.12
   let travel=((t-epoch)*.00174+.432)%1
   const loc=path.getPointAt(travel),dir=path.getTangentAt(travel)
   if(!g.pin)uniforms.bow.value.set(loc.x,loc.z,Math.atan2(dir.z,dir.x))
   ship.position.set(loc.x,tide+.38,loc.z);ship.rotation.y=-Math.atan2(dir.z,dir.x)
   ship.userData.update?.(t-epoch)
   uniforms.clock.value=t-epoch
   const plane=g.height(pose[0],pose[1])
   const inland=(!g.pin&&pose[1]>10&&pose[4]>22||g.pin&&plane>2.5&&pose[2]<640)&&pose[2]<1150
   uniforms.inland.value=+inland;uniforms.groundPlane.value=plane
   // Ambient street life is cosmetic. Keep decision overlays and modeled
   // evacuation trips free of background cars, including paused trips.
   const ambient=mode===0&&!overlay&&divide===null&&!hasTrips&&vehicleTime<0&&!reducedMotion.matches
   const hour=localTime+(fixedTime?0:uniforms.blendTime.value)
   if(gridLights.tick(delta))dirty=true
   const activity=illuminate(hour,uniforms.storm.value,mode!==0||overlay)
   const detailed=!!uniforms.detail.value,lights=uniforms.lampLevel.value
   lamps.draw(pose,detailed,lights,mode===0&&!overlay)
   traffic.draw(t-epoch,pose,detailed,ambient&&trafficOn,activity.cars,lights)
   walkers.draw(t-epoch,pose,detailed,ambient&&walking,activity.walkers)
   if(uniforms.detail.value&&(dirty&&t-mirrorTime>.056||t-mirrorTime>.42)&&mode===0){
     show(right)
     mirror.copy(cam)
     mirror.position.y=2*(inland?plane:tide)-cam.position.y
     const dir=cam.getWorldDirection(new V());dir.y*=-1
     mirror.lookAt(mirror.position.clone().add(dir))
     incidents.labels.visible=land.visible=rim.visible=water.visible=rain.rain.visible=actions.visible=false
     renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null)
     rim.visible=!!areaSelected;incidents.labels.visible=land.visible=water.visible=actions.visible=true;dirty=false;mirrorTime=t
   }
   rain.update(cam,t-epoch,raining)
   neighborhoods.tick?.(t)
   incidents.tick(cam,width,height)
   vehicles.draw(vehicleTime,pose[2],lights);draw()
   cb.labels(screen,pose)
 }
 requestAnimationFrame(render)
 return {display,area,growth,neighborhoods,incidents:state=>{if(!state)gridLights.update(null,null,false);neighborhoods.roadView(state?.trees);incidents(state)},followBus,graphics,layer,setTrips,trafficReading:traffic.reading,showTraffic:on=>trafficOn=on,showWalkers:on=>walking=on,drive:t=>vehicleTime=t,blend:q=>uniforms.blendTime.value=q,detail:()=>!!uniforms.detail.value,split:value=>{divide=value},projects,fly,tour,zoom,stop,pan,home:()=>fly(home),orbit:(degrees,tilt=0)=>fly([pose[0],pose[1],pose[2],pose[3]+degrees,clamp(pose[4]+tilt,9,87)],.45),top:()=>fly([pose[0],pose[1],Math.max(1150,pose[2]),0,pose[4]<70?83:32]),focus:(x,z,d=650)=>fly([x,z,d,pose[3],48]),getPose:()=>pose,renderer,hold}
}

// Architectural accents only. These visual meshes never change terrain,
// flood depth, building counts, or the treatment of a bridge as unassessed.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const pi=Math.PI,tau=2*pi, V=T.Vector3
const stone=0xeadfc9,ivory=0xfff1d4,brass=0xc99138,gold=0xffdd76,patina=0x397b74
const slate=0x454e58,iron=0x25333b,glass=0x233e55
const frame=(x,z,a)=>(u,y,v)=>[x+u*Math.cos(a)-v*Math.sin(a),y,z+u*Math.sin(a)+v*Math.cos(a)]

export function details(g,geo,lamps=[]){
  const group=new T.Group(),parts=[]
  function add(mesh,point,color){
    if(mesh.index)mesh=mesh.toNonIndexed()
    mesh.deleteAttribute('uv')
    mesh.translate(...point)
    const c=new T.Color(color),vec=new Float32Array(mesh.attributes.position.count*3)
    for(let j=0;j<vec.length;j+=3){vec[j]=c.r;vec[j+1]=c.g;vec[j+2]=c.b}
    mesh.setAttribute('color',new T.BufferAttribute(vec,3))
    parts.push(mesh)
  }
  const box=(p,w,h,d,color,yaw=0)=>add(new T.BoxGeometry(w,h,d).rotateY(-yaw),p,color)
  function column(p,r,h,color,top=r,n=12){
    add(new T.CylinderGeometry(top,r,h,n),p,color)
  }
  function beam(p,q,w,h,color){
    const dir=new V(...q).sub(new V(...p)),length=dir.length()
    if(length<.001)return
    dir.normalize()
    const lateral=new V(-dir.z,0,dir.x)
    if(lateral.lengthSq()<1e-9)lateral.set(0,0,1)
    lateral.normalize()
    const normal=new V().crossVectors(lateral,dir)
    const geometry=new T.BoxGeometry(length,w,h)
    geometry.applyMatrix4(new T.Matrix4().makeBasis(dir,normal,lateral))
    add(geometry,p.map((v,i)=>(v+q[i])*.5),color)
  }
  function ring(point,r,t,color,theta=null,n=28){
    const mesh=new T.TorusGeometry(r,t,5,n)
    if(theta===null)mesh.rotateX(pi/2)
    else mesh.rotateY(theta)
    add(mesh,point,color)
  }
  function flush(name){
    if(!parts.length)return
    const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
    mesh.castShadow=mesh.receiveShadow=true
    mesh.name=name
    group.add(mesh)
    parts.length=0
  }
  if(g.pin){
    for(const {deck,name} of geo.bridges||[]){
      for(let i=1;i<deck.length;i++){
        const a=deck[i-1],b=deck[i],yaw=Math.atan2(b[2]-a[2],b[0]-a[0])
        const on=(p,side,rise)=>[p[0]-Math.sin(yaw)*side,p[1]+rise,p[2]+Math.cos(yaw)*side]
        beam(on(a,0,-.9),on(b,0,-.9),1.7,14.2,0xb4ae9e)
        beam(on(a,0,-.05),on(b,0,-.05),.18,13,slate)
        beam(on(a,0,.07),on(b,0,.07),.05,.24,0xffce65)
        for(const side of [-1,1]){
          beam(on(a,side*6.73,.46),on(b,side*6.73,.46),1.12,.64,stone)
          beam(on(a,side*5.55,.07),on(b,side*5.55,.07),.046,.2,ivory)
          if(i%2===0){
            const foot=on(a,side*4,-1)
            box([foot[0],(foot[1]-3)/2,foot[2]],2,foot[1]+3,2.1,0xaeada3,yaw)
          }
        }
        if(i%2===0)box(on(a,0,-1.9),2.4,1.25,13,0xc2bcaa,yaw)
      }
      flush(name+' · illustrative causeway deck')
    }
    return group
  }

  // City Hall: the existing gold cupola is centered at (7,-293).
  const y=g.height(7,-293)+20
  const hall=frame(7,-293,.30)
  for(const [rise,r,t,c] of [[4.9,7.35,.33,ivory],[11,7.4,.34,brass],[12.55,7.25,.26,gold],[18.9,1.65,.19,brass],[21.6,1.15,.2,gold]]){
    ring(hall(0,y+rise,0),r,t,c)
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12
    const point=t=>hall(7.29*Math.cos(t)*Math.sin(a),y+12+7.29*Math.sin(t),7.29*Math.cos(t)*Math.cos(a))
    for(let j=0;j<6;j++)beam(point(j*.222),point((j+1)*.222),.17,.2,gold)
  }
  for(let i=0;i<4;i++){
    const a=i*pi/2-.30
    const dial=(u,v,depth=7.72)=>[7+Math.sin(a)*depth+Math.cos(a)*u,y+7.6+v,-293+Math.cos(a)*depth-Math.sin(a)*u]
    add(new T.CircleGeometry(2.23,28).rotateY(a),dial(0,0,7.42),iron)
    ring(dial(0,0,7.56),2.19,.21,brass,a)
    ring(dial(0,0,7.57),1.97,.065,gold,a)
    for(let j=0;j<12;j++){
      const mark=r=>dial(Math.sin(j*pi/6)*r,Math.cos(j*pi/6)*r)
      beam(mark(1.50),mark(1.85),.13,.15,gold)
    }
    beam(dial(0,0),dial(1.2,.67),.14,.16,gold)
    beam(dial(0,0),dial(-.83,.50),.19,.19,gold)
  }
  box(hall(0,y+1.2,0),26.7,.68,25.8,stone,.30)
  for(const a of [-4.9,4.9])column(hall(a,y-8,13.4),.78,13.4,ivory,.66)
  box(hall(0,y-1.4,13.4),13,1.15,3.9,ivory,.30)
  for(const side of [-1,1])beam(hall(6.4*side,y-.95,15.2),hall(0,y+1.29,15.2),.62,.65,stone)
  flush('City Hall · clocks and gilded cupola')

  // Cathedral: local x follows the nave. The twin spires are supplied by
  // landmarks(); these accents follow their corrected footprint anchors.
  const a=.30,front=frame(-3.95,562.75,a)
  for(const sign of [-1,1]){
    const v=sign*8.95
    for(const rise of [31.8,37.1,44.6,47])box(front(0,rise,v),9.39,.76,9.39,ivory,a)
    for(const side of [-1,1]){
      for(const axis of [-1,1]){
        box(front(3.85*side,34,v+3.85*axis),1.05,28,1.05,stone,a)
        column(front(3.85*side,49,v+3.85*axis),.74,4.45,ivory,.04,6)
      }
      box(front(-4.06,40.7,v+side*1.42),.25,5.5,1.91,iron,a)
      box(front(side*1.42,40.7,v+sign*4.07),1.91,5.5,.25,iron,a)
    }
    beam(front(0,71.7,v-1.1),front(0,71.7,v+1.1),.27,.27,gold)
    beam(front(-4.83,34.4,sign*6),front(-4.83,41.5,0),.7,.73,ivory)
    beam(front(17,34.75,sign*7),front(17,39.8,0),.54,35,patina)
  }
  box(front(-4,27.4,0),1.05,19.4,10.5,stone,a)
  const rose=front(-4.63,31.4,0),theta=-pi/2-a
  add(new T.CircleGeometry(3.35,32).rotateY(theta),rose,glass)
  ring(front(-4.79,31.4,0),3.34,.33,ivory,theta)
  ring(front(-4.80,31.4,0),1.29,.17,stone,theta)
  for(let j=0;j<12;j++){
    const ray=r=>front(-4.82,31.4+r*Math.cos(tau*j/12),r*Math.sin(tau*j/12))
    beam(ray(.45),ray(3.17),.14,.14,stone)
  }
  // West front facing Abercorn. Model the stepped forecourt, three
  // recessed portals and the tracery beneath the existing rose window.
  const grade=g.height(-11,560)
  box(front(-13,grade+.02,0),12.15,.19,28,0xaf7960,a)
  for(let j=0;j<13;j++)box(front(-13+j*.46,grade+.18+j*.225,0),.53,.35,25.8,stone,a)
  box(front(-5.84,grade+1.55,0),3.52,3.1,25.8,ivory,a)
  for(const v of [-8.9,0,8.9]){
    const span=v===0?2.72:2.22
    box(front(-4.98,20.5,v),1.96,17.4,8.72,stone,a)
    box(front(-5.94,grade+5.88,v),.28,5.68,span*2,iron,a)
    for(const side of [-1,1]){
      box(front(-6.12,grade+5.48,v+side*span*.47),.23,4.8,span*.86,0x793f2c,a)
      box(front(-6.3,grade+5.5,v+side*.24),.17,.8,.08,brass,a)
      for(const q of [.26,.91]){
        const edge=side*(span+q)
        column(front(-6.15,grade+6,v+edge),.28,5.8,ivory)
        box(front(-6.16,grade+8.81,v+edge),.94,.47,.77,ivory,a)
        const arch=t=>front(-6.29,grade+8.95+4.7*t,v+edge*(1-t*t))
        for(let j=0;j<6;j++)beam(arch(j/6),arch((j+1)/6),.39,.33,ivory)
      }
      beam(front(-6.18,grade+10,v+side*4.28),front(-6.18,grade+15.2,v),.45,.48,ivory)
    }
    for(let j=0;j<15;j++){
      const t=(j+.5)/15
      box(front(-5.96,grade+8.69+t*4.82,v),.22,.36,2*span*(1-t*t),glass,a)
    }
  }
  for(const v of [-12.79,-4.34,4.34,12.79]){
    column(front(-6.07,21,v),.59,18.5,ivory,.43,8)
    column(front(-6.07,31,v),.77,3.38,ivory,.064,8)
  }
  for(const sign of [-1,1]){
    const v=sign*8.9
    for(const j of [-1,1])box(front(-4.76,31.6,v+j*1.27),.38,4.92,1.46,glass,a)
  }
  flush('Cathedral · belfries, portals and rose window')

  const fountain=geo.water.find(w=>w.n==='Forsyth Park Fountain')
  if(fountain){
    const c=fountain.p.reduce(([x,z],[u,v])=>[x+u/fountain.p.length,z+v/fountain.p.length],[0,0])
    const h=g.height(...c)
    const pos=frame(...c,0)
    column(pos(0,h+.32,0),9.15,.68,0x56a6ab,9.15,40)
    ring(pos(0,h+.7,0),9.04,.43,ivory,null,48)
    column(pos(0,h+3.5,0),1.3,6.5,ivory,.37)
    for(const [rise,r] of [[3.55,3.95],[6.45,1.97]]){
      column(pos(0,h+rise,0),r*.28,.96,stone,r,24)
      ring(pos(0,h+rise+.5,0),r,.23,ivory)
      for(let i=0;i<8;i++){
        const ang=i*pi/4
        const p=t=>pos((r+t*r*.53)*Math.sin(ang),h+rise+.48+.5*t-3.4*t*t,(r+t*r*.53)*Math.cos(ang))
        for(let j=0;j<4;j++)beam(p(j/4),p((j+1)/4),.09,.09,0xb2e6ed)
      }
    }
    column(pos(0,h+7.75,0),.55,1.95,ivory,.21)
    flush('Forsyth Park · fountain')
  }
  // Lamps, bollards and mooring edges along the mapped plaza frontage.
  const plaza=geo.parks.find(p=>p.n==='John Rousakis Riverfront Plaza')
  if(plaza){
    for(let j=13;j<plaza.p.length;j++){
      const [x,z]=plaza.p[j], [u,v]=plaza.p[j+1]||plaza.p[0]
      const len=Math.hypot(u-x,v-z)
      if(len<20)continue
      const row=frame(x,z,Math.atan2(v-z,u-x))
      const at=(t,y,d)=>{const p=row(t,0,d);p[1]=g.height(p[0],p[2])+y;return p}
      beam(at(0,.53,.55),at(len,.53,.55),.8,1.5,0xa39383)
      for(let k=7;k<len;k+=17){
        column(at(k,.63,2.5),.56,1.15,iron,.43,8)
        column(at(k,2.86,6.2),.18,5.9,iron,.14,8)
        column(at(k,6.05,6.2),.45,.92,0xffda89,.62,6)
        lamps.push(at(k,6.05,6.2))
        column(at(k,6.73,6.2),.73,.52,iron,.09,6)
      }
    }
    flush('River Street · plaza edge and lamps')
  }
  return group
}

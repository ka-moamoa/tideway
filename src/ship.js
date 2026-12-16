// A small gearless container carrier, in metres. Bow +X, starboard +Z.
// The hull, cargo and deck fittings are assembled once, in three draw calls.
import * as T from 'three'

const white = 0xf9f5df, rim = 0xd7dfd6, rail = 0xb7c9c8
const navy = 0x172f42, glass = 0x143041, red = 0xc05639, teal = 0x38776e
const freight = [
  0xb54430, 0xc84d37, 0xa23824, 0xd86b38, 0x9e3b2b, 0x973b25,
  0x2c6488, 0x367c9c, 0x2e526c, 0x197c7b, 0x3f8781, 0x185c64,
  0xf3c350, 0xe49239, 0xdddfd2, 0x9facac, 0xeee8d8, 0xb8443c
]

function rng(s) {
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

// Hull lofted through transverse stations. Deck flares out above the waterline.
function makeHull() {
  // x, half beam at water, half beam at rail, freeboard
  const stations = [
    [-90, 6.7, 10, 9.1], [-88, 9.8, 12, 9.1], [-83, 12.3, 13.8, 8.8],
    [-73, 14, 14.7, 8.5], [-61, 14.9, 15, 8.3], [-45, 15, 15, 8.3],
    [40, 15, 15, 8.3], [52, 14.5, 14.9, 8.4], [61, 13.2, 14.4, 8.6],
    [70, 10.2, 12.6, 9], [77, 6.8, 10.1, 10], [83, 3.4, 7, 11],
    [87, 1.25, 4, 11.7], [89, .55, 2, 12], [90, .1, .32, 12.1]
  ]
  const verts = [], rgb = []
  function face(a,b,c,d,col) {
    const {r,g,b:blue} = new T.Color(col)
    verts.push(...a,...b,...c, ...a,...c,...d)
    for(let i=0; i<6; i++) rgb.push(r,g,blue)
  }
  function station([x,w,v,h],side) {
    return [
      [x,-2,side*w*.9], [x,1.1,side*w], [x,1.45,side*w*1.001],
      [x,h-1.1,side*v], [x,h-.78,side*v], [x,h-.12,side*v],
      [x,h,side*v], [x,h,0]
    ]
  }
  const bands = [0x9c372a,0x792d28,navy,0xe49b48,navy,rim,teal]
  for(const side of [-1,1]) {
    let prev
    for(const row of stations) {
      const cur=station(row,side)
      if(prev) for(let i=0;i<bands.length;i++) {
        const f=[prev[i],cur[i],cur[i+1],prev[i+1]]
        face(...(side>0 ? f : f.reverse()),bands[i])
      }
      prev=cur
    }
  }
  for(const row of [stations[0],stations.at(-1)]) {
    const a=station(row,1),b=station(row,-1)
    for(let i=0;i<bands.length-1;i++) {
      const f=[a[i],b[i],b[i+1],a[i+1]]
      face(...(row[0]>0 ? f : f.reverse()),bands[i])
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geom.computeVertexNormals()
  const hull=new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true}))
  hull.castShadow=hull.receiveShadow=true
  hull.name='Flared hull and teak-green deck'
  return hull
}

// Lacy streaks from a graded mesh and an advected tile of seeded noise.
function makeWake() {
  const random=rng(813), pos=[], colors=[], uv=[], index=[]
  // MeshBasicMaterial samples the green channel of an alpha map.
  const noise=new Uint8Array(128*128*4)
  for(let i=1;i<noise.length;i+=4) noise[i]=Math.round(255*(.16+.84*random()))
  const texture=new T.DataTexture(noise,128,128,T.RGBAFormat)
  texture.wrapT=texture.wrapS=T.RepeatWrapping
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  function ribbon(x0,x1,segments,profile) {
    const offset=pos.length/3
    for(let i=0;i<=segments;i++) {
      const t=i/segments, x=x0+(x1-x0)*t
      const [z,w,alpha]=profile(x,t)
      for(let j=0;j<5;j++) {
        const across=(j-2)/2
        pos.push(x,.27,z+across*w*(.88+random()*.23))
        colors.push(.78,.94,1,alpha*[0,.46,1,.55,0][j])
        uv.push(x/89,(z+across*w)/127)
        if(i&&j) {
          const r=offset+i*5+j
          index.push(r-6,r-1,r, r-6,r,r-5)
        }
      }
    }
  }
  ribbon(-82,-230,56,(_,t)=>[0,10+t*17,.78*(1-t)**1.3])
  for(const side of [-1,1]) {
    ribbon(89,-145,84,(x,t)=>[side*(15*(1-Math.exp(-t*10))+t*7),2+t*4,.93*(1-t)**1.4])
    ribbon(88,-210,112,(x,t)=>[side*(t*51+Math.sin(t*61)*.45),1.8+4.8*t,.57*(1-t)**1.4])
    for(let k=0;k<4;k++) {
      ribbon(-78-k*11,-217,62,(x,t)=>[side*(9+k*2.3+t*(18+2*k)+Math.sin(t*28+k)*.75),1.9+2*t,(.54-k*.055)*(1-t)])
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  geom.setIndex(index)
  const mat=new T.MeshBasicMaterial({
    vertexColors:true,alphaMap:texture,depthWrite:false,transparent:true,
    side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  })
  mat.forceSinglePass=true
  const wake=new T.Mesh(geom,mat)
  wake.name='Bow wave and propeller wash'
  wake.renderOrder=3
  return wake
}

export function makeShip() {
  const ship=new T.Group()
  ship.name='Savannah outbound container carrier'
  const random=rng(3171)
  const solids=[],lights=[]
  function box(x,y,z,l,h,w,c,a=0) {
    solids.push({x,y,z,l,h,w,c,a})
  }
  function light(x,y,z,l,h,w,c) {
    lights.push({x,y,z,l,h,w,c,a:0})
  }
  function batch(items,name,lit) {
    const geo=new T.BoxGeometry()
    const material=lit ? new T.MeshLambertMaterial() : new T.MeshBasicMaterial()
    const mesh=new T.InstancedMesh(geo,material,items.length)
    const matrix=new T.Matrix4(),color=new T.Color(),scale=new T.Vector3()
    for(const [i,b] of items.entries()) {
      matrix.makeRotationY(b.a).scale(scale.set(b.l,b.h,b.w)).setPosition(b.x,b.y,b.z)
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color.set(b.c))
    }
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=lit
    return mesh
  }
  ship.add(makeHull())
  // Cargo bays are narrow at either end. Visible gaps separate hatch covers.
  const bays=[[-77,9,3],[-64.2,10,4],[-32.5,11,5],[-19.7,11,5],[-6.9,11,4],
              [5.9,11,5],[18.7,11,5],[31.5,11,4],[44.3,11,5],[57.1,10,4],[69.9,8,3]]
  for(const [x,n,tiers] of bays) {
    const y=x>65 ? 9.95 : 9
    box(x,y-.4,0,12.4,.78,n*2.5+.53,0x43545a)
    const stacks=Array.from({length:n},(_,i)=>tiers-Number(random()<.29)-Number((i===0||i===n-1)&&random()<.48))
    for(let row=0;row<n;row++) {
      const z=(row-(n-1)/2)*2.5
      for(let level=0;level<stacks[row];level++) {
        const cy=y+1.29+level*2.67
        const paint=freight[Math.floor(random()*freight.length)]
        box(x,cy,z,12.04,2.55,2.38,paint)
        if(row===0||row===n-1) {
          const side=row===0?-1:1
          const lightEdge=new T.Color(paint).multiplyScalar(1.22)
          box(x,cy+1.16,z+side*1.2,12,.125,.065,lightEdge)
          for(const end of [-1,1]) box(x+end*5.91,cy,z+side*1.2,.14,2.55,.07,lightEdge)
        }
        if(level===stacks[row]-1) {
          // Sun-faded paint along the longitudinal roof edges.
          const topEdge=new T.Color(paint).multiplyScalar(1.25)
          for(const side of [-1,1]) box(x,cy+1.29,z+side*1.11,12.05,.05,.12,topEdge)
        }
      }
    }
  }
  // Aft deckhouse, ventilator stack, wings, and glazed wheelhouse.
  box(-48.3,17.2,0,14.3,17.7,18.1,white)
  box(-51,20.7,0,6.5,22.2,6.6,navy)
  box(-51,30.3,0,6.6,2.5,6.7,red)
  for(const s of [-1,1]) {
    box(-51,32.1,s*1.6,3.9,1.1,1.45,0x2a3133)
    box(-48.3,13,s*10.3,15.6,.48,3.3,rim)
    box(-49,14.75,s*10.95,7.2,2.4,2.36,0xf47e31)
    box(-49,16,s*10.95,4.3,.36,1.8,0xf4ab55)
    for(const x of [-53.4,-44.6]) box(x,14.7,s*10.93,.28,3.2,.29,white)
    for(let level=0;level<5;level++) {
      const cy=11.75+level*2.95
      for(let i=0;i<6;i++) box(-54+i*2.25,cy,s*9.09,1,.95,.12,glass)
      box(-48.3,cy-1.3,s*9.17,14.4,.21,.47,rim)
    }
    box(-44,26.1,s*10.95,7.3,.7,8.7,white)
    box(-43,27.1,s*14.36,4.3,1.55,1,white)
    light(-41.5,28,s*14.48,.6,.54,.5,s>0?0x5df3a0:0xff6354)
    for(let x=-81;x<=56;x+=9) box(x,9.1,s*14.1,.21,1.28,.21,rim)
    box(-9.1,9.67,s*14.1,143,.15,.15,rail)
    for(let i=0;i<6;i++) box(-72+i*24,9.8,s*14.1,.5,.3,.5,white)
  }
  box(-44,27.7,0,7.7,3.3,21,white)
  box(-44,28.3,0,7.87,1.4,21.2,glass)
  box(-44,29.55,0,8.3,.51,21.6,rim)
  for(let i=-5;i<=5;i++) box(-40,28.3,i*1.9,.17,1.5,.17,white)
  for(const s of [-1,1]) for(let i=0;i<=4;i++) box(-47.7+i*1.85,28.3,s*10.67,.15,1.55,.15,white)
  box(-44,33,0,.43,6.7,.43,white)
  box(-44,34.8,0,.34,.31,5.1,rim)
  light(-44,36.65,0,.58,.48,.58,0xfff4c2)
  for(const z of [-6.8,6.8]) {
    box(-45,30.8,z,1.5,1.8,1.5,white)
    box(-44,32.1,z,.16,4.6,.16,rail)
  }
  // Forecastle, mooring fittings and mast.
  box(81,11.1,0,8.2,1.2,9.9,teal)
  for(const s of [-1,1]) {
    box(80.3,12.1,s*3.45,2.9,.86,1.64,navy)
    box(82,12.9,s*3.45,1,1.1,1.15,rail)
    box(85,12.3,s*2.6,1.2,.89,1.1,rail)
    box(81.5,11.8,s*7.11,13,.28,.26,white,s*.51)
  }
  box(84,16,0,.32,8.4,.32,rim)
  box(84,19.2,0,.3,.24,3.4,rail)
  light(84,20.32,0,.5,.55,.55,0xfff7d2)
  box(-86.8,10,0,1.1,1.9,16,white)
  light(-88,10.7,0,.5,.46,.46,0xfff7d2)
  const radar=new T.Mesh(new T.BoxGeometry(.38,.43,4),new T.MeshLambertMaterial({color:white}))
  radar.name='Rotating radar'
  radar.position.set(-44,32.58,0)
  const wake=makeWake()
  ship.add(batch(solids,'Container stacks and deck fittings',true),batch(lights,'Running lights',false),radar,wake)
  ship.userData.update=t=>{
    wake.material.alphaMap.offset.x=(t*.088)%1
    radar.rotation.y=t*1.74
  }
  return ship
}

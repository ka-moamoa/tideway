import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {createTraffic} from './src/traffic.js'
import {lattice} from './src/model.js'

function streets(roads){
 const w=61,h=31,dem={w,h,x:-600,z:-300,step:20,v:Array(w*h).fill(0)}
 return lattice({dem,water:[],buildings:[],roads})
}
function setup(g){
 const scene=new T.Scene(),flow=createTraffic(scene,g)
 const dry={depth:new Float32Array(g.N)}
 flow.prepare(dry,dry) // campaign dry preview has no blocked array
 const group=scene.getObjectByName('Street traffic')
 function cars(time=0,d=405,enabled=true,activity=1,lights=0){
   const count=flow.draw(time,[0,0,d,0,60],true,enabled,activity,lights)
   assert.equal(count,flow.count)
   assert.equal(group.visible,count>0)
   if(!count)return []
   const [mesh]=group.children
   assert.equal(group.children.length,1)
   return Array.from({length:count},(_,i)=>{
     const m=new T.Matrix4()
     mesh.getMatrixAt(i,m)
     return {x:m.elements[12],z:m.elements[14],east:m.elements[0]>0,
       length:Math.abs(m.elements[0])*2.32+Math.abs(m.elements[8]),
       width:Math.abs(m.elements[2])*2.32+Math.abs(m.elements[10]),
       opacity:mesh.geometry.attributes.finish.getW(i)}
   })
 }
 return {flow,dry,cars,group}
}
const east=[{k:'residential',n:'City',p:[[-540,0],[0,0]],o:true},
 {k:'residential',n:'City',p:[[0,0],[540,0]],o:true}]
const g=streets(east)
const {flow,cars,dry,group}=setup(g)
// A change of reference year should affect actual instances on the same dry
// road, even though the simulation frame and the camera stay fixed.
const illustration=createTraffic(new T.Scene(),g,{year:2023,savannah:[
 {id:'a',x:-12,z:0,name:'City',link:0,aadt:20000,history:{2014:400}}
]})
function samples(year){
 illustration.prepare(dry,dry,year)
 let count=0
 for(let i=0;i<100;i++)count+=illustration.draw(i*.5,[0,0,400,0,60],true,true)
 return count
}
const high=samples(2023)
assert.ok(high>samples(2014)*2)
assert.equal(illustration.reading(0).year,2014)
assert.equal(samples(2000),high)
assert.equal(illustration.reading(0).year,2023)
const before=cars()
assert.ok(before.length>=6)
assert.ok(before.every(c=>c.east&&c.z>0))
// Clock changes add or fade individual vehicles without sliding the
// remaining cars along a lane. The lamp pass follows the same opacity.
assert.equal(group.getObjectByName('Vehicle light pools'),undefined)
let quiet=0,normal=0,rush=0
for(let t=0;t<40;t++){
 const a=cars(t,405,true,.2,1),b=cars(t),c=cars(t,405,true,1.4,.5)
 assert.ok(a.every(car=>b.some(other=>Math.abs(other.x-car.x)<1e-5)))
 assert.ok(b.every(car=>c.some(other=>Math.abs(other.x-car.x)<1e-5)))
 quiet+=a.length;normal+=b.length;rush+=c.length
}
assert.ok(quiet<normal*.4&&rush>normal*1.25)
assert.deepEqual(cars(0,405,true,1,.5),before)
const pools=group.getObjectByName('Vehicle light pools')
assert.ok(pools.visible&&pools.geometry.drawRange.count>0&&!pools.material.depthWrite)
const {position,glow}=pools.geometry.attributes
const perCar=position.count/group.children[0].instanceMatrix.count
for(const [i,car] of before.entries()){
 const heads=new Set(),tails=new Set()
 for(let j=i*perCar;j<(i+1)*perCar;j++){
   assert.equal(glow.getW(j),.5*car.opacity)
   if(glow.getZ(j)>0){
     assert.ok(position.getX(j)>car.x+2)
     heads.add(position.getZ(j))
   }else if(glow.getZ(j)<0){
     assert.ok(position.getX(j)<car.x-2)
     tails.add(position.getZ(j))
   }
 }
 assert.equal(heads.size,2);assert.equal(tails.size,2)
}
assert.deepEqual(cars(),before)
assert.equal(pools.visible,false)
assert.deepEqual(cars(0,405,true,0,1),[])
assert.deepEqual(cars(0,405,false,1,1),[])
// Terrain changes across the width of the beam as well as along its length.
const slope=streets(east)
for(let j=0;j<slope.ground.length;j++){
 const x=slope.x0+j%slope.w*slope.S,z=slope.z0+Math.floor(j/slope.w)*slope.S
 slope.ground[j]=Math.abs(x)*.07+.05*z
}
const hill=setup(slope)
const ascending=hill.cars(0,405,true,1,1)
const strip=hill.group.getObjectByName('Vehicle light pools').geometry.attributes
for(let j=0;j<ascending.length*perCar;j++)if(!strip.glow.getZ(j)){
 const expected=.07*Math.abs(strip.position.getX(j))+.05*strip.position.getZ(j)
 const offset=strip.position.getY(j)-expected
 assert.ok(offset>0&&offset<.1)
}
assert.deepEqual(cars(0,800),[])
assert.deepEqual(cars(0,350,false),[])
const far=cars(0,789)
assert.ok(far.length&&far.every(c=>c.opacity<.2))
assert.deepEqual(cars(),before)
// Track a car through a real shared junction without a restart or lane jump.
const left=before.filter(c=>c.x<0).at(-1)
const hop=(-left.x+3)/7.3
assert.ok(cars(hop).some(c=>Math.abs(c.x-3)<.01&&c.z===left.z&&c.opacity===1))
const debris={...dry,...g.network.assess(dry.depth,null,false,[{link:1}])}
const wet={depth:new Float32Array(g.N).fill(.15)}
for(const pair of [[debris,dry],[dry,debris]]){
 flow.prepare(...pair)
 assert.ok(cars().length>0&&cars().every(c=>c.x<0))
}
flow.prepare(dry,wet)
assert.deepEqual(cars(),[])
assert.deepEqual(cars(0,405,true,1.4,1),[])
assert.equal(pools.geometry.drawRange.count,0)
flow.prepare(dry,dry)
assert.deepEqual(cars(),before)
assert.deepEqual(setup(streets(east.map(l=>({...l,b:true})))).cars(),[])
const divided=setup(streets(east.map(l=>({...l,k:'secondary'})))).cars()
assert.ok(divided.every(c=>c.east)&&divided.some(c=>c.z<0)&&divided.some(c=>c.z>0))
const twoWay=setup(streets(east.map(l=>({...l,o:false})))).cars()
assert.ok(twoWay.some(c=>!c.east)&&twoWay.every(c=>c.east===(c.z>0)))
// Two crossing streets occupy one junction. Check their projected body
// rectangles throughout a complete repetition of the traffic pattern.
const junction=setup(streets([
 {k:'residential',p:[[-540,0],[0,0],[540,0]]},
 {k:'primary',p:[[0,-300],[0,0],[0,300]]}
]))
for(let t=0;t<21;t+=.1){
 const cars=junction.cars(t)
 for(let i=1;i<cars.length;i++)for(let j=0;j<i;j++){
   const a=cars[i],b=cars[j]
   assert.ok(Math.abs(a.x-b.x)>=a.length+b.length||Math.abs(a.z-b.z)>=a.width+b.width)
 }
}
for(const [dir,pose] of [['data',[-98,-350,380,15,54]],['pin',[8,440,380,111,26]]]){
 const grid=lattice(JSON.parse(readFileSync(new URL('./'+dir+'/city.json',import.meta.url))))
 const {flow,dry}=setup(grid)
 for(const detail of [true,false]){
   const n=flow.draw(7,pose,detail,true)
   assert.ok(n>0&&n<=(detail?96:36))
 }
 flow.prepare({...dry,blocked:new Uint8Array(grid.network.links.length).fill(1)},dry)
 assert.equal(flow.draw(7,pose,true,true),0)
}
console.log('Street traffic passed on both maps, including hourly activity, lighting, terrain, flood and debris closures.')

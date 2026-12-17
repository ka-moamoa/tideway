import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {lattice} from './src/model.js'
import {createWalkers} from './src/walkers.js'
import {streetRhythm} from './src/rhythm.js'

assert.deepEqual(streetRhythm(8),{cars:1.3,walkers:1})
assert.equal(streetRhythm(17).cars,1.4)
assert.equal(streetRhythm(12.5).walkers,1.25)
assert.ok(streetRhythm(3).cars<.2&&streetRhythm(3).walkers<.05)
assert.deepEqual(streetRhythm(-.5),streetRhythm(23.5))
// Scrub a full day in one-minute steps, including the midnight wrap.
for(let m=0;m<=1440;m++){
 const now=streetRhythm(m/60),before=streetRhythm((m-1)/60)
 assert.ok(now.cars>0&&now.cars<=1.4&&now.walkers>0&&now.walkers<=1.25)
 assert.ok(Math.abs(now.cars-before.cars)<.012&&Math.abs(now.walkers-before.walkers)<.012)
}

function setup(geo,pin=false,walks=[]){
 const g=lattice(geo)
 g.pin=pin
 const scene=new T.Scene(),people=createWalkers(scene,g,geo,walks)
 const group=scene.getObjectByName('People walking')
 const dry={depth:new Float32Array(g.N)}
 people.prepare(dry)
 function positions(t,pose=[0,0,145,0,55],detail=true,enabled=true,activity){
   const n=people.draw(t,pose,detail,enabled,activity)
   assert.equal(n,people.count)
   assert.equal(group.visible,n>0)
   if(!n)return []
   assert.ok(n<=(detail?84:36))
   assert.equal(group.children.length,1)
   const [mesh]=group.children,mat=mesh.instanceMatrix.array
   return Array.from({length:n},(_,j)=>[mat[16*j+12],mat[16*j+14]])
 }
 return {positions,people,dry,g}
}

const w=51,h=31,dem={w,h,x:-500,z:-300,step:20,v:Array(w*h).fill(2)}
const geo={dem,water:[],roads:[{k:'residential',p:[[-200,0],[180,0]]}],buildings:[]}
const {positions,people,dry,g}=setup(geo)
assert.deepEqual(positions(0,[0,0,750,0,55]),[])
const start=positions(0)
assert.ok(start.length>2)
assert.ok(start.every(([x,z])=>Math.abs(z)>3.85&&Math.abs(z)<5.34))
const second=positions(.25)
assert.ok(start.some(([x,z])=>second.some(([u,v])=>v===z&&Math.abs(x-u)>.22&&Math.abs(x-u)<.38)))
assert.deepEqual(positions(0),start)
assert.deepEqual(positions(0,undefined,true,false),[])
// On an uncrowded road, increasing activity adds whole groups in gaps. It
// never displaces the people already walking, even after a clock rewind.
let night=0,commute=0,lunch=0
for(let t=0;t<600;t+=7){
 const at=h=>positions(t,undefined,true,true,streetRhythm(h).walkers)
 const quiet=at(3),rush=at(8),busy=at(12.5)
 assert.deepEqual(at(3),quiet)
 assert.deepEqual(positions(t),rush)
 for(const [a,b] of [[quiet,rush],[rush,busy]])
   for(const [x,z] of a)assert.ok(b.some(([u,v])=>x===u&&z===v))
 night+=quiet.length;commute+=rush.length;lunch+=busy.length
}
assert.ok(night<commute*.2&&lunch>commute*1.1)
const closed={...dry,...g.network.assess(dry.depth,null,false,[{link:0}])}
const wet={depth:new Float32Array(g.N).fill(.08)}
for(const pair of [[dry,closed],[closed,dry],[wet,dry],[dry,wet]]){
 people.prepare(...pair)
 assert.deepEqual(positions(0),[])
}
people.prepare(dry)
assert.deepEqual(positions(0),start)

// A path passes a building and intersects a street. Avoid their footprints.
const park={...geo,buildings:[{p:[[-2,10],[2,10],[2,35],[-2,35]]}]}
const path=setup(park,false,[{p:[[0,-140],[0,0],[0,140]],width:2.5}])
let companions=false
for(let t=0;t<120;t+=.5){
 const group=path.positions(t).filter(([x])=>Math.abs(x)<1)
 assert.ok(group.every(([x,z])=>Math.abs(z)>3.8&&(z<10||z>35)))
 if(group.some(([x,z],i)=>group.some(([u,v],j)=>i!==j&&Math.hypot(u-x,v-z)<1.5)))companions=true
}
assert.ok(companions)
for(const [folder,pose] of [['data',[68,244,163,19,54]],['pin',[-1006,257,210,12,55]]]){
 const geo=JSON.parse(readFileSync(new URL('./'+folder+'/city.json',import.meta.url)))
 const {positions,people,dry,g}=setup(geo,folder==='pin')
 for(const detail of [true,false]){
   const busiest=positions(0,pose,detail,true,streetRhythm(12.5).walkers)
   assert.ok(busiest.length>positions(0,pose,detail,true,streetRhythm(3).walkers).length)
 }
 people.prepare({...dry,blocked:new Uint8Array(g.network.links.length).fill(1)})
 for(const [x,z] of positions(0,pose))assert.ok(g.network.nearest(x,z,false).distance>5.5)
}
console.log('Local daily activity and walking groups passed on both maps including sidewalks, parks, flood edges and closures.')

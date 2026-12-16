import assert from 'node:assert/strict'
import {createNetwork} from './src/network.js'
import {drill} from './src/drill.js'
import {lattice,run,defaultSettings,centroid} from './src/model.js'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}
function check(r,h){
 assert.equal(r.departed+r.waiting+r.stranded,r.people)
 assert.ok(r.displaced>=0&&r.displaced<=r.people)
 assert.equal(r.departed,r.trips.reduce((n,t)=>n+t.count,0))
 for(const t of r.trips){
   assert.ok(t.start>=h&&t.end<=h+3&&t.start<t.end)
   assert.equal(t.count,t.bus?12:3)
   assert.ok(t.path.length>=2)
   assert.ok(t.path.every((p,i)=>p.every(Number.isFinite)&&(!i||p[0]!==t.path[i-1][0]||p[1]!==t.path[i-1][1])))
 }
}
const center=[[1,0]],point={x:1,z:0}
function simple(o,cut=-1,deck=0){
 const network=createNetwork([{p:[[0,0],[3,0],[10,0]],o}],()=>0,[-10,-10,10,10])
 const g={network,homes:[0],wet:[0]}
 const frames=Array.from({length:25},(_,i)=>({blocked:[+(i===cut)]}))
 return drill(g,{peak:[.16],deck:[deck],frames},center,point,{hour:0,buses:4})
}
assert.equal(simple(false).departed,120)
assert.equal(simple(false).displaced,120)
assert.equal(simple(false,-1,.5).displaced,0)
assert.equal(simple(false,1).stranded,84) // Start or end of either of first two waves
const backward=createNetwork([{p:[[10,0],[0,0]],o:true}],()=>0,[-10,-10,10,10])
const rev={network:backward,homes:[0],wet:[0]}
const flood={peak:[0],deck:[0],frames:Array.from({length:25},()=>({blocked:[0]}))}
assert.equal(drill(rev,flood,center,point,{hour:20,buses:4}).stranded,120)
assert.equal(drill(rev,flood,[],point,{hour:20,buses:4}).people,0)
for(const [geo,x,z] of [[city,-201,1686],[pin,-430,355]]){
 const g=lattice(geo),r=run(g,defaultSettings),c=geo.buildings.map(b=>centroid(b.p))
 for(const h of [0,8,10,14,20]){
   const d=n=>drill(g,r,c,{x,z},{hour:h,buses:n})
   const a=d(0),b=d(2),four=d(4)
   for(const v of [a,b,four]){
      check(v,h)
      assert.equal(v.displaced,a.displaced)
      for(const t of v.trips){
        const [u,w]=t.path.at(-1)
        assert.ok(Math.abs(u)>=2399.9||w<=-1999.9||w>=2399.9)
      }
   }
   assert.deepEqual(b,d(2))
   assert.equal(a.waiting,48)
   assert.equal(b.waiting,24)
   assert.equal(four.waiting,0)
   assert.ok(a.departed<=b.departed&&b.departed<=four.departed)
   if(h===0)assert.equal(four.departed,120)
 }
}
console.log('Drill checks passed for both maps, one-way links, capacity, closure timing and elevated entries.')

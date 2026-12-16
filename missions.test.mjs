// Run with node missions.test.mjs. Use the two actual maps and the workshop solver.
import assert from 'node:assert/strict'
import {missions,price,project,playRun,grade} from './src/missions.js'
import {centroid,lattice} from './src/model.js'
import {localReport} from './src/community.js'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}

assert.equal(missions.length,4)
assert.deepEqual([0,1,2,3,4].map(b=>price([],b)),[0,0,0,1,2])
for(const [id,m] of missions.entries()){
 const geo=m.site==='savannah'?city:pin,g=lattice(geo),centers=geo.buildings.map(b=>centroid(b.p))
 const local=localReport(g,centers,m,m.radius)
 for(const [i,[x,z,name]] of m.sites.entries()){
   assert.equal(g.wet[g.cell(x,z)],0,name)
   assert.ok(x>=g.x0&&x<=g.x0+(g.w-1)*g.S&&z>=g.z0&&z<=g.z0+(g.h-1)*g.S,name)
   for(const type of m.types){
     const a=project(m,i,type)
     assert.deepEqual([a.index,a.type,a.x,a.z],[i,type,x,z])
     assert.ok(Number.isFinite(a.angle)&&price([a])<=m.budget)
   }
 }
 const {unbuilt,reference}=playRun(g,id,[],true)
 const d=i=>project(m,i,'ditch'),h=i=>project(m,i,'homes'),p=i=>project(m,i,'pump')
 const snapshot=structuredClone(m.settings)
 const baseline=local.measure(unbuilt)
 let previous=-1
 function attempt(plan,cost,stars,values,alternate=null){
   assert.ok(plan.every(a=>m.types.includes(a.type)))
   assert.equal(price(plan,id===2?4:2),cost)
   assert.ok(cost<=m.budget)
   const {built,other}=playRun(g,id,plan,false)
   assert.equal(Boolean(other),Boolean(m.alternate))
   if(alternate){
     const {exposed,cut,duration}=local.measure(other)
     assert.deepEqual([exposed,cut,duration],alternate)
   }
   function check(buses,hour,score,expected){
     const result=grade(g,centers,id,unbuilt,built,{buses,hour},other,reference)
     assert.equal(result.stars,score,m.title)
     assert.equal(result.goals.length,3)
     assert.equal(result.goals.filter(([pass])=>pass).length,score)
     assert.deepEqual(result.rows.map(row=>row.slice(1)),expected)
     if(id===2){
       assert.equal(result.trips.reduce((n,t)=>n+t.count,0),expected[0][1])
       for(const column of [0,1])assert.equal(expected[0][column]+expected[1][column]+expected[2][column],120)
     }
   }
   if(id===2&&stars===3){
     // Same roads, either two fewer buses or one hour later.
     check(2,9,1,[[60,96],[24,24],[36,0],[15,6]])
     check(4,10,1,[[36,84],[0,0],[84,36],[15,6]])
   }
   check(id===2?4:2,9,stars,values)
   assert.ok(stars>previous&&previous<3)
   if(stars===3)assert.ok(previous>=0,'Demonstrate a recovery before awarding three stars')
   previous=stars
 }
 if(id===0){
   assert.equal(reference,null)
   attempt([d(0)],1,1,[[10,3],[4,2],[87,32.1]])
   attempt([d(0),d(1)],2,3,[[10,0],[4,1],[87,0]])
 }else if(id===1){
   assert.equal(local.link.n,'East Park Lane')
   assert.deepEqual(m.alternate,{power:true,upkeep:30})
   // A pump without power should match the unbuilt failure case.
   attempt([p(2)],4,0,[[192,192],[11,11],[2532.7,2532.7]],[155,0,1850.4])
   attempt([d(0),d(1),d(2)],3,1,[[192,169],[11,0],[2532.7,2156]],[152,0,1816.1])
   attempt([d(0),d(1),d(2),h(0),h(1)],9,3,[[192,105],[11,0],[2532.7,1308.6]],[92,0,1074.1])
 }else if(id===2){
   assert.equal(reference,null)
   attempt([d(1)],3,1,[[72,105],[0,0],[48,15],[15,15]])
   attempt([d(0),d(1)],4,3,[[72,120],[0,0],[48,0],[15,6]])
 }else{
   assert.equal(local.link.n,'Pin Point Avenue')
   assert.equal(m.settings.slr,.6)
   assert.deepEqual(m.alternate,{slr:0})
   const low=local.measure(reference)
   assert.deepEqual([low.exposed,low.cut,low.duration],[4,12,28.9])
   // Three drains suffice at the lower stage but fail for two hours at +0.6 m.
   attempt([d(0),d(1),d(2)],3,1,[[12,2],[8,6],[45.7,37.2]],[4,0,25.7])
   attempt([p(0),d(1),d(2)],6,3,[[12,0],[8,5],[45.7,25.8]],[3,0,15.5])
 }
 assert.equal(previous,3)
 assert.deepEqual(local.measure(unbuilt),baseline)
 assert.deepEqual(m.settings,snapshot)
 console.log(m.title,'recovered to 3 stars')
}

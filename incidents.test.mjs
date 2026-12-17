import assert from 'node:assert/strict'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}
import {lattice,run,centroid,defaultSettings} from './src/model.js'
import {createNetwork} from './src/network.js'
import {archive,archivedWeather} from './src/storms.js'
import {districts} from './src/years.js'
import {incidents,dispatch} from './src/incidents.js'
import {tripPosition} from './src/evacuation.js'

// A simple access chain. A tree physically severs the first route, even
// when the road is dry. Water on the same road does not double the count.
{
 const net=createNetwork([{p:[[10,1],[5,1]]},{p:[[5,1],[2,1]]}],x=>x,[0,0,10,10])
 const water=new Float32Array(11),trees=[{link:0}]
 const dry=net.assess(water,null)
 const down=net.assess(water,null,false,trees)
 assert.equal(dry.isolated,0)
 assert.equal(down.isolated,2)
 assert.equal(down.floodClosed,0)
 assert.equal(down.closed,1)
 assert.deepEqual([...down.blocked],[1,0])
 assert.equal(down.trees[0].flooded,false)
 water[10]=.32
 const both=net.assess(water,null,false,trees)
 assert.equal(both.closed,1)
 assert.equal(both.floodClosed,1)
 assert.equal(both.trees[0].flooded,true)
 assert.equal(net.assess(water,null).isolated,2)
 assert.deepEqual(trees,[{link:0}])
}

// Rain evenly covers two identical pumps on separated ground. During
// the outage only one stops. A local battery partially restores its rate.
// The generator in a different neighborhood does not supply these cells.
{
 const w=39,h=13,N=w*h
 const grid=lattice({dem:{w,h,x:0,z:0,step:20,v:Array(N).fill(3)},water:[],roads:[],buildings:[]})
 const power={x:180,z:120,radius:220,i:0,start:4,end:10}
 const storm={...defaultSettings,imported:{rainMm:Array(24).fill(80)}}
 const pump={type:'pump',x:180,z:120,angle:0},battery={...pump,type:'backup'}
 const distant={...pump,x:580}
 const test=(actions,outage=power)=>run(grid,{...storm,incidents:{trees:[],outage}},actions)
 const plain=run(grid,storm,[pump])
 const down=test([pump])
 const both=test([pump,distant]),remote=test([distant])
 const backup=test([pump,battery]),fixed=test([pump],{...power,end:6})
 const lost=down.frames
 assert.deepEqual(lost[4].depth,plain.frames[4].depth)
 assert.equal(lost[3].outage,false)
 assert.equal(lost[4].outageDistrict,0)
 assert.equal(lost[9].blackout.i,0)
 assert.equal(lost[10].outageDistrict,-1)
 for(let t=5;t<=10;t++){
   assert.equal(lost[t].pumped,0)
   assert.ok(backup.frames[t].pumped>0&&backup.frames[t].pumped<plain.frames[t].pumped)
   assert.equal(both.frames[t].pumped,remote.frames[t].pumped)
 }
 assert.equal(fixed.frames[6].pumped,0)
 assert.ok(fixed.frames[7].pumped>0)
 assert.ok(lost[11].pumped>0)
 for(const f of [plain,down,both,remote,backup,fixed]){
   assert.ok(Math.abs(f.volume.residual/f.volume.rain)<1e-5)
 }
}

// Always cover the paired story on both maps. Add --all for an exhaustive
// playthrough of the remaining 20 map/window combinations.
const all=process.argv.includes('--all')
for(const [site,geo] of [['savannah',city],['pin',pin]]){
 const grid=lattice(geo),d=districts(grid,geo.buildings.map(b=>centroid(b.p)),site)
 const pair=['debby','helene']
 const simulate=(r,projects=[],crew='none',days=[0,0,0])=>{
   const schedule=incidents(grid,d,r,projects,crew)
   const settings={...archivedWeather(r,site),incidents:structuredClone(schedule)}
   const actions=projects.filter(a=>a.type!=='trim').map(({i,type})=>({i,type,x:d[i].x,z:d[i].z,angle:0}))
   const result=run(grid,settings,actions)
   const call=dispatch(grid,d,r,result,schedule,days)
   return {schedule,result,call}
 }
 for(const r of archive){
   const plan=incidents(grid,d,r)
   const [early,later]=plan.times
   assert.ok(early>=0&&later>early+1&&later<24)
   assert.equal(plan.crewStart,early)
   for(const t of [...plan.trees,...(plan.outage?[plan.outage]:[])]){
     assert.ok(t.start>early+1&&t.start<later&&t.end>later+1)
     assert.equal(d[t.i].i,t.i)
   }
   if(!all&&!pair.includes(r.id))continue
   const {result,call}=simulate(r)
   assert.equal(call.options.length,6)
   for(const o of call.options){
     if(!o.mode)assert.ok(o.open&&o.served===12&&o.urgentServed>0)
     else assert.equal(o.urgentServed,0)
     if(o.open){
       assert.equal(o.trips[0].count,o.served)
       assert.ok(tripPosition(o,o.start+.5))
     }else{
       assert.ok(o.reason)
       assert.equal(o.trips.length,0)
       assert.equal(o.served,0)
     }
   }
   if(!pair.includes(r.id))continue
   const trees=plan.trees[0].i,power=plan.outage.i
   const coach=(c,i)=>c.options[2*i+1]
   assert.match(coach(call,trees).reason,/Tree/)
   assert.equal(coach(call,power).penalty,8)
   assert.equal(coach(call,power).served,12)
   assert.equal(result.frames[later].trees.length,1)
   assert.equal(result.frames[later].closed,result.frames[later].floodClosed+1)
   assert.equal(result.frames[later].outageDistrict,power)
   const crew=r.id==='helene'?'trees':'power'
   const fixed=simulate(r,[],crew)
   const restored=crew==='trees'?trees:power
   assert.equal(coach(fixed.call,restored).served,20)
   assert.equal(fixed.result.frames[later-1].trees.length,1)
   assert.equal(fixed.result.frames[later-1].outage,true)
   assert.equal(fixed.result.frames[later].trees.length,Number(crew!=='trees'))
   assert.equal(fixed.result.frames[later].outage,crew!=='power')
   if(r.id==='helene'){
     const repaired=simulate(r,[],'power')
     assert.equal(plan.outage.start,3)
     assert.equal(later,5)
     assert.equal(repaired.result.frames[2].blackout,null)
     assert.deepEqual(repaired.result.frames[3].blackout,repaired.schedule.outage)
     assert.deepEqual(repaired.result.frames[4].blackout,repaired.schedule.outage)
     assert.equal(repaired.result.frames[later].blackout,null)
     assert.equal(coach(repaired.call,power).capacity,20)
     assert.equal(coach(call,power).capacity,12)
     assert.deepEqual(result.frames[24].blackout,plan.outage)
     const protectedRun=simulate(r,[{i:power,type:'backup'},{i:trees,type:'trim'}],'none',[1,16,150])
     assert.deepEqual(protectedRun.result.frames[later].blackout,plan.outage)
     assert.equal(protectedRun.result.frames[later].outage,true)
     assert.equal(coach(protectedRun.call,power).penalty,0)
     assert.equal(coach(protectedRun.call,power).served,20)
     assert.equal(coach(protectedRun.call,trees).served,20)
     assert.deepEqual(protectedRun.call.blocks.map(b=>b.extra),[1,2,6])
     assert.equal(protectedRun.call.need,call.need+9)
   }
 }
 console.log(site,all?'12 storm windows':'Debby and Helene','verified routes, tree crews, local power and recovery demand')
}

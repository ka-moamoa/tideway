import assert from 'node:assert/strict'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}
import {archivedWeather} from './src/storms.js'
import {lattice,centroid} from './src/model.js'
import {districts,yearRun} from './src/years.js'
import {incidents,dispatch} from './src/incidents.js'
import {begin,current,series,assets,cash,buy,installations,lots,measure,rebuild,
        results,advance,interval,extra,repairs,snapshot,restore} from './src/chronology.js'

const ids=['june','matthew','irma','dorian','nicole','idalia','debby','helene','november','may','august','october']
// End of each 24-hour window to the NEXT start, UTC. This excludes a day
// for the storm itself and preserves hours across time zone changes.
const gaps=[20077,8100,17340,27882,7008,8166,1222,974,4432,2108,1362,null]
const wire=s=>JSON.parse(JSON.stringify(snapshot(s)))
function roundTrip(s){
  const stored=wire(s)
  // Only the decisions, storm reports and order lists are authoritative.
  Object.assign(stored,{bank:1e6,days:[0,0,0],totals:[999,999,999],parks:[true,true,true],built:[{type:'pump',i:2}]})
  for(const h of stored.history)Object.assign(h,{remaining:[99,99,99],earned:99})
  const t=restore(stored,s.site,s.kind)
  assert.ok(t)
  assert.equal(t.bank,s.bank)
  assert.deepEqual(t.days,s.days)
  assert.deepEqual(t.totals,s.totals)
  assert.deepEqual(t.parks,s.parks)
  assert.deepEqual(t.orders,s.orders)
  assert.deepEqual(t.built,s.built)
  assert.deepEqual(t.history,s.history.map(({goals,...saved})=>saved))
  return t
}
function reject(s,change){
  const copy=wire(s)
  change(copy)
  assert.equal(restore(copy,s.site,s.kind),null)
}
const block=(wet=0,cut=0,power=0)=>({wet,cut,power,held:0,trees:0})
const clear=[block(),block(),block()]
const damage=[block(30,10,14),block(17,7),block()]
assert.equal(repairs(damage[0]),112)
assert.equal(repairs(damage[1]),66)
assert.deepEqual([0,1,15,16,30,31,90,150].map(extra),[0,1,1,2,2,3,6,6])
{
 const start=begin('savannah','pair')
 const s=buy(start,1,'garden')
 assert.deepEqual(buy(s,1,'garden'),start)
 assert.equal(buy(s,-1,'road'),s)
 assert.equal(buy(s,0,'constructor'),s)
 assert.equal(buy(s,0,['pump']),s)
 assert.equal(buy(s,0,'pump'),s)
 assert.equal(cash(s),3)
 const {hours}=interval(s)
 assert.equal(hours,50*24+22)
 assert.deepEqual(rebuild(s,damage,-1,hours).remaining,[62,16,0])
 assert.deepEqual(rebuild(s,damage,1,hours).remaining,[62,0,0])
 assert.deepEqual(rebuild(s,damage,1,hours).parks,[false,true,false])
 assert.equal(rebuild(s,damage,1,31*24-1).parks[1],false)
 assert.equal(rebuild(s,damage,1,31*24).parks[1],true)
 assert.equal(rebuild(s,damage,2,0).start[2],0)
 const urgent={i:0,mode:0,served:12,urgentServed:8}
 const coach={i:1,mode:1,served:20,urgentServed:0}
 const call={options:[urgent,coach],need:64}
 assert.equal(results(damage,clear,call,coach).stars,3)
 assert.equal(results(damage,damage,call,urgent).stars,1)
 assert.equal(results(damage,damage,call,null).stars,0)
}

// Exercise purchases, saving after every round and the whole calendar with
// lightweight numeric reports. Real paired simulations follow below.
for(const [site,geo] of [['savannah',city],['pin',pin]]){
 const grid=lattice(geo),d=districts(grid,geo.buildings.map(b=>centroid(b.p)),site)
 const other=site==='savannah'?'pin':'savannah'
 for(const kind of ['all','pair']){
   let s=begin(site,kind),budget=5
   const sequence=kind==='pair'?['debby','helene']:ids
   assert.deepEqual(series(s).map(r=>r.id),sequence)
   for(const [t,id] of sequence.entries()){
     assert.equal(current(s).id,id)
     const hours=sequence[t+1]?gaps[ids.indexOf(id)]:null
     assert.equal(interval(s).hours,hours)
     assert.equal(interval(s).next?.id,sequence[t+1])
     if(t===0){
       s=buy(buy(s,1,'garden'),0,'ditch')
       budget-=3
     }else if(t===1){
       assert.equal(buy(s,1,'garden'),s)
       s=buy(s,2,'backup')
       budget-=2
     }
     assert.equal(cash(s),budget)
     s=roundTrip(s)
     const before=damage,after=id==='debby'?damage:clear
     const report={before,after,stars:id==='debby'?0:2,ride:null,need:65,crew:'none'}
     s=advance(s,report,id==='debby'?1:-1)
     const earned=hours===null?0:hours<2160?2:3
     budget+=earned
     assert.equal(s.bank,budget)
     assert.equal(s.history.at(-1).earned,earned)
     assert.equal(s.history.at(-1).event,id)
     assert.deepEqual(s.orders,[])
     if(id==='debby'){
       assert.deepEqual(s.days,[62,0,0])
       assert.deepEqual(s.totals,[112,66,0])
     }
     if(id==='helene'&&kind==='all')assert.deepEqual(s.days,[22,0,0])
     if(id==='november')assert.deepEqual(s.days,[0,0,0])
     s=roundTrip(s)
   }
   assert.equal(current(s),undefined)
   assert.equal(buy(s,1,'road'),s)
   assert.equal(restore(wire(s),other,kind),null)
   assert.equal(restore(wire(s),site,kind==='all'?'pair':'all'),null)
   for(const change of [
     x=>x.schema='tideway-campaign/1',
     x=>x.history.reverse(),
     x=>x.history.push(x.history[0]),
     x=>x.orders.push({type:'road',i:1}),
     x=>x.history[0].orders.push({type:'pump',i:1}),
     x=>x.history[0].orders.push(x.history[0].orders[0]),
     x=>x.history[0].orders[0].i=-1,
     x=>x.history[0].orders[0].type='unknown',
     x=>x.history[0].crew='both',
     x=>x.history[0].aid=3,
     x=>x.history[0].stars=4,
     x=>x.history[0].after[1].power=25,
     x=>x.history[0].before[1].trees=-1,
     x=>x.history[0].after.pop(),
     x=>x.history[0].ride={i:0,mode:0,served:3,urgent:4},
     x=>x.history[0].ride={i:0,mode:0,served:13,urgent:0},
     x=>x.history[0].ride={i:0,mode:1,served:21,urgent:0},
     x=>x.history[0].ride={i:0,mode:1,served:20,urgent:1}
   ])reject(s,change)
 }

 // District 1 gets a protected pickup, a garden and post-Debby repair aid.
 // Without aid that garden stays small. District 0 still needs extra seats
 // when Helene arrives, even though the power crew responded during Debby.
 let s=buy(buy(begin(site,'pair'),1,'garden'),1,'trim')
 for(const id of ['debby','helene']){
   const r=current(s),crew=id==='debby'?'power':'none'
   assert.equal(r.id,id)
   const plan=incidents(grid,d,r,assets(s),crew)
   const simulate=(inc,actions)=>yearRun(grid,{settings:{...archivedWeather(r,site),incidents:inc},actions})
   const before=measure(d,simulate(incidents(grid,d,r),[]))
   const actions=installations(s,d)
   assert.equal(actions.length,1)
   assert.equal(actions[0].capacity,id==='debby'?52:90)
   assert.equal(lots(s,d)[0].kind,id==='debby'?'canopy':'park')
   const sim=simulate(plan,actions)
   const after=measure(d,sim)
   const call=dispatch(grid,d,r,sim,plan,s.days)
   assert.ok(after[1].held>0)
   if(id==='debby'){
     assert.equal(before[0].power,12)
     assert.equal(after[0].power,2)
     assert.equal(after[1].trees,0)
     assert.ok(before[1].trees>0)
     assert.equal(call.options[1].served,20)
     assert.equal(rebuild(s,after,-1,interval(s).hours).parks[1],false)
   }else{
     assert.deepEqual(call.blocks.map(b=>b.extra),[site==='pin'?2:5,0,0])
     assert.equal(call.options[3].served,20)
     assert.equal(call.options[5].penalty,8)
   }
   const ride=call.options[id==='debby'?1:3]
   const report={...results(before,after,call,ride),crew}
   s=roundTrip(advance(s,report,id==='debby'?1:-1))
   assert.equal(s.parks[1],true)
   assert.equal(s.history.at(-1).ride.served,20)
   if(id==='debby')assert.deepEqual(s.days,[site==='pin'?26:62,0,0])
 }
 console.log(site,'verified 12 historical rounds, save guards and real Debby → Helene recovery')
}

// Clearing a 3D sight line must never remove a tree permanently or restore a
// crown on top of an active garden. No WebGL context is needed for this test.
{
 const T=await import('three')
 const {neighborhoodLayer}=await import('./src/neighborhoods.js')
 const trees=new T.Group(),m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3)
 for(const [i,x] of [0,30,65].entries())m.setMatrixAt(i,new T.Matrix4().makeTranslation(x,i+2,0))
 trees.add(m)
 const visit=neighborhoodLayer(new T.Scene(),{pin:true,height:()=>2},trees,()=>{})
 const heights=()=>[13,29,45].map(i=>m.instanceMatrix.array[i])
 const initial=heights()
 visit.roadView([{link:0,x:0,z:0,angle:0}])
 assert.ok(heights()[0]<-1000)
 visit.roadView([])
 assert.deepEqual(heights(),initial)
 visit.roadView([{link:2,x:30,z:0,angle:.23}])
 visit([{i:0,kind:'canopy',x:72.5,z:-32.5,age:0}])
 visit.roadView([])
 assert.ok(heights()[1]<-1000)
 visit([])
 assert.deepEqual(heights(),initial)
}

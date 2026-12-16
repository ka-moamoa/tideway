// Offline campaign checks. Run with node years.test.mjs.
import assert from 'node:assert/strict'
import {lattice,centroid,tools} from './src/model.js'
import {begin,event,year,chapters,paths,unlocked,service,due,cost,cash,toggle,
  portfolio,projects,advance,saveYears,restore,districts,additions,yearRun,evaluate} from './src/years.js'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}

const wire=s=>JSON.parse(JSON.stringify(saveYears(s)))
function reload(s){
 const restored=restore(wire(s),s.site)
 assert.deepEqual(restored,s)
 return restored
}
const start=begin('savannah')
assert.equal(cash(start),5)
assert.deepEqual(chapters.map((_,t)=>year(t)),[2030,2035,2040,2045,2050,2055])
assert.equal(paths.length,3)
for(const [path,p] of paths.entries()){
 for(let turn=0;turn<6;turn++){
   const {settings:v,period}=event({...start,path,turn})
   assert.equal(period,[5,10,0,50,100,0][turn])
   assert.equal(v.rain,100+Math.round(p.rain*turn/5))
   assert.equal(v.slr,Number((p.sea*turn/5).toFixed(2)))
   assert.equal(v.power,turn!==3)
   assert.equal(v.upkeep,turn===5?15:65)
   assert.equal(v.surge,[0,0,2.65,0,2,4.2][turn])
 }
}

// Check independent order rules before running the more expensive storms.
for(const i of [-1,3,0.5,'0'])assert.equal(toggle(start,i,'pump'),start)
for(const t of ['constructor','wall','undefined'])assert.equal(toggle(start,0,t),start)
const pump=toggle(start,0,'pump')
assert.equal(cash(pump),1)
assert.equal(toggle(pump,1,'road'),pump)
assert.deepEqual(toggle(pump,0,'pump'),start)
assert.equal(start.orders.length,0)
for(const [type,turn] of Object.entries(unlocked)){
 const s={...start,turn}
 if(turn){
   const locked={...s,turn:turn-1}
   assert.equal(toggle(locked,0,type),locked)
 }
 assert.equal(cost(s,0,type),tools[type].cost)
 const first=toggle(s,0,type)
 assert.equal(cash(first),s.bank-tools[type].cost)
 const asset=first.orders[0]
 assert.equal(asset.stamp,turn)
 if(turn>=5)continue
 const early={...s,turn:turn+1,assets:[asset]}
 assert.equal(due(early,asset),false)
 assert.equal(toggle(early,0,type),early)
 const later={...early,turn:turn+2}
 assert.equal(due(later,asset),service.includes(type))
 if(later.turn>=6)continue
 const renewal=toggle(later,0,type)
 if(!service.includes(type)){assert.equal(renewal,later);continue}
 assert.equal(cash(renewal),later.bank-1)
 assert.equal(portfolio(renewal).length,1)
 assert.equal(portfolio(renewal)[0].stamp,later.turn)
 assert.equal(due(renewal,portfolio(renewal)[0]),false)
 assert.deepEqual(toggle(renewal,0,type),later)
}

function checkSave(s){
 function rejects(mutate){
   const f=wire(s)
   mutate(f)
   assert.equal(restore(f,s.site),null)
 }
 assert.equal(restore(null,s.site),null)
 assert.equal(restore(wire(s),s.site==='pin'?'savannah':'pin'),null)
 rejects(f=>f.schema='tideway-campaign/0')
 rejects(f=>f.path=3)
 rejects(f=>f.zone=-1)
 rejects(f=>f.growth.pop())
 rejects(f=>f.growth[0]=1.5)
 rejects(f=>f.history[0].stats=[0])
 rejects(f=>f.history[0].stats[2]=-1)
 rejects(f=>f.history[0].medals[0]=2)
 rejects(f=>f.history[0].orders=[{i:0,type:'backup'}]) // locked in 2030
 rejects(f=>f.history[0].orders=[{i:0,type:'pump'},{i:1,type:'pump'}]) // over budget
 rejects(f=>f.history[1].orders=[{i:0,type:'pump'}]) // premature service
 rejects(f=>f.history[0].orders=[{i:1,type:'ditch'},{i:1,type:'ditch'}])
 rejects(f=>f.orders=[{i:0,type:'__proto__'}])
 rejects(f=>f.orders.push({...f.orders[0]}))
 if(s.turn===6){
   rejects(f=>f.orders=[{i:0,type:'ditch'}])
   rejects(f=>{f.growth.push(1);f.history.push(f.history[0])})
 }
 // Replayed decisions, rather than user-provided account balances or
 // timestamps, determine credit and expiry. Score history is a local record.
 const save=wire(s)
 save.bank=1000
 save.turn=-1
 save.assets=[]
 save.history[0].spent=0
 save.history[0].orders[0].stamp=99
 if(save.orders.length)save.orders[0].stamp=99
 assert.deepEqual(restore(save,s.site),s)
}

// Six Higher water rounds per site. Each row lists growth district, orders,
// and baseline/plan pairs for exposure, lost road hours and wet new entries.
const plays={
 savannah:[
   [0,[[0,'pump'],[1,'ditch']],[17,3,13,0,3,0]],
   [1,[[0,'homes'],[2,'ditch']],[9,0,15,0,3,0]],
   [0,[[0,'pump'],[1,'ditch'],[0,'backup']],[67,36,40,31,7,0]],
   [2,[[2,'ditch'],[1,'homes']],[49,11,32,24,7,0]],
   [1,[[0,'pump'],[1,'ditch'],[0,'ditch']],[82,30,50,36,11,1]],
   [2,[[2,'ditch'],[2,'homes']],[154,66,52,44,17,3]]
 ],
 pin:[
   [0,[[0,'pump'],[1,'ditch']],[4,1,24,1,1,0]],
   [1,[[2,'road'],[2,'ditch']],[4,0,25,0,1,0]],
   [0,[[0,'pump'],[1,'ditch'],[0,'backup']],[38,14,40,28,5,0]],
   [2,[[2,'ditch'],[0,'homes']],[35,9,44,20,5,0]],
   [1,[[0,'pump'],[1,'ditch'],[1,'garden']],[65,28,53,40,7,2]],
   [2,[[2,'ditch'],[1,'homes']],[121,72,53,48,16,6]]
 ]
}
for(const [site,geo] of [['savannah',city],['pin',pin]]){
 const g=lattice(geo),centers=geo.buildings.map(b=>centroid(b.p)),d=districts(g,centers,site)
 let s=begin(site,1)
 assert.equal(new Set(d.flatMap(a=>a.parcels)).size,54)
 for(const a of d){
   assert.equal(g.wet[g.cell(a.x,a.z)],0)
   assert.equal(g.wet[g.cell(a.road.x,a.road.z)],0)
   assert.equal(a.parcels.length,18)
   for(const j of a.parcels)assert.ok(a.buildings.includes(j)&&Number.isInteger(g.homes[j]))
   const full={...s,turn:6,growth:Array(6).fill(a.i)}
   assert.deepEqual(additions(d,full),a.parcels.map(j=>({i:a.i,j})))
 }
 const occupied=[],used=[0,0,0]
 for(const [t,[zone,orders,expected]] of plays[site].entries()){
   assert.equal(s.turn,t)
   assert.equal(s.bank,5+4*t-s.history.reduce((n,row)=>n+row.spent,0))
   s={...s,zone}
   for(const [i,type] of orders){
     const next=toggle(s,i,type)
     assert.equal(next.orders.length,s.orders.length+1)
     s=next
   }
   s=reload(s)
   if(t===2)checkSave(s)
   const j=used[zone]
   for(const n of d[zone].parcels.slice(j,j+3))occupied.push({i:zone,j:n})
   used[zone]+=3
   assert.deepEqual(additions(d,s),occupied)
   const {settings}=event(s),actions=projects(d,s)
   if(t===4)assert.ok(!actions.some(a=>a.type==='backup')) // 2040 backup expired
   if(t===5)assert.ok(actions.some(a=>a.type==='pump'&&a.i===0))
   const base=yearRun(g,{settings,actions:[]}),built=yearRun(g,{settings,actions})
   const r=evaluate(g,d,s,base,built)
   assert.deepEqual(r.stats,expected,site+' '+year(t))
   const expectedMedals=site==='savannah'
     ?[[true,true,true],[true,true,true],[true,true,true],[true,true,true],[true,true,true],[true,false,false]]
     :[[true,true,true],[true,true,true],[true,true,true],[true,true,true],[true,true,false],[true,true,false]]
   assert.deepEqual(r.medals.map(m=>m[0]),expectedMedals[t],site+' '+year(t))
   assert.ok(r.advice.length&&d[r.next])
   if(site==='pin'&&t===3){
     // Replay the 2045 blackout after declining the 2040 microgrid.
     const file=wire(s)
     file.history[2].orders.pop()
     const alternate=restore(file,site)
     assert.equal(cash(alternate),cash(s)+2)
     const noBackup=yearRun(g,{settings,actions:projects(d,alternate)})
     const check=evaluate(g,d,alternate,base,noBackup)
     assert.deepEqual(check.stats,[35,20,44,42,5,0])
     assert.deepEqual(check.medals.map(m=>m[0]),[false,false,true])
   }
   const balance=cash(s)
   s=reload(advance(s,r))
   assert.equal(s.turn,t+1)
   assert.equal(s.orders.length,0)
   assert.equal(s.bank,balance+(t<5?4:0))
   assert.deepEqual(s.history[t].stats,expected)
   assert.equal(s.growth[t],zone)
 }
 checkSave(s)
 assert.equal(advance(s,null),s)
 assert.equal(toggle(s,0,'garden'),s)
 assert.equal(s.bank,site==='savannah'?1:0)
 assert.deepEqual(additions(d,s),occupied)
 assert.equal(new Set(occupied.map(o=>o.j)).size,18)
 console.log(site,'six campaign turns verified, 18 growth entries, ending credits',s.bank)
}

// Exercise real, budget-constrained routes, including service payments.
// Spoilers below. These are examples, not prescribed player actions.
import assert from 'node:assert/strict'
import {centroid,lattice} from './src/model.js'
import {targets} from './src/targets.js'
import {advance,begin,cash,districts,evaluate,event,paths,projects,toggle,year,yearRun} from './src/years.js'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}

const routes={
 savannah:[
  [0,[[0,'pump']]],
  [0,[[2,'pump']]],
  [0,[[0,'pump'],[0,'homes'],[1,'ditch']]],
  [0,[[0,'backup'],[2,'ditch']]],
  [0,[[0,'pump'],[2,'pump'],[1,'road']]],
  [0,[[2,'road'],[1,'ditch']]]
 ],
 pin:[
  [0,[[0,'pump'],[1,'ditch']]],
  [1,[[1,'pump']]],
  [0,[[0,'pump'],[1,'ditch'],[0,'backup']]],
  [1,[[1,'pump'],[1,'backup'],[2,'ditch']]],
  [0,[[0,'pump'],[1,'ditch']]],
  [1,[[1,'pump'],[2,'ditch']]]
 ]
}

// The blackout requires both 24-hour service on one road and an upper
// limit on the other two closures. A citywide average cannot satisfy it.
const row=(cut,exposed=3,newWet=0)=>({a:{cut:16,exposed:6,newWet:1},b:{cut,exposed,newWet}})
const checks=(turn,rows)=>targets({site:'pin',turn},rows)
assert.equal(checks(3,[row(0),row(15),row(15)])[1].hit,true)
assert.equal(checks(3,[row(0),row(1),row(16)])[1].hit,false)
assert.equal(checks(3,[row(1),row(1),row(1)])[1].hit,false)
assert.equal(checks(2,[row(0),row(1),row(16)])[1].hit,false)
assert.equal(checks(2,[row(15),row(15),row(15)])[1].hit,true)
// In 2050, benefits to buildings and streets must be co-located.
assert.equal(checks(4,[row(0,6),row(10,3),row(16,1)])[1].value,1)
assert.equal(checks(4,[row(0,5),row(10,3),row(16,1)])[1].hit,true)
// Enough dry entries alone cannot excuse worse conditions on another block.
assert.equal(checks(5,[row(0),row(1),row(1,7)])[2].hit,false)
assert.equal(checks(5,[row(0),row(1),row(17)])[2].hit,false)
assert.equal(checks(5,[row(0),row(1),row(1,2,2)])[2].hit,true)
assert.equal(checks(5,[row(0),row(1),row(1,2,3)])[2].hit,false)

for(const [site,geo] of [['savannah',city],['pin',pin]]){
 const g=lattice(geo),d=districts(g,geo.buildings.map(b=>centroid(b.p)),site)
 // All paths start with the same storm and orders. Reuse that pair only.
 let opening
 for(const [path,climate] of paths.entries()){
  let s=begin(site,path)
  for(const [turn,[zone,orders]] of routes[site].entries()){
   const test=site+' '+climate.name+' '+year(turn)
   s={...s,zone}
   for(const [i,type] of orders){
    const next=toggle(s,i,type)
    assert.equal(next.orders.length,s.orders.length+1,test+' '+type)
    s=next
   }
   assert.ok(cash(s)>=0,test)
   const {settings}=event(s),actions=projects(d,s)
   const pair=turn===0&&opening?opening:[
    yearRun(g,{settings,actions:[]}),yearRun(g,{settings,actions})
   ]
   if(!turn)opening=pair
   const result=evaluate(g,d,s,...pair)
   const goals=targets(s,result.rows)
   const preview=targets(s,result.rows.map(({a})=>({a,b:a})))
   assert.deepEqual(preview.map(o=>[o.label,o.need]),goals.map(o=>[o.label,o.need]),test)
   assert.deepEqual(goals.map(o=>o.hit),[true,true,true],test)
   assert.deepEqual(result.medals.map(([hit])=>hit),goals.map(o=>o.hit),test)
   for(const goal of goals){
    assert.ok(goal.label&&goal.detail&&goal.unit,test)
    assert.ok(Number.isInteger(goal.value)&&Number.isInteger(goal.need)&&goal.value>=goal.need,test)
   }
   s=advance(s,result)
  }
  const score=s.history.flatMap(row=>row.medals).reduce((a,b)=>a+b,0)
  assert.equal(score,18)
  console.log(site,climate.name,score+'/18')
 }
}

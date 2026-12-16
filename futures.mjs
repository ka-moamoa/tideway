// Generate the read-only neighborhood albums with the same solver, budgets,
// road closures, response windows and validated save format as a player.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {centroid,lattice} from './src/model.js'
import {advance,begin,districts,evaluate,event,projects,responseAt,restore,saveYears,toggle,yearRun} from './src/years.js'
import {evacuation} from './src/evacuation.js'
import {hubs} from './src/blocks.js'
import savannah from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}

const rounds=[
 [0,[[0,'garden'],[0,'road']],[0,'park']],
 [1,[[1,'homes'],[2,'ditch']],[0,'market']],
 [0,[[0,'pump']],[0,'hub']],
 [1,[[0,'backup'],[1,'garden']],[1,'park']],
 [2,[[0,'pump'],[2,'road']],[2,'hub']],
 [2,[[2,'garden'],[2,'homes']]]
]
const albums={}
for(const [site,geo] of Object.entries({savannah,pin})){
 const grid=lattice(geo),d=districts(grid,geo.buildings.map(b=>centroid(b.p)),site)
 let s=begin(site,1)
 for(const [zone,orders,gift] of rounds){
   s={...s,zone}
   for(const order of orders){
     const next=toggle(s,...order)
     assert.notEqual(next,s)
     s=next
   }
   const {settings}=event(s),actions=projects(d,s),crew=s.turn===2?1:s.turn===5?2:null
   const base=yearRun(grid,{settings,actions:[]})
   const plan=yearRun(grid,{settings,actions,response:responseAt(s,d,crew)})
   const result=evaluate(grid,d,s,base,plan)
   const calls=evacuation(grid,d,s,plan,hubs(s))
   if(calls){
     // All trips finish before the pump can affect a road.
     const options=calls.options.filter(o=>o.open)
     const best=options.sort((a,b)=>b.served+2*b.urgentServed-a.served-2*a.urgentServed)[0]
     assert.ok(best)
     result.ride={...best,need:calls.need}
   }
   if(gift)result.grant={i:gift[0],kind:gift[1]}
   s=advance(s,{...result,crew})
   assert.deepEqual(restore(saveYears(s),site),s)
   console.log(site,s.turn,s.bank,result.grant?.kind,plan.captured)
 }
 albums[site]=saveYears(s)
}
writeFileSync('src/futures.json',JSON.stringify(albums,null,2)+'\n')

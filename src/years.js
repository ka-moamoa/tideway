import {afterGrant,proceeds,parkVolume,opportunities,localRows,validBlocks,hubs} from './blocks.js'
import {validRide} from './evacuation.js'
import {targets} from './targets.js'
// Six comparable exercises, never a forecast of the next 30 years.
import {run,defaultSettings,tools,forcing,sum} from './model.js'
import {localReport} from './community.js'
export const paths=[
 {name:'Steady climate',rain:0,sea:0,story:'Keep the original rainfall depths and sea level.'},
 {name:'Higher water',rain:20,sea:.6,story:'Ramp up to 20% more rain and 0.6 m more sea level.'},
 {name:'Heavier rain',rain:30,sea:0,story:'Ramp up to 30% more rain. Keep sea level fixed.'}
]
export const chapters=[
 ['First downpour','5-year rain',5,0,'Pick a block and try a project. Run the storm to test it. You can change your mind for free.'],
 ['Room to grow','10-year rain',10,0,'Earlier projects still work. This time you also decide where to send a bus.'],
 ['One pump, three streets','Coastal storm',0,2.65,'Can you help every street? During the storm, send one mobile pump to the block that needs it.'],
 ['The blackout','50-year rain',50,0,'The power is out. A local microgrid can bring a pump back at 70% capacity.'],
 ['Two hazards','100-year rain',100,2,'Surge meets heavy rain. Help at least two blocks protect both buildings and streets.'],
 ['The long night','Major hurricane',0,4.2,'Drains clog as the hurricane arrives. Send a bus first, then a mobile pump.']
]
export const regions={
 savannah:[['East Park','The Harambee House area',-351,1616],['Yamacraw','Yamacraw Village',-973,-285],['Wharf','Eastern Wharf',1304,108]],
 pin:[['Sweetfield','Sweetfield area',-856,287],['Kendricks','Kendricks Lane',-400,120],['Museum','Heritage Museum area',8,410]]
}
export const unlocked={ditch:0,road:0,pump:0,homes:0,garden:0,plaza:1,backup:2,swarm:2,float:3,vault:4,basin:5}
export const service=['ditch','pump','backup','swarm','vault']
export const year=t=>2030+t*5
export function event(s){
 const t=s.turn,[title,label,period,surge,tip]=chapters[t],path=paths[s.path]
 const settings={...defaultSettings,site:s.site,preset:period?'freq'+period:t===2?'coastal':'extreme',
   bound:'inches',shape:t===0?'synthetic':'mini',rain:100+Math.round(path.rain*t/5),slr:+(path.sea*t/5).toFixed(2),
   surge,power:t!==3,upkeep:t===5?15:65}
 const inches=(sum(forcing(settings).mm)/25.4).toFixed(2)
 return {settings,title,label,period,tip,inches}
}
// This state contains decisions and small numeric reports only. Solver results
// stay out of storage. A purchase date is the last time an asset was serviced.
export function begin(site,path=1){
 return {site,path,turn:0,bank:5,assets:[],growth:[],history:[],orders:[],zone:0}
}
export function due(s,a){return service.includes(a.type)&&s.turn-a.stamp>=2}
export const cost=(s,i,type)=>s.assets.some(a=>a.i===i&&a.type===type)?1:tools[type].cost
export const cash=s=>s.bank-sum(s.orders.map(a=>cost(s,a.i,a.type)))
export function toggle(s,i,type){
 if(!Number.isInteger(i)||i<0||i>2||!Object.hasOwn(unlocked,type)||s.turn>=6||unlocked[type]>s.turn)return s
 const same=a=>a.i===i&&a.type===type
 if(s.orders.some(same))return {...s,orders:s.orders.filter(a=>!same(a))}
 const existing=s.assets.find(same)
 if((existing&&!due(s,existing))||cost(s,i,type)>cash(s))return s
 return {...s,orders:s.orders.concat({i,type,stamp:s.turn})}
}
export function portfolio(s){
 return s.assets.filter(a=>!s.orders.some(b=>b.i===a.i&&b.type===a.type)).concat(s.orders)
}
export function advance(s,result){
 if(s.turn>=6)return s
 const turn=s.turn+1,blocks=result.rows?localRows(result.rows):result.blocks
 const record={stats:result.stats,medals:result.medals.map(([hit])=>+hit),spent:s.bank-cash(s),orders:s.orders.map(({i,type})=>({i,type}))}
 if(Number.isInteger(result.crew))record.crew=result.crew
 if(blocks)record.blocks=blocks.map(({wet,cut,entries,stored})=>({wet,cut,entries,...(stored?{stored}:{})}))
 if(result.ride){
   const {i,mode,served,urgentServed,need}=result.ride
   record.ride={i,mode,served,urgentServed,need}
 }
 if(result.grant){
   const {i,kind}=result.grant
   if(!blocks||!opportunities(s,i,blocks).includes(kind))throw Error('Unavailable neighborhood grant')
   record.grant={i,kind}
 }
 const bonus=proceeds(s,blocks,record.grant)
 if(bonus)record.bonus=bonus
 return {...s,bank:cash(s)+(turn<6?4:0)+bonus,turn,assets:afterGrant(s,portfolio(s),record.grant),
   orders:[],growth:s.growth.concat(s.zone),history:s.history.concat(record)}
}
export function saveYears(s){
 return {schema:'tideway-campaign/1',site:s.site,path:s.path,growth:s.growth,history:s.history,orders:s.orders,zone:s.zone}
}
// Rebuild the entire budget and portfolio through the same purchase rules.
export function restore(data,site){
 const index=i=>Number.isInteger(i)&&i>=0&&i<3
 if(data?.schema!=='tideway-campaign/1'||data.site!==site||!Object.hasOwn(regions,site)||!index(data.path)||!index(data.zone)||
   !Array.isArray(data.history)||data.history.length>6||!Array.isArray(data.growth)||data.growth.length!==data.history.length||!data.growth.every(index))return null
 let s=begin(site,data.path)
 function apply(orders){
   if(!Array.isArray(orders)||orders.length>33)return false
   for(const a of orders){
     if(!a||typeof a.type!=='string')return false
     const next=toggle(s,a.i,a.type)
     if(next.orders.length!==s.orders.length+1)return false
     s=next
   }
   return true
 }
 for(const row of data.history){
   if(!row||!Array.isArray(row.stats)||row.stats.length!==6||!row.stats.every(n=>Number.isInteger(n)&&n>=0&&n<=10000)||
      !Array.isArray(row.medals)||row.medals.length!==3||!row.medals.every(v=>v===1||v===0)||!apply(row.orders))return null
   s.zone=data.growth[s.turn]
   if(row.crew!==undefined&&(![2,5].includes(s.turn)||!index(row.crew)))return null
   if(row.blocks!==undefined&&!validBlocks(row.blocks,row.stats,s))return null
   if(row.ride!==undefined&&!validRide(row.ride,s,hubs(s)))return null
   if(row.grant!==undefined&&(!row.blocks||!index(row.grant?.i)||!opportunities(s,row.grant.i,row.blocks).includes(row.grant.kind)))return null
   s=advance(s,{blocks:row.blocks,grant:row.grant,ride:row.ride,crew:row.crew,stats:row.stats.slice(),medals:row.medals.map(v=>[v])})
 }
 if(!apply(data.orders))return null
 s.zone=data.zone
 return s
}
export function districts(g,centers,site){
 const taken=new Set()
 return regions[site].map(([name,place,x,z],i)=>{
   const area=localReport(g,centers,{x,z},220)
   const group=centers.map(([u,v],j)=>({j,d:Math.hypot(u-x,v-z)})).filter(o=>o.d<=220).sort((a,b)=>a.d-b.d)
   const parcels=group.filter(o=>!taken.has(o.j)).slice(0,18).map(o=>o.j)
   parcels.forEach(j=>taken.add(j))
   return {name,place,x,z,i,area,road:g.network.nearest(x,z,false),parcels,buildings:group.map(o=>o.j)}
 })
}
export function additions(d,s){
 const used=[0,0,0]
 return s.growth.concat(s.turn<6?[s.zone]:[]).flatMap(i=>{
   const n=3*used[i]++
   return d[i].parcels.slice(n,n+3).map(j=>({i,j}))
 })
}
export function projects(d,s){
 return portfolio(s).filter(a=>!due(s,a)).map(({type,i})=>{
   const {x,z,angle=0}=type==='road'?d[i].road:d[i]
   return type==='garden'?{type,x,z,angle,i,capacity:parkVolume(s,i)}:{type,x,z,angle,i}
 })
}
export function yearRun(g,{settings,actions,response}){
 return run(g,settings,actions,12,response)
}
export function evaluate(g,d,s,base,built){
 const hit=(r,j)=>r.finePeak[g.homes[j]]-r.deck[g.homes[j]]>=.15
 const growth=additions(d,s),list=projects(d,s)
 const rows=d.map((a,i)=>{
   const read=r=>({...a.area.measure(r),newWet:growth.filter(o=>o.i===i&&hit(r,o.j)).length})
   return {a:read(base),b:{...read(built),stored:built.captured?.[i]||0}}
 })
 const totals=r=>[sum(rows.map(row=>row[r].exposed)),sum(rows.map(row=>row[r].cut||0)),sum(rows.map(row=>row[r].newWet))]
 const [e,c,n]=totals('a'),[f,h,k]=totals('b')
 const goals=targets(s,rows),medals=goals.map(({hit,label})=>[hit,label])
 const best=score=>rows.map((r,i)=>({i,v:score(r.a,r.b)})).sort((a,b)=>b.v-a.v)[0].i
 let next=best((a,b)=>a.exposed-b.exposed+a.cut-b.cut),advice=''
 const power=event(s).settings.power
 const dead=!power&&list.find(a=>a.type==='pump'&&!list.some(b=>b.i===a.i&&b.type==='backup'))
 const down=portfolio(s).filter(a=>due(s,a))
 const bad=rows.findIndex(r=>r.b.exposed>r.a.exposed||r.b.cut>r.a.cut)
 const win=goals.every(g=>g.hit)
 if(win){
   const {a,b}=rows[next]
   advice=`${d[next].name} gained ${a.cut-b.cut} road hours with ${a.exposed-b.exposed} fewer exposures.${cash(s)&&s.turn<5?' Bank '+cash(s)+' credits for next round.':''}`
 }else if(bad>=0){
   next=bad;advice=`${d[next].name} got worse. Try removing an upgrade and check this block again.`
 }else if(dead){
   next=dead.i;advice=`The ${d[next].name} pump lost power. Pair it with a local microgrid for 2 credits.`
 }else if(!list.length&&down.length){
   next=down[0].i;advice=`Your old equipment is offline. One credit restores ${assetName(down[0].type)} in ${d[next].name} for ten years.`
 }else if(!goals[0].hit){
   next=best((a,b)=>b.exposed)
   const n=rows[next].b.exposed,short=goals[0].need-goals[0].value
   const spare=down.find(a=>a.i===next&&['pump','ditch'].includes(a.type))
   const pump=list.some(a=>a.i===next&&a.type==='pump')
   const passive=list.some(a=>a.i===next&&['homes','float'].includes(a.type))
   const remedy=spare?`Service ${assetName(spare.type)} for 1 credit.`:passive&&pump?'Try storage near the peak.':passive&&!power?'Try drainage without power.':pump||!power?'Try raising entries.':'Try a pump or improve drains.'
   advice=`Spare ${short} more ${short===1?'building':'buildings'}. ${d[next].name} still has ${n} exposed. ${remedy}`
 }else if(!goals[1].hit){
   const lag=rows.findIndex(({a,b})=>b.cut>=a.cut||(s.turn===4&&b.exposed>=a.exposed))
   next=(s.turn===2||s.turn===4)&&lag!==-1?lag:s.turn===3&&rows.every(({b})=>b.cut>0)&&rows.every(({b})=>b.cut<=15)?best((a,b)=>-b.cut):best((a,b)=>b.cut)
   const r=rows[next]
   const road=list.some(a=>a.i===next&&a.type==='road')
   advice=s.turn===4?`${d[next].name} needs gains on both measures. ${r.b.exposed>=r.a.exposed?'Protect more entrances here.':'Try lifting the road here.'}`:
     `${d[next].road.n} lost ${r.b.cut} h. ${road?'The raised section can still have a wet approach. Try drainage.':'Try raising a section or draining this block.'}`
 }else{
   next=best((a,b)=>b.newWet)
   const num=rows[next].b.newWet
   const fresh=growth.slice(-3).some(o=>o.i===next&&hit(built,o.j))
   advice=`${num} added ${num===1?'floor has a wet entry':'floors have wet entries'} in ${d[next].name}. ${fresh?'Move the new floors or lift entrances.':'Protect the older entrances here.'}`
 }
 return {medals,goals,stats:[e,f,c,h,n,k],rows,advice,next}
}
const assetName=t=>({ditch:'the drains',pump:'the pump',swarm:'the drones',vault:'the vault',backup:'backup power'}[t]||tools[t].name)

// Restore a historical decision point by replaying validated purchases, including
// the then-pending orders. A rewind never imports credit balances or asset ages.
export function rewind(s,i){
 if(!Number.isInteger(i)||i<0||i>=s.history.length)return null
 return restore({...saveYears(s),growth:s.growth.slice(0,i),history:s.history.slice(0,i),orders:s.history[i].orders,zone:s.growth[i]},s.site)
}
export function responseAt(s,d,i){
 if(!Number.isInteger(i)||!d[i]||![2,5].includes(s.turn))return null
 const {x,z}=d[i]
 return {x,z,start:s.turn===2?9:s.site==='pin'?11:7}
}

// Hourly storytelling uses snapshots. A 5-minute peak can be absent in a frame.
export function moments(g,d,base,plan){
 return d.map(({buildings,road})=>{
   const sample=(run,h)=>{
     const f=run.frames[h]
     return {wet:buildings.reduce((n,j)=>n+Number(f.depth[g.homes[j]]-run.deck[g.homes[j]]>=.15),0),cut:!!f.blocked[road.link]}
   }
   const frames=base.frames.map(({hour:h})=>{
     const a=sample(base,h),b=sample(plan,h)
     const saved=a.wet-b.wet
     return {h,a,b,saved,impact:2*Math.abs(saved)+(a.cut!==b.cut?3:0)+a.wet*.05+(a.cut ? .1 : 0)}
   })
   const peak=frames.reduce((top,m)=>m.impact>top.impact?m:top,frames[14])
   const first=frames.find(m=>m.a.cut||m.b.cut||m.a.wet||m.b.wet)?.h
   return {peak,first,frames}
 })
}

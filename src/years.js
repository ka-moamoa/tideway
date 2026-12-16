// Six comparable exercises, never a forecast of the next 30 years.
import {run,defaultSettings,tools,forcing,sum} from './model.js'
import {localReport} from './community.js'
export const paths=[
 {name:'Steady climate',rain:0,sea:0,story:'Keep the original rainfall depths and sea level.'},
 {name:'Higher water',rain:20,sea:.6,story:'Ramp up to 20% more rain and 0.6 m more sea level.'},
 {name:'Heavier rain',rain:30,sea:0,story:'Ramp up to 30% more rain. Keep sea level fixed.'}
]
export const chapters=[
 ['First downpour','5-year rain',5,0,'Can one credit make a difference on your wettest block?'],
 ['Room to grow','10-year rain',10,0,'Which buildings can take another floor without losing access at the door?'],
 ['A tide at the outlet','Coastal storm',0,2.65,'Check the coast. Old pumps and drains need service after ten years.'],
 ['The blackout','50-year rain',50,0,'Grid power is down. Pair pumps with microgrids or use passive protection.'],
 ['Two hazards','100-year rain',100,2,'Surge meets intense rain. See if a raised street protects its neighbors too.'],
 ['The long night','Major hurricane',0,4.2,'Crews face clogged drains. Keep all three neighborhoods in the plan.']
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
 const turn=s.turn+1
 return {...s,bank:cash(s)+(turn<6?4:0),turn,assets:portfolio(s),orders:[],growth:s.growth.concat(s.zone),
   history:s.history.concat({stats:result.stats,medals:result.medals.map(([hit])=>+hit),spent:s.bank-cash(s),orders:s.orders.map(({i,type})=>({i,type}))})}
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
   s=advance(s,{stats:row.stats.slice(),medals:row.medals.map(v=>[v])})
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
   return {type,x,z,angle,i}
 })
}
export function yearRun(g,{settings,actions}){
 return run(g,settings,actions)
}
export function evaluate(g,d,s,base,built){
 const hit=(r,j)=>r.finePeak[g.homes[j]]-r.deck[g.homes[j]]>=.15
 const growth=additions(d,s),list=projects(d,s)
 const rows=d.map((a,i)=>{
   const read=r=>({...a.area.measure(r),newWet:growth.filter(o=>o.i===i&&hit(r,o.j)).length})
   return {a:read(base),b:read(built)}
 })
 const totals=r=>[sum(rows.map(row=>row[r].exposed)),sum(rows.map(row=>row[r].cut||0)),sum(rows.map(row=>row[r].newWet))]
 const [e,c,n]=totals('a'),[f,h,k]=totals('b')
 const saved=e-f,open=c-h
 const medals=[
   [saved>=Math.ceil(e*.35)&&f<=e,'Cut exposure by 35%'],
   [open>=Math.ceil(c*.4)&&h<=c,'Cut lost road hours by 40%'],
   [!k&&rows.every(r=>r.b.exposed<=r.a.exposed&&r.b.cut<=r.a.cut),'Dry growth entries, no block worse']
 ]
 const dead=list.filter(a=>a.type==='pump'&&!list.some(b=>b.i===a.i&&b.type==='backup'))
 const expired=portfolio(s).filter(a=>due(s,a))
 const bad=rows.findIndex(r=>r.b.exposed>r.a.exposed||r.b.cut>r.a.cut)
 const least=rows.map((r,i)=>({i,score:r.b.exposed+r.b.cut})).sort((a,b)=>b.score-a.score)[0].i
 const wet=growth.find(o=>hit(built,o.j))
 const weak=list.find(a=>rows[a.i].a.cut===rows[a.i].b.cut&&rows[a.i].b.cut>0&&a.type==='road')
 const best=rows.map(({a,b},i)=>({i,change:a.exposed-b.exposed+a.cut-b.cut})).sort((a,b)=>b.change-a.change)[0]
 const win=medals.every(([hit])=>hit)
 const next=win?best.i:bad!==-1?bad:!event(s).settings.power&&dead.length?dead[0].i:wet?wet.i:weak?weak.i:least
 const advice=win?`Your plan at ${d[best.i].name} cut exposures from ${rows[best.i].a.exposed} to ${rows[best.i].b.exposed} and lost road hours from ${rows[best.i].a.cut} to ${rows[best.i].b.cut}. Check the other blocks before committing.`:
 bad!==-1?`Check ${d[bad].name}. A local measure got worse. Retry without the most recent project and compare.`:
 !event(s).settings.power&&dead.length?`Power failed. The pump at ${d[dead[0].i].name} has no local microgrid. Pair it with a powered microgrid.`:
 !list.length?`No projects are operating. ${d[least].name} has ${rows[least].b.exposed} exposed buildings and ${rows[least].b.cut} lost road hours. Test a drain there.`:
 wet?`${k} of ${growth.length} added floors share a flooded entry. Check ${d[wet.i].name}. Raise entrances or move this round’s growth.`:
 weak?`The raised section at ${d[weak.i].name} left road hours unchanged. A wet stretch elsewhere can close the entire link. Try draining it.`:
 !saved&&open>0?`Access improved by ${open} road hours. Building exposure is unchanged. Try protecting entrances in ${d[least].name}.`:
 !saved&&!open?`The plan changed neither count. Check the exposed blocks in ${d[least].name}. Try a pump close to the water.`:
 expired.length?`${tools[expired[0].type].name} at ${d[expired[0].i].name} is offline. Spend one credit on service and compare the same storm.`:
 h?`Your three streets still lose ${h} road hours. A protected building can still lose street access. Check the route before advancing.`:
 'All three street links stayed open. Compare the remaining wet entries, then save credits for the next storm.'
 return {medals,stats:[e,f,c,h,n,k],rows,advice,next}
}

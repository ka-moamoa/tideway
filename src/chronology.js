// Historical weather, fictional resilience rules. No block is assigned real
// residents, a monetary recovery estimate or recorded damage.
import {archive} from './storms.js'
import {sum} from './model.js'
export const sequences={pair:['debby','helene'].map(id=>archive.find(r=>r.id===id)),all:archive.slice().reverse()}
export const works={
 ditch:['Improve drains',1,'shovel','Increase drainage even in a blackout.'],
 garden:['Rain garden',2,'sprout','Hold 52 mm. Finish repairs before the next storm to grow a rain park.'],
 trim:['Tree care',2,'trees','Prune hazards along this pickup road to prevent the scripted tree fall.'],
 backup:['Microgrid',2,'battery','Keep pickup seats and run a nearby pump at up to 70% in a blackout.'],
 pump:['Water pump',4,'fan','Move water while the local grid or a microgrid supplies power.'],
 road:['Raise road',3,'route','Lift a road section 2 ft. Approaches and falling trees can still cut the route.'],
 homes:['Raise entries',3,'home','Lift entrances by 3 ft. Flooding on the street can still block access.']
}
export const relief=35
export const series=s=>sequences[s.kind]
export const current=s=>series(s)[s.history.length]
export const assets=s=>s.built.concat(s.orders)
export const cash=s=>s.bank-sum(s.orders.map(a=>works[a.type][1]))
export const total=(rows,key)=>sum(rows.map(row=>row[key]))
export const extra=days=>Math.min(6,Math.ceil(days/15))
export const dateOf=r=>new Date(r.initUtc).toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'})
export function begin(site,kind){
 return {kind,site,history:[],orders:[],built:[],bank:5,days:[0,0,0],totals:[0,0,0],parks:[false,false,false]}
}
export function buy(s,i,type){
 if(![0,1,2].includes(i)||typeof type!=='string'||!Object.hasOwn(works,type)||!current(s))return s
 const matches=a=>a.type===type&&a.i===i
 if(s.orders.some(matches))return {...s,orders:s.orders.filter(a=>!matches(a))}
 if(s.built.some(matches)||cash(s)<works[type][1])return s
 return {...s,orders:s.orders.concat({i,type})}
}
export function installations(s,d){
 return assets(s).filter(a=>a.type!=='trim').map(({i,type})=>{
   const {x,z,angle=0}=type==='road'?d[i].road:d[i]
   return {x,z,angle,type,i,...(type==='garden'?{capacity:s.parks[i]?90:52}:{})}
 })
}
export function lots(s,d,parks=s.parks){
 return assets(s).flatMap(({i,type})=>{
   const kind=type==='garden'?(parks[i]?'park':'canopy'):type==='backup'?'hub':''
   return kind?[{x:d[i].x,z:d[i].z,i,kind,age:0,visit:true}]:[]
 })
}
// Recovery is in work-days. Subtract only the real time AFTER the 24 h
// storm window. Fractional remaining work is rounded up at the next start.
export function interval(s){
 const next=series(s)[s.history.length+1]
 const hours=next?(Date.parse(next.initUtc)-Date.parse(current(s).initUtc))/3600000-24:null
 return {next,hours}
}
export function measure(d,r){
 return d.map(({area,road,i})=>{
   const wet=area.measure(r).exposed
   const frames=r.frames.slice(1)
   const count=fn=>frames.filter(fn).length
   return {wet,cut:count(f=>f.blocked[road.link]),power:count(f=>f.outageDistrict===i),
     trees:count(f=>f.trees?.some(t=>t.i===i)),held:r.captured?.[i]||0}
 })
}
export const repairs=b=>(b.wet?18+Math.min(60,b.wet*2):0)+2*b.cut+b.power
export function rebuild(s,rows,aid=-1,elapsed=0){
 const total=rows.map((row,i)=>s.days[i]+repairs(row))
 const start=total.map((v,i)=>Math.max(0,v-(aid===i?relief:0)))
 const remaining=start.map(v=>Math.max(0,Math.ceil(v-elapsed/24)))
 const parks=s.parks.map((p,i)=>p||(!remaining[i]&&assets(s).some(a=>a.i===i&&a.type==='garden')))
 return {total,start,remaining,parks}
}
export function results(before,after,call,ride){
 const wet=rows=>total(rows,'wet'), access=rows=>total(rows,'cut')+total(rows,'power')
 const urgent=Math.max(...call.options.map(a=>a.urgentServed))
 const seats=Math.max(...call.options.map(a=>a.served))
 const goals=[
   [!wet(after)||wet(after)<wet(before),'Reduce exposure or stay dry'],
   [!access(after)||access(after)<access(before),'Reduce road and power loss or keep both open'],
   [!!ride&&((urgent>0&&ride.urgentServed===urgent)||ride.served===seats),'Move the most urgent riders or the most riders']
 ]
 return {before,after,goals,stars:goals.filter(g=>g[0]).length,
   ride:ride?{i:ride.i,mode:ride.mode,served:ride.served,urgent:ride.urgentServed}:null,need:call.need}
}
export function advance(s,result,aid){
 const {hours}=interval(s)
 const {total:totals,remaining,parks}=rebuild(s,result.after,aid,hours??0)
 const earned=hours==null?0:hours<24*90?2:3
 const h={...result,orders:s.orders,aid,event:current(s).id,remaining,earned}
 return {...s,bank:cash(s)+earned,days:remaining,totals,parks,built:assets(s),orders:[],history:s.history.concat(h)}
}
export function snapshot(s){
 return {schema:'tideway-history/1',site:s.site,kind:s.kind,history:s.history,orders:s.orders}
}
// Saves retain a small numeric report, not the simulated water arrays.
// Validate decisions and rebuild all credits, parks and repair clocks.
export function restore(data,site,kind){
 if(data?.schema!=='tideway-history/1'||data.site!==site||data.kind!==kind||!Object.hasOwn(sequences,kind)||
   !Array.isArray(data.history)||data.history.length>sequences[kind].length)return null
 let s=begin(site,kind)
 const int=(v,max,min=0)=>Number.isInteger(v)&&v>=min&&v<=max
 const orders=list=>Array.isArray(list)&&list.length<=21&&list.every(a=>{
   if(!a||typeof a.type!=='string')return false
   const next=buy(s,a.i,a.type)
   if(next.orders.length!==s.orders.length+1)return false
   s=next;return true
 })
 const blocks=list=>Array.isArray(list)&&list.length===3&&list.every(b=>b&&int(b.wet,10000)&&int(b.cut,24)&&int(b.power,24)&&int(b.trees,24)&&int(b.held,100000))
 for(const h of data.history){
   if(!h||h.event!==current(s).id||!orders(h.orders)||!int(h.aid,2,-1)||!int(h.stars,3)||
      !['trees','power','none'].includes(h.crew)||!blocks(h.before)||!blocks(h.after)||!int(h.need,1000))return null
   const r=h.ride
   if(r!==null&&(!r||!int(r.i,2)||!int(r.mode,1)||!int(r.served,Math.min(h.need,r.mode?20:12),1)||!int(r.urgent,r.mode?0:r.served)))return null
   const pick=rows=>rows.map(({wet,cut,power,trees,held})=>({wet,cut,power,trees,held}))
   s=advance(s,{before:pick(h.before),after:pick(h.after),stars:h.stars,crew:h.crew,need:h.need,ride:r&&{i:r.i,served:r.served,mode:r.mode,urgent:r.urgent}},h.aid)
 }
 return orders(data.orders)?s:null
}

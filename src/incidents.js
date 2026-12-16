// Historical rain and water are separate from this fictional campaign script.
// All timing, affected roads and circuits, queues and seat penalties are game
// choices. Indices refer to the three districts on each study map.
import {paths} from './drill.js'
import {extra as repairDemand} from './chronology.js'

const scenarios={
 june:    {early:18,urgent:[8,4,6], regular:[20,16,14]},
 matthew: {early:4, urgent:[10,6,4],regular:[22,23,17],tree:0,power:1,end:25},
 irma:    {early:8, urgent:[3,7,9], regular:[20,18,22],tree:2,power:0,end:21},
 dorian:  {early:8, urgent:[5,4,6], regular:[14,18,16],tree:1,end:15},
 nicole:  {early:4, urgent:[4,7,9], regular:[15,18,22]},
 idalia:  {early:3, urgent:[7,9,5], regular:[18,22,16],power:1,end:25},
 debby:   {early:3, urgent:[8,10,5],regular:[20,23,14],tree:1,power:0,end:17},
 helene:  {early:1, urgent:[7,8,10],regular:[20,22,20],tree:1,pinTree:0,power:2,end:25},
 november:{early:3, urgent:[9,6,5], regular:[22,18,14]},
 may:     {early:9, urgent:[8,6,4], regular:[18,22,17]},
 august:  {early:4, urgent:[5,9,3], regular:[14,20,16]},
 october: {early:5, urgent:[6,7,5], regular:[22,19,16]}
}

// The crew is assigned at the early departure. Damage starts two hours
// later. A crew can restore one service in two further hours, in time for
// the coach. End is exclusive, 25 means beyond the last hourly snapshot.
export function incidents(grid,d,r,projects=[],crew='none'){
 const script=scenarios[r.id]
 const {early,end,power}=script
 const later=early+4,start=early+2
 const pin=grid.pin??(d[0].name==='Sweetfield')
 const i=pin&&script.pinTree!==undefined?script.pinTree:script.tree
 const districts=type=>d.filter(o=>projects.some(p=>p.i===o.i&&p.type===type)).map(o=>o.i)
 const trimmed=districts('trim'),backup=districts('backup')
 const trees=[]
 if(i!==undefined&&!trimmed.includes(i)){
   const {link,n,x,z,angle}=d[i].road
   trees.push({i,link,n,x,z,angle,start,end:crew==='trees'?later:end})
 }
 const outage=power===undefined?null:{i:power,x:d[power].x,z:d[power].z,radius:220,start,end:crew==='power'?later:end}
 return {trees,outage,times:[early,later],crew,crewStart:early,trimmed,backup}
}

function bounds(path){
 let left=Infinity,right=-Infinity,north=Infinity,south=-Infinity
 for(const [x,z] of path){
   left=Math.min(x,left);right=Math.max(x,right)
   north=Math.min(z,north);south=Math.max(z,south)
 }
 return {x:(left+right)/2,z:(north+south)/2,spanX:right-left,spanZ:south-north}
}

// Remove only debris from a copy, retaining coincident flood closures.
// Used to explain why a pickup has no route to the map edge.
function waterOnly(frame){
 if(!frame.trees?.length)return frame.blocked
 const mask=frame.blocked.slice()
 for(const t of frame.trees)mask[t.link]=Number(t.flooded)
 return mask
}

function wave(grid,d,simulated,start){
 const a=simulated.frames[start],b=simulated.frames[start+1]
 const path=paths(grid.network,a.blocked,b.blocked)
 const trees=[...(a.trees||[]),...(b.trees||[])]
 let withoutTrees
 function explain(i){
   const {link,n}=d[i].road
   const tree=trees.find(t=>t.link===link)
   if(tree){
     const flooded=[a,b].some(f=>f.blocked[link]&&!f.trees?.some(t=>t.link===link&&!t.flooded))
     return (flooded?'Tree and flood on ':'Tree on ')+n
   }
   if(a.blocked[link]||b.blocked[link])return 'Flood on '+n
   if(trees.length){
     withoutTrees??=paths(grid.network,waterOnly(a),waterOnly(b))
     if(withoutTrees(d[i]))return 'Tree cuts the route'
   }
   return 'No open route to the edge'
 }
 return {start,path,explain,offline:i=>a.outageDistrict===i||b.outageDistrict===i}
}

// Extra demand belongs to the pickup with unfinished repairs. It never
// changes the physical depth, the road graph, or the vehicle's seat count.
export function dispatch(grid,d,r,simulated,schedule,backlog=[0,0,0]){
 const script=scenarios[r.id]
 const blocks=d.map(({i,name})=>{
   const extra=repairDemand(backlog[i]||0)
   const urgent=script.urgent[i]
   return {i,name,urgent,extra,need:urgent+script.regular[i]+extra}
 })
 const waves=schedule.times.map(t=>wave(grid,d,simulated,t))
 const options=blocks.flatMap(({i,name,need,urgent})=>waves.map(({start,path,explain,offline},mode)=>{
   const end=start+1,route=path(d[i]),open=!!route
   const label=mode?'Coach':'Shuttle',outage=offline(i),backup=schedule.backup.includes(i)
   // In this exercise a stop without power loads eight fewer coach seats.
   // Urgent riders have a deadline at the first departure.
   const penalty=mode&&outage&&!backup?8:0
   const capacity=(mode?20:12)-penalty
   const served=open?Math.min(capacity,mode?need-urgent:need):0
   const urgentServed=mode?0:Math.min(urgent,served)
   const trips=open?[{path:route,bus:true,count:served,start,end}]:[]
   const reason=open?'':explain(i)
   return {i,name,mode,label,start,end,capacity,penalty,outage,backup,open,reason,served,urgentServed,trips,view:open?bounds(route):null}
 }))
 const sum=key=>blocks.reduce((n,b)=>n+b[key],0)
 return {hour:schedule.times[0],need:sum('need'),urgent:sum('urgent'),blocks,options}
}

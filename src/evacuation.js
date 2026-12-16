// A campaign puzzle, using the same one-way road graph as the sandbox drill.
// Every queue and deadline is invented. Neither map features nor demographic
// layers assign riders. "Served" means a connection to the edge of the model.
import {paths} from './drill.js'

// [hour, later hour], [shuttle seats, coach seats], then [urgent, regular]
// tickets per block. Both study maps use the same rotating scenarios.
const calls={
  1:{
    title:'The last school shuttle',
    brief:'The school is closing. Urgent riders need the shuttle now. A larger coach can collect other riders later.',
    times:[8,11],seats:[12,20],queues:[[8,19],[4,16],[2,21]]
  },
  3:{
    title:'Lights out at the center',
    brief:'The blackout moved closing time up. Meet urgent requests now or wait for the larger coach to take other riders.',
    times:[4,8],seats:[10,18],queues:[[4,22],[10,17],[6,15]]
  },
  4:{
    title:'Rising tide, one bus',
    brief:'Rain and surge could cut the road. Take urgent riders now or send a bigger coach later for other riders.',
    times:[1,6],seats:[14,24],queues:[[5,27],[6,24],[11,18]]
  },
  5:{
    title:'The last connection',
    brief:'The pump crew comes later. Take urgent riders now or wait for the coach to carry more of the other riders.',
    times:[3,5],seats:[14,26],queues:[[12,27],[8,25],[5,22]]
  }
}

function bounds(path){
  let x1=Infinity,x2=-Infinity,z1=Infinity,z2=-Infinity
  for(const [x,z] of path){
    x1=Math.min(x1,x);x2=Math.max(x2,x)
    z1=Math.min(z1,z);z2=Math.max(z2,z)
  }
  return {x:(x1+x2)/2,z:(z1+z2)/2,spanX:x2-x1,spanZ:z2-z1}
}

// Validate the game rules on import without trusting a claimed bus size.
// The ride itself remains a saved score, not a recomputed path.
export function validRide(r,s,hubIndices){
 const c=calls[s.turn]
 if(!c||!r||![-1,0,1,2].includes(r.i)||![0,1].includes(r.mode))return false
 const growth=s.growth.concat(s.zone)
 const total=c.queues.reduce((n,[a,b])=>n+a+b,growth.length)
 if(r.need!==total)return false
 if(r.i===-1)return r.mode===0&&r.served===0&&r.urgentServed===0
 const [urgent,regular]=c.queues[r.i]
 const seats=c.seats[r.mode]+(hubIndices.includes(r.i)?6:0)
 const need=regular+growth.filter(i=>i===r.i).length+(r.mode?0:urgent)
 return r.served===Math.min(seats,need)&&r.urgentServed===(r.mode?0:Math.min(seats,urgent))
}

export function evacuation(grid,d,s,built,hubIndices=[]){
  const call=calls[s.turn]
  if(!call)return null
  const {title,brief,times,seats,queues}=call
  const hubs=new Set(hubIndices)
  const growth=[...s.growth,s.zone]
  const blocks=d.map(({name},i)=>{
    const [urgent,regular]=queues[i]
    // Each assignment of three new floors adds one flexible request.
    const need=urgent+regular+growth.filter(k=>k===i).length
    return {i,name,need,urgent,hub:hubs.has(i)}
  })
  const sum=key=>blocks.reduce((n,b)=>n+b[key],0)
  // Search once per wave. The paths must remain open at both hourly checks.
  // The final early and late windows both finish before the 2055 pump arrival.
  const waves=times.map(t=>{
    const a=built.frames[t].blocked,b=built.frames[t+1].blocked
    return {a,b,route:paths(grid.network,a,b)}
  })
  const options=blocks.flatMap(({i,name,need,urgent,hub})=>waves.map(({a,b,route},mode)=>{
    const start=times[mode],end=start+1
    const label=mode?'Coach':'Shuttle',capacity=seats[mode]+(hub?6:0)
    const path=route(d[i]),open=!!path
    const {link,n}=d[i].road
    const reason=open?'':a[link]||b[link]?n+' cut':'No open route to the edge'
    const served=open?Math.min(capacity,mode?need-urgent:need):0
    const urgentServed=mode?0:Math.min(urgent,served)
    const trips=open?[{bus:true,count:served,path,start,end}]:[]
    return {i,mode,label,name,served,urgentServed,capacity,start,end,open,reason,trips,view:open?bounds(path):null}
  }))
  return {hour:times[0],title,brief,blocks,options,need:sum('need'),urgent:sum('urgent')}
}

// Match the fleet renderer's distance interpolation exactly, including when
// scrubbing backwards. Cache lengths per journey without serializing them.
const cumulative=new WeakMap()
export function tripPosition(option,now){
  const trip=option?.trips?.[0]
  if(!trip||!(now>=trip.start&&now<trip.end))return null
  const {path,start,end}=trip
  let meters=cumulative.get(path)
  if(!meters){
    meters=new Float64Array(path.length)
    for(let j=1;j<path.length;j++)meters[j]=meters[j-1]+Math.hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1])
    cumulative.set(path,meters)
  }
  const dist=(now-start)/(end-start)*meters.at(-1)
  let lo=1,hi=path.length-1
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(meters[mid]<dist)lo=mid+1
    else hi=mid
  }
  const a=path[lo-1],b=path[lo],u=(dist-meters[lo-1])/Math.max(.01,meters[lo]-meters[lo-1])
  return {x:a[0]+(b[0]-a[0])*u,z:a[1]+(b[1]-a[1])*u}
}

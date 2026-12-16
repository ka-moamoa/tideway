import {tools} from './model.js'

// IDs are stable across maps. Clues describe experiments, never an award for
// merely buying a project. The caller decides whether to remember a discovery.
export const lessons=Object.freeze([
 {id:'credit',title:'One credit, five buildings',clue:'Find an exposed block. Spend just one credit and try to spare five buildings.'},
 {id:'storage',title:'Still over the line',clue:'Try storage alone where water gets deep. Can the peak fall and still count as exposure?'},
 {id:'wall',title:'Both sides of the wall',clue:'Try a barrier on its own. Look for water getting deeper and shallower on the same map.'},
 {id:'blackout',title:'The silent pump',clue:'Put a pump on an exposed block. Turn off pump power in storm settings.'},
 {id:'backup',title:'Back in business',clue:'Keep the power off. Can a pump move water with a neighborhood microgrid?'},
 {id:'entry',title:'A dry doorstep',clue:'Raise entries in a flooded area. Check whether nearby junctions still lose access.'},
 {id:'road',title:'The missing link',clue:'Raise a cut road on its own. Can more junctions reach the map edge?'},
 {id:'drones',title:'The six-hour shift',clue:'Send drain drones into a downpour without a permanent pump. When do they work?'},
 {id:'beyond',title:'Beyond the circle',clue:'Try one project near a cluster of flooded buildings. Look outside its radius.'}
].map(Object.freeze))

// Only compare a dry raised entry and a lost node at the same hour. Proximity
// does not tell us which road the building uses or whether anyone is stranded.
function nearbyLoss(grid,centers,plan,raised){
 for(const f of plan.frames){
   if(!f.lost.length)continue
   for(const j of raised){
     if(f.depth[grid.homes[j]]<.15)continue
     const [x,z]=centers[j]
     for(const id of f.lost){
       const node=grid.network.nodes[id]
       if((node.x-x)**2+(node.z-z)**2<=60**2)return f.hour
     }
   }
 }
 return null
}

const storage=new Set(['barrel','garden','basin','plaza','vault'])
const buildings=n=>n===1?'1 building':n+' buildings'

// Compare the complete plan to its matching unbuilt run. Only attribute
// effects to a specific type when no other mechanism can produce them.
export function discover(grid,centers,base,plan,actions,state){
 if(!actions.length||!base||!plan)return []
 const found=new Map()
 const add=(id,why,tryNext)=>found.set(id,{why,tryNext})
 const types=new Set(actions.map(a=>a.type)),single=actions.length===1?actions[0]:null
 const pump=types.has('pump'),off=state?.power===false
 const raised=[]
 let spared=0,added=0,lower=0,higher=0,stillWet=0,beyond=0,wetPump=false
 for(let j=0;j<grid.homes.length;j++){
   const i=grid.homes[j],b=base.peak[i]-base.deck[i],p=plan.peak[i]-plan.deck[i]
   // The free-build score uses hourly snapshots. Count footprints, including
   // separate buildings that happen to share a terrain cell.
   if(b>=.15&&p<.15){
     spared++
     // Leave a full cell of slack so sampling near a rounded edge does not
     // look like an effect outside the project.
     if(single&&(centers[j][0]-single.x)**2+(centers[j][1]-single.z)**2>
       (tools[single.type].r+grid.S)**2)beyond++
   }
   if(b<.15&&p>=.15)added++
   if(b>=.15&&plan.deck[i]>plan.finePeak[i]&&plan.peak[i]>=.15)raised.push(j)
   if(b>=.15&&off&&single?.type==='pump'&&
     (centers[j][0]-single.x)**2+(centers[j][1]-single.z)**2<=tools.pump.r**2)wetPump=true
   // Use five-minute ground peaks for depth changes. Raising an entry alone
   // cannot earn a credit for lowering the water.
   const drop=base.finePeak[i]-plan.finePeak[i]
   if(drop>=.0254){
     lower++
     if(plan.finePeak[i]-plan.deck[i]>=.15)stillWet++
   }
   if(drop<=-.0254)higher++
 }
 if(single&&tools[single.type].cost===1&&spared>=5&&!added)
   add('credit',`One credit spared ${spared} buildings at hourly checks. No new exposures appeared.`,
     'Try the other one-credit tool on this block.')
 if(actions.every(a=>storage.has(a.type))&&plan.volume.retained>0&&stillWet)
   add('storage',`Peak depth fell at least an inch at ${buildings(stillWet)} still above the exposure cutoff.`,
     'Pair storage with improved drains. Check the same block again.')
 if(types.size===1&&types.has('wall')&&lower&&higher)
   add('wall',`Peak water fell at ${buildings(lower)} and rose at ${buildings(higher)}, each by at least an inch.`,
     'Rotate the barrier. Can you reduce the number of deeper peaks?')
 if(wetPump&&plan.volume.pump===0)
   add('blackout','Buildings flooded inside the pump circle. With power off, the pump moved no water.',
     'Place a pump microgrid over the pump. Leave power off.')
 if(off&&pump&&types.has('backup')&&plan.volume.pump>=1)
   add('backup',`With grid power off, backup kept pumps moving about ${Math.round(plan.volume.pump).toLocaleString('en-US')} m³ of water.`,
     'Move the microgrid farther away and compare pumping volume.')
 if(raised.length){
   const hour=nearbyLoss(grid,centers,plan,raised)
   if(hour!==null)add('entry',`At hour ${hour}, a raised entry stayed dry while a junction within 60 m lost its path to the map edge.`,
     'Open Access at that hour and try raising a cut road.')
 }
 if(types.size===1&&types.has('road')&&!spared&&!added){
   let gain=0,hour=0
   for(const f of plan.frames){
     const diff=base.frames[f.hour].isolated-f.isolated
     if(diff>gain){gain=diff;hour=f.hour}
   }
   if(gain)add('road',`At hour ${hour}, ${gain} fewer ${gain===1?'junction was':'junctions were'} isolated. Building exposure stayed the same.`,
     'Try a different road and compare the same hour in Access.')
 }
 if(types.has('swarm')&&!pump&&!off){
   const active=plan.frames.filter(f=>f.pumped>0)
   if(active.length===6&&active.every(f=>f.rain>0)){
     const wettest=plan.frames.slice(1).sort((a,b)=>b.rain-a.rain).slice(0,6)
     if(active.every(f=>wettest.includes(f)))add('drones',
       'Drain drones moved water only during the six rainiest hours.',
       'Try a pump at the same spot. Compare water after the rain eases.')
   }
 }
 if(beyond)add('beyond',`At hourly checks, ${buildings(beyond)} outside the project circle dropped below the exposure cutoff.`,
   'Move the project one block. Which neighbors still benefit?')
 return lessons.filter(l=>found.has(l.id)).map(({id,title})=>({id,title,...found.get(id)}))
}

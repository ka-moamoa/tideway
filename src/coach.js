import {tools} from './model.js'

// A camera target, never a cost-benefit or parcel suitability recommendation.
// Count each exposed footprint once within 80 m of each possible grid center.
// At the game's resolution each footprint visits at most 9 x 9 grid points.
function exposedBlock(g,centers,run,actions){
 const {w,h,S,x0,z0,wet,homes}=g
 const r=80, score=new Float64Array(w*h)
 for(let j=0;j<homes.length;j++){
   const i=homes[j]
   if(run.peak[i]-run.deck[i]<.15)continue
   const [x,z]=centers[j]
   const left=Math.max(1,Math.ceil((x-x0-r)/S)),right=Math.min(w-2,Math.floor((x-x0+r)/S))
   const top=Math.max(1,Math.ceil((z-z0-r)/S)),bottom=Math.min(h-2,Math.floor((z-z0+r)/S))
   for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
     const k=row*w+col,d2=(x0+col*S-x)**2+(z0+row*S-z)**2
     // Prefer tighter clusters when two blocks have the same count.
     if(d2<=r*r)score[k]+=1+(1-d2/(r*r))/(homes.length+1)
   }
 }
 // An orbit around the edge mostly shows unmodeled land. Prefer a complete
 // block, retaining clipped blocks as candidates if exposure is sparse.
 const margin=Math.min(260,Math.min(w,h)*S*.15)
 let best=0,spot=null,count=0
 for(let i=0;i<score.length;i++){
   if(score[i]<=best||wet[i])continue
   const col=i%w,row=Math.floor(i/w),x=x0+col*S,z=z0+row*S
   const edge=Math.min(col,row,w-1-col,h-1-row)*S
   const rank=score[i]*Math.min(1,edge/margin)
   if(rank<=best)continue
   // Also avoid existing pins in case the player changes tools after flying.
   if(actions.some(a=>(a.x-x)**2+(a.z-z)**2<35**2))continue
   spot={x,z};best=rank;count=Math.floor(score[i])
 }
 return {spot,count}
}

// Backup operates on pump cells, with a gradual reduction towards the edge.
// A pair of overlapping display circles alone doesn't guarantee a shared cell.
function connected(g,actions,a){
 const other=a.type==='pump'?'backup':'pump', peers=actions.filter(b=>b.type===other)
 if(!peers.length)return false
 const r=tools[a.type].r+4, limit=tools[other].r+4
 const {x0,z0,w,h,S}=g
 for(let row=Math.max(0,Math.ceil((a.z-z0-r)/S));row<h&&z0+row*S<=a.z+r;row++){
   for(let col=Math.max(0,Math.ceil((a.x-x0-r)/S));col<w&&x0+col*S<=a.x+r;col++){
     const x=x0+col*S,z=z0+row*S
     if(g.wet[row*w+col]||(a.x-x)**2+(a.z-z)**2>r*r)continue
     if(peers.some(b=>(b.x-x)**2+(b.z-z)**2<=limit*limit))return true
   }
 }
 return false
}

function roadFeedback(grid,base,plan,a){
 const link=grid.network.nearest(a.x,a.z,false)
 if(!link)return 'Raised roads change access. Check road closures in Access.'
 const cut=run=>run.frames.slice(1).reduce((n,f)=>n+Number(f.blocked[link.link]),0)
 const before=cut(base),after=cut(plan)
 if(before!==after)return `Nearby road closures went from ${before} to ${after} hourly checks. Water still passes under the deck.`
 if(before)return 'The nearby link still closes as often. Check for flooded sections beyond the raised deck.'
 return 'This link was already open at every hourly check. Look for closed links in Access.'
}

// Compare the whole plan against the unbuilt case in the latest project's
// circle. We cannot attribute all local changes to the last action alone.
function feedback(grid,centers,base,plan,actions,state,block){
 const a=actions.at(-1)
 if(!a){
   if(!block.spot)return 'No buildings reached the exposure cutoff in hourly snapshots. Check road closures in Access.'
   return `Explore a block with ${block.count} exposed ${block.count===1?'building':'buildings'} within 80 m. Try improving drains there.`
 }
 const type=a.type,off=state.power===false
 if(type==='road')return roadFeedback(grid,base,plan,a)
 if(type==='backup'){
   if(!connected(grid,actions,a))return 'No pump shares this microgrid. Place it over a pump to support it during a blackout.'
   return off?'Backup runs overlapping pump cells at up to 70% capacity. Check the remaining exposure.'
     :'Backup connected. It only helps during outages. Try No power in the stress test.'
 }
 if(off){
   if(type==='pump')return connected(grid,actions,a)
     ?'Grid power is off. The microgrid supports overlapping pump cells at up to 70% capacity.'
     :'This pump has no power. Add a pump microgrid here or try improving drains.'
   if(type==='swarm'||type==='vault')return 'This project needs grid power. During a blackout try rain gardens or better drains.'
 }
 let before=0,spared=0,added=0,lower=0
 const r=tools[type].r
 for(let j=0;j<grid.homes.length;j++){
   const [x,z]=centers[j]
   if((x-a.x)**2+(z-a.z)**2>r*r)continue
   const i=grid.homes[j],b=base.peak[i]-base.deck[i],p=plan.peak[i]-plan.deck[i]
   if(b>=.15){
     before++
     if(p<.15)spared++
     else if(b-p>=.01)lower++
   }else if(p>=.15)added++
 }
 if(added)return `The plan newly exposes ${added} ${added===1?'building':'buildings'} within ${r} m. Try a different placement.`
 if(!before)return `No buildings within ${r} m reached the hourly exposure cutoff before the plan. Check nearby blocks.`
 if(spared){
   const label=`Within ${r} m, the plan spares ${spared} of ${before} exposed ${before===1?'building':'buildings'}.`
   if(type==='homes'||type==='float')return label+' Streets can still flood.'
   if(type==='pump'&&!connected(grid,actions,a))return label+' Test a blackout next.'
   return label
 }
 if(lower)return `Peak water above entry fell at ${lower} ${lower===1?'building':'buildings'} here. Exposure still reaches about 6 in.`
 if(type==='wall')return 'No local exposures avoided. Water can pool behind a barrier. Try rotating it or adding storage.'
 if(type==='homes'||type==='float')return 'Exposure persists near these raised entries. Try adding drainage or storage.'
 if(type==='ditch')return 'Exposure persists here. High water can slow drains. Try adding storage.'
 return 'No local exposures avoided at hourly checks. Try another placement or combine projects.'
}

export function coach(grid,centers,base,plan,actions,state={}){
 const block=exposedBlock(grid,centers,plan,actions)
 return {feedback:feedback(grid,centers,base,plan,actions,state,block),spot:block.spot}
}

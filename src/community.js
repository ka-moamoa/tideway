import context from '../data/community.json' with {type:'json'}
export function within([x,z],path){
 let inside=false
 for(let i=0,j=path.length-1;i<path.length;j=i++){
  const [a,b]=path[i],[c,d]=path[j]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
 }
 return inside
}
export function communityData(pin,places){
 const anchors=pin?places.slice(0,5).map(([name,,x,z],i)=>({name,x,z,description:[
  'Where do ditches overflow first? Mark a spot to discuss with Pin Point residents.',
  'What would protect access to this Gullah Geechee heritage site?',
  'What would keep a gathering place connected?',
  'Could storage protect a road while preserving play space?',
  'What happens if this connection is interrupted?'
 ][i]})):context.anchors
 const holc=pin?[]:context.holc,income=pin?context.pinIncome:context.income
 const at=({x,z})=>({past:holc.find(a=>within([x,z],a.p)),income:income.find(a=>within([x,z],a.p))})
 return {anchors,holc,income,at}
}
export function localReport(g,centers,place,radius=300){
 const inside=(x,z)=>Math.hypot(x-place.x,z-place.z)<=radius
 const nodes=new Set(g.network.nodes.flatMap(({x,z},i)=>inside(x,z)?[i]:[]))
 const buildings=g.homes.filter((_,i)=>inside(...centers[i]))
 const link=g.network.nearest(place.x,place.z)
 function measure(run,noBridges=false){
  let peak=0,cut=0,longest=0,streak=0
  for(const hour of run.frames.slice(1)){
    const fr=noBridges?g.network.assess(hour.depth,run.lift,true):hour
    let lost=0
    for(let i of fr.lost)if(nodes.has(i))lost++
    peak=Math.max(peak,lost)
    if(link&&fr.blocked[link.link]){cut++;streak++;longest=Math.max(streak,longest)}else streak=0
  }
  const exposed=buildings.filter(i=>run.finePeak[i]-run.deck[i]>=.15).length
  const duration=buildings.reduce((s,i)=>s+run.duration[i],0)
  return {exposed,duration:+duration.toFixed(1),peak,cut:link&&(!link.b||noBridges)?cut:null,longest:link&&(!link.b||noBridges)?longest:null}
 }
 const unserved=[...nodes].filter(i=>!g.network.dry[i]).length
 return {measure,link,count:buildings.length,points:nodes.size,unserved}
}
// Context is reported independently of terrain, runoff, route capacity and budgets.
export function shifts(g,centers,base,plan,ctx){
 let sets=[new Set(),new Set()]
 const hit=({p},set)=>{
   const xs=p.map(a=>a[0]),zs=p.map(a=>a[1])
   const lowX=Math.min(...xs),lowZ=Math.min(...zs),highX=Math.max(...xs),highZ=Math.max(...zs)
   centers.forEach(([x,z],i)=>{if(x>=lowX&&x<=highX&&z>=lowZ&&z<=highZ&&within([x,z],p))set.add(i)})
 }
 ctx.holc.filter(a=>a.grade==='D').forEach(p=>hit(p,sets[0]))
 ctx.income.filter(a=>a.pct>=51).forEach(p=>hit(p,sets[1]))
 return sets.map(set=>{
  let spared=0,added=0,was=0
  for(let j of set){
    const i=g.homes[j],a=base.finePeak[i]-base.deck[i]>=.15,b=plan.finePeak[i]-plan.deck[i]>=.15
    was+=+a;spared+=+(a&&!b);added+=+(!a&&b)
  }
  return {total:set.size,was,spared,added}
 })
}
export const palettes={holc:{A:0x83ccca,B:0x7ea1e7,C:0xffd067,D:0xe45857},income:[0xb5d9db,0x53c3bc,0x286e99,0x9727ac]}
export function layerColor(k,feature){
 const p=feature.pct
 return k==='holc'?palettes.holc[feature.grade]:p==null?0x929292:palettes.income[p<25?0:p<51?1:p<75?2:3]
}

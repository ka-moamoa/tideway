// Fictional workshop drill. Physical flooding and HUD/HOLC layers do not
// assign people, transport or departure times. See DRILL.md.
const graphs = new WeakMap()
const distance2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2

function graph(net){
  if(graphs.has(net))return graphs.get(net)
  const incoming=net.nodes.map(()=>[])
  net.links.forEach(({from,to,p,o},i)=>{
    let length=0
    for(let j=1;j<p.length;j++)length+=Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1])
    if(!length||from===to)return
    incoming[to].push({origin:from,to,i,length,reverse:false})
    if(!o)incoming[from].push({origin:to,to:from,i,length,reverse:true})
  })
  graphs.set(net,incoming)
  return incoming
}

// Multi-source Dijkstra from the boundary, following *incoming* arcs.
// The two bounding snapshots must both pass for each link in a wave.
export function paths(net,a,b){
  const incoming=graph(net),next=Array(net.nodes.length)
  const best=new Float64Array(net.nodes.length).fill(Infinity)
  const heap=[]
  function push(id,d){
    let i=heap.length
    while(i){
      const up=(i-1)>>1
      if(heap[up].d<=d)break
      heap[i]=heap[up]
      i=up
    }
    heap[i]={id,d}
  }
  function pop(){
    const top=heap[0],tail=heap.pop()
    if(!heap.length)return top
    let i=0
    while(i*2+1<heap.length){
      let child=i*2+1
      if(child+1<heap.length&&heap[child+1].d<heap[child].d)child++
      if(tail.d<=heap[child].d)break
      heap[i]=heap[child]
      i=child
    }
    heap[i]=tail
    return top
  }
  for(const end of net.exits){best[end]=0;push(end,0)}
  while(heap.length){
    const {id,d}=pop()
    if(d>best[id])continue
    for(const arc of incoming[id]){
      const alt=d+arc.length
      if(a[arc.i]||b[arc.i]||alt>=best[arc.origin])continue
      best[arc.origin]=alt
      next[arc.origin]=arc
      push(arc.origin,alt)
    }
  }
  return origin=>{
    // Start on the closest mapped road, including roads with long gaps
    // between junctions. Do not jump across an already closed first link.
    const hit=net.nearest(origin.x,origin.z,false)
    if(!hit||a[hit.link]||b[hit.link])return null
    const {p,from,to,o}=net.links[hit.link]
    const start=[hit.x,hit.z]
    let seg=0,error=Infinity
    const length=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1])
    for(let j=1;j<p.length;j++){
      const e=length(p[j-1],start)+length(start,p[j])-length(p[j-1],p[j])
      if(e<error){seg=j;error=e}
    }
    const forward=[start,...p.slice(seg)],back=[start,...p.slice(0,seg).reverse()]
    const meters=points=>points.slice(1).reduce((v,q,i)=>v+length(points[i],q),0)
    const reverse=!o&&best[from]+meters(back)<best[to]+meters(forward)
    const source=reverse?from:to
    if(!Number.isFinite(best[source]))return null
    const path=[]
    function append(v){
      const last=path.at(-1)
      if(!last||length(last,v)>.001)path.push(v)
    }
    for(const v of reverse?back:forward)append(v)
    for(let arc=next[source];arc;arc=next[arc.to]){
      const points=net.links[arc.i].p
      for(let j=0;j<points.length;j++)append(points[arc.reverse?points.length-1-j:j])
    }
    return path.length>1?path:null
  }
}

// These positions are just tokens on the map. A footprint is not evidence
// that a building is residential or occupied.
function cast(g,centers,anchor){
  const points=[]
  centers.forEach(([x,z],index)=>{
    const d=distance2({x,z},anchor)
    if(d<=450**2&&!g.wet[g.homes[index]])points.push({x,z,d,cell:g.homes[index]})
  })
  if(!points.length)return []
  points.sort((a,b)=>a.d-b.d)
  const pool=Math.min(points.length,120)
  return Array.from({length:40},(_,i)=>points[Math.floor(i*pool/40)])
}

const clamp=(n,max,fallback)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.round(n))):fallback
export function drill(g,run,centers,anchor,opts={}){
  const hour=clamp(opts.hour,20,8),buses=clamp(opts.buses,4,2)
  const castList=cast(g,centers,anchor)
  const result={people:castList.length*3,displaced:0,waiting:0,stranded:0,departed:0,trips:[]}
  if(!castList.length)return result
  const cars=[],riders=[]
  castList.forEach((origin,i)=>{
    if(run.peak[origin.cell]-run.deck[origin.cell]>=.15)result.displaced+=3
    if(i%5<2)riders.push(origin)
    else cars.push(origin)
  })
  riders.sort((a,b)=>Math.atan2(a.z-anchor.z,a.x-anchor.x)-Math.atan2(b.z-anchor.z,b.x-anchor.x))
  const waves=[0,1,2].map(i=>paths(g.network,run.frames[hour+i].blocked,run.frames[hour+i+1].blocked))
  function trip(origin,wave,delay,bus){
    const count=bus?12:3
    const path=waves[wave](origin)
    if(!path){result.stranded+=count;return}
    result.departed+=count
    // Animation occupies a portion of an hour, not predicted travel time.
    const start=hour+wave+delay
    result.trips.push({bus,count,start,end:start+.66,path})
  }
  cars.forEach((o,i)=>trip(o,i%3,.025+Math.floor(i/3)*.039,false))
  for(let i=0;i<4;i++){
    if(i>=buses){result.waiting+=12;continue}
    const group=riders.slice(i*4,i*4+4)
    const avg=key=>group.reduce((s,p)=>s+p[key],0)/4
    trip({x:avg('x'),z:avg('z')},i%3,i===3?.22:.01,true)
  }
  result.trips.sort((a,b)=>a.start-b.start)
  return result
}

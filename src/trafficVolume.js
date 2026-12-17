// Decorative flow only. An annual station total is neither an hourly count
// nor a directional split. Compress the range around a round 5,000 vehicles
// per day reference, so the busiest roads stay readable on a small screen.
const density=aadt=>Math.min(2.3,Math.max(.36,Math.sqrt(aadt/5000)))

function project(line,x,z){
 let best=Infinity,hit
 for(const s of line){
   const u=x-s.x,v=z-s.z
   const t=Math.max(0,Math.min(s.len,u*s.dx+v*s.dz))
   const d=Math.hypot(u-t*s.dx,v-t*s.dz)
   if(d<best){
     best=d
     hit={distance:d,along:s.at+t,x:s.x+t*s.dx,z:s.z+t*s.dz,dx:s.dx,dz:s.dz}
   }
 }
 return hit
}

export function trafficProfile(network,archive,site,year=archive.year){
 const {links}=network
 const weights=new Float32Array(links.length).fill(1),matches=new Array(links.length)
 const byName=new Map()
 for(const station of archive[site]||[]){
   const {link,name}=station
   if(!name||name==='Unnamed road'||links[link]?.n!==name)continue
   if(!byName.has(name))byName.set(name,{stations:[],roads:[],neighbors:new Map()})
   byName.get(name).stations.push(station)
 }
 // Restrict propagation to connected links with exactly the same name.
 // The outlying causeway has much longer links between junctions.
 const reach=site==='pin'?1500:400
 links.forEach(({n,from,to,p,o},id)=>{
   const group=byName.get(n)
   if(!group)return
   const line=[]
   let length=0
   for(let i=1;i<p.length;i++){
     const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,len=Math.hypot(dx,dz)
     if(!len)continue
     line.push({x,z,at:length,dx:dx/len,dz:dz/len,len})
     length+=len
   }
   if(!length)return
   const road={id,from,to,line,length,o}
   group.roads.push(road)
   for(const node of [from,to]){
     if(!group.neighbors.has(node))group.neighbors.set(node,[])
     group.neighbors.get(node).push(road)
   }
 })
 for(const {roads,stations,neighbors} of byName.values())for(const station of stations){
   const primary=roads.find(r=>r.id===station.link)
   if(!primary||!Number.isFinite(station.x)||!Number.isFinite(station.z))continue
   const historic=station.history?.[year]
   const useOlder=year!==archive.year&&Number.isFinite(historic)&&historic>0
   const aadt=useOlder?historic:station.aadt
   if(!Number.isFinite(aadt)||aadt<=0)continue
   const value={station,aadt,year:useOlder?year:archive.year}
   const hit=project(primary.line,station.x,station.z)
   const queue=[],cost=new Map()
   function offer(node,d){
     if(d>reach||d>=(cost.get(node)??Infinity))return
     cost.set(node,d)
     queue.push([node,d])
   }
   function assign(id,distance){
     if(distance>reach||distance>=(matches[id]?.distance??Infinity))return
     matches[id]={...value,distance}
     weights[id]=density(aadt)
   }
   function seed(road,p,d){
     assign(road.id,d)
     offer(road.from,p.along+d)
     offer(road.to,road.length-p.along+d)
   }
   seed(primary,hit,0)
   if(primary.o){
     // Use just the closest parallel, opposite carriageway. A crossing,
     // nearby service street or disconnected continuation is not a match.
     let pair,projection
     for(const road of roads){
       if(!road.o||road===primary||links[road.id].k!==links[primary.id].k)continue
       const p=project(road.line,hit.x,hit.z)
       if(p.distance<4||p.distance>35||p.distance>=(projection?.distance??Infinity))continue
       if(p.dx*hit.dx+p.dz*hit.dz>-.9)continue
       if(Math.abs((p.x-hit.x)*hit.dx+(p.z-hit.z)*hit.dz)>5)continue
       pair=road;projection=p
     }
     if(pair)seed(pair,projection,projection.distance)
   }
   // Find the minimum along-road distance to each nearby segment midpoint.
   // A direct match always wins. Do not sum counts from different stations.
   for(let i=0;i<queue.length;i++){
     const [node,d]=queue[i]
     if(d>cost.get(node))continue
     for(const road of neighbors.get(node)){
       assign(road.id,d+road.length*.5)
       offer(road.from===node?road.to:road.from,d+road.length)
     }
   }
 }
 return {weights,year,nearest:id=>matches[id]??null}
}

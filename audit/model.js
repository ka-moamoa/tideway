// Experimental workshop model. All rates, footprints of actions, cutoffs and
// game costs below are assumptions. See MODEL.md for scope and validation.
import {createNetwork} from './network.js'
export const tools = {
  ditch: {name:'Improve drains', icon:'shovel', cost:1, r:115, desc:'Clear and enlarge ditches and inlets. High water still slows drainage.'},
  garden:{name:'Rain gardens',icon:'sprout',cost:2,r:90,desc:'Hold runoff in a cluster of gardens until the soil fills.'},
  basin:{name:'Detention park',icon:'trees',cost:4,r:110,desc:'Store a finite volume, then release it slowly after the peak.'},
  pump:{name:'Stormwater pump',icon:'fan',cost:4,r:145,desc:'Move water out of this catchment, even at high tide.'},
  road:{name:'Raise road',icon:'route',cost:3,r:135,desc:'Lift a stretch of road 2 ft on an open deck. Water still passes below.'},
  wall:{name:'Flood barrier',icon:'fence',cost:3,r:140,desc:'Build a 4 ft crest along a line. Water can pool behind it or flow around.'},
  homes:{name:'Elevate buildings',icon:'home',cost:3,r:85,desc:'Raise entry levels by 3 ft. The surrounding streets can still flood.'}
}
export const presets = {
  coastal:{name:'Coastal storm',mm:206,surge:2.65,peak:13,width:3.6,desc:'Intense rain meets high tide'},
  burst:{name:'Cloudburst',mm:165,surge:0.1,peak:10,width:1.8,desc:'A short, intense downpour'},
  tide:{name:'King tide',mm:18,surge:0.48,peak:13,width:5,desc:'High coastal water with light rain'},
  extreme:{name:'Major hurricane',mm:279,surge:4.2,peak:13,width:4,desc:'Long downpour and extreme surge'}
}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const sum=xs=>xs.reduce((a,b)=>a+b,0)
export const gauss=(v,w)=>Math.exp(-0.5*(v/w)**2)
export const defaultSettings={preset:'coastal',rain:100,slr:0,surge:2.65,upkeep:65,phase:0,power:true}
export function forcing(settings) {
  const s=settings, p=presets[s.preset]||presets.coastal
  const rain=Array.from({length:24},(_,h)=>gauss(h+0.5-p.peak+1,p.width)+0.18*gauss(h-4,1.8))
  const total=sum(rain)
  const mm=(s.imported?.rainMm||rain.map(r=>r*p.mm/total)).map(r=>r*s.rain/100)
  const sea=t=>s.boundary ? s.slr+sampleStage(s.boundary,t) : s.slr+1.17*Math.cos(2*Math.PI*(t-13-s.phase)/12.42)+s.surge*gauss(t-p.peak,3.4)
  return {mm,sea}
}
export function centroid(p){
  let x=0,z=0
  for(const v of p){x+=v[0];z+=v[1]}
  return [x/p.length,z/p.length]
}
export function lattice({dem,water,buildings,roads}){
 const {w,h,x:x0,z:z0,step:S}=dem,N=w*h, ground=Float32Array.from(dem.v)
 function cell(x,z){return clamp(Math.round((z-z0)/S),0,h-1)*w+clamp(Math.round((x-x0)/S),0,w-1)}
 function height(x,z){
   let u=clamp((x-x0)/S,0,w-1.001),v=clamp((z-z0)/S,0,h-1.001)
   let i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*w+i
   return (1-b)*(ground[k]*(1-a)+ground[k+1]*a)+b*(ground[k+w]*(1-a)+ground[k+w+1]*a)
 }
 const wet=new Uint8Array(N)
 for(const {p,k,n} of water){
   const type=k==='pond'||k==='basin'?1:2
   for(let j=0;j<h;j++){
     const z=z0+j*S, xs=[]
     for(let i=0,l=p.length-1;i<p.length;l=i++){
       const a=p[l],b=p[i]
       if((a[1]>z)!==(b[1]>z))xs.push(a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))
     }
     xs.sort((a,b)=>a-b)
     for(let u=0;u+1<xs.length;u+=2)
       for(let i=Math.max(0,Math.ceil((xs[u]-x0)/S));i<w&&x0+i*S<xs[u+1];i++)
         wet[j*w+i]=Math.max(type,wet[j*w+i])
   }
 }
 const homes=buildings.map(b=>cell(...centroid(b.p)))
 const network=createNetwork(roads,cell)
 return {cell,height,ground,wet,w,h,x0,z0,S,N,homes,network}
}
export function measures(grid,actions){
 const {N,x0,z0,w,S}=grid
 const layer=()=>new Float32Array(N)
 const lift=layer(),crest=layer(),deck=layer(),drain=layer(),pump=layer(),store=layer(),garden=layer()
 for(const a of actions){
   const r=tools[a.type].r,c=Math.cos(a.angle),s=Math.sin(a.angle)
   for(let i=0;i<N;i++){
     const x=x0+i%w*S-a.x,z=z0+Math.floor(i/w)*S-a.z,d=Math.hypot(x,z)
     if(d>r+4)continue
     const fall=Math.min(1,2*(1-d/(r+5))),off=Math.abs(-s*x+c*z)
     switch(a.type){
       case 'ditch':drain[i]=Math.max(drain[i],fall);break
       case 'garden':garden[i]=Math.max(garden[i],0.052*fall);break
       case 'basin':store[i]=Math.max(store[i],0.19*fall);break
       case 'pump':pump[i]=Math.max(pump[i],0.042*fall);break
       case 'road':if(off<=23)lift[i]=0.61;break
       case 'wall':if(off<=14.2)crest[i]=1.22;break
       case 'homes':deck[i]=0.915;break
     }
   }
 }
 return {lift,crest,deck,drain,pump,store,garden}
}
export function run(grid,s,actions=[]){
 const {N,wet,ground,w,h,homes,network}=grid
 const {mm,sea}=forcing(s), {lift,crest,deck,drain,pump,store,garden}=measures(grid,actions)
 const layer=()=>new Float32Array(N)
 const water=layer(),delta=layer(),available=layer(),holds=layer(),peak=layer(),peaktime=new Uint8Array(N)
 const frames=[],steps=12,dt=1/steps, cap=layer(),pipes=layer()
 for(let i=0;i<N;i++){
   cap[i]=garden[i]+store[i]
   pipes[i]=0.009*(s.upkeep/100+(1-s.upkeep/100)*drain[i])+0.009*drain[i]
 }
 function snapshot(t){
   const depth=water.slice()
   let exposed=0,max=0
   for(let i=0;i<N;i++){
     if(wet[i])depth[i]=0
     if(depth[i]>peak[i]){peak[i]=depth[i];peaktime[i]=t}
     if(depth[i]>max)max=depth[i]
   }
   for(let i of homes)if(depth[i]-deck[i]>=0.15)exposed++
   const {blocked,closed,isolated,lost,total}=network.assess(depth,lift)
   frames.push({depth,exposed,max,blocked,closed,isolated,lost,total,tide:sea(t),rain:mm[Math.max(0,t-1)]})
 }
 // Each four-neighbour exchange is capped at a quarter of the donor
 // volume. A wall raises the flow sill without raising the house or road.
 function transfer(i,j,stage){
   if(wet[i]===1||wet[j]===1||wet[i]&&wet[j])return
   const zi=wet[i]?stage:ground[i]+water[i],zj=wet[j]?stage:ground[j]+water[j]
   const a=zi>zj?i:j,b=zi>zj?j:i
   if(!wet[a]&&water[a]<0.00001)return
   const head=Math.max(zi,zj)-Math.max(Math.min(zi,zj),ground[a]+crest[a],ground[b]+crest[b])
   if(head<=0)return
   const flow=Math.min(0.22*head,wet[a]?0.13:water[a]*0.245)
   delta[a]-=flow;delta[b]+=flow
 }
 snapshot(0)
 for(let n=1;n<=24*steps;n++){
   const t=n*dt,rain=mm[Math.ceil(t)-1]*0.001*dt,stage=sea(t)
   for(let i=0;i<N;i++){
     if(wet[i])continue
     let v=water[i]+rain*0.88
     if(cap[i]){
       const take=Math.min(v,cap[i]-holds[i],0.065*dt)
       v-=take;holds[i]+=take
       if(t>16&&store[i]>0){const out=Math.min(holds[i],0.006*dt);holds[i]-=out;v+=out}
     }
     const outlet=clamp((ground[i]+0.25-stage)/1.5,0.04,1)
     available[i]=((0.0009+pipes[i]*outlet)+(s.power?pump[i]:0))*dt
     water[i]=Math.max(0,v-available[i])
   }
   delta.fill(0)
   for(let j=0;j<h;j++)for(let i=j*w;i<j*w+w;i++){
      if(i+1<(j+1)*w)transfer(i,i+1,stage)
      if(i+w<N)transfer(i,i+w,stage)
   }
   for(let i=0;i<N;i++)if(!wet[i])water[i]=Math.max(0,water[i]+delta[i])
   if(n%steps===0)snapshot(n/steps)
 }
 const exposed=homes.reduce((total,i)=>total+Number(peak[i]-deck[i]>=0.15),0)
 return {frames,peak,peaktime,deck,lift,exposed,closed:Math.max(...frames.map(f=>f.closed)),isolated:Math.max(...frames.map(f=>f.isolated))}
}
export function comparison(g,b,p){
 let spared=0,newly=0,worse=0
 for(let i of g.homes){
   const was=b.peak[i]-b.deck[i]>=.15, now=p.peak[i]-p.deck[i]>=.15
   if(was&&!now)spared++
   if(!was&&now)newly++
   if(p.peak[i]>b.peak[i]+.0254)worse++
 }
 return {spared,newly,worse}
}
function sampleStage(stages,t){
 const u=clamp(t*10,0,240),i=Math.floor(u)
 return stages[i]+(u-i)*(stages[Math.min(i+1,240)]-stages[i])
}

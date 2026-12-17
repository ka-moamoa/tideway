// All sounds are synthesized locally. No audio graph exists before a gesture.
// Normalized inputs describe an illustrative mix, not sound pressure readings.
const limit=x=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0
const TAU=Math.PI*2

function makeGraph(ctx){
 const node=(type,to)=>{const v=ctx['create'+type]();if(to)v.connect(to);return v}
 const gain=(level,to)=>{const a=node('Gain',to);a.gain.value=level;return a}
 const out=gain(0,ctx.destination),mix=node('DynamicsCompressor',out)
 mix.threshold.value=-14;mix.knee.value=14;mix.ratio.value=6;mix.attack.value=.005;mix.release.value=.26
 function filter(type,f,q,to){
   const v=node('BiquadFilter',to)
   v.type=type;v.frequency.value=f;v.Q.value=q
   return v
 }
 const osc=(hz,level,to)=>{
   const v=node('Oscillator',gain(level,to))
   v.frequency.value=hz;v.start();return v
 }
 const modulate=(param,hz,range)=>osc(hz,range,param)
 function source(data,to,offset=0){
   const v=node('BufferSource',to)
   v.buffer=data;v.loop=true;v.start(0,offset);return v
 }
 // Long, independent stereo textures. Buffer sample rates are independent
 // of device rates. Sharing noise across filters keeps phone memory bounded.
 const sr=24000
 function stereo(duration,fill){
   const b=ctx.createBuffer(2,Math.ceil(duration*sr),sr)
   for(let i=0;i<2;i++)fill(b.getChannelData(i),i)
   return b
 }
 let seed=109367
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const noise=stereo(8.5,a=>{for(let j=0;j<a.length;j++)a[j]=rand()*2-1})
 const bed=(to,offset=0)=>source(noise,to,offset)
 function drops(small){
   return stereo(small?6.1:7.7,a=>{
     const count=small?1200:140
     for(let d=0;d<count;d++){
       const first=Math.floor(rand()*a.length),r=rand()
       const hz=small?820+rand()*3300:150+rand()*465
       const len=(small?.014:.055)*(1+r*2)
       const amp=small?.02+.19*r**5:.06+.31*r**2
       const slope=small?.05:.8*rand()
       for(let j=0;j<sr*len;j++){
         const t=j/sr,u=t/len
         const envelope=Math.min(1,t*1050)*(1-u)**4
         const tone=Math.sin(TAU*hz*t*(1+slope*u))
         const splash=small?.65:.14
         a[(first+j)%a.length]+=amp*envelope*((1-splash)*tone+splash*(rand()*2-1))
       }
     }
   })
 }
 const rain=gain(0,mix),wind=gain(0,mix),surf=gain(0,mix),flow=gain(0,mix),machine=gain(0,mix)
 const patter=gain(0,mix)
 source(drops(true),patter)
 bed(filter('highpass',900,.5,filter('lowpass',6700,.28,gain(.19,rain))),.31)
 bed(filter('bandpass',1550,.84,gain(.20,rain)),.92)
 const gust=filter('lowpass',430,.8,filter('highpass',65,.65,wind))
 modulate(gust.frequency,.097,140);modulate(gust.frequency,.173,83)
 bed(gust,1.83)
 const air=filter('bandpass',630,3.7,gain(.27,wind))
 modulate(air.frequency,.14,180);modulate(air.frequency,.019,125)
 bed(air,3.4)
 const swell=gain(.63,surf)
 modulate(swell.gain,.121,.26);modulate(swell.gain,.23,.09)
 bed(filter('lowpass',224,.12,filter('highpass',38,.6,gain(1.45,swell))),5.23)
 bed(filter('bandpass',780,.65,gain(.26,swell)),7.76)
 source(drops(false),flow)
 bed(filter('bandpass',450,1.95,gain(.7,flow)),4.53)
 const pump=osc(84,.14,machine)
 modulate(pump.frequency,.78,.75)
 osc(168.4,.045,machine);osc(253.3,.019,machine)
 bed(filter('bandpass',287,1.45,gain(.65,machine)),2.96)

 const thunder=gain(1,mix)
 const rumble=stereo(6.4,(a,ch)=>{
   let low=0,mid=0,crack=0
   const echoes=[0,.17,.49,1.05,1.82,2.3,3.35,4.12]
     .map((offset,n)=>[offset+(n?rand()*.14:ch*.004),n===0?1:.38+rand()*.56])
   for(let j=0;j<a.length;j++){
     const t=j/sr,x=rand()*2-1
     low+=.029*(x-low);mid+=.076*(x-mid);crack+=.48*(x-crack)
     let amp=0
     for(let k=0;k<echoes.length;k++){
       const age=t-echoes[k][0]
       if(age>0)amp+=echoes[k][1]*Math.min(1,age*24)*Math.exp(-age*.97)
     }
     const env=amp*Math.min(1,3*(6.4-t))*Math.exp(-t*.29)
     a[j]=env*(2.3*low+.46*mid+.38*crack*Math.exp(-t*3.3))
   }
 })
 const peals=new Set()
 const smooth=(param,value,dt=.32)=>param.setTargetAtTime(value,ctx.currentTime,dt)
 return {
   cue(notes){
     for(let i=0;i<notes.length;i++){
       const start=ctx.currentTime+i*.16
       const env=gain(0,mix),v=node('Oscillator',env)
       v.type='sine';v.frequency.value=notes[i]
       env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(.12,start+.013)
       env.gain.exponentialRampToValueAtTime(.0001,start+.50)
       v.onended=()=>{v.disconnect();env.disconnect()}
       v.start(start);v.stop(start+.52)
     }
   },
   output(level){smooth(out.gain,level,.052)},
   weather({rain:r,tide:s,flow:f,pump:p}){
     smooth(rain.gain,.65*r)
     smooth(patter.gain,Math.sqrt(r)*.7)
     smooth(wind.gain,.062+.28*r+.083*s,.69)
     smooth(surf.gain,.026+.36*s**1.3,.81)
     smooth(flow.gain,.53*f)
     smooth(machine.gain,.38*p)
   },
   strike(){
     const v=node('BufferSource',filter('highpass',35,.53,thunder))
     v.buffer=rumble;v.playbackRate.value=.88+rand()*.18
     peals.add(v);v.onended=()=>{peals.delete(v);v.disconnect()}
     v.start(ctx.currentTime+.87+rand()*.58)
   },
   hush(){for(const v of peals)v.stop();peals.clear()}
 }
}

export function soundscape(){
 let ctx=null,graph=null,level=.54,requested=false,timer
 let weather={rain:0,tide:0,flow:0,pump:0},bolt=false,nextThunder=0,last=-1
 let held=false
 const audible=()=>requested&&!document.hidden&&!held
 function quiet(){
   clearTimeout(timer)
   if(!ctx)return
   graph.output(0)
   timer=setTimeout(()=>{
     if(!audible()){
       graph.hush()
       if(ctx.state==='running')ctx.suspend().catch(()=>{})
     }
   },290)
 }
 async function wake(){
   if(!ctx||!audible())return
   clearTimeout(timer)
   if(ctx.state!=='running')await ctx.resume()
   if(audible()){
     graph.weather(weather);graph.output(level);last=ctx.currentTime
   }else quiet()
 }
 return {
   async enable(){
     if(!ctx){
       const Context=window.AudioContext||window.webkitAudioContext
       if(!Context)throw Error('Audio is unavailable in this browser.')
       ctx=new Context()
       graph=makeGraph(ctx)
       document.addEventListener('visibilitychange',()=>{
         if(document.hidden)quiet()
         else if(requested)wake().catch(()=>{})
       })
     }
     requested=true
     try{await wake()}catch(error){requested=false;quiet();throw error}
   },
   disable(){requested=false;quiet()},
   hold(value){
     held=value
     if(held)quiet()
     else if(requested)wake().catch(()=>{})
   },
   cue(notes){if(audible()&&ctx?.state==="running")graph.cue(notes)},
   volume(v){level=limit(v);if(graph&&audible())graph.output(level)},
   update({rain,tide,flow,pump,thunder}){
     weather.rain=limit(rain);weather.tide=limit(tide)
     weather.flow=limit(flow);weather.pump=limit(pump)
     const struck=!!thunder&&!bolt
     bolt=!!thunder
     if(!ctx||!audible()||ctx.state!=='running')return
     const t=ctx.currentTime
     if(struck&&t>=nextThunder){graph.strike();nextThunder=t+5}
     if(t-last>.1){graph.weather(weather);last=t}
   }
 }
}

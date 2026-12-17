// The scene is an illustration of a coastal day. A consistent dawn and
// dusk keep workshop comparisons repeatable across dates and both maps.
export const wrapHour=h=>h-24*Math.floor(h/24)
export function dial(h){
 const m=Math.floor(wrapHour(h)*60+1e-7)
 return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
const eastern=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
// Resolve each whole model hour at its instant. The UTC offset can change
// during a storm. Avoid Intl work in the render loop.
export function localHour(initUtc,elapsed){
 if(!initUtc)return wrapHour(elapsed)
 const start=Date.parse(initUtc)
 if(!Number.isFinite(start))return wrapHour(elapsed)
 const h=Math.floor(elapsed)
 const [hour,minute]=eastern.format(start+h*3600000).split(':').map(Number)
 return wrapHour(hour+minute/60+elapsed-h)
}
const ease=(a,b,x)=>{
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
export function daylight(hour){
 const h=wrapHour(hour)
 // Signed hours from the nearest sunrise or sunset. Blend blue hour
 // through the edges of daylight so switching directions never pops.
 const height=6.5-Math.abs(h-13)
 const sun=ease(-.42,1.8,height)
 const night=1-ease(-1.2,.7,height)
 const rim=1-ease(.14,1.76,Math.abs(height-.06))
 const lamps=1-ease(-.37,.64,height)
 const home=.26+.42*ease(15,20,h)*(1-ease(21,24,h))+.13*ease(4,6.5,h)*(1-ease(6.5,8,h))-.15*(ease(0,2.8,h)-ease(3.2,5.9,h))
 return {sun,night,rim,lamps,home}
}

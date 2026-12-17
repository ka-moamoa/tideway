import {Vector4} from 'three'

// One modeled local circuit per storm. All fixture positions are in the
// same east/south metre coordinates as the district and model frames.
// No brightness change to the sky, vehicles, routes or unpowered scenery.
export const gridShader=`
uniform vec4 gridFault;
float gridSupply(vec2 xz){
  if(gridFault.w<=0.)return 1.;
  vec2 offset=xz-gridFault.xy;
  float d2=dot(offset,offset);
  if(d2>gridFault.z)return 1.;
  if(gridFault.w>=1.)return 0.;
  // Short, outward return of service. Only the transition is animated.
  float delay=.6*d2/gridFault.z;
  return smoothstep(delay,delay+.4,1.-gridFault.w);
}
`

export function gridLighting(){
 const fault=new Vector4(0,0,0,0)
 const uniforms={gridFault:{value:fault}}
 let previous,lastRun,restoring=false
 function update(frame,run,animate=true){
   const out=frame?.blackout
   // Scrubbing, switching runs or leaving a replay must never retain an
   // earlier storm's blackout. Only animate a consecutive restoration.
   const restore=animate&&run===lastRun&&previous?.blackout&&
     previous.hour+1===frame?.hour&&previous.blackout.end===frame.hour
   if(out){
     fault.set(out.x,out.z,out.radius*out.radius,1)
     restoring=false
   }else if(restore){
     restoring=true
   }else if(!restoring||!animate||lastRun!==run||!frame||previous!==frame&&previous?.hour+1!==frame.hour){
     fault.set(0,0,0,0);restoring=false
   }
   previous=frame;lastRun=run
 }
 function tick(dt){
   if(!restoring)return false
   fault.w=Math.max(0,fault.w-dt/1.05)
   if(!fault.w)restoring=false
   return true
 }
 return {uniforms,update,tick}
}

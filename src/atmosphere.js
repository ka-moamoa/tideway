import * as T from 'three'
import {daylight,wrapHour} from './daylight.js'
import {streetRhythm} from './rhythm.js'

export function atmosphere(scene,sun,hemi,sea,renderer,u,mobile){
 const c=hex=>new T.Color(hex)
 const gold=c(0xffdfae),overcast=c(0xd5edff),moon=c(0x9ec6ff),peach=c(0xff974d)
 const fair=c(0xf5f5e9),rainy=c(0xd4eaff),evening=c(0x829eed),blush=c(0xffc0b4)
 const dayGround=c(0x8eabcb),nightGround=c(0x465483)
 // The sky and river write display RGB directly. Fog on Lambert surfaces
 // receives the same color converted to linear space.
 const air=new T.Color(.97,.844,.68),wetAir=new T.Color(.57,.68,.76)
 const dusk=new T.Color(1.,.52,.32),dark=new T.Color(.111,.203,.326)
 const seaDay=c(0x9bb1ac),seaNight=c(0x112744),seaGold=c(0xb38778)
 const key=new T.Vector3(),lunar=new T.Vector3(-.72,.26,-.66).normalize()
 let lastH,lastCloud,lastMap,lastStep
 let activity
 return function illuminate(hour,weather,map){
   const h=map?14.5:wrapHour(hour)
   if(h===lastH&&weather===lastCloud&&map===lastMap)return activity
   lastH=h;lastCloud=weather;lastMap=map
   const {sun:light,night,rim,lamps,home}=daylight(h)
   const warm=rim*(1-.72*weather)
   const angle=(h-6.5)/13*Math.PI
   const v=Math.sin(angle)
   u.skySun.value.set(Math.cos(angle),v*.91,.38+.29*v).normalize()
   u.moonDir.value.copy(lunar)
   u.afterDark.value=night
   u.twilight.value=warm
   u.lampLevel.value=lamps
   u.occupancy.value=home
   u.haze.value.copy(air).lerp(wetAir,weather).lerp(dark,night).lerp(dusk,warm*.79)
   if(map)scene.fog.color.set(0xc0d3d7)
   else scene.fog.color.copy(u.haze.value).convertSRGBToLinear()
   sea.material.color.copy(seaDay).lerp(seaNight,night).lerp(seaGold,warm*.7)
   sun.color.copy(gold).lerp(overcast,weather).lerp(peach,warm).lerp(moon,night*night)
   hemi.color.copy(fair).lerp(rainy,weather).lerp(blush,warm*.38).lerp(evening,night)
   hemi.groundColor.copy(dayGround).lerp(nightGround,night)
   sun.intensity=(3.26-.9*weather)*light+.31*night+.64*warm
   hemi.intensity=1.28-.73*night
   // Reuse the shadow atlas when paused or at night. Limit repaints
   // at high playback rates while keeping the sky itself continuous.
   const step=night===1?-1:Math.round(h*(mobile?4:12))
   if(step!==lastStep){
     lastStep=step
     if(step===-1)key.copy(lunar)
     else{
       const a=(step/(mobile?4:12)-6.5)/13*Math.PI
       key.set(Math.cos(a),Math.max(.39,.91*Math.sin(a)),.38+.29*Math.sin(a)).normalize()
     }
     sun.position.copy(sun.target.position).addScaledVector(key,1420)
     renderer.shadowMap.needsUpdate=true
   }
   activity=streetRhythm(h)
   return activity
 }
}

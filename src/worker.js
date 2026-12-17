import {lattice,run} from './model.js'
import {playRun} from './missions.js'
import {yearRun} from './years.js'
let g
onmessage=({data:{id,geo,settings,actions,base,test,mission,level,first,yearJob,forecastJob,pastJob,lessonJob,response}})=>{
 if(geo)g=lattice(geo)
 let result
 if(forecastJob||yearJob||pastJob||lessonJob){
   const key=lessonJob?{lessonJob}:pastJob?{pastJob}:forecastJob?{forecastJob}:{yearJob}
   result={...key,simulated:yearRun(g,{settings,actions,response})}
 }else if(mission)result={mission,...playRun(g,level,actions,first)}
 else if(test)result={test,stressResult:run(g,settings,actions),testBase:actions.length?run(g,settings):null}
 else{
   result={id}
   if(base)result.baseline=run(g,settings)
   if(actions.length)result.plan=run(g,settings,actions)
 }
 const send=[]
 function walk(o){if(!o||typeof o!=='object')return
   if(ArrayBuffer.isView(o))send.push(o.buffer)
   else for(let k in o)walk(o[k])
 }
 walk(result)
 postMessage(result,send)
}

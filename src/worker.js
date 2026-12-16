import {lattice,run} from './model.js'
import {playRun} from './missions.js'
import {yearRun} from './years.js'
let g
onmessage=({data:{id,geo,settings,actions,base,test,mission,level,first,yearJob,response}})=>{
 if(geo)g=lattice(geo)
 const result=yearJob?{yearJob,simulated:yearRun(g,{settings,actions,response})}:mission?{mission,...playRun(g,level,actions,first)}:
   test?{test,stressResult:run(g,settings,actions),testBase:actions.length?run(g,settings):null}:{id}
 if(!yearJob&&!mission&&!test&&base)result.baseline=run(g,settings)
 if(!yearJob&&!mission&&!test&&actions.length)result.plan=run(g,settings,actions)
 const send=[]
 function walk(o){if(!o||typeof o!=='object')return
   if(ArrayBuffer.isView(o))send.push(o.buffer)
   else for(let k in o)walk(o[k])
 }
 walk(result)
 postMessage(result,send)
}

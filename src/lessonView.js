import {lesson} from './lessonModel.js'

// Match the view across lessons, resume and the first Sandbox project.
export function blockView(){
 const portrait=innerHeight>innerWidth
 const view=lesson.camera.slice()
 view[2]=Math.max(view[2],portrait?310*innerHeight/innerWidth:0)
 view[1]+=view[2]*(innerWidth<650 ? .108 : .057)
 return view
}
export function drawRoad(line,segment,project){
 const points=segment.p.map(([x,z])=>{
   const p=project(x,z,.6)
   return p.visible?Math.round(p.x)+','+Math.round(p.y):''
 }).join(' ')
 if(line.firstElementChild.getAttribute('points')!==points)
   for(const node of line.children)node.setAttribute('points',points)
}

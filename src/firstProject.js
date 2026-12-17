import {lesson} from './lessonModel.js'
import {blockView,drawRoad} from './lessonView.js'
import {lessonFilm} from './lessonFilm.js'
import {tools,clamp} from './model.js'

// This is an optional, smaller set of controls on the real Sandbox plan.
// The garden is already paid for. Placing the road and undoing it use the
// same projection, budget, history and solver as any other project.
const $=id=>document.getElementById(id)
export function firstProject({scene,grid,ic,budget,access,placeRoad,undo,release}){
 const root=$('firstProject')
 const hour=lesson.crossing+1
 const button=(cmd,icon,name,style='')=>`<button data-act="${cmd}" class="${style}">${ic(icon)}${name}</button>`
 const all=()=>button('allControls','expand','Show all controls','fpAll surface')
 let step='',road,report
 const active=()=>!!step
 function move(){
   const view=blockView()
   if(step!=='garden'){
     view[4]=72
     if(innerWidth<=730&&innerHeight<780)view[1]-=view[2]*.069
   }
   scene.fly(view,0)
 }
 function show(next){
   step=next
   document.body.dataset.practice=step
   const initial=step==='garden',ready=step==='result',placing=step==='place'
   let title,copy,controls='',symbol
   if(initial){
     symbol='hammer';title='Can you keep West Gaston open at hour '+hour+'?'
     copy='Your rain garden is still here. Select <b>Build plan</b> above to try a second project.'
   }else if(step==='choose'){
     symbol='route';title='The dashed stretch is closed'
     copy='Water has reached the '+Math.round(grid.network.threshold*100)+' cm closure threshold. Try raising the road so water can pass underneath.'
     controls=button('tool-road','route','Raise road · '+tools.road.cost+' credits','primary')
   }else if(placing){
     symbol='pin';title='Select the marked stretch'
     copy='Select <b>Raise here</b> on West Gaston Street to build the deck and run the same storm.'
     controls=button('changeProject','left','Back')
   }else if(ready){
     symbol='check'
     const hours=report.gained
     title=report.open?'West Gaston is open at hour '+hour:'This stretch is still closed'
     copy=hours>0?`<b>${hours} more ${hours===1?'hour':'hours'} of access</b> than with the garden alone. The deck keeps the road above water. In free play, select <b>Baseline</b> to see the street without either project.`:
       'This change didn’t add open hours. Undo the road or test another project.'
     controls=button('undoRoad','undo','Undo road')+button('allControls','arrow','Explore freely','primary')
   }else{
     symbol='waves';title='Checking the road…'
     copy='Replaying all 24 hours with the same rain.'
   }
   const status=initial?'Sandbox · 10-year rain':'Sandbox · Hour '+hour+' · '+budget()+' credits left'
   root.hidden=false
   root.innerHTML=`${ready?'':all()}
     ${initial?'':'<svg class="fpRoad" aria-hidden="true"><polyline/><polyline/></svg>'}
     ${placing?button('raiseHere','route','Raise here','fpPoint'):''}
     <section class="surface fpCoach">
       ${initial?lessonFilm('build'):''}
       <div role="status" id="fpPrompt">
        <div class="fpStatus">${ic(symbol)}${status}</div>
        <h2>${title}</h2><p>${copy}</p>
       </div>
       ${controls?`<div class="fpActions">${controls}</div>`:''}
     </section>`
   const control=initial?$('build'):root.querySelector('.primary,.fpPoint')||root
   control.setAttribute('aria-describedby','fpPrompt')
   control.focus({preventScroll:true})
 }
 function start(summary){
   road=summary.road
   report={gardenCut:summary.afterCut}
   $('scope').disabled=true
   show('garden');move()
 }
 function finish(){
   const wasGarden=step==='garden'
   delete document.body.dataset.practice
   $('build').removeAttribute('aria-describedby')
   $('scope').disabled=false
   step='';root.hidden=true;root.replaceChildren()
   release(wasGarden)
 }
 function action(k){
   if(k==='allControls'){finish();return}
   if(step==='garden'&&k==='build'){
     $('build').removeAttribute('aria-describedby')
     access(hour);show('choose');move()
   }else if(step==='choose'&&k==='tool-road'){
     show('place');move()
   }else if(step==='place'&&k==='changeProject')show('choose')
   else if(step==='place'&&k==='raiseHere'){
     if(root.querySelector('.fpPoint').dataset.away){move();return}
     if(placeRoad(road))show('testing')
   }else if(step==='result'&&k==='undoRoad'){
     show('undoing');undo()
   }
 }
 function receive(plan){
   if(step==='undoing'){show('choose');return}
   if(step!=='testing')return
   const closed=plan.frames.slice(1).filter(f=>f.blocked[road.link]).length
   report.gained=report.gardenCut-closed
   report.open=!plan.frames[hour].blocked[road.link]
   show('result')
 }
 function label(project){
   if(step==='garden')return
   drawRoad(root.querySelector('.fpRoad'),grid.network.links[road.link],project)
   const pin=root.querySelector('.fpPoint')
   if(!pin)return
   const p=project(road.x,road.z,3)
   const x=clamp(p.x,85,innerWidth-85),y=clamp(p.y,136,innerHeight-188)
   // A camera move can take the target out of sight. Don't spend credits
   // on a different-looking street when the player tries to find it again.
   const away=!p.visible||Math.abs(p.x-x)>20||Math.abs(p.y-y)>20
   if(away!==!!pin.dataset.away){
     if(away)pin.dataset.away='true'
     else delete pin.dataset.away
     pin.lastChild.textContent=away?'Find road':'Raise here'
   }
   pin.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`
 }
 function map(p){
   if(step!=='place')return
   if(p&&grid.network.nearest(p.x,p.z,false)?.link===road.link)action('raiseHere')
   else{
     move()
     $('fpPrompt').querySelector('p').textContent='Use the lime marker on the dashed line. Your credits are unchanged.'
   }
 }
 function key(e){
   if(e.key==='Escape'){e.preventDefault();finish()}
 }
 return {start,active,label,map,action,key,receive}
}

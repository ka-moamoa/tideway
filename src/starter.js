import {lesson,lessonReport} from './lessonModel.js'
import {yearRun,districts} from './years.js'
import {forcing,clamp} from './model.js'
import {archive,archivedWeather,localClock} from './storms.js'
import {incidents,dispatch} from './incidents.js'
import {tripPosition} from './evacuation.js'
import {blockView,drawRoad} from './lessonView.js'
import {lessonFilm} from './lessonFilm.js'

const $=id=>document.getElementById(id)
const storageKey='tideway-start-1'
const chapters=[
 ['Read a storm','pin','play','running','scrub','impact'],
 ['Plant a rain garden','build','garden','place','compare'],
 ['Check road access','split','road'],
 ['Plan the pickup','power','backup','dispatch','ride','done']
]
const chapter=step=>chapters.findIndex(([, ...steps])=>steps.includes(step))
const helene=archive.find(r=>r.id==='helene')
const street=lesson.place
const progress=()=>{
 try{
   const p=JSON.parse(localStorage.getItem(storageKey))
   if(p&&Number.isInteger(p.high)&&p.high>=0&&p.high<chapters.length&&
      (p.step==null||!['ride','running'].includes(p.step)&&chapter(p.step)>=0&&chapter(p.step)<=p.high))return p
 }catch{}
 return {high:0}
}
export function offerStarter(hash){
 if(hash)return hash==='#savannah/start'
 const p=progress()
 if(p.dismissed||p.step==='done')return false
 if(p.step)return true
 // Existing saves predate the tutorial. Keep their usual landing view.
 try{
   return !Object.keys(localStorage).some(k=>/^tideway[-.](past-|years-|stars-|discovery\.)/.test(k))
 }catch{return true}
}

export function createStarter({scene,grid,centers,send,moveSplit,ic,launch,showRain,canBringPlan,bringPlan}){
 const root=$('starter'),motion=matchMedia('(prefers-reduced-motion: reduce)')
 const button=(cmd,icon,name,style='',attr='')=>`<button type="button" data-learn="${cmd}" class="${style}" ${attr}>${icon?ic(icon):''}${name}</button>`
 const action=(cmd,icon,name)=>button(cmd,icon,name,'learnAction')
 const first=lesson.start,last=lesson.peak
 const rain=forcing(lesson.settings).mm
 const bars=rain.map((v,i)=>`<i style="height:${Math.max(6,100*v/Math.max(...rain))}%" class="${i>=last?'beyond':''}"></i>`).join('')
 const d=districts(grid,centers,'savannah')
 const circuit=incidents(grid,d,helene),wharf=d[circuit.outage.i]
 const battery=incidents(grid,d,helene,[{type:'backup',i:wharf.i}])
 // The Helene exercise changes service at the pickup only. There is no
 // pump on this block, so water and road checks use the same run.
 const jobs={
   base:{settings:lesson.settings,actions:[]},
   plan:{settings:lesson.settings,actions:[lesson.project]},
   storm:{settings:{...archivedWeather(helene,'savannah'),incidents:circuit},actions:[]}
 }
 let step='',before,leave,cursor,pending,serial=0,runs={},report,call,coach,early,unpowered,ride
 let elapsed=0,now=0,stamp=-1,dragged=false,menu=false,live
 const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(cursor))}catch{}}
 const active=()=>!!step
 const split=()=>step==='split'||step==='road'
 const mount=(name,html)=>{
   step=name;root.dataset.step=step;root.innerHTML=html
   root.focus({preventScroll:true})
 }
 function request(which,next){
   if(runs[which])return next()
   const job={lessonJob:++serial,...jobs[which]}
   pending={job,which,next}
   if(!send(job))fallback()
 }
 function fallback(){
   const p=pending
   if(p)setTimeout(()=>{
     if(p===pending)receive({lessonJob:p.job.lessonJob,simulated:yearRun(grid,p.job)})
   },16)
 }
 function receive({lessonJob,simulated}){
   if(!pending||pending.job.lessonJob!==lessonJob||!active())return
   const {which,next}=pending;pending=null
   runs[which]=simulated
   if(which==='storm'){
     const pick=t=>dispatch(grid,d,helene,simulated,t)
     call=pick(battery)
     early=call.options.find(o=>o.i===wharf.i&&!o.mode)
     coach=call.options.find(o=>o.i===wharf.i&&o.mode)
     unpowered=pick(circuit).options.find(o=>o.i===wharf.i&&o.mode)
   }else report=lessonReport(grid,centers,runs.base,runs.plan)
   next()
 }
 function clear(){
   scene.stop();scene.area(null);scene.split(null);scene.setTrips([]);scene.drive(-1)
   scene.incidents();scene.neighborhoods([]);scene.projects([]);scene.blend(0)
   $('divider').hidden=true;stamp=-1
 }
 function enter(restore){
   leave=restore;before=scene.getPose().slice();cursor=progress()
   root.hidden=false;document.body.classList.add('inGame','learning')
   clear();intro()
 }
 function exit(mode){
   cursor.dismissed=true;save()
   pending=null;runs={};report=call=early=coach=unpowered=ride=live=null
   $('grip').removeAttribute('aria-describedby')
   clear();step='';menu=false;root.hidden=true;root.removeAttribute('data-step');root.replaceChildren()
   document.body.classList.remove('inGame','learning')
   if(location.hash==='#savannah/start')history.replaceState(null,'',location.href.split('#')[0]+'#savannah')
   scene.fly(before,mode?0:.8)
   leave()
   if(mode)launch(mode)
 }
 const exitButton=()=>button('exit','x','<span>Exit lesson</span>','learnExit','aria-label="Exit lesson to Sandbox"')
 function intro(){
   const resume=cursor.step&&cursor.step!=='done'
   const review=cursor.step==='done'&&['early','late'].includes(cursor.bus)
   const text=review?'All four lessons are complete. Review your pickup decision or replay a lesson.':resume?'Continue with lesson '+(chapter(cursor.step)+1)+' of 4, “'+chapters[chapter(cursor.step)][0]+'.”':
     'Follow a storm from the river to a neighborhood street. Can a rain garden give people more time to leave?'
   mount('intro',`<div class="learnFade"></div>
     <div class="learnIntro">
       <h1>Savannah</h1><p>${text}</p>
       <div>${review?action('review','check','Review results'):resume?action('resume','play','Continue lesson'):action('begin','play','Start Here')}
         ${review||resume?button('begin','replay','Start over'):''}
         ${cursor.high?button('chapters','book','Lessons','','aria-haspopup="dialog"'):''}
         ${button('exit','','Skip to Sandbox '+ic('right'))}</div>
       <small>Four short lessons · Simulated flooding</small>
     </div>`)
   const dry=new Float32Array(grid.N)
   const calm={frames:[0,1].map(hour=>({hour,depth:dry,flow:new Uint8Array(grid.N*2).fill(128),rain:0,tide:.1})),peak:dry,deck:dry}
   scene.display(calm.frames[0],calm,0,false,calm,null,2023,8,true)
   const compact=innerWidth<760
   scene.fly(compact?[120,-455,1320,68,22]:[200,-455,1210,73,19],0)
   scene.fly(compact?[24,-331,1070,49,19]:[-112,-343,763,48,14.6],9)
   request('base',()=>{})
 }
 function top(){
   const i=chapter(step)
   const p=chapters[i].indexOf(step)
   const pct=step==='done'?1:(p-.45)/(chapters[i].length-1)
   return `<div class="learnTop">
     ${button('chapters','book',`<span>${i+1} / 4 &nbsp; ${chapters[i][0]}</span>${ic('down')}
        <span class="learnTrack" aria-hidden="true">${chapters.map((a,k)=>`<i style="--done:${k<i?100:k===i?100*pct:0}%"></i>`).join('')}</span>`,'learnChapters','aria-haspopup="dialog"')}
     ${step==='done'?'':exitButton()}</div>`
 }
 function more(){
   const options=[
     ...(canBringPlan()?[['sandbox','waves','Start fresh in Sandbox','Open a coastal storm without the garden.']]:[]),
     ['chronicle','book','Historical campaign','Meet the neighbors during Debby and Helene.'],
     ['campaign','campaign','30-year campaign','Plan a city through six future storms.'],
     ['forecast','rain','Forecast Challenge','Send a bus before the forecast is certain.']
   ]
   const sheet=document.createElement('dialog')
   sheet.className='learnMenu learnPaths'
   sheet.setAttribute('aria-label','Other ways to play')
   sheet.innerHTML=`<div><h2>Other ways to play</h2>${button('close','x','','','aria-label="Back to results"')}</div>
     ${options.map(([k,icon,title,desc])=>button(k,icon,`<span>${title}<small>${desc}</small></span>${ic('right')}`)).join('')}`
   present(sheet)
 }
 function present(sheet){
   menu=true
   sheet.onclose=()=>{menu=false;sheet.remove()}
   root.append(sheet);sheet.showModal()
 }
 function chapterMenu(){
   const icon=i=>i<cursor.high||cursor.done?'check':['rain','sprout','route','bus'][i]
   const sheet=document.createElement('dialog')
   sheet.className='learnMenu'
   sheet.setAttribute('aria-label','Start Here lessons')
   sheet.innerHTML=`<div><h2>Start Here</h2>${button('close','x','','','aria-label="Back to lesson"')}</div>
    ${chapters.map(([title,id],i)=>button('chapter-'+i,i>cursor.high?'circle':icon(i),
       `<span>${i+1}. ${title}</span>${i>cursor.high?'Locked':ic('replay')}`,'',i>cursor.high?'disabled':'')).join('')}
    <p>${cursor.high<3?'Complete each lesson to open the next one.':'All four lessons are open. Choose one to replay it.'}</p>
    ${button('exit','left','Go to Sandbox')}`
   present(sheet)
 }
 function prompt(ack,title,words,kind='',controls=''){
   return `<section class="learnDock" aria-label="Current instruction">
     <div class="learnLesson">
       ${lessonFilm(kind)}
       <div class="learnCopy" id="learnInstruction" role="status">
         ${ack?`<div class="learnAck">${ic('check')}${ack}</div>`:''}
         <h2>${title}</h2><p>${words}</p>
       </div>
       ${controls?`<div class="learnActions">${controls}</div>`:''}
     </div></section>`
 }
 function target(id,label,icon){
   return button(id,icon,label,'learnTarget','id="learnPin"')
 }
 const sceneLabel=(icon,text)=>`<div class="learnLocation">${ic(icon)}${text}</div>`
 const twins=(a,b)=>`<div class="learnTwins"><div>Before <b>${a}</b></div><div>With garden <b>${b}</b></div></div>`
 const clock=(h)=>'Hour '+Math.floor(h)
 function timeline(){
   const playing=step==='running',enable=step==='scrub'
   return `<div class="learnTimebar">
     ${button(playing?'jump':'play',playing?'right':'play','',step==='play'?'primary':'',`aria-label="${playing?'Jump to hour '+lesson.playTo:'Play storm'}" ${enable?'disabled':''}`)}
     <b id="learnHour">${clock(now)}</b>
     <div class="learnChart"><div>${bars}</div>
      <input type="range" id="learnTime" min="0" max="24" step="1" aria-label="Storm hour" value="${Math.floor(now)}" ${enable?'':'disabled'}>
      ${enable?`<span style="left:${100*last/24}%">${last} h</span>`:''}
     </div></div>`
 }
 function guide(){
   const rainTag=sceneLabel('rain','10-year rain · Practice storm')
   const wharfTag=sceneLabel('moon','Helene · Night preview · Fictional outage')
   const count=v=>v+' exposed'
   const cm=v=>(v*100).toFixed(1)+' cm'
   const just=report?.before
   const name=wharf.place
   switch(step){
     case 'pin':return target('pin',street,'pin')+
       prompt('','Find the low ground','Select the pin on West Gaston Street to visit the block.','pin')
     case 'play':return rainTag+prompt(street,'Start the rain','Press Play. Watch where water pools as the rain picks up.','play')+timeline()
     case 'running':return rainTag+prompt('Storm playing','Watch the street','The replay will pause as the water rises.')+timeline()
     case 'scrub':return rainTag+prompt('Storm paused at hour '+lesson.playTo,'Move ahead to hour '+last,'Drag the time marker to the line or tap it to see deeper water.','scrub')+timeline()
     case 'impact':return sceneLabel('rain',street+' · '+clock(last))+
       prompt('You reached hour '+last,'Which buildings got wet?','Choose Impacts to see where water reached building entrances during the storm.','impact',action('impact','layers','Impacts'))
     case 'build':return sceneLabel('layers','Peak water · Orange roofs show exposure')+
       prompt('Impacts unlocked',just+' nearby buildings exposed','Water reached at least 15 cm above these entrances. Open Build plan to help this block.','build',action('build','hammer','Build plan'))
     case 'garden':return prompt('Build plan unlocked','Give rain a place to collect','Choose a rain garden. It stores runoff until the soil fills.','build',action('garden','sprout','Rain garden'))
     case 'place':return target('place','Plant here','sprout')+
       prompt('Rain garden selected','Plant inside the circle','Tap the marked spot beside the street. We’ll replay the same rain.','place')
     case 'compare':return sceneLabel('sprout',street+' · '+clock(last))+
       prompt('Rain garden planted','The garden held '+Math.round(report.held).toLocaleString('en-US')+' m³','Choose Compare to see which buildings stayed below 15 cm.','compare',action('compare','compare','Compare'))
     case 'split':return twins(count(report.before),count(report.after))+
       prompt(dragged?'Comparison unlocked':'Same rain, same block',dragged?report.spared+' fewer buildings exposed':'Slide between the two plans',
        dragged?'Did the water drop enough to keep the street open? Check Access.':'Drag the white handle or use the arrow keys. Green roofs show where the garden helped.',
        dragged?'impact':'compare',dragged?action('access','route','Access'):'')
     case 'road':return twins('Closed · '+cm(report.depthBefore),'Open · '+cm(report.depthAfter))+
       '<svg id="learnRoad" aria-hidden="true"><polyline/><polyline/></svg>'+
       prompt('Access · Back to hour '+lesson.crossing,'One extra hour on West Gaston',
        'This road closes at '+Math.round(report.threshold*100)+' cm. With the garden it stays open until hour '+(lesson.crossing+1)+'. Next, plan a pickup during Helene.','bus',action('road','bus','Try Helene'))
     case 'power':return wharfTag+prompt('Pickup lesson unlocked','A new storm at '+name,
       'In this Helene exercise, the pickup loses power at '+localClock(helene,circuit.outage.start)+'. Run the outage to see what changes.','power',action('power','play','Run outage'))
     case 'backup':return wharfTag+prompt('Grid outage · '+localClock(helene,circuit.outage.start),'Only '+unpowered.capacity+' coach seats remain',
       'The stop is dark. Switch on a microgrid to light the pickup and restore loading capacity.','power',action('backup','battery','Microgrid'))
     case 'dispatch':return wharfTag+prompt('Backup on · '+coach.capacity+' coach seats','Which bus would you send?',
       'Rewind to '+localClock(helene,early.start)+'. You can send one bus. '+call.blocks[wharf.i].urgent+' riders can’t wait for the coach.','bus',
       [early,coach].map(o=>button(o.mode?'late':'early','bus',`<span>${localClock(helene,o.start)} · ${o.label}<small>${o.served} riders · ${o.urgentServed} urgent</small></span>`,'learnRide',o.open?'':'disabled')).join(''))
     case 'ride':return sceneLabel('bus',name+' · '+localClock(helene,ride.start))+
       prompt(ride.label+' dispatched',ride.served+' riders on board','Follow the bus along the route that was open for this trip.','',button('jump','right','See results'))
     case 'done':{
       const missed=call.blocks[wharf.i].urgent-ride.urgentServed
       return `<section class="learnFinish">
         <div class="learnAck">${ic('check')}Four lessons complete</div>
         <h1>${ride.served} riders picked up</h1>
         <p>${missed?`The coach carried ${ride.served-early.served} more people, but ${missed} missed their deadline.`:`The shuttle reached all ${ride.urgentServed} urgent riders. The later coach could have taken ${coach.served-ride.served} more people.`}</p>
         ${button('other','replay',ride.mode?'Try the early shuttle':'Try the later coach','learnRetry')}
         ${canBringPlan()?`<div class="learnReturn"><h2>Back to West Gaston Street</h2>
           <p>Your garden kept the road open for one extra hour. Take it into Sandbox and see if you can keep the road open longer.</p></div>`:''}
         <div class="learnNext">${canBringPlan()?action('keep','sprout','Continue with my garden'):action('sandbox','map','Return to my Sandbox')}
           ${button('more','','Other ways to play '+ic('right'),'','aria-haspopup="dialog"')}</div></section>`
     }
   }
}

 function draw(hour,kind=0,force=false){
   const h=Math.floor(hour)
   const coast=chapter(step)===3
   const run=coast?runs.storm:['compare','split','road'].includes(step)?runs.plan:runs.base
   live=run.frames[h]
   scene.blend(hour-h)
   if(force||h!==stamp){
     stamp=h
     const preview=coast&&!['ride','done'].includes(step)
     const visualHour=preview?21:coast?6+h:12.5
     scene.display(live,run,kind,showRain(),coast?run:runs.base,split()?runs.base.frames[h]:null,
        coast?2024:2023,visualHour,preview||!coast)
     if(coast){
       const outages=live.blackout?[{...wharf.road,i:wharf.i,backup:step!=='backup'}]:[]
       scene.incidents({trees:live.trees||[],outages,focus:wharf.i})
     }
   }
   if($('learnHour')){
     $('learnHour').textContent=clock(hour)
     $('learnTime').value=hour
     $('learnTime').setAttribute('aria-valuetext',clock(hour)+' of 24')
   }
 }
 function aim(){
   const portrait=innerHeight>innerWidth
   const block=blockView()
   if(step==='pin')scene.fly([-580,655,portrait?1480:1580,12,48],1.65)
   else if(step==='ride'){
     const p=tripPosition(ride,ride.start)
     scene.fly([p.x,p.z+20,235,18,56],.6)
   }else if(step==='done')scene.fly([1210,120,790,29,36],1.4)
   else if(chapter(step)===3){
     const close=step==='dispatch'
     const z=close?140:151
     scene.fly([wharf.x,z,close?250:portrait?865:640,17,close?49:58],step==='power'?1.6:.75)
   }else{
     if(step==='road')block[4]=72
     scene.fly(block,step==='play'?1.5:.78)
   }
 }
 function show(next){
   const reenter=step==='intro'||step==='loading'
   if(next==='done'&&!ride)ride=cursor.bus==='early'?early:coach
   step=next;elapsed=0;stamp=-1;menu=false
   const progressStep={running:'scrub',ride:'dispatch'}[step]||step
   cursor.step=progressStep;cursor.high=Math.max(chapter(step),cursor.high)
   cursor.dismissed=false
   if(step==='done'){cursor.done=true;cursor.bus=ride.mode?'late':'early'}
   save()
   const coast=chapter(step)===3
   const timing={pin:first,play:first,running:first,scrub:lesson.playTo,road:lesson.crossing,
     power:circuit.outage.start-1,backup:circuit.outage.start,dispatch:circuit.outage.start,
     ride:ride?.start,done:ride?.end}
   now=timing[step]??last
   dragged=false
   mount(step,top()+guide())
   const placing=['build','garden','place','compare','split','road'].includes(step)
   const planted=['compare','split','road'].includes(step)
   scene.area(placing?{p:lesson.project,radius:lesson.radius}:null)
   scene.projects(planted?[lesson.project]:[])
   if(coast){
     if(step==='dispatch'||step==='ride'||step==='done')scene.neighborhoods([{i:wharf.i,x:wharf.x,z:wharf.z,kind:'hub',age:0,visit:true}])
     else scene.neighborhoods([])
   }
   scene.setTrips(step==='ride'?ride.trips:[])
   scene.drive(step==='ride'?now:-1)
   if(split()){
     $('divider').hidden=false
     moveSplit(50)
   }else{
     $('divider').hidden=true;scene.split(null)
   }
   const kind=step==='road'?2:['build','split'].includes(step)?1:0
   draw(now,kind,true)
   if(reenter||!['running','scrub','impact','garden','compare','backup'].includes(step))aim()
   $('grip').removeAttribute('aria-describedby')
   const control=step==='split'?$('grip'):step==='scrub'?$('learnTime'):
     root.querySelector('.learnTarget,.learnAction,.learnRide,[data-learn=play]')
   if(control){
     if($('learnInstruction'))control.setAttribute('aria-describedby','learnInstruction')
     control.focus({preventScroll:true})
   }
 }
 function go(next){
   const coast=chapter(next)===3
   const needed=coast?['storm']:['compare','split','road'].includes(next)?['base','plan']:['base']
   const missing=needed.find(k=>!runs[k])
   if(!missing){show(next);return}
   mount('loading',exitButton()+`<div class="learnWaiting" role="status">${ic('waves')} ${coast?'Checking pickup routes…':missing==='plan'?'Garden planted. Replaying the rain…':'Preparing the rain…'}</div>`)
   if(pending?.which===missing)pending.next=()=>go(next)
   else request(missing,()=>go(next))
 }
 function divided(n){
   if(step!=='split'||dragged||Math.abs(n-50)<1)return
   dragged=true
   // Keep the native slider focused and its pointer capture intact.
   const dock=root.querySelector('.learnDock')
   const box=document.createElement('div');box.innerHTML=guide()
   dock.replaceWith(box.querySelector('.learnDock'))
 }
 function travel(o){
   if(!o?.open)return
   ride=o
   go(motion.matches?'done':'ride')
 }
 // A reload in the pickup chapter may have loaded only Helene. Wait for
 // both matching runs before handing control to Sandbox in a single frame.
 function continueGarden(){
   const missing=['base','plan'].find(k=>!runs[k])
   if(missing){
     mount('loading',exitButton()+`<div class="learnWaiting" role="status">${ic('sprout')} Restoring West Gaston Street…</div>`)
     request(missing,continueGarden)
     return
   }
   const garden=runs.plan,original=runs.base,summary=report
   exit()
   bringPlan(lesson,original,garden,summary)
 }
 function choose(cmd){
   if(cmd==='keep'&&step==='done'&&canBringPlan()){continueGarden();return}
   if(cmd==='more'){more();return}
   if(cmd==='review'){go('done');return}
   if(cmd==='exit'||cmd==='sandbox'){exit();return}
   if(cmd==='chapters'){chapterMenu();return}
   if(cmd==='close'){root.querySelector('dialog').close();return}
   if(cmd.startsWith('chapter-')){
     const i=Number(cmd.split('-')[1])
     if(i<=cursor.high&&chapters[i]){clear();go(chapters[i][1])}
     return
   }
   if(cmd==='begin'||cmd==='resume'){
     const target=cmd==='resume'?cursor.step:'pin'
     go(target);return
   }
   if(cmd==='jump'){go(step==='running'?'scrub':'done');return}
   if(cmd==='early'||cmd==='late'||cmd==='other'){
     travel(cmd==='early'||cmd==='other'&&ride.mode?early:coach);return
   }
   if(['campaign','forecast','chronicle'].includes(cmd)){exit(cmd);return}
   if(cmd==='access'&&dragged){go('road');return}
   if(cmd==='play'&&motion.matches){go('scrub');return}
   if(cmd!==step)return
   const next={pin:'play',play:'running',impact:'build',build:'garden',garden:'place',place:'compare',
     compare:'split',road:'power',power:'backup',backup:'dispatch'}
   if(next[cmd])go(next[cmd])
 }
 root.addEventListener('click',e=>{
   const b=e.target.closest('[data-learn]')
   if(b&&!b.disabled){e.stopPropagation();choose(b.dataset.learn)}
 })
 root.addEventListener('input',e=>{
   if(step!=='scrub'||e.target.id!=='learnTime')return
   now=+e.target.value
   if(now>=last)go('impact')
   else draw(now)
 })
 function map(p){
   if(!p||menu||!['place','pin'].includes(step))return
   const distance=Math.hypot(p.x-lesson.project.x,p.z-lesson.project.z)
   if(distance<=(step==='place'?lesson.radius:175))choose(step)
   else{
     aim()
     root.querySelector('.learnCopy p').textContent=step==='place'?'Try the green marker. It’s on land beside the street.':'Tap the West Gaston Street pin to zoom in.'
   }
 }
 function label(project){
   if(step==='road'){
     drawRoad($('learnRoad'),grid.network.links[report.road.link],project)
     return
   }
   const pin=$('learnPin')
   if(!pin)return
   const spot=project(lesson.project.x,lesson.project.z,4)
   const x=clamp(spot.x,100,innerWidth-100)
   const y=clamp(spot.y,146,innerHeight-(innerWidth<580?190:142))
   pin.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`
 }
 function key(e){
   if(menu)return
   if(step==='split'&&dragged&&e.target===$('grip')&&e.key==='Tab'&&!e.shiftKey){
     e.preventDefault()
     root.querySelector('[data-learn=access]').focus({preventScroll:true})
     return
   }
   if(e.key==='Escape')exit()
   if(e.code==='Space'&&step==='play'&&!e.target.closest('button')){e.preventDefault();choose('play')}
 }
 function tick(dt){
   if(menu||!active())return
   elapsed+=dt
   if(step==='running'){
     const t=elapsed/4
     if(t>=1)go('scrub')
     else {now=first+t*(lesson.playTo-first);draw(now)}
   }else if(step==='ride'){
     const t=Math.max(0,(elapsed-.72)/5)
     if(t>=1)go('done')
     else{
       now=ride.start+t*(ride.end-ride.start)
       const p=tripPosition(ride,now)
       if(p)scene.followBus(p.x,p.z+22,dt)
       scene.drive(now);draw(now)
     }
   }
   return step==='intro'||step==='loading'?null:live
 }
 return {enter,active,tick,label,map,key,split,divided,receive,fallback}
}

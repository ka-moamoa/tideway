import {howToButton} from './howto.js'
import {missions,price,project,playRun,grade} from './missions.js'
import {tools,clamp} from './model.js'


const $=id=>document.getElementById(id)
const letter=i=>'ABC'[i],two=n=>String(n).padStart(2,'0')
const hints={garden:'Soak up runoff until the soil fills.',pump:'Remove water while power lasts.',ditch:'Clear and expand local drains.',homes:'Raise entries. Roads can still flood.',basin:'Store runoff until hour 16.',plaza:'Let a public space fill temporarily.',backup:'Keep a nearby pump running at 70%.',road:'Raise a short stretch of road by 2 ft.',float:'Let entries rise with the water.'}

export function createGame({scene,grid,centers,site,covers,ic,send,changeMap,leave,cue,audio,showRain,moveSplit,savePlan}){
 const root=$('game')
 let id=-1,m=null,phase='',list=[],opts,base,reference,built,report,focus=0,request=0,stamp=-1,now=0,cut=false
 let road=null,localCells=[],paused=false,lastPose=null,best=[0,0,0,0],lastScore=null,pending=null,history=[]
 try{
   const scores=JSON.parse(localStorage.getItem('tideway-stars-1'))
   if(Array.isArray(scores))best=best.map((_,i)=>clamp(Number(scores[i])||0,0,3))
 }catch{}
 const total=()=>best.reduce((v,n)=>v+n,0)
 const stars=n=>`<span class="stars" aria-label="${n} of 3 stars">${[0,1,2].map(i=>`<em class="${n>i?'lit':''}">${ic('star')}</em>`).join('')}</span>`
 const button=(act,ico,txt,cls='',disabled=false)=>`<button data-game="${act}" class="${cls}" ${disabled?'disabled':''}>${ico?ic(ico):''}${txt}</button>`
 function show(mode,body){
   phase=mode;root.dataset.phase=mode;root.hidden=false;root.innerHTML=body
   root.focus({preventScroll:true})
 }
 function route(){
   if(!road)return ''
   return '<svg id="gameRoute" aria-hidden="true"><path class="trackShadow"/><path class="trackStatus"/></svg>'
 }
 function header(){
   return `<div class="gTop">${button('list','left','Missions','surface')}<span class="gLocation surface">${m.place}</span>
   <div class="surface gTools">${howToButton('missions')}<button data-game="audio" aria-label="Toggle weather sounds" aria-pressed="${audio()}">${ic(audio()?'loud':'silent')}</button><button data-game="focus" aria-label="Recenter mission">${ic('target')}</button>
   <button data-game="exit" aria-label="Return to free play" title="Return to free play">${ic('x')}</button></div></div>`
 }
 function intro(){
   if(!lastPose)lastPose=scene.getPose().slice()
   document.body.classList.add('inGame')
 }
 function resetMap(){
   scene.setTrips([]);scene.drive(-1);scene.blend(0);scene.split(null);scene.area(null);scene.projects([])
   $('divider').hidden=true;cut=false;stamp=-1
 }
 function home(){
   intro()
   const cards=missions.map((item,i)=>`<button data-game="start-${i}" class="gCard ${id===i?'current':''}">
   <div class="gArt" style="background-image:url(${covers[i]})"><b>${ic(item.icon)} ${item.forecast}</b></div>
   <div class="gBody"><div class="gMini">${two(i+1)} · ${item.place}</div><strong>${item.title}${ic('arrow')}</strong>
   <span>${item.story}</span><div class="gRating">${stars(best[i])}<small>${best[i]?'Best round':'Unplayed'}</small></div></div></button>`).join('')
   show('menu',`<div class="gShade"><article class="gPanel surface">
     <div class="gMenuTop"><h1>${ic('gamepad')} Missions</h1><b>${ic('star')} ${total()} / 12</b>${howToButton('missions')}${button('exit','x','Free play','gExit')}</div>
     <p>Try a plan, then change one decision. Each star marks a goal you met. Who still needs help? Your sandbox plan stays separate.</p>
     <div class="gCards">${cards}</div>
     <small>Fictional scenarios · No emergency guidance · Best scores stay on this browser when storage is available.</small>
   </article></div>`)
 }
 function exit(){
   request++;pending=null;resetMap()
   document.body.classList.remove('inGame')
   root.hidden=true;root.replaceChildren();phase='';m=base=built=report=reference=null;id=-1
   if(lastPose)scene.fly(lastPose,.65)
   lastPose=null;leave()
 }
 function camera(watching=false){
   let [x,z,d,yaw,pitch]=(watching&&id===2)?[-1060,330,2240,18,73]:m.camera
   const narrow=innerWidth<=760
   if(narrow){
     d*=Math.max(1.16,innerHeight/innerWidth*(id===2?.72:.88));d=Math.min(d,watching?3220:2900)
     if(!watching)z+=d*.139
   }else if(!watching&&innerWidth<1300)x+=d*.07
   scene.fly([x,z,d,yaw,pitch],.85)
 }
 function ask(first){
   const job={mission:++request,level:id,actions:list,first}
   pending=job
   show('loading',header()+`<div class="gLoading surface" role="status">${ic('waves')} ${first?'Setting up the neighborhood…':'Running your plan through the storm…'}</div>`)
   if(!send(job))fallback()
 }
 function fallback(){
   const job=pending
   if(job)setTimeout(()=>{if(job===pending)receive({mission:job.mission,...playRun(grid,job.level,job.actions,job.first)})},10)
 }
 function launch(i){
   if(!missions[i])return
   intro()
   if(missions[i].site!==site){exit();changeMap(i);return}
   resetMap();m=missions[i];id=i
   base=built=report=reference=lastScore=null;list=[];opts={hour:9,buses:2};focus=0;history=[]
   road=i===1||i===3?grid.network.nearest(m.x,m.z):null
   localCells=grid.homes.filter((_,j)=>Math.hypot(centers[j][0]-m.x,centers[j][1]-m.z)<=m.radius)
   camera();ask(true)
 }
 function receive(data){
   if(!pending||data.mission!==request)return
   pending=null
   if(data.unbuilt){base=data.unbuilt;reference=data.reference;planning();return}
   built=data.built;report=grade(grid,centers,id,base,built,opts,data.other,reference)
   replay()
 }
 const left=()=>m.budget-price(list,opts.buses)
 const current=(type,i=focus)=>list.some(a=>a.index===i&&a.type===type)
 function planning(){
   resetMap();scene.projects(list);now=m.at
   show('plan',header()+`<div class="gBrief surface"><div class="gMini">${ic(m.icon)} ${m.forecast}</div><h2>${m.title}</h2>
   <p>${m.objective}</p>${road?'<div class="routeKey"></div>':''}<details><summary>Need a hint?</summary><p>${m.hint}</p></details></div>
   ${route()}<div id="gPins">${m.sites.map((s,i)=>`<button data-game="site-${i}" title="${s[2]}" aria-label="Select ${s[2]}">${letter(i)}<span></span></button>`).join('')}</div>
   <article class="gDock surface" id="gDock"></article>
   <div class="gFoot surface gExplain">${ic('eye')} Unbuilt storm · ${two(now)} h <span>Pick a letter to build at that site</span></div>`)
   panel();frame(true)
 }
 function panel(){
   const remain=left()
   const sites=m.sites.map(([, ,name],i)=>`<button data-game="site-${i}" aria-pressed="${i===focus}" title="${name}">${letter(i)}<span>${list.filter(p=>p.index===i).length||'·'}</span></button>`).join('')
   const fare=`<div class="gFare"><label>First wave<select id="mHour">${[8,9,10,11].map(n=>`<option value="${n}" ${opts.hour===n?'selected':''}>${two(n)} h</option>`).join('')}</select></label>
   <label>Shuttles<select id="mBuses">${[2,3,4].map(n=>`<option value="${n}" ${opts.buses===n?'selected':''} ${remain+opts.buses<n?'disabled':''}>${n} · ${n-2} cr</option>`).join('')}</select></label></div>`
   const options=m.types.map(type=>{
     const t=tools[type],on=current(type)
     return `<button data-game="buy-${type}" class="gBuy" aria-pressed="${on}" ${!on&&remain<t.cost?'disabled':''}>${ic(t.icon)}<span>${t.name}<small>${hints[type]}</small></span><b>${on?ic('check'):t.cost+' cr'}</b></button>`
   }).join('')
   const previous=$('gDock').scrollTop
   $('gDock').innerHTML=`<div class="gCost"><b>${remain} of ${m.budget} credits left</b>${button('undo','undo','Undo','',!history.length)}</div>
     ${id===2?fare:''}
     <div class="gSites">${sites}</div>
     <div class="gSelected">${letter(focus)} · ${m.sites[focus][2]}<small>${list.some(a=>a.index===focus)?'Select again to refund':'Choose an upgrade'}</small></div>
     <div class="gOptions">${options}</div>
     <div class="gSubmit">${button('run','play','Run storm','primary')}</div>`
   $('gDock').scrollTop=previous
   ;[...$('gPins').children].forEach((el,i)=>{
     const placed=list.filter(a=>a.index===i)
     el.classList.toggle('gActive',i===focus);el.classList.toggle('gUsed',!!placed.length)
     el.querySelector('span').innerHTML=placed.map(a=>ic(tools[a.type].icon)).join('')
   })
 }
 function change(type){
   if(!m.types.includes(type)||(!current(type)&&tools[type].cost>left()))return
   snapshot()
   cue(current(type)?[294]:[554]);list=current(type)?list.filter(a=>a.type!==type||a.index!==focus):list.concat(project(m,focus,type))
   scene.projects(list);panel()
   $('gDock').querySelector('[data-game="buy-'+type+'"]').focus({preventScroll:true})
 }
 function snapshot(){history.push({list,opts:{...opts},focus})}
 function label(project){
   const map=$('gameRoute')
   if(map&&road){
     const path=grid.network.links[road.link].p
     const points=path.map(([x,z])=>project(x,z,3))
     const shape=points.map((p,i)=>p.visible?(i===0||!points[i-1].visible?'M':'L')+p.x.toFixed(1)+' '+p.y.toFixed(1):'').join(' ')
     if(map.firstChild.getAttribute('d')!==shape)for(const el of map.children)el.setAttribute('d',shape)
   }
   if(phase!=='plan')return
   m.sites.forEach(([x,z],i)=>{
     const p=project(x,z,6),el=$('gPins').children[i]
     el.hidden=!p.visible
     if(p.visible)el.style.transform=`translate3d(${p.x}px,${p.y}px,0) translate(-50%,-65%)`
   })
 }
 function moveTime(){
   const meter=$('gRange')
   if(meter){meter.value=now;meter.style.setProperty('--fill',now*100/24+'%')}
   if($('gTime'))$('gTime').textContent=two(Math.floor(now))+':'+two(Math.floor(now*60)%60)
 }
 function frame(force=false){
   const h=Math.floor(now),anim=phase==='watch',planning=phase==='plan'
   const run=planning?base:built
   scene.blend(now-h)
   if(id===2&&!planning)scene.drive(now)
   if(h!==stamp||force){
     scene.display(run.frames[h],run,0,showRain(),base,cut?base.frames[h]:null)
     stamp=h
   }
   if(road){
     const closed=!!run.frames[h].blocked[road.link]
     $('gameRoute')?.classList.toggle('cut',closed)
     const key=root.querySelector('.routeKey')
     if(key)key.textContent=(id===1?'East Park Lane':'Pin Point Avenue')+' · '+two(h)+' h · '+(closed?'Cut':'Below cutoff')
     if(key)key.classList.toggle('cut',closed)
   }
   if(anim){
     if(id===2){
       const n=report.trips.reduce((t,trip)=>t+Number(trip.end<=now)*trip.count,0)
       $('gLive').textContent=`${n} of 120 at map edge`
     }else{
       const count=r=>localCells.reduce((sum,k)=>sum+Number(r.frames[h].depth[k]-r.deck[k]>=.15),0)
       $('gLive').textContent=`Local exposure · ${count(base)} unbuilt → ${count(built)} with plan`
     }
   }
   moveTime()
 }
 function tick(dt){
   if(!built&&phase!=='plan'||!['watch','plan','result'].includes(phase))return
   if(phase==='watch'&&!paused){
      now=Math.min(end(),now+dt*(id===2?.37:2.0))
      if(now>=end()){results();return}
      frame()
   }
   return (phase==='plan'?base:built).frames[Math.floor(now)]
 }
 const begin=()=>id===2?opts.hour:m.start,end=()=>id===2?opts.hour+3:m.end
 function track(extra=''){
   return `<div class="gFoot surface gTrack">${button('toggle',paused?'replay':'pause',paused?'Replay':'Pause')}<b id="gTime"></b><input id="gRange" type="range" min="0" max="24" step=".01" value="${now}" aria-label="Mission storm hour">${extra}</div>`
 }
 function replay(){
   cut=false;paused=false;now=begin()
   $('divider').hidden=true;scene.split(null);scene.area(null);scene.setTrips(report.trips);scene.projects(list)
   camera(true)
   show('watch',header()+route()+`<div class="gLive surface"><small>${m.forecast} · ${id===2?'Fictional drill':'Simulation'}</small><b id="gLive"></b>${road?'<div class="routeKey"></div>':''}</div>`+track(button('skip','right','Results')))
   frame(true)
 }
 function results(){
   paused=true;now=id===2?opts.hour+1.36:m.at
   const score=report.stars,prev=lastScore
   cue([440,554,659,880].slice(0,score+1))
   best[id]=Math.max(best[id],score);lastScore=score
   try{localStorage.setItem('tideway-stars-1',JSON.stringify(best))}catch{}
   const rows=report.rows.map(([name,a,b],i)=>`<tr><td>${name}</td><td>${a}</td><td class="${a===b?'':(id===2&&i===0?b>a:b<a)?'better':'worse'}">${b}</td></tr>`).join('')
   show('result',header()+`<article class="gDock surface gScore">
    <div class="gScoreTop">${stars(score)}<small>${prev!==null?'Previous '+prev+' / 3':'Best '+best[id]+' / 3'}</small></div>
    <h2>${score} of 3 goals met</h2>
    <div class="gGoals">${report.goals.map(([pass,text])=>`<div class="${pass?'passed':''}">${ic(pass?'check':'circle')}${text}</div>`).join('')}</div>
    <table><thead><tr><th>${id===2?'Same fleet':'Full storm'}</th><th>Unbuilt</th><th>Plan</th></tr></thead><tbody>${rows}</tbody></table>
    <p>${report.note}</p><details><summary>What changed?</summary><p>${m.lesson} ${id===2?'The riders are fictional. Reaching the map edge tells us nothing about shelter or a ride home.':`Buildings counted within ${m.radius} m of ${m.place} at five-minute intervals. Road status sampled hourly.`}</p></details>
    <div class="gSubmit"><div class="gRepeat">${button('retry','undo','Try again','primary')}${button('next','arrow',id===missions.length-1?'Missions':'Next mission')}</div>
    ${button('export','save','Save this plan','gExport')}</div>
   </article><div class="gSides surface">Unbuilt <span>↔</span> Your plan</div>`+track(button('split','compare','Split view')))
   if(innerWidth<=760)camera(false)
   cut=id!==2
   syncSplit()
 }
 function syncSplit(){
   $('divider').hidden=!cut
   const sw=root.querySelector('[data-game="split"]')
   sw.setAttribute('aria-pressed',String(cut));root.querySelector('.gSides').hidden=!cut
   if(cut){moveSplit(innerWidth>760?40:50);scene.drive(-1)}else scene.split(null)
   frame(true)
   if(id===2&&cut)scene.drive(-1)
 }
 function choose(cmd){
   const [what,key]=cmd.split('-')
   if(what==='exit'){exit();return}
   if(what==='list'){request++;pending=null;resetMap();home();return}
   if(what==='start'){launch(+key);return}
   if(what==='audio'){audio(true).then(()=>{const el=root.querySelector('[data-game=audio]');if(el){el.innerHTML=ic(audio()?'loud':'silent');el.setAttribute('aria-pressed',String(audio()))}});return}
   if(what==='focus'){camera(phase!=='plan');return}
   if(phase==='plan'){
     if(what==='site'){focus=+key;panel()}
     if(what==='buy')change(key)
     if(what==='undo'&&history.length){const old=history.pop();list=old.list;opts=old.opts;focus=old.focus;scene.projects(list);panel()}
     if(what==='run')ask(false)
   }
   if(phase==='watch'){
     if(what==='skip')results()
     if(what==='toggle'){paused=!paused;const btn=root.querySelector('[data-game=toggle]');btn.innerHTML=ic(paused?'play':'pause')+(paused?'Play':'Pause')}
   }else if(phase==='result'){
     if(what==='split'){cut=!cut;syncSplit()}
     if(what==='toggle')replay()
     if(what==='retry'){camera();planning()}
     if(what==='next'){
       if(id===missions.length-1){resetMap();home()}else launch(id+1)
     }
     if(what==='export')savePlan(m,list,opts,report)
   }
 }
 root.onclick=e=>{const el=e.target.closest('[data-game]');if(el)choose(el.dataset.game)}
 root.onchange=e=>{
   if(phase!=='plan')return
   if(e.target.id==='mHour'||e.target.id==='mBuses'){
     snapshot()
     if(e.target.id==='mHour')opts.hour=+e.target.value
     else opts.buses=+e.target.value
     panel()
   }
 }
 root.oninput=e=>{
   if(e.target.id!=='gRange')return
   now=+e.target.value
   if(phase==='watch'&&!paused)choose('toggle')
   frame()
   if(cut&&id===2)scene.drive(-1)
 }
 return {home,launch,exit,receive,fallback,label,tick,active:()=>!!phase,split:()=>cut,
   escape:()=>phase==='menu'?exit():choose('list')}
}

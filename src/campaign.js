import {howToButton} from './howto.js'
import albums from './futures.json' with {type:'json'}
import {busDialog,rideResults,yearbook,quote,face} from './communityView.js'
import {evacuation,tripPosition} from './evacuation.js'
import {hubs,places,parkVolume} from './blocks.js'
import {neighbor} from './neighbors.js'
import {tools,sum} from './model.js'
import {moments,rewind,responseAt,paths,chapters,unlocked,service,year,event,begin,due,cost,cash,toggle,advance,saveYears,restore,districts,additions,projects,portfolio,yearRun,evaluate} from './years.js'
const $=id=>document.getElementById(id),two=n=>String(n).padStart(2,'0')
const hints={ditch:'Clear local drains',garden:'Unlock a rain park',road:'Unlock a shuttle stop',pump:'Needs grid power or backup',homes:'Keep water below the door',backup:'Run pumps during a blackout',swarm:'Pump for six hours with power',float:'Lift entrances with the tide',plaza:'Store rain in a public square',vault:'Powered storage under streets',basin:'Slowly release stored water'}
export function createYears({scene,grid,centers,site,ic,covers,send,changeMap,leave,cue,audio,showRain,moveSplit,saveJSON,historical,startHere}){
 const root=$('years'),location=site==='pin'?'Pin Point':'Savannah',key='tideway-years-1-'+site
 const d=districts(grid,centers,site)
 let s=null,phase='',path=1,lastPose,base,built,report,focus=0,ticket=0,pending,cut=false,paused=false,now=0,stamp=-1,local=true,previous=null
 try{ s=restore(JSON.parse(localStorage.getItem(key)),site) }catch{local=false}
 let carried,entering,points,plain,crew=null,previousState=null,originalSave=null,preFocus
 // The 2045 exercise switches off the grid across the entire map. This
 // belongs to the campaign scenario, separate from Sandbox pump controls.
 const wholeMap={x:0,z:0,radius:4000}
 let gridDown=false
 let starting=null,selectedTool=null,choosingCrew=false
 let previewing=false,call=null,ride=null,choosingBus=false,awaitPump=false
 const book=yearbook({scene,d,grid,btn:(...args)=>btn(...args),ic,show})
 const clearRide=()=>{call=ride=null;choosingBus=awaitPump=false;scene.setTrips([]);scene.drive(-1)}
 const clearRuns=()=>{clearRide();starting=carried=entering=plain=points=built=base=previousState=previous=report=null;crew=null;choosingCrew=false}
 const discard=()=>{if(originalSave){s=originalSave;originalSave=null}clearRuns()}
 const persist=()=>{if(originalSave)return;try{localStorage.setItem(key,JSON.stringify(saveYears(s)));local=true}catch{local=false}}
 const btn=(act,icon,label,cls='',extra='')=>`<button data-year="${act}" class="${cls}" ${extra}>${icon?ic(icon):''}${label}</button>`
 const stars=n=>`<span class="stars" aria-label="${n} of 3 stars">${[0,1,2].map(i=>`<em class="${n>i?'lit':''}">${ic('star')}</em>`).join('')}</span>`
 function show(mode,content){
   phase=mode;root.dataset.phase=mode;root.hidden=false;root.innerHTML=content
   root.focus({preventScroll:true})
 }
 function reset(){
   ticket++;pending=null;cut=false;stamp=-1;$('divider').hidden=true;scene.split(null)
   scene.setTrips([]);scene.drive(-1);scene.blend(0);scene.area(null);scene.neighborhoods([]);scene.growth([]);scene.projects([])
 }
 function exit(){
   reset();discard();phase='';document.body.classList.remove('inGame')
   root.hidden=true;root.replaceChildren();base=built=report=previous=null
   if(lastPose)scene.fly(lastPose,.6)
   lastPose=null;leave()
 }
 function preview(){
   previewing=true
   book.start(restore(albums[site],site),null,0,true)
 }
 function home(){
   previewing=false
   if(!lastPose)lastPose=scene.getPose().slice()
   reset();discard();document.body.classList.add('inGame')
   base=built=report=previous=null
   if(s)path=s.path
   show('menu',`<div class="gShade"><article class="surface gPanel yMenu">
   <div class="yCover" style="background-image:linear-gradient(0deg,#0c202cff,transparent 98%),url(${covers[site==='pin'?3:1]})">
     <div class="gMenuTop"><div class="gMini">${ic('campaign')} City campaign</div>${howToButton('campaign')}${btn('exit','left','Sandbox','gExit')}</div>
     <h1>Thirty years in ${location}</h1><p>Meet three fictional neighbors. See how a decision in 2030 changes their streets in 2060.</p>
   </div>
   <div class="yChoices">
    ${btn('tutorial','play','Start Here · Four guided lessons in Savannah '+ic('right'),'hcPortal')}
    ${btn('historical','book','Historical campaign · 2014–2025 '+ic('right'),'hcPortal')}
    ${s?btn('resume','play',`${s.turn===6?'Review 2060':'Continue '+year(s.turn)} · ${paths[s.path].name}`,'primary yResume'):''}
    <p>Start with five credits. Protect buildings and streets, send a bus and decide what grows between storms. Retry for free. Unspent credits carry over.</p>
    <div class="nCast">${d.map(({i,name})=>`<div>${face({site,turn:0},i)}<span>${neighbor({site},i).name}<small>${name}</small></span></div>`).join('')}</div>
    <div class="yPaths">${paths.map((p,i)=>btn('path-'+i,null,`${ic(['tide','waves','rain'][i])}<strong>${p.name}</strong><small>${p.story}</small>`,'',`aria-pressed="${i===path}"`)).join('')}</div>
    <small>Human-caused warming raises sea levels and can intensify heavy rain. These six storms are experiments. Their dates and order are fictional.</small>
    <div class="gRepeat">${btn('start','arrow',s?'Start over':'Begin in 2030',s?'':'primary')}${btn('switch','map',site==='pin'?'Savannah':'Pin Point')}</div>
    <div class="yFiles">${btn('preview','sun','Preview 2060')}${btn('load','upload','Load campaign')}${s?btn('save','save','Save a copy'):''}<input type="file" hidden id="yearFile" accept=".json,application/json"></div>
    <small id="yStatus" role="status">${local?'Auto-save on this device · One campaign per map':'Use Save a copy to keep your progress.'}</small>
    </div></article></div>`)
 }
 function header(earned=0){
   return `<div class="gTop">${btn('home','left','Campaign','surface')}<span class="gLocation surface">${location} · ${year(s.turn)}<span class="yEarned" title="Building and street goals met">${ic('star')} ${earned+sum(s.history.map(r=>sum(r.medals)))}/18</span></span><div class="surface gTools">${howToButton('campaign')}
   ${btn('audio',audio()?'loud':'silent','','',`aria-label="Weather sounds" aria-pressed="${audio()}"`)}
   ${btn('save','save','','','aria-label="Save campaign" title="Save campaign"')}
   ${btn('focus','target','','','aria-label="Recenter camera"')}
   ${btn('exit','x','','','aria-label="Back to sandbox" title="Back to sandbox"')}</div></div>`
 }
 const narrow=()=>innerWidth<=760&&innerHeight>520
 const off=()=>portfolio(s).filter(a=>due(s,a))
 const old=()=>({...s,orders:[]})
 const markCount=i=>s.orders.filter(o=>o.i===i).length
 const menuNames={ditch:'Improve drains',homes:'Raise entries',pump:'Stormwater pump',backup:'Pump microgrid',float:'Floating homes',swarm:'Drain drones',vault:'Street vault',basin:'Detention park'}
 const short=t=>menuNames[t]||tools[t].name
 const crewTime=()=>responseAt(s,d,0)?.start
 const score=r=>sum(r.medals.map(([p])=>+p))
 function camera(){
   const {x,z,road}=d[focus],portrait=narrow()
   const dist=portrait?740:phase==='watch'?540:600
   const dx=portrait?0:phase==='result'?Math.min(.23,170/innerWidth)*dist:0
   const dz=portrait?(phase==='watch'?.02:phase==='plan'?.10:.16)*dist:0
   scene.fly([x+dx+(road.x-x)*.18,z+dz+(road.z-z)*.18,dist,13,phase==='watch'?48:55],.64)
 }
 function request(kind){
   const job={yearJob:++ticket,actions:kind==='base'?[]:projects(d,kind==='carry'?old():s),
     settings:event(s).settings,response:kind==='dispatch'?responseAt(s,d,crew):null}
   gridDown=!job.settings.power
   pending={job,kind}
   const message={base:'Reading the storm…',carry:'Checking earlier projects…',dispatch:'Sending the mobile pump…',run:'Testing the plan…'}[kind]
   show('loading',header()+`<div class="gLoading surface" role="status">${ic('waves')} ${message}</div>`)
   if(!send(job))fallback()
 }
 function fallback(){
   const q=pending
   if(q)setTimeout(()=>{if(q===pending)receive({yearJob:q.job.yearJob,simulated:yearRun(grid,q.job)})},20)
 }
 function receive({yearJob,simulated}){
   if(!pending||yearJob!==ticket)return
   const {kind}=pending;pending=null
   if(kind==='base'){
     base=simulated
     if(projects(d,old()).length)return request('carry')
   }
   if(kind==='base'||kind==='carry'){
     carried=simulated
     entering=evaluate(grid,d,old(),base,carried)
     starting=moments(grid,d,base,carried)
     const risk=entering.rows.map(r=>r.b.exposed+r.b.cut)
     focus=s.orders.at(-1)?.i??(s.turn?risk.indexOf(Math.max(...risk)):s.zone)
     plan();return
   }
   finishRun(simulated,kind==='dispatch')
 }
 function load(){
   reset();clearRuns();persist()
   if(s.turn===6){finish();return}
   request('base')
 }
 function progress(){
   return `<div class="yLine" aria-label="Round ${s.turn+1} of six">${chapters.map((c,i)=>`<i title="${year(i)} · ${c[1]}" class="${i<s.turn?'past':i===s.turn?'this':''}"></i>`).join('')}</div>`
 }
 const goalList=(r,plan=false)=>`<div class="yGoals">${r.goals.map(g=>`<div title="${g.detail}" class="${plan?'':g.hit?'hit':'miss'}">${ic(plan?'star':g.hit?'check':'circle')}<span>${g.label}</span>${plan?'':`<b>${g.value>g.need?g.value+' '+g.unit:g.value+'/'+g.need}</b>`}</div>`).join('')}</div>`
 function sites(isPlan=false){
   const tags=off()
   return `<div class="gSites">${d.map((q,i)=>{
     const n=markCount(i),warn=tags.some(a=>a.i===i)
     const data=isPlan?entering.rows[i].b:report.rows[i].b
     return btn('site-'+i,null,`<span>${q.name}${warn?'<i>!</i>':n&&isPlan?`<b>+${n}</b>`:''}</span><small>${data.exposed} wet · ${data.cut}h</small>`,'',`aria-pressed="${focus===i}" title="${data.exposed} buildings exposed and ${data.cut} hours cut on ${q.road.n}"`)
   }).join('')}</div>`
 }
 const pathOverlay=()=>`<svg id="yStreets" aria-hidden="true"><g><path class="yShade"/><path class="yStreet"/></g><g><path class="yShade"/><path class="yStreet"/></g></svg>`
 function instructions(){
   const {title,tip,label,inches,settings:w,period}=event(s)
   const newTools=Object.keys(unlocked).filter(t=>unlocked[t]===s.turn).map(short)
   const fore=`${label}${w.rain>100&&period?' + '+(w.rain-100)+'%':''}`
   return `<section class="gBrief surface yBrief">
   <div class="gMini">${ic('rain')} ${s.turn+1} / 6 · ${fore}</div>${progress()}
   <h2>${title}</h2><p>${tip}</p>
   ${goalList(entering,true)}
   ${s.turn?`<div class="yUnlock">${ic('rocket')} Unlocked · ${newTools.join(' &amp; ')}</div>`:''}
   <details><summary>Storm &amp; city rules</summary>
   <p>${inches} in of rain · ${w.surge} m surge · +${w.slr.toFixed(2)} m sea level · ${w.power?'Grid on':'Blackout'} · Drain condition ${w.upkeep}%</p>
   <p>Each step adds four credits to your savings. Drains, pumps, microgrids, vaults and drones need service after ten years. Other projects last through 2060.</p>
   <p>Each road hour is one street open for one more hourly check. No block can lose road hours or gain exposures for the third star. Teal roofs mark added floors that share existing entrances.</p>
   <p>${paths[s.path].story} ${period?'The return period describes the original 24-hour rain alone. ':''}These storms, residents and pickup requests are fictional. After each of the first five storms you can fund a neighborhood grant. Gardens unlock parks and raised roads unlock shuttle stops.</p></details><div id="nNeighbor"></div></section>`
 }
 function plan(){
   clearRide();scene.neighborhoods(places(s,d));cut=false;choosingCrew=false;scene.split(null);$('divider').hidden=true;scene.area(null);points=starting
   now=points[focus].peak.h;selectedTool=null
   show('plan',header()+pathOverlay()+instructions()+
   `<div id="yPin">${ic('pin')}<span></span></div>
   <article class="gDock surface" id="yearPanel"></article>
   <div class="gFoot surface gExplain yExplain">${ic('eye')}<b id="yClock"></b><span id="yRoad"></span></div>`)
   panel();camera();frame(true)
 }
 function growthInfo(){
   const roof=additions(d,s)
   const current=roof.slice(-3)
   const risk=current.filter(o=>carried.finePeak[grid.homes[o.j]]-carried.deck[grid.homes[o.j]]>=.15).length
   return `<div class="yZone"><label for="yZone">Add 3 floors in</label><select id="yZone">${d.map((a,i)=>`<option value="${i}" ${i===s.zone?'selected':''}>${a.name}</option>`).join('')}</select></div>
   <small class="yRisk">${d[s.zone].name} · ${risk} of 3 new entries at risk ${s.turn?'before spending':'without projects'}</small>`
 }
 function panel(keep=false){
   const dock=$('yearPanel'),prev=keep?dock.scrollTop:0,left=cash(s)
   const area=d[focus],roof=additions(d,s),ops=projects(d,s)
   $('nNeighbor').innerHTML=quote(s,focus,ic)
   scene.projects(ops);scene.growth(roof.map(o=>o.j));$('yPin').lastChild.textContent=area.place
   const items=Object.keys(unlocked).filter(type=>unlocked[type]<=s.turn)
   const status=t=>s.assets.find(a=>a.i===focus&&a.type===t)
   const overdue=t=>status(t)&&due(s,status(t))
   const rank=t=>overdue(t)?0:s.turn===3&&t==='backup'?1:s.turn&&unlocked[t]===s.turn?2:status(t)?4:3
   const menu=items.sort((a,b)=>rank(a)-rank(b)).map(type=>{
     const asset=status(type),locked=asset&&!due(s,asset),chosen=s.orders.some(a=>a.i===focus&&a.type===type)
     const t=tools[type],price=cost(s,focus,type)
     const hint=locked?(type==='garden'?parkVolume(s,focus)+' mm storage':service.includes(type)?'Service in '+year(asset.stamp+2):'Through 2060'):chosen?'Tap to refund':asset?'Service for 10 years':hints[type]
     return btn('buy-'+type,t.icon,`<span>${short(type)}<small>${hint}</small></span><b>${chosen?ic('check'):locked?'Built':asset?'Fix 1':price+' cr'}</b>`,`gBuy ${asset&&!locked&&!chosen?'due':''}`,`aria-pressed="${!!chosen}" title="${t.desc}" ${locked||(!chosen&&price>left)?'disabled':''}`)
   }).join('')
   const timed=off()
   const last=s.orders.at(-1)
   const info=selectedTool?selectedTool:timed.length?`${timed.length} offline · ${d[timed[0].i].name} needs service`:
     s.turn===3&&ops.some(a=>a.type==='pump'&&!ops.some(b=>b.type==='backup'&&a.i===b.i))?'Pumps without local backup are offline.':
     last?`${s.orders.length} orders · Last added ${short(last.type)} in ${d[last.i].name}`:
     s.turn?`Earlier projects spare ${entering.stats[0]-entering.stats[1]} buildings across the three blocks.`:'Pick a project below. It goes in the selected block.'
   dock.innerHTML=`<div class="gCost"><b>${left} of ${s.bank} credits left</b>${btn('undo','undo','Undo','',!last?'disabled':'')}${btn('reset',null,'Reset','',!last?'disabled':'')}</div>
   <div class="yStage">Entering the round · Wet buildings &amp; road hours lost</div>
   ${sites(true)}
   <div class="yArea">${ic('pin')} Build in ${area.name}<small>${area.road.n}</small></div>
   <div class="yAlert ${!selectedTool&&timed.length?'warn':''}" role="status">${info}</div>
   <div class="gOptions">${menu}</div>
   <div class="gSubmit">${growthInfo()}<div class="gRepeat">${previous?btn('quick','replay','Quick test'):''}${btn('run','play','Run storm','primary')}</div></div>`
   dock.scrollTop=prev
 }
 function label(project){
   const svg=$('yStreets')
   if(!svg)return
   const bus=$('nBusPin')
   if(bus&&ride){
     const pos=tripPosition(ride,now),p=pos&&project(pos.x,pos.z,6)
     bus.hidden=!p?.visible
     if(p?.visible)bus.style.transform=`translate3d(${p.x}px,${p.y}px,0) translate(-50%,-105%)`
     const line=$('nRoute')
     if(line&&pos){
       const path=ride.trips[0].path
       line.setAttribute('d',path.map(([x,z])=>project(x,z,2)).map((p,j,arr)=>p.visible?(j&&arr[j-1].visible?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1):'').join(' '))
     }else if(line)line.removeAttribute('d')
   }
   const a=d[focus]
   if(phase==='plan'){
     const p=project(a.x,a.z,15),el=$('yPin')
     el.hidden=!p.visible
     if(p.visible)el.style.transform=`translate3d(${p.x}px,${p.y}px,0) translate(-50%,-154%)`
   }
   const marker=$('yMobilePump')
   if(marker&&crew!=null){
     const hub=d[crew],loc=project(hub.x,hub.z,15)
     const hour=crewTime()
     marker.hidden=!loc.visible||now<hour||now>=hour+6
     if(!marker.hidden)marker.style.transform=`translate3d(${loc.x}px,${loc.y}px,0) translate(-50%,-95%)`
   }
   const path=grid.network.links[a.road.link].p
   const xy=path.map(([x,z])=>project(x,z,3.5))
   const shape=xy.map((p,i)=>p.visible?(i===0||!xy[i-1].visible?'M':'L')+p.x.toFixed(1)+' '+p.y.toFixed(1):'').join(' ')
   if(svg.querySelector('path').getAttribute('d')!==shape)for(const el of svg.querySelectorAll('path'))el.setAttribute('d',shape)
   const x=cut?$('divider').style.left:'0%'
   const [before,after]=svg.children
   before.style.clipPath=`inset(0 calc(100% - ${x}) 0 0)`
   after.style.clipPath=`inset(0 0 0 ${x})`
 }
 function frame(force=false){
   const h=Math.floor(now),r=phase==='plan'?carried:built
   scene.blend(now-h)
   scene.drive(ride?now:-1)
   if(h!==stamp||force){
     const visual=gridDown?{...r.frames[h],blackout:wholeMap}:r.frames[h]
     scene.display(visual,r,0,showRain(),base,cut?base.frames[h]:null);stamp=h
     const m=points[focus].frames[h],road=d[focus].road.n
     const svg=$('yStreets')
     if(svg){
       svg.firstChild.classList.toggle('cut',m.a.cut)
       svg.lastChild.classList.toggle('cut',m.b.cut)
     }
     if($('yRoad')){
       $('yRoad').textContent=road+' · '+(m.b.cut?'Closed':'Open')
       $('yRoad').className='routeKey'+(m.b.cut?' cut':'')
     }
     if($('yClock'))$('yClock').textContent=`Before new work · ${two(h)} h`
     if($('yLive')){
       $('yLive').textContent=`${d[focus].name} · ${m.a.wet} → ${m.b.wet} exposed now`
       for(const b of root.querySelectorAll('[data-live]')){
         const hit=points[+b.dataset.live].frames[h]
         b.querySelector('small').textContent=`${hit.b.wet} wet · ${hit.b.cut?'closed':'open'}`
         b.classList.toggle('closed',hit.b.cut)
       }
     }
     if($('nRider')&&ride){
       $('nRider').textContent=`${ride.name} · ${ride.label} ${h<ride.start?'at '+two(ride.start)+':00':h<ride.end?'· '+ride.served+' aboard':'· '+ride.served+' at map edge'}`
     }
     const call=$('yCrew')
     if(call){
       const start=crewTime()
       call.textContent=`${d[crew].name} · Pump ${h<start?'arrives at '+two(start)+':00':h<start+6?'running until '+two(start+6)+':00':'shift complete'}`
     }
     if($('yAt'))$('yAt').textContent=`${two(h)} h · ${m.a.wet} → ${m.b.wet} wet · ${m.a.cut?'Closed':'Open'} → ${m.b.cut?'Closed':'Open'}`
   }
   if($('yTime')){
     $('yTime').textContent=two(h)+':'+two(Math.floor(now*60)%60)
     $('yRange').value=now;$('yRange').style.setProperty('--fill',now*100/24+'%')
   }
 }
 let fast=false
 function launch(quick){
   clearRide();fast=quick;preFocus=focus;crew=null;plain=null
   if(s.orders.length)request('run')
   else finishRun(carried,false)
 }
 function finishRun(run,dispatched){
   built=run;report=evaluate(grid,d,s,base,built);report.crew=crew
   points=moments(grid,d,base,built)
   if(!dispatched){
     // Keep these frames so redispatching the pump always reuses the same
     // infrastructure and no temporary changes can accumulate.
     plain={run,report,points}
     call=evacuation(grid,d,s,built,hubs(s))
     if(call&&built!==base){
       const original=evacuation(grid,d,s,base)
       call.options.forEach((o,j)=>{o.reopened=o.open&&!original.options[j].open})
     }
     focus=report.next
   }else focus=crew
   if(fast)results()
   else if(!dispatched&&call)busChoice()
   else watch(!dispatched&&crewTime()!=null)
 }
 function busChoice(){
   paused=true;choosingCrew=false;choosingBus=true;awaitPump=false
   cut=false;scene.split(null);$('divider').hidden=true
   now=call.hour;ride=null;scene.setTrips([])
   show('watch',header()+pathOverlay()+busDialog(s,call,btn,ic))
   camera();frame(true);cue([349,523])
 }
 function takeBus(o){
   if(o&&!o.open)return
   choosingBus=false;ride=o
   scene.setTrips(ride?.trips||[])
   if(o)focus=o.i
   awaitPump=s.turn===5&&crew==null
   if(!ride&&awaitPump){awaitPump=false;watch(true);return}
   watch(false,false,!!ride)
 }
 function pumpOrResults(){
   if(awaitPump){awaitPump=false;watch(true)}
   else results()
 }
 function tick(dt){
   if(phase==='story'){book.tick(dt);return}
   if(!['watch','plan','result'].includes(phase))return
   if(phase==='watch'&&!paused){
     const trip=tripPosition(ride,now)
     const pace=trip ? .175 : 2.6
     const next=now+dt*pace
     now=ride&&now<ride.start&&next>=ride.start?ride.start:Math.min(24,next)
     if(trip&&focus===ride.i)scene.followBus(trip.x,trip.z,dt)
     if(awaitPump&&now>=crewTime())pumpOrResults()
     else if(now>=24)results()
     else frame()
   }
   return (phase==='plan'?carried:built).frames[Math.floor(now)]
 }
 function track(result=false){
   const pause=btn('pause',paused?'play':'pause',paused?'Play':'Pause')
   return `<div class="gFoot surface gTrack">${result?btn('replay','replay','Replay'):pause}<b id="yTime"></b>
    <input id="yRange" aria-label="Campaign storm hour" type="range" min="0" max="24" step=".01">
    ${result?btn('split','compare','Split view','',`aria-pressed="${cut}"`):btn('skip','right',awaitPump?'Pump crew':'Results')}</div>`
 }
 function watch(decide=false,replay=false,boarding=false){
   choosingCrew=decide;paused=decide;cut=false;scene.split(null);$('divider').hidden=true
   const t=crewTime()
   now=boarding||replay&&ride?Math.max(0,ride.start-1.8):decide?t:crew!=null?(replay?t-2:t):Math.max(0,(points[focus].first??12)-2)
   const choices=d.map(({name},i)=>{
     const {exposed,cut}=plain.report.rows[i].b
     return btn('send-'+i,'fan',`<b>${name}</b><small>${exposed} wet<br>${cut} h closed</small>`)
   }).join('')
   const dispatch=`<div class="surface yDispatch">
    <div class="gMini">${ic('fan')} ${two(t)}:00 · Storm paused</div>
    <h2>Where should the pump go?</h2><p>One crew, six hours. Pick a block to send the pump. No credits needed.</p>
    <small>Forecast without the crew · Full storm</small>
    <div class="ySend">${choices}</div>
    ${btn('pass','play','Continue without the pump')}${btn('skip','right','Results')}
   </div>`
   const stats=`<div class="gLive surface"><small>${event(s).label} · No projects → Your plan</small><b id="yLive"></b><div id="yRoad"></div>
    ${ride?'<div id="nRider"></div>':''}${crew!=null?'<div id="yCrew"></div>':''}</div>
    <div class="yLiveTabs surface">${d.map((a,i)=>btn('watch-'+i,null,`${a.name}<small></small>`,'',`data-live="${i}" aria-pressed="${focus===i}"`)).join('')}</div>`
   const marker=crew==null?'':`<div id="yMobilePump" hidden aria-hidden="true">${ic('fan')}</div>`
   const vehicle=ride&&!decide?`<svg id="nStreet" aria-hidden="true"><path id="nRoute"/></svg><div id="nBusPin" hidden>${ic('bus')} ${ride.served}</div>`:''
   show('watch',header()+pathOverlay()+marker+vehicle+(decide?dispatch:stats+track()))
   if(decide)cue([440,587])
   scene.projects(projects(d,s))
   if(ride&&(boarding||replay)){
     const [x,z]=ride.trips[0].path[0]
     scene.fly([x,z,narrow()?900:630,0,60],.62)
   }else camera()
   frame(true)
 }
 function again(){
   previous=report;previousState=s
   focus=preFocus;crew=null;plain=built=report=null
   plan()
 }
 function summary(){
   const [e,f,c,h,n,k]=report.stats
   const change=(a,b,label)=>a===b?'':`${Math.abs(a-b)} ${a>b?'fewer':'more'} ${label}`
   const delta=from=>[change(from[1],f,'exposures'),change(from[3],h,'lost road hours'),change(from[5],k,'wet entries')].filter(Boolean).join(' · ')
   let text=''
   if(crew!=null)text=`Mobile pump in ${d[crew].name} · ${delta(plain.report.stats)||'No change on these measures.'}`
   else if(previous)text=`Since last try · ${delta(previous.stats)||'No change on these measures.'}`
   else if(!s.orders.length&&projects(d,s).length)text=`Earlier projects · ${e-f} buildings spared, ${c-h} road hours regained. ${cash(s)} credits left.`
   else if(s.turn&&s.orders.length)text=`New spending · ${delta(entering.stats)||'No change on these measures.'}`
   return text?`<div class="yExtra">${text}</div>`:''
 }
 function results(){
   choosingBus=awaitPump=false
   scene.neighborhoods(places(s,d));scene.growth(additions(d,s).map(o=>o.j))
   report.ride=call?{i:ride?.i??-1,mode:ride?.mode||0,served:ride?.served||0,urgentServed:ride?.urgentServed||0,need:call.need}:undefined
   choosingCrew=false;paused=true;cut=true;focus=report.next
   const count=score(report),[e,f,c,h,n,k]=report.stats
   cue([440,554,659,880].slice(0,count+1))
   const labels=['Buildings exposed','Road hours lost','New floors with wet entries']
   const rows=[[e,f],[c,h],[n,k]].map(([a,b],i)=>`<tr><td>${labels[i]}</td><td>${a}</td><td class="${b<a?'better':b>a?'worse':''}">${b}</td></tr>`).join('')
   const stored=sum(report.rows.map(r=>r.b.stored))
   const gardens=stored?`<div class="nStorage">${ic('sprout')} Gardens held ${stored.toLocaleString('en-US')} m³ this storm</div>`:''
   const hint=`<div class="yHint">${ic('target')}<p>${report.advice}</p></div>`
   const back=previous&&score(previous)>count?btn('back','undo',`Restore ${score(previous)}-star build`,'yBack'):''
   const dispatch=crewTime()!=null?btn('dispatch','fan',crew==null?'Send a pump':'Move the pump','yBack'):''
   const headerLine=count+' of 3 goals met'
   show('result',header(count)+pathOverlay()+`<article class="gDock surface gScore">
   <div class="yOutcome">${stars(count)}<h2>${headerLine}</h2></div>
   <div class="yBody">${goalList(report)}${hint}${summary()}${gardens}
   ${rideResults(s,call,ride,btn)}<div class="yRedo">${back}${dispatch}</div>
   <div id="yCompare"></div>
   <table><thead><tr><th>All blocks · 24 h</th><th>No projects</th><th>Plan</th></tr></thead><tbody>${rows}</tbody></table>
   <details><summary>What do the stars measure?</summary><p>Stars track building and street goals. Check pickup requests separately. Both sides include your growth. The map shows one hour. Full-storm totals count any exposure at a five-minute check, within three 220 m study areas.</p>
   ${report.goals.map(g=>`<p><b>${g.label}</b> · ${g.detail}</p>`).join('')}</details></div>
   <div class="gSubmit"><div class="gRepeat">${btn('retry','undo','Try again')}${btn('next','arrow',s.turn===5?'Finish 2060':'Next round','primary')}</div>
   <small>${originalSave?'Rewound · Advance to replace the old ending':s.turn===5?'Finish and review 30 years of decisions':`Next · Choose one free neighborhood grant`}</small></div></article>
   <div class="gSides surface ySides">No projects <span>↔</span> Your city<small id="yAt"></small></div>`+track(true))
   compare(true);sync()
 }
 function compare(jump=true){
   const r=report.rows[focus]
   $('yCompare').innerHTML=`<div class="yStage">Your plan · Wet buildings &amp; road hours lost</div>`+sites()+`<small>${d[focus].road.n} · ${r.a.cut} → ${r.b.cut} h closed${r.b.stored?' · '+r.b.stored.toLocaleString('en-US')+' m³ held':''}</small>`
   if(jump)now=points[focus].peak.h
   camera();frame(true)
 }
 function sync(){
   $('divider').hidden=!cut
   root.querySelector('.gSides').hidden=!cut
   root.querySelector('[data-year=split]').setAttribute('aria-pressed',String(cut))
   if(cut)moveSplit(innerWidth<=760?50:39);else scene.split(null)
   scene.projects(projects(d,s))
   frame(true)
 }
 function finish(){
   scene.neighborhoods(places(s,d))
   const rides=s.history.filter(r=>r.ride).map(r=>r.ride)
   const funded=s.history.filter(r=>r.grant).length
   const retained=sum(s.history.flatMap(h=>(h.blocks||[]).map(b=>b.stored||0)))
   const count=sum(s.history.map(r=>sum(r.medals))),tot=n=>sum(s.history.map(r=>r.stats[n]))
   const miss=s.history.findIndex(r=>sum(r.medals)<3)
   scene.growth(additions(d,s).map(o=>o.j))
   show('end',`<div class="gShade"><article class="surface gPanel yEnd gScore">
   <div class="gMenuTop"><h1>${location} in 2060</h1>${howToButton('campaign')}${btn('exit','x','Sandbox','gExit')}</div>
   <p>${paths[s.path].name} · ${s.assets.length} projects built · 18 added floors</p>
   <div class="yFinal"><b>${ic('star')} ${count}/18</b><b>${tot(0)-tot(1)}<small>Net exposures avoided</small></b><b>${tot(2)-tot(3)}<small>Road hours regained</small></b></div>
   <div class="nLegacy">${d.map(a=>btn('story-'+a.i,null,face(s,a.i)+`<span>${neighbor(s,a.i).name.split(' ')[0]}<small>${a.name}</small></span>`)).join('')}</div>
   <p>${funded} grants · ${sum(rides.map(r=>r.served))} pickups including ${sum(rides.map(r=>r.urgentServed))} urgent${rides.length?' · '+sum(rides.map(r=>r.need-r.served))+' unmet ride requests':''} · ${sum(s.history.map(h=>h.bonus||0))} market credits${retained?' · '+retained.toLocaleString('en-US')+' m³ held by gardens across six storms':''}</p>
   ${btn('story-0','book','Explore 2060','nExplore')}
   <table><thead><tr><th>Round</th><th>Growth</th><th>Wet</th><th>Cut h</th><th>Goals</th></tr></thead><tbody>
   ${s.history.map((r,i)=>`<tr><td>${year(i)} · ${chapters[i][1]}</td><td>${d[s.growth[i]].name}</td><td>${r.stats[0]}→${r.stats[1]}</td><td>${r.stats[2]}→${r.stats[3]}</td><td>${sum(r.medals)}/3</td></tr>`).join('')}</tbody></table>
   <small>No projects → Plan · Repeated exposures count across storms. Road closures use hourly checks. These are fictional outcomes.</small>
   <p>${miss===-1?'You met every building and street goal. Which neighbors still needed a ride?':`Which block would you revisit in ${year(miss)}? What would you change?`} Rewind to revisit the decisions you made that year.</p>
   <div class="yRevisit"><select id="yRewind" aria-label="Rewind to year">${chapters.map(([title],i)=>`<option value="${i}" ${i===(miss<0?5:miss)?'selected':''}>${year(i)} · ${title}</option>`).join('')}</select>${btn('rewind','replay','Rewind','primary')}</div>
   <div class="gRepeat">${btn('home','campaign','Campaigns')}${btn('save','save','Save record')}</div></article></div>`)
   cue([330,440,554,660,880])
 }
 function resume(){
   if(previewing){home();return}
   if(phase==='grant'){scene.setTrips(ride?.trips||[]);results()}
   else if(s.turn===6)finish()
   else plan()
 }
 function commit(grant){
   if(originalSave&&!confirm('Replace the saved campaign from '+year(s.turn)+' onward? Select Cancel to keep experimenting, or return to Campaign to keep the original.'))return
   originalSave=null;s=advance(s,{...report,grant})
   if(grant)cue([392,494,587,784])
   load()
 }
 function choose(cmd){
   const [a,k]=cmd.split('-')
   if(a==='story'&&['plan','end'].includes(phase)){book.start(s,null,k===undefined?focus:+k);return}
   if(phase==='story'||phase==='grant'){
     if(a==='return'){resume();return}
     if(a==='accept'&&phase==='grant'&&book.grant()){commit(book.grant());return}
     if(a==='decline'&&phase==='grant'){commit(null);return}
     book.choose(cmd);return
   }
   if(a==='exit'){exit();return}
   if(a==='home'){home();return}
   if(a==='focus'){camera();return}
   if(a==='audio'){audio(true).then(()=>{const b=root.querySelector('[data-year=audio]');if(b){b.innerHTML=ic(audio()?'loud':'silent');b.setAttribute('aria-pressed',audio())}});return}
   if(a==='save'){saveJSON(saveYears(s),'Tideway-'+site+'-'+year(s.turn)+'.json');return}
   if(phase==='menu'){
     if(a==='tutorial'){exit();startHere();return}
     if(a==='historical'){exit();historical();return}
     if(a==='preview'){preview();return}
     if(a==='path'){path=+k;root.querySelectorAll('.yPaths button').forEach((b,i)=>b.setAttribute('aria-pressed',path===i))}
     if(a==='load')$('yearFile').click()
     if(a==='switch'){exit();changeMap('campaign')}
     if(a==='start'&&(!s||confirm('Replace your saved '+location+' campaign? You can save a copy first.'))){s=begin(site,path);load()}
     if(a==='resume'&&s)load()
   }else if(phase==='plan'){
     if(a==='run'||a==='quick'){launch(a==='quick');return}
     if(a==='site'){
       focus=+k;now=points[focus].peak.h;selectedTool=null;panel();camera();frame(true);return
     }
     if(a==='buy'){
       const prev=s;s=toggle(s,focus,k)
       if(prev===s)return
       const bought=s.orders.length>prev.orders.length
       cue(bought?[554,659]:[392]);persist()
       selectedTool=bought?`${short(k)} · ${hints[k]}`:`Refunded ${short(k)} at ${d[focus].name}`
       panel(true)
     }
     if(a==='undo'||a==='reset'){
       s={...s,orders:a==='reset'?[]:s.orders.slice(0,-1)};selectedTool=null;persist();panel()
     }
   }else if(phase==='watch'){
     if(choosingBus){
       if(a==='ride')takeBus(call.options[+k])
       if(a==='nobus')takeBus(null)
       if(a==='skip')results()
       return
     }
     if(a==='send'&&choosingCrew){
       crew=+k;choosingCrew=false;fast=false
       request('dispatch');return
     }
     if(a==='pass'&&choosingCrew){watch();return}
     if(a==='watch'){
       focus=+k
       root.querySelectorAll('[data-live]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.live===focus))
       camera();frame(true);return
     }
     if(a==='skip')pumpOrResults()
     if(a==='pause'){paused=!paused;root.querySelector('[data-year=pause]').innerHTML=ic(paused?'play':'pause')+(paused?'Play':'Pause')}
   }else if(phase==='result'){
     if(a==='site'){focus=+k;compare()}
     if(a==='split'){cut=!cut;sync()}
     if(a==='rebus'&&call)busChoice()
     if(a==='replay'){if(ride)focus=ride.i;else if(crew!=null)focus=crew;watch(false,true)}
     if(a==='dispatch'){
       built=plain.run;points=plain.points;report=plain.report;crew=null;watch(true)
     }
     if(a==='retry')again()
     if(a==='back'&&previousState){
       const saved=previousState;previous=report;previousState=s;s=saved;persist();crew=null;plain=built=report=null
       plan()
     }
     if(a==='next'){
       if(s.turn===5)commit(null)
       else book.start(s,report,s.orders.at(-1)?.i??focus)
     }
   }else if(phase==='end'&&a==='rewind'){
     const past=rewind(s,+$('yRewind').value)
     if(past){originalSave=s;s=past;load()}
   }
 }
 root.onclick=e=>{const b=e.target.closest('[data-year]');if(b)choose(b.dataset.year)}
 root.onchange=async e=>{
   if(e.target.id==='yZone'){
     s={...s,zone:+e.target.value};persist()
     selectedTool=`New floors in ${d[s.zone].name}. Building tools still target ${d[focus].name}.`
     panel(true)
   }
   if(e.target.id==='yearFile'){
     const file=e.target.files[0];if(!file)return
     e.target.value=''
     try{
       if(file.size>80000)throw Error()
       const value=restore(JSON.parse(await file.text()),site)
       if(phase!=='menu')return
       if(!value)throw Error()
       if(s&&!confirm('Load this campaign over the current '+location+' save?'))return
       s=value;load()
     }catch{if($('yStatus'))$('yStatus').textContent='Choose a valid campaign JSON for '+location+'. Your current save is unchanged.'}
   }
 }
 root.oninput=e=>{
   if(e.target.id!=='yRange')return
   now=+e.target.value;if(phase==='watch'&&!paused)choose('pause');frame(true)
 }
 return {home,preview,receive,fallback,tick,label,active:()=>!!phase,split:()=>cut,escape:()=>['story','grant'].includes(phase)?resume():phase==='menu'?exit():home()}
}

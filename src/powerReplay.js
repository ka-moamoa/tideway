import {incidents,dispatch} from './incidents.js'
import {localClock} from './storms.js'
import {localHour} from './daylight.js'

// A short, save-free exploration of the Helene dispatch decision. Reuse the
// campaign's real route checks and outage rules. The microgrid has no pump
// here, so its water and road frames are identical to the standby run.
const $=id=>document.getElementById(id)
export function powerReplay({root,scene,grid,d,storm,plain,repaired,original,restored,ic,btn,showRain}){
 const {i,start}=plain.outage,site=d[i],stop=site.road
 const backup=incidents(grid,d,storm,[{type:'backup',i}])
 const plans=[
   ['standby','Standby',plain,original],
   ['backup','Microgrid',backup,original],
   ['crew','Repair crew',repaired,restored]
 ].map(([id,name,schedule,run])=>{
   const call=dispatch(grid,d,storm,run,schedule)
   return {id,name,run,schedule,coach:call.options.find(o=>o.i===i&&o.mode===1)}
 })
 const from=start-1,late=plain.times[1],to=late+1
 const time=h=>localClock(storm,Math.floor(h*60)/60)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let choice=plans[2],now=from,night=true,close=false,paused=reduced.matches,frame=-1
 const pick=(id,icon,name)=>btn(id,icon,name,'','aria-pressed="false"')
 const stamp=(h,label)=>btn('stamp-'+h,'',time(h)+' · '+label)
 root.innerHTML=`<div class="hcTop pwTop">
    ${btn('home','left','<span>Historical campaign</span>','surface','aria-label="Historical campaign menu"')}
    <div class="surface">${btn('help','book','','','aria-label="Field guide"')}${btn('exit','x','','','aria-label="Back to sandbox"')}</div>
   </div>
   <section id="pwStory" class="surface">
     <div class="hcKicker">Helene · Sep 26, 2024 · Simulation</div>
     <h2>Power at ${site.place}</h2>
     <div class="pwTabs" role="group" aria-label="Compare responses">${plans.map(p=>pick('policy-'+p.id,'',p.name)).join('')}</div>
     <div id="pwSummary" role="status">
       <strong id="pwStatus"></strong>
       <p id="pwDetail"></p>
     </div>
     <div class="pwTools">${pick('night','moon','Night view')}${pick('pickup','target','Pickup stop')}</div>
   </section>
   <section class="surface" id="pwClock">
     <div class="pwCaption"><b id="pwTime"></b><span id="pwLighting"></span></div>
     <div class="pwRange">${btn('roll','pause','','primary','id="pwPlay" aria-label="Pause replay"')}
       <div><input id="pwScrub" type="range" aria-label="Helene replay time" min="${from}" max="${to}" step=".01" value="${from}">
       </div>
     </div>
     <div class="pwMarks">${stamp(from,'Before')}${stamp(start,'Outage')}${stamp(late,'Coach')}</div>
     <small>Recorded weather · Fictional outage, crew and pickup</small>
   </section>`
 root.focus({preventScroll:true})
 const button=id=>root.querySelector('[data-past="'+id+'"]')
 function camera(){
   const narrow=innerWidth<=735&&innerHeight>530
   const portrait=narrow&&innerWidth<innerHeight
   // Pin Point's pickup road and the museum are 183 m apart. Frame both.
   const p=close?stop:grid.pin?{x:-21,z:277}:site
   const distance=close?144:portrait?Math.max(716,innerHeight*1.04):grid.pin?565:705
   const a=grid.pin?(close?171:10):17
   const shift=narrow?0:Math.min(.29,148/innerHeight)*distance
   // Keep the pickup below the top panel on short portrait screens.
   const down=portrait?-(close ? .125 : Math.max(.103,108/innerHeight))*distance:0
   const rad=a*Math.PI/180
   scene.fly([p.x-shift*Math.cos(rad)+down*Math.sin(rad),p.z+shift*Math.sin(rad)+down*Math.cos(rad),distance,a,close?55:57],reduced.matches ? .001 : .67)
 }
 function controls(){
   for(const p of plans)button('policy-'+p.id).setAttribute('aria-pressed',String(choice===p))
   button('night').setAttribute('aria-pressed',String(night))
   button('pickup').setAttribute('aria-pressed',String(close))
   const name=paused?(now>=to?'Replay':'Play replay'):'Pause replay'
   const play=$('pwPlay')
   play.innerHTML=ic(paused?now>=to?'replay':'play':'pause')
   play.setAttribute('aria-label',name);play.title=name
   $('pwLighting').textContent=night?'Night lighting preview':'Local daylight'
 }
 function paint(force=false){
   const h=Math.floor(now),{run,schedule,coach}=choice,f=run.frames[h]
   const backed=schedule.backup.includes(i)
   scene.blend(now-h)
   if(h!==frame||force){
     frame=h
     scene.display(f,run,0,showRain(),original,null,Number(storm.year),night?21:localHour(storm.initUtc,h),night)
     scene.incidents({trees:f.trees||[],outages:f.outage?[{...stop,i,backup:backed}]:[],focus:i})
     const on=now<start
     const status=on?'Grid on':f.outage?backed?'Grid out · Stop on backup':'Grid out · Stop dark':'Grid restored'
     const seats=coach.open?coach.capacity+' coach seats':coach.reason
     $('pwStatus').innerHTML=ic(f.outage?backed?'battery':'unplug':'check')+status
     $('pwStatus').dataset.state=on?'on':f.outage?backed?'backup':'off':'restored'
     const note=on?'The grid fails at '+time(start)+'.':f.outage?
       backed?'The microgrid keeps the pickup lit. Nearby homes stay dark.':
       choice.id==='crew'?'The crew restores the grid at '+time(late)+'.':'Eight seats are lost without power at the stop.':
       'The crew restored service across the block.'
     $('pwDetail').textContent=note+' '+seats+' at '+time(late)+'.'
   }
   $('pwScrub').value=now
   $('pwScrub').setAttribute('aria-valuetext',time(now)+' Savannah time')
   $('pwTime').textContent=time(now)+' EDT'
   for(const h of [from,start,late])button('stamp-'+h).setAttribute('aria-pressed',String(h===(now<start?from:now<late?start:late)))
   return f
 }
 function choose(a,k){
   if(a==='policy'){
     choice=plans.find(p=>p.id===k)
     scene.neighborhoods(choice.id==='backup'?[{i,x:site.x,z:site.z,kind:'hub',age:0,visit:true}]:[])
     // Keep the same time and camera so alternatives compare directly.
     paused=true
   }else if(a==='night')night=!night
   else if(a==='pickup'){close=!close;camera()}
   else if(a==='roll'){
     if(now>=to)now=from
     paused=!paused
   }else if(a==='stamp'){paused=true;now=+k}
   else return
   controls();paint(true)
 }
 function tick(dt){
   if(!paused){
     now=Math.min(to,now+dt*.37)
     if(now===to){paused=true;controls()}
     return paint()
   }
   return choice.run.frames[frame]
 }
 scene.setTrips([]);scene.drive(-1);scene.blend(0)
 controls();camera();paint()
 return {tick,choose}
}

import {archive,eastern,localClock,stationCsv,timestamp} from './storms.js'

const inch=n=>(n/25.4).toFixed(2)+' in', feet=n=>(n/.3048).toFixed(2)+' ft'
const links=items=>items.map(([label,url])=>`<a href="${url.replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`).join('  ·  ')
const clock=(r,h)=>localClock(r,h)
const allLevels=archive.flatMap(r=>[...r.observedM,...r.predictedM])
const maxRain=Math.max(...archive.flatMap(r=>r.rainMm))
function plot(r,uniform){
 const {rainMm:mm,observedM:obs,predictedM:tide}=r
 const range=uniform?allLevels:[...obs,...tide]
 const left=38,low=Math.floor(Math.min(...range)/.3048),high=Math.ceil(Math.max(...range)/.3048)
 const y=n=>137-(n/.3048-low)*69/(high-low)
 const path=data=>data.map((n,i)=>(i?'L':'M')+(left+i*22/10).toFixed(1)+' '+y(n).toFixed(1)).join(' ')
 const wet=r.wetHour-1,top=uniform?maxRain:mm[wet]
 const bars=mm.map((v,i)=>{
   const h=v*43/top
   return `<rect x="${left+i*22+2}" y="${52-h}" height="${h}" width="18" rx="2" fill="${wet===i?'#bce4ff':'#69baf2'}"><title>${clock(r,i)}–${clock(r,i+1)} · ${inch(v)}</title></rect>`
 }).join('')
 return `<div class="archivePlot">
   <div class="archiveKey"><span>Hourly rain · in</span><span>Observed · ft NAVD88</span><span>Predicted tide</span><label title="Use the same chart axes for all 12 storms"><input type="checkbox" id="sharedScale" ${uniform?'checked':''}>Same scale</label></div>
   <svg viewBox="0 0 576 164" role="img" aria-label="Airport rain peaks at ${inch(mm[wet])} in the hour ending ${clock(r,r.wetHour)}. Fort Pulaski reaches ${feet(r.crest)} at ${clock(r,r.crestHour)}.">
    <defs><linearGradient id="tideFill" x2="0" y2="1"><stop stop-color="#51efd1" stop-opacity=".24"/><stop offset="1" stop-color="#51efd1" stop-opacity=".01"/></linearGradient></defs>
    ${[0,6,12,18,24].map(h=>`<path stroke="#ffffff17" d="M${left+h*22} 5V142"/><text text-anchor="${h===24?'end':h?'middle':'start'}" x="${left+h*22}" y="159">${clock(r,h)}</text>`).join('')}
    <path stroke="#ffffff28" d="M38 52H566 M38 ${y(0)}H566"/>
    <text x="0" y="16">${(top/25.4).toFixed(2)}</text><text x="0" y="54">0</text>
    <text x="0" y="77">${high}</text><text x="0" y="139">${low}</text>
    ${bars}
    <path d="${path(obs)} L566 140 H38Z" fill="url(#tideFill)"/>
    <path d="${path(tide)}" fill="none" stroke="#bacad2" stroke-width="1.7" stroke-dasharray="5 4"/>
    <path d="${path(obs)}" fill="none" stroke="#69e1c9" stroke-width="2.5"/>
    <circle cx="${left+r.crestHour*22}" cy="${y(r.crest)}" r="4.2" fill="#6be2cf" stroke="#132930" stroke-width="1.5"/>
   </svg>
 </div>`
}
function timing(r){
 const c=r.creek
 if(!c)return ''
 if(!c.peakUtc)return `<p><b>Shipyard Creek</b> · ${c.note||'No passing local readings for this window.'} ${links([['Station',c.url]])}</p>`
 const when=(Date.parse(c.peakUtc)-Date.parse(r.initUtc))/3600000
 return `<p><b>Diamond Causeway at Shipyard Creek</b> · ${c.passed} of ${c.total} readings passed quality checks. ${c.maxGapMinutes>120?'Timing omitted because of a long gap.':'Highest passing sample at '+timestamp(r,when)+'.'} Longest gap ${c.maxGapMinutes} min. Gaps can hide the true peak. ${links([['Georgia Tech via SECOORA',c.url]])} uses a separate elevation reference. Timing only.</p>`
}
function evidence(r,pin){
 const count=(arr,caption)=>arr.length?` ${arr.length} ${caption}${arr.length===1?'':'s'}.`:''
 return `<details class="archiveEvidence"><summary>Station records &amp; data quality${pin?' · Shipyard Creek':''}</summary>
   ${pin?timing(r):''}
   <p><b>Airport rain</b> · ${links([[r.rainSource+' · KSAV',r.rainUrl]])}. Reports usually end at :53 and are assigned to the nearest hour. Trace amounts count as zero.${count(r.traceIndices,'trace report')}</p>
   <p><b>Fort Pulaski</b> · ${links([['NOAA observed',r.observedUrl],['Tide prediction',r.predictedUrl]])}. Six-minute samples, referenced to NAVD88. NOAA flags retained.${count(r.inferredIndices,'inferred value')}${count(r.rateFlagIndices,'rate-of-change flag')} The gap between the lines includes weather and other effects.</p>
   <p>Both maps use the same regional stations. Reports can cover places or days outside the replay. The map shows hourly scenarios on current terrain. Peak shortcuts go to the nearest hourly frame.</p>
   <a id="stationData" download="Tideway-${r.id}-${r.year}.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent(stationCsv([r]))}">Download station data · CSV ↓</a>
 </details>`
}

export function stormLibrary(dialog,{ic,pin,switchSite,start}){
 let selected,sort='recent',uniform=false
 // Use replaceState to make the current card shareable without growing history.
 const page=location.href.split('#')[0]+'#'+(pin?'pin-point':'savannah')
 function address(hash){
   try{history.replaceState(null,'',page+hash)}catch{} // file: and embedded viewers may disallow it
 }
 dialog.onclose=()=>address('')
 const $=id=>dialog.querySelector('#'+id)
 const place=pin?'Pin Point':'Savannah'
 function list(){
   const rows=archive.slice()
   if(sort!=='recent')rows.sort((a,b)=>b[sort]-a[sort])
   $('stormList').innerHTML=rows.map(r=>`<button data-storm="${r.id}" aria-pressed="${r===selected}"><span>${r.year}</span><strong>${r.name}</strong><small>${sort==='crest'?feet(r.crest):inch(r.total)}</small></button>`).join('')
   $('stormPick').innerHTML=rows.map(r=>`<option value="${r.id}" ${r===selected?'selected':''}>${r.name} · ${r.year}</option>`).join('')
 }
 function show(r){
   selected=r
   address('/storms/'+r.id)
   for(const b of dialog.querySelectorAll('[data-storm]'))b.setAttribute('aria-pressed',b.dataset.storm===r.id)
   $('stormPick').value=r.id
   $('stormStory').innerHTML=`<div class="archiveDate">${timestamp(r,0)} – ${timestamp(r,24)} ${eastern(r)} · ${r.year}</div>
   <h3>${r.title}</h3>
   <div class="archiveStats"><div>${ic('rain')}<span>Airport rain <b>${inch(r.total)}</b></span></div><div>${ic('tide')}<span>Fort Pulaski high <b>${feet(r.crest)}</b></span></div></div>
   ${plot(r,uniform)}
   <div class="archiveReport"><b>From the region</b><p>${r.report}</p><small>${links(r.sources)}</small></div>
   <p class="archiveTask"><b>Try in ${place}</b> ${pin?r.pin:r.task}</p>
   ${evidence(r,pin)}`
   $('stormStory').scrollTop=0
   const details=dialog.querySelector('.archiveEvidence')
   details.ontoggle=()=>{if(details.open)details.scrollIntoView({block:'nearest'})}
   $('stormHigh').title='Fort Pulaski crest at '+timestamp(r,r.crestHour)+'. Jump to the nearest hour.'
   $('stormWet').title='Jump to the end of the wettest hour, '+timestamp(r,r.wetHour)
   $('stormWet').innerHTML=`Heaviest rain<small>${clock(r,r.wetHour)} · hour ${r.wetHour}</small>`
   $('stormHigh').innerHTML=`High water<small>${clock(r,r.crestHour)} · hour ${Math.round(r.crestHour)}</small>`
 }
 dialog.onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn)return
    if(btn.dataset.storm)show(archive.find(r=>r.id===btn.dataset.storm))
    if(btn.id==='closeArchive'||btn.dataset.act==='chronicle')dialog.close()
    if(btn.dataset.map)switchSite('storms/'+selected.id)
    if(btn.dataset.jump){
      dialog.close()
      start(selected,btn.dataset.jump)
    }
 }
 dialog.onchange=e=>{
   if(e.target.id==='sharedScale'){
      uniform=e.target.checked
      dialog.querySelector('.archivePlot').outerHTML=plot(selected,uniform)
      $('sharedScale').focus({preventScroll:true})
   }
   if(e.target.id==='stormSort'){sort=e.target.value;list();reveal()}
   if(e.target.id==='stormPick')show(archive.find(r=>r.id===e.target.value))
 }
 function reveal(){
   const b=dialog.querySelector('[data-storm][aria-pressed=true]')
   if(b?.offsetWidth)b.scrollIntoView({block:'nearest'})
 }
 return id=>{
   selected=archive.find(r=>r.id===id)||archive.find(r=>r.id===(pin?'matthew':'debby'))
   dialog.innerHTML=`<div class="archiveHead"><h2 id="libraryTitle">${ic('book')} Storm library</h2>
     <div class="archiveMaps">${['Savannah','Pin Point'].map(name=>`<button aria-pressed="${name===place}" ${name===place?'disabled':'data-map="other"'}>${name}</button>`).join('')}</div>
     <button id="closeArchive" aria-label="Close storm library">${ic('x')}</button></div>
   <div class="archiveBody">
     <div class="archiveShelf">
       <select id="stormPick" aria-label="Choose a historical storm"></select>
       <label>${archive.length} storms <select id="stormSort" aria-label="Sort historical storms">
          <option value="recent">Newest</option><option value="total">Most rain</option><option value="crest">Highest water</option>
       </select></label>
       <div id="stormList"></div>
       <button class="hcPortal" aria-label="Historical campaign" data-act="chronicle">${ic('campaign')}<span>Historical campaign</span>${ic('right')}</button>
     </div>
     <div class="archiveRight">
       <div id="stormStory" tabindex="0" aria-live="polite"></div>
       <div class="archiveActions">
        <small>Regional data · Simulated impacts · Plan retained</small>
        <div><button data-jump="play" class="primary">${ic('play')} Play 24 h</button>
        <button data-jump="rain" id="stormWet"></button><button data-jump="crest" id="stormHigh"></button></div>
       </div>
     </div>
   </div>`
   $('stormSort').value=sort
   list();show(selected)
   dialog.showModal()
   $('closeArchive').focus({preventScroll:true})
   reveal()
 }
}

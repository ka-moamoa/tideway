import {CirclePlay,createElement} from 'lucide'

const films={
 teaser:{title:'Between storms',file:'Teaser',poster:'storm',question:'Which route would your neighbors want to keep open?'},
 sandbox:{title:'Sandbox',file:'Sandbox',question:'If the pump loses power, which streets can still drain?'},
 forecast:{title:'Forecast Challenge',file:'Forecast-Challenge',poster:'forecast-mode',question:'The coach has more seats. Who can’t wait for it?'},
 missions:{title:'Missions',file:'Missions',question:'What if someone can’t get to the stop an hour earlier?'},
 campaign:{title:'30-year campaign',file:'30-Year-Campaign',question:'Who can still reach the market when the road floods?'},
 walkthrough:{title:'Historical campaign',file:'Gameplay',poster:'tour',question:'If you move the repair crew, who waits longer for help?'}
}
export function howToButton(key,cls=''){
 const title='How to Play · '+films[key].title
 const icon=createElement(CirclePlay,{'aria-hidden':'true'}).outerHTML
 return `<button type="button" data-howto="${key}" class="${cls}" aria-haspopup="dialog" aria-controls="howToPlay" aria-label="${title}" title="${title}">${icon}<span>How to Play</span></button>`
}

// Reuse the caption copy for silent reading, even in the single-file game.
// Group consecutive cues into short paragraphs at sentence boundaries.
function transcript(text){
 const lines=text.trim().split(/\r?\n\r?\n/).slice(1).map(block=>block.split(/\r?\n/).slice(1).join(' '))
 const paragraphs=[]
 let part=''
 for(const line of lines){
   part+=(part?' ':'')+line
   if(part.length>=95&&/[.?!]$/.test(part)){paragraphs.push(part);part=''}
 }
 if(part)paragraphs.push(part)
 return paragraphs.join('\n\n')
}

export function setupTutorials(captions,hold){
 const el=id=>document.getElementById('howTo'+id)
 const dialog=el('Play'),screen=el('Screen'),chapters=el('Chapters'),error=el('Error')
 const script=el('Script'),read=el('Read'),retry=el('Retry'),prompt=el('Prompt')
 const swap=el('Switch')
 const local=location.protocol==='file:'
 const media=local?'https://ka-moamoa.github.io/tideway/media/':'../media/'
 let opener,key,video,trackUrl,tourTime
 function reading(on){
   read.setAttribute('aria-expanded',String(on))
   script.hidden=!on
   if(on){
     video?.pause()
     script.scrollTop=0
   }
 }
 function unload(){
   if(!video)return
   video.onerror=video.ontimeupdate=video.onended=video.onplay=null
   video.pause()
   video.replaceChildren()
   video.removeAttribute('src')
   video.removeAttribute('poster')
   video.load()
   video.remove()
   video=null
   if(trackUrl){URL.revokeObjectURL(trackUrl);trackUrl=null}
 }
 function chapter(){
   const index=Math.min(2,Math.floor(video.currentTime/40))
   for(const [i,button] of Array.from(chapters.children).entries()){
     if(i===index)button.setAttribute('aria-current','true')
     else button.removeAttribute('aria-current')
   }
 }
 function play(){
   // If automatic playback is blocked, the native controls remain available.
   video.play().catch(()=>{})
 }
 function load(fromDisk){
   unload()
   const film=films[key],history=key==='walkthrough',version='?v=neighbors1'
   error.hidden=true
   chapters.hidden=!history
   video=document.createElement('video')
   video.setAttribute('aria-label',film.title+' gameplay tutorial')
   prompt.hidden=true
   video.onplay=()=>{prompt.hidden=true}
   video.onended=()=>{
     prompt.textContent=film.question
     prompt.hidden=false
   }
   video.controls=true
   video.playsInline=true
   video.disablePictureInPicture=true
   const track=document.createElement('track')
   track.kind='captions'
   track.srclang='en'
   track.label='English'
   if(local){
     // A local HTML file cannot reliably load another file as a WebVTT track.
     trackUrl=URL.createObjectURL(new Blob([captions[key]],{type:'text/vtt'}))
     track.src=trackUrl
   }else track.src=media+key+'.vtt'+version
   video.append(track)
   screen.replaceChildren(video)
   if(history){chapter();video.ontimeupdate=chapter}
   video.onerror=()=>{
     unload()
     error.hidden=false
     chapters.hidden=true
     reading(true)
     error.querySelector('p').textContent=fromDisk?
       'Keep Tideway-'+film.file+'.mp4 beside the game for offline playback, or stream it when connected.':
       'The video couldn’t load. You can read the transcript below or try again.'
     retry.lastChild.textContent=fromDisk?'Stream video':'Try again'
     retry.onclick=()=>{reading(false);load(false);el('Close').focus()}
   }
   if(fromDisk)video.src='Tideway-'+film.file+'.mp4'
   else{
     video.poster=media+(film.poster||key)+'.jpg'+version
     video.src=media+key+'.mp4'+version
   }
   if(history&&tourTime>0)video.currentTime=tourTime
   play()
 }
 function choose(name){
   key=name
   el('Title').textContent=films[key].title
   script.textContent=transcript(captions[key])
   reading(false)
   swap.hidden=key!=='walkthrough'&&key!=='teaser'
   swap.textContent=key==='teaser'?'Back to tour':'Teaser · 0:30'
   dialog.scrollTop=0
   load(local)
 }
 swap.onclick=()=>{
   if(key==='walkthrough')tourTime=video&&!video.ended?video.currentTime:0
   choose(key==='teaser'?'walkthrough':'teaser')
 }
 document.addEventListener('click',e=>{
   const button=e.target.closest('button[data-howto]')
   if(!button||dialog.open)return
   opener=button
   tourTime=0
   hold(true)
   choose(button.dataset.howto)
   dialog.showModal()
 })
 read.onclick=()=>reading(script.hidden)
 chapters.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||!video)return
   reading(false)
   video.currentTime=Number(b.dataset.seconds)
   chapter()
   play()
 }
 el('Close').onclick=()=>dialog.close()
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video?.pause()})
 dialog.onclose=()=>{
   if(dialog.open)return
   unload()
   hold(false)
   // A pending model run can replace the toolbar while the tutorial is open.
   const button=opener.isConnected?opener:document.querySelector(`button[data-howto="${opener.dataset.howto}"]`)
   button?.focus({preventScroll:true})
 }
}

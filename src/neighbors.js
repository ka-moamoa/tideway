import {gifts,has,recovery,parkVolume} from './blocks.js'

// Composite characters and invented events. No biographies or quotations
// are drawn from local residents, partners or organizations.
const roster={
 savannah:[
  {name:'Zora Bell',role:'School gardener',age:32,
   intro:'I bring the seed packets. The kids bring jars and a hundred questions. Could we plant a rain garden?',
   life:['My class drew a map of every puddle on the walk to school.','Those first graders are teenagers now. They’re helping me label the seedlings.','One of my old students is teaching science down the hall.','We saved seeds from our first crop. Their great-grandchildren are in the soil.','I handed my classroom keys to a former student. She kept the seed exchange going.','I still turn up on planting day. Now the children I taught bring their children.'],
   canopy:'We planted our first seedlings where the rain collects. The class wants a park next.',
   park:'My students planted the park. We meet under the trees to measure the rain.',market:'We gave the kids a stall. They came home with no beans and a bag full of seeds.',hub:'We painted the shelter with sunflowers. Even the youngest kids can point it out.',repair:'The steps got higher. We made room for the garden carts on the new ramp.'},
  {name:'Leon Hayes',role:'Bicycle mechanic',age:46,
   intro:'On Saturdays I teach kids to fix a flat. If we raise the street, could we get a shuttle stop too?',
   life:['The Saturday ride is up to twelve bikes. I still carry all the spare tubes.','My apprentice can build a wheel faster than I can.','We started lending bikes to the night shift.','The shop turns thirty this spring. We’re planning a ride at sunrise.','I work two mornings a week now. My apprentice runs the shop.','We ride a little slower these days. My granddaughter leads the pack.'],
   canopy:'We put a rain garden beside our repair bench. Now there’s a place for the water to go.',
   park:'On Saturdays the kids ride a lap around the park after fixing their first flat.',market:'We pop up a bicycle stand by the produce tables. It keeps my apprentices busy.',hub:'I put a tire pump at the new stop. People can ride here and leave their bike.',repair:'We got our tools off the floor while the crews raised the entrances.'},
  {name:'Tess Nguyen',role:'Ferry deckhand',age:26,
   intro:'I sketch birds before my shift. I’d love a place to trade prints. Could raised entries help us open a market?',
   life:['I’ve filled a notebook with herons. The same one waits for the first boat.','I took the helm for the first time this summer.','We turned the back of an old ferry timetable into a bird guide.','The new deckhands keep a pair of binoculars in the wheelhouse.','I brought my old sketches to a school visit. The kids knew every bird.','Thirty years of sketches, and I finally got that heron’s neck right.'],
   canopy:'The rain garden got its first visitors this morning. Two tiny wrens.',park:'We set up a bird blind near the park. The herons are back.',market:'I took a box of bird prints to the first market. The pelicans sold out.',hub:'There’s a place to sit under the panels between the boat and the bus.',repair:'The print shop raised its door. We can keep the paper stock downstairs again.'}
 ],
 pin:[
  {name:'Ruth Cole',role:'Quilt maker',age:54,
   intro:'Every Wednesday we push two tables together and sew. I’d like a garden where we can work in the shade.',
   life:['We finished a quilt with a square for every house on our walk.','I’m teaching a neighbor to thread my old machine.','We’re turning the patterns in my notebooks into a little book.','The sewing circle has a waiting list. Can you believe it?','I passed my machine on to the youngest member.','Look at the stitching on that quilt. My student did it all by hand.'],
   canopy:'We planted flowers the colors of our favorite fabrics.',park:'We hang the quilts between the trees at the park every spring.',market:'We have a stall now. The scraps pay for thread for the younger ones.',hub:'The new stop has a bench wide enough for me and a bag of quilts.',repair:'While they raised our doorways we met on a neighbor’s porch.'},
  {name:'Sam Brooks',role:'Electrician',age:29,
   intro:'I fix radios after work. A solar stop would keep our pickup point going in a blackout. Can we start with the road?',
   life:['Someone left a box of radios on my porch. I’m down to the last two.','We’re running a repair night for anyone who wants to learn.','I keep a battery radio in the workshop. Tonight we needed it.','My daughter got her first radio working today.','My daughter runs repair nights now. I make the coffee.','We opened that first radio again. This time I let my grandson tune it.'],
   canopy:'Rainwater used to run right by my workbench. Now the garden catches some of it.',park:'We take the radio club outside when the park is dry.',market:'My repair table gets the corner stall. Some weeks I mostly fix lamps.',hub:'The first time the streetlights went out, I could still see the stop.',repair:'Our new doorways are up. I took the chance to move the outlets too.'},
  {name:'Imani Reed',role:'Sound recordist',age:21,
   intro:'I collect stories on a borrowed recorder. Can we keep the entrances dry and make room for a listening booth?',
   life:['I saved enough for a microphone of my own.','Our first interview is ten years old. I’ve started recording the same people again.','We made copies of the tapes and sent them home with each family.','My students recorded a day of birds and boats, from first light to dark.','We’re making an album of the sounds that have disappeared.','I played my first interview for a class. They wanted to know who the nervous kid was.'],
   canopy:'I put a microphone near the garden. You can hear the rain land on every leaf.',park:'We held a listening party in the park. I recorded the applause.',market:'We opened a listening booth at the market. People stay to tell their own stories.',hub:'I recorded the first bus at the new stop. You can hear everyone cheering.',repair:'We moved the archive while the crew raised the doors. It’s back now.'}
 ]}
export const neighbor=(s,i)=>roster[s.site][i]
export function voice(s,i){
 const p=neighbor(s,i),last=s.history.at(-1)
 if(!last)return p.intro
 if(last.grant?.i===i)return p[last.grant.kind]
 if(last.ride?.i===i&&last.ride.served)return `I counted ${last.ride.served} people on our ${last.ride.mode?'coach':'shuttle'}. ${last.ride.urgentServed?'We made the early pickup.':'There were folks who needed an earlier ride.'}`
 if(s.turn===3&&last.crew===i)return 'That pump ran for six hours. I kept watching the waterline on the steps.'
 if(s.turn===5&&s.history[0].grant?.i===i)return 'Remember that first grant? '+p[s.history[0].grant.kind]
 return p.life[s.turn-1]
}
export function milestone(s,i){
 if(!s.turn)return '2030 · First storm'
 const row=s.history.at(-1),b=row.blocks?.[i],m=recovery(row,i)
 if(row.grant?.i===i)return gifts[row.grant.kind].name+' · Opened'
 if(has(s,i,'park'))return `Rain park · ${parkVolume(s,i)} mm storage`
 if(!b)return 'Earlier campaign'
 return m?`Repairs took ${m} ${m===1?'month':'months'}`:'Open throughout the last storm'
}
export function memory(s,i,t){
 const row=s.history[t],b=row.blocks?.[i],g=row.grant,r=row.ride
 const notes=[]
 if(g?.i===i)notes.push(gifts[g.kind].name)
 if(row.crew===i)notes.push('Mobile pump')
 if(r?.i===i)notes.push(`${r.served} pickups · ${r.urgentServed} urgent`)
 if(s.growth[t]===i)notes.push('3 new floors')
 const label={garden:'Rain gardens',road:'Raised road',ditch:'Drains',homes:'Raised entries',pump:'Pump',backup:'Microgrid',plaza:'Floodable plaza',swarm:'Drones',float:'Floating homes',vault:'Vault',basin:'Detention park'}
 for(const order of row.orders.filter(a=>a.i===i)){
   const service=s.history.slice(0,t).some(h=>h.orders.some(a=>a.i===i&&a.type===order.type))
   notes.push(label[order.type]+(service?' serviced':''))
 }
 if(s.history.slice(0,t).some(h=>h.grant?.kind==='market'&&h.grant.i===i)&&b&&t<5)notes.push(b.cut<=6?'Market +1 credit':'Market closed')
 if(b?.stored)notes.push(`${b.stored.toLocaleString('en-US')} m³ held`)
 if(b)notes.push(`${b.wet} wet · ${b.cut} h cut · ${recovery(row,i)} mo repairs`)
 return notes.join(' · ')||'No local record'
}

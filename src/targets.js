// A row is one study area with the unbuilt result (a) and the plan (b).
// Goals use the same unbuilt storm for every retry, even after moving growth.
export function targets(s,rows){
 const t=s.turn,pin=s.site==='pin'
 const sum=(side,key)=>rows.reduce((n,r)=>n+r[side][key],0)
 const count=fn=>rows.filter(fn).length
 const goal=(label,value,need,unit,detail,eligible=true)=>({label,hit:eligible&&value>=need,value,need,unit,detail})

 const before=sum('a','exposed'),after=sum('b','exposed')
 const fraction=[0,100,35,50,50,35][t]
 const need=t===0?Math.min(before,pin?2:6):Math.ceil(before*fraction/100)
 const label=t===1?`Spare all ${need} buildings at risk`:`Spare ${need} buildings`
 const buildings=goal(label,before-after,need,'spared',
   `${before} exposed without projects, ${after} with your plan. `+
   (fraction&&fraction<100?`Aim for at least a ${fraction}% reduction across the three blocks.`:
    'A building counts as exposed when water reaches 15 cm above its entry.'))

 let roads
 if(t===0||t===5){
   const hours=t===0?12:pin?5:18
   roads=goal(`Restore ${hours} h of road access`,sum('a','cut')-sum('b','cut'),hours,'h',
     'Each road open for one extra hour counts once. Subtract any hours lost on other roads.')
 }else if(t===1){
   roads=goal('Keep all 3 roads open',count(({b})=>b.cut===0),3,'roads',
     'All three monitored links must stay open at every hourly check.')
 }else if(t===2){
   roads=goal('Shorten cuts on all 3 roads',count(({a,b})=>b.cut<a.cut),3,'roads',
     'Recover at least one hour on each road. A big improvement on just one street cannot cover the other two.')
 }else if(t===3){
   const allDay=count(({b})=>b.cut===0),worst=Math.max(...rows.map(r=>r.b.cut))
   roads=goal('1 road open all day, none cut over 15 h',Number(allDay>0)+Number(worst<=15),2,'checks',
     `${allDay} of 3 open all day. The hardest-hit road lost ${worst} of 24 hours.`)
 }else{
   roads=goal('Help buildings and roads in 2 blocks',count(({a,b})=>b.cut<a.cut&&b.exposed<a.exposed),2,'blocks',
     'Each qualifying block must have fewer exposed buildings and fewer hours of road closures.')
 }

 const floors=3*(t+1),dry=floors-sum('b','newWet'),minimum=floors-[0,0,2,0,1,2][t]
 const worse=rows.some(({a,b})=>b.exposed>a.exposed||b.cut>a.cut)
 const growth=goal(`Keep ${minimum} of ${floors} entries dry`,dry,minimum,'dry',
    worse?'A block got worse. Reduce its exposed buildings or lost road hours to regain this star.':
    'Check each added floor’s ground-level entrance. No block may gain exposures or lose more road hours.',!worse)
 return [buildings,roads,growth]
}

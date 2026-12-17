// Illustrative local-time activity for scenery only. The Georgia DOT annual
// road volumes do not describe hourly traffic or pedestrian observations.
// Each row holds an hour, car density and walking-group density.
const daily=[
 [0,.31,.12],
 [3,.10,.025],
 [5,.22,.065],
 [6.5,.76,.41],
 [8,1.30,1],
 [10,.85,.84],
 [12.5,.99,1.25],
 [14.5,.89,.85],
 [17,1.40,1.04],
 [18.5,1.12,1.14],
 [21,.63,.49],
 [24,.31,.12]
]

export function streetRhythm(hour){
 const h=hour-24*Math.floor(hour/24)
 let i=1
 while(i<daily.length-1&&h>=daily[i][0])i++
 const [a,c0,w0]=daily[i-1],[b,c1,w1]=daily[i]
 const u=(h-a)/(b-a),t=u*u*(3-2*u)
 return {cars:c0+(c1-c0)*t,walkers:w0+(w1-w0)*t}
}

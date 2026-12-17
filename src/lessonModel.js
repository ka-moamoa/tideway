import {defaultSettings,tools} from './model.js'
import {localReport} from './community.js'

// The first mission's 10-year rain profile, with a single garden on land
// beside West Gaston Street. Hours are elapsed from the start of the run.
// 'peak' is the hour of greatest local entry exposure, not maximum rainfall.
export const lesson={
 place:'West Gaston Street',
 settings:{...defaultSettings,site:'savannah',preset:'freq10',surge:0,shape:'mini',bound:'inches'},
 project:{type:'garden',x:-728,z:835,angle:0,i:0,capacity:52},
 camera:[-728,830,485,15,59],
 radius:tools.garden.r,
 start:8,playTo:12,peak:19,crossing:15
}

// Use the same full-storm building and road checks as the campaigns.
// For the road close-up, use the deepest sampled cell along the link,
// since a single flooded section can close the entire segment.
export function lessonReport(grid,centers,base,plan=base){
 const area=localReport(grid,centers,lesson.project,lesson.radius)
 const a=area.measure(base),b=plan===base?a:area.measure(plan)
 const road=area.link,cells=grid.network.links[road.link].cells
 const frame=run=>run.frames[lesson.crossing]
 const depth=run=>Math.max(0,...Array.from(cells,i=>frame(run).depth[i]-run.lift[i]))
 return {
   before:a.exposed,after:b.exposed,spared:a.exposed-b.exposed,
   held:plan.captured[lesson.project.i],
   road,beforeCut:a.cut,afterCut:b.cut,
   depthBefore:depth(base),depthAfter:depth(plan),threshold:grid.network.threshold,
   openBefore:!frame(base).blocked[road.link],openAfter:!frame(plan).blocked[road.link]
 }
}

import assert from 'node:assert/strict'
import city from './data/city.json' with {type:'json'}
import {lattice,centroid,tools} from './src/model.js'
import {missions} from './src/missions.js'
import {yearRun} from './src/years.js'
import {lesson,lessonReport} from './src/lessonModel.js'

const grid=lattice(city),centers=city.buildings.map(b=>centroid(b.p))
const {settings,project,radius,start,playTo,peak,crossing}=lesson
assert.deepEqual(settings,missions[0].settings)
assert.equal(grid.wet[grid.cell(project.x,project.z)],0)
assert.equal(radius,tools.garden.r)
assert.ok(start<playTo&&playTo<crossing&&crossing<peak)
const base=yearRun(grid,{settings,actions:[]})
const plan=yearRun(grid,{settings,actions:[project]})
const plain=lessonReport(grid,centers,base)
assert.deepEqual([plain.spared,plain.held],[0,0])
const report=lessonReport(grid,centers,base,plan)
assert.equal(report.road.n,lesson.place)
assert.deepEqual([report.before,report.after,report.spared],[7,4,3])
assert.equal(report.held,859)
assert.equal(report.held,Math.round(plan.volume.retained))
const cells=centers.flatMap(([x,z],i)=>Math.hypot(x-project.x,z-project.z)<=radius?[grid.homes[i]]:[])
const counts=run=>run.frames.map(f=>cells.filter(i=>f.depth[i]-run.deck[i]>=.15).length)
const unbuilt=counts(base),built=counts(plan)
assert.equal(unbuilt[start],0)
assert.ok(unbuilt[playTo]>0)
assert.equal(unbuilt[peak],Math.max(...unbuilt))
assert.equal(unbuilt[peak],report.before)
assert.equal(built[peak],report.after)
assert.deepEqual([report.beforeCut,report.afterCut],[10,9])
assert.ok(report.depthBefore>=report.threshold&&report.depthAfter<report.threshold)
assert.equal(report.openBefore,false)
assert.equal(report.openAfter,true)
const blocked=run=>run.frames.slice(crossing-1,crossing+2).map(f=>f.blocked[report.road.link])
assert.deepEqual(blocked(base),[0,1,1])
assert.deepEqual(blocked(plan),[0,0,1])
console.log('West Gaston tutorial verified the rain garden, local entry exposures and one extra open road hour.')

const spot=grid.network.nearest(report.road.x,report.road.z,false)
assert.equal(spot.link,report.road.link)
const deck={type:'road',x:spot.x,z:spot.z,angle:spot.angle}
const raised=yearRun(grid,{settings,actions:[project,deck]})
assert.equal(raised.frames[crossing+1].blocked[spot.link],0)
const cuts=run=>run.frames.slice(1).filter(frame=>frame.blocked[spot.link]).length
assert.equal(cuts(plan)-cuts(raised),9)
console.log('First Sandbox project verified nine more hours of access compared with the garden alone.')

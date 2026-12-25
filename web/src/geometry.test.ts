import {test} from 'node:test'
import assert from 'node:assert/strict'
import {AREA,ROOM,DEFAULT_LAYOUT,ITEMS,OUTLETS,inside,fit,parseLayout,clearances,snap} from './geometry.ts'
test('room area and measured openings',()=>{assert.equal(AREA.toFixed(2),'13.40');assert.equal((ROOM.notchX-ROOM.window.x-ROOM.window.width).toFixed(3),'0.533');assert.equal((ROOM.width-ROOM.door.x-ROOM.door.width).toFixed(3),'1.805')})
test('seven electric points use exact reference side offsets',()=>{assert.equal(OUTLETS.length,7);assert.equal(OUTLETS[2].z.toFixed(3),'1.813');assert.equal(OUTLETS[3].z.toFixed(3),'2.433');assert.equal(OUTLETS[4].z.toFixed(3),'3.203')})
test('default furniture fits and JSON round trips',()=>{for(const i of ITEMS)assert.ok(inside(i.id,DEFAULT_LAYOUT[i.id]),i.id);assert.deepEqual(parseLayout({layout:DEFAULT_LAYOUT}),parseLayout(DEFAULT_LAYOUT));assert.throws(()=>parseLayout({}))})
test('rotation and corner constraints',()=>{let p=fit('sofa',{x:2.8,z:.05,rotation:15});assert.ok(inside('sofa',p));assert.ok(Object.values(clearances('sofa',p)).every(x=>x>=-1e-5));assert.ok(Math.abs(snap(.127)-.15)<1e-9)})
import {hingeAngle,hingeDuration} from './doorMotion.ts'
test('doors ease continuously between exact closed and open angles',()=>{
 const target=-Math.PI/2,d=.56
 assert.equal(hingeAngle(0,target,0,d),0)
 assert.equal(hingeAngle(0,target,d,d),target)
 assert.equal(hingeAngle(0,target,d/2,d),target/2)
 assert.ok(Math.abs(hingeAngle(0,target,.04,d))<Math.abs(target)*.04/d)
 for(let i=1;i<=10;i++)assert.ok(hingeAngle(0,target,i*d/10,d)<=hingeAngle(0,target,(i-1)*d/10,d))
})
test('stagger and reversal preserve current angle and settle closed',()=>{
 const a=hingeAngle(0,Math.PI/2,.2,.48,.09)
 assert.equal(hingeAngle(0,Math.PI/2,.05,.48,.09),0)
 assert.ok(a>0&&a<Math.PI/2)
 const d=hingeDuration(a,0,.4)
 assert.equal(hingeAngle(a,0,0,d),a)
 assert.equal(hingeAngle(a,0,d,d),0)
})

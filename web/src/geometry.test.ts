import {test} from 'node:test'
import assert from 'node:assert/strict'
import {AREA,ROOM,DEFAULT_LAYOUT,ITEMS,OUTLETS,inside,fit,parseLayout,clearances,snap} from './geometry.ts'
test('room area and measured openings',()=>{assert.equal(AREA.toFixed(2),'13.40');assert.equal((ROOM.notchX-ROOM.window.x-ROOM.window.width).toFixed(3),'0.533');assert.equal((ROOM.width-ROOM.door.x-ROOM.door.width).toFixed(3),'1.805')})
test('seven electric points use exact reference side offsets',()=>{assert.equal(OUTLETS.length,7);assert.equal(OUTLETS[2].z.toFixed(3),'1.813');assert.equal(OUTLETS[3].z.toFixed(3),'2.433');assert.equal(OUTLETS[4].z.toFixed(3),'3.203')})
test('default furniture fits and JSON round trips',()=>{for(const i of ITEMS)assert.ok(inside(i.id,DEFAULT_LAYOUT[i.id]),i.id);assert.deepEqual(parseLayout({layout:DEFAULT_LAYOUT}),parseLayout(DEFAULT_LAYOUT));assert.throws(()=>parseLayout({}))})
test('rotation and corner constraints',()=>{let p=fit('sofa',{x:2.8,z:.05,rotation:15});assert.ok(inside('sofa',p));assert.ok(Object.values(clearances('sofa',p)).every(x=>x>=-1e-5));assert.ok(Math.abs(snap(.127)-.15)<1e-9)})

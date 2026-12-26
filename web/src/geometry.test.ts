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
import {restoreLegacyLayout,LAYOUT_VERSION} from './geometry.ts'
test('uploaded arrangement is the new default with a rack in the west wall gap',()=>{
 assert.equal(LAYOUT_VERSION,5);assert.equal(DEFAULT_LAYOUT.desk.z,1.8);assert.equal(DEFAULT_LAYOUT.chair.z,1.75);assert.equal(DEFAULT_LAYOUT.sofa.z,1.8)
 assert.equal(DEFAULT_LAYOUT.table.z,3);assert.equal(DEFAULT_LAYOUT.ac.z,1.9000000000000001);assert.ok(inside('pcRack',DEFAULT_LAYOUT.pcRack))
})
test('version 1 imports preserve positions and supply missing new rack',()=>{
 const {pcRack,...old}=DEFAULT_LAYOUT
 old.desk={...old.desk,z:1.85}
 const upgraded=parseLayout({version:1,layout:old})
 assert.equal(upgraded.desk.z,1.85);assert.deepEqual(upgraded.pcRack,pcRack);assert.deepEqual(restoreLegacyLayout({version:1,layout:old}),upgraded)
 assert.throws(()=>parseLayout({version:2,layout:old}))
})
import {FLOOR_TILE_METERS,FLOOR_TEXTURE_TILES,FLOOR_REPEAT,ROOM as measuredRoom} from './geometry.ts'
test('four tiles in the source image each span exactly 60 cm',()=>{
 assert.equal(FLOOR_TEXTURE_TILES,4)
 assert.ok(Math.abs(measuredRoom.width/FLOOR_REPEAT[0]/4-FLOOR_TILE_METERS)<1e-9)
 assert.ok(Math.abs(measuredRoom.length/FLOOR_REPEAT[1]/4-FLOOR_TILE_METERS)<1e-9)
})

test('rack is no taller than the lowest desk setting and floating shelves are removed safely',()=>{
 assert.equal(ITEMS.find(i=>i.id==='pcRack')!.height,.72)
 assert.ok(!ITEMS.some(i=>String(i.id)==='shelves'))
 const legacy={...DEFAULT_LAYOUT,shelves:{x:.115,z:1.8,rotation:90}}
 const migrated=restoreLegacyLayout({version:3,layout:legacy});assert.deepEqual(migrated,DEFAULT_LAYOUT);assert.ok(!('shelves' in migrated))
})

test('chair blocks real furniture, tucks below raised desktop, and cannot swing back through it',async()=>{
 const {moveChair,turnChair,chairCanTransition}=await import('./geometry.ts')
 const layout={...DEFAULT_LAYOUT,chair:{x:1.4,z:3.7,rotation:0}}
 const blocked=moveChair(layout,layout.chair,0,.9)
 assert.ok(blocked.z<4.24)
 const tucked=moveChair(DEFAULT_LAYOUT,DEFAULT_LAYOUT.chair,-.17,0,.90)
 assert.ok(tucked.x<.75,'seat may occupy area under tabletop')
 const turn=turnChair(DEFAULT_LAYOUT,tucked,0,.90)
 assert.notEqual(turn.rotation,0,'back and arm geometry must not turn through tabletop')
 const nearWall={x:.15,z:3,rotation:0}
 assert.equal(chairCanTransition(layout,nearWall,{...nearWall,x:.05}),false)
 const out=moveChair(DEFAULT_LAYOUT,tucked,.4,0,.90)
 assert.ok(out.x>tucked.x)
})
 test('old sofa placement is fitted to Anitta dimensions, other furniture unchanged',()=>{const old={...DEFAULT_LAYOUT,sofa:{...DEFAULT_LAYOUT.sofa,x:2.35}};const upgraded=parseLayout({version:4,layout:old}); assert.ok(inside('sofa',upgraded.sofa));assert.equal(upgraded.sofa.x,2.34);assert.deepEqual(upgraded.desk,old.desk)})

import {dogLeap,dogCircle,DOG_TIME,JUMP_APPROACH,REST_FRONT_DISTANCE,CIRCLE_RADIUS} from './dogMotion.ts'
test('dog jumps above couch edge before its paws and torso cross, and clears it on descent',()=>{for(let i=0;i<=100;i++){const u=i/100,j=dogLeap(u,0,.44),x=JUMP_APPROACH+(REST_FRONT_DISTANCE-JUMP_APPROACH)*j.travel;if(x-.22<.46&&x+.23>.46)assert.ok(j.y>=.44-.012,'jump intersects sofa edge at '+u);const k=dogLeap(u,.44,0),z=REST_FRONT_DISTANCE+(JUMP_APPROACH-REST_FRONT_DISTANCE)*k.travel;if(z-.23<.46&&z+.22>.46)assert.ok(k.y>=.44-.012,'descent intersects sofa at '+u)}assert.equal(dogLeap(0,0,.44).y,0);assert.ok(Math.abs(dogLeap(1,0,.44).y-.44)<1e-9)})
test('dog performs one complete circle without drifting from its resting corner',()=>{assert.equal(dogCircle(1).angle,Math.PI*2);assert.ok(Math.hypot(dogCircle(1).x,dogCircle(1).z)<1e-8);assert.ok(DOG_TIME.circles>DOG_TIME.land);assert.ok(CIRCLE_RADIUS>.09);assert.ok(Math.hypot(dogCircle(.5).x,dogCircle(.5).z)>.13)})
import {newSceneStates,changeSceneControl,allCabinetDoors,CABINET_KEYS} from './sceneControls.ts'
test('scene interactions and sidebar share independent light, display and cabinet states',()=>{const initial=newSceneStates();const s=changeSceneControl(initial,'monitorMain');assert.equal(s.monitorMain,false);assert.equal(s.monitorSecondary,true);const d=changeSceneControl(s,'cabinet2');assert.equal(d.cabinet2,true);assert.equal(d.cabinet0,false);assert.ok(CABINET_KEYS.every(k=>allCabinetDoors(d,true)[k]));assert.equal(changeSceneControl(d,'roomDoor').roomDoor,true);assert.equal(changeSceneControl(d,'ceiling',false).ceiling,false);assert.equal(initial.ceiling,true)})
import {advanceBlind,blindSlatDistance,blindTransmission,SLAT_COUNT,CLOSED_TILT} from './blindMotion.ts'
test('blind rotates closed only at the bottom and opens before lifting',()=>{let m={lift:1,tilt:0};for(let i=0;i<180;i++){m=advanceBlind(m,0,1/60);if(m.lift>0)assert.equal(m.tilt,0)}assert.equal(m.lift,0);assert.ok(m.tilt>CLOSED_TILT-.01);const dark=blindTransmission(m.lift,m.tilt);const start=m;for(let i=0;i<180;i++){m=advanceBlind(m,1,1/60);if(m.tilt>.055)assert.equal(m.lift,0)}assert.ok(m.lift>.99);assert.ok(blindTransmission(m.lift,m.tilt)>dark+.7);assert.equal(blindSlatDistance(0,0,1.4),0);assert.ok(blindSlatDistance(SLAT_COUNT-1,1,1.4)<.25);assert.ok(blindTransmission(start.lift,start.tilt)<.15)})

import {BEFORE_CAMERA_LAYOUT,BEFORE_CHAIR,BEFORE_DESK,moveChair as moveBeforeChair} from './geometry.ts'
test('before chair follows the original desk and blocks the L-shaped couch',()=>{
 assert.equal(BEFORE_CAMERA_LAYOUT.desk,BEFORE_DESK);assert.equal(BEFORE_CAMERA_LAYOUT.chair,BEFORE_CHAIR)
 const forward=moveBeforeChair(BEFORE_CAMERA_LAYOUT,BEFORE_CHAIR,0,2,.76,true)
 assert.ok(forward.z<2.66);assert.ok(forward.z>BEFORE_CHAIR.z)
 const away=moveBeforeChair(BEFORE_CAMERA_LAYOUT,BEFORE_CHAIR,-.35,0,.76,true)
 assert.ok(away.x<BEFORE_CHAIR.x-.25)
})

import {createMechanicalAudio} from './MechanicalAudio.ts'
test('mechanical sounds wait for movement, use distinct spatial sources, and play a single close impact',()=>{
 const sources:any[]=[],panners:any[]=[]
 const param=()=>({value:0,setTargetAtTime(v:number){this.value=v}})
 const node=()=>({connect(to:any){return to},disconnect(){}})
 const ctx:any={sampleRate:8000,currentTime:0,state:'running',
  createPanner(){const p={...node(),positionX:param(),positionY:param(),positionZ:param()};panners.push(p);return p},
  createGain(){return {...node(),gain:param()}},
  createBuffer(_:number,n:number){const a=new Float32Array(n);return {getChannelData:()=>a}},
  createBufferSource(){const s={...node(),start(){},stop(){},loop:false};sources.push(s);return s},destination:node()}
 const graph=createMechanicalAudio(ctx,node() as unknown as ConvolverNode)
 graph.motion('door',0,true);graph.motion('blind',0,false);assert.equal(sources.length,0)
 graph.motion('door',2,false);assert.equal(sources.length,2);assert.equal(sources[0].loop,true)
 graph.motion('door',0,false);assert.equal(sources.length,2)
 ctx.currentTime=.6;graph.motion('door',-2,false);assert.equal(sources.length,4)
 graph.motion('door',0,false);assert.equal(sources.length,4)
 graph.motion('door',0,true);graph.motion('door',0,true);assert.equal(sources.length,5)
 graph.motion('blind',.8,false);graph.motion('blind',0,true);assert.equal(sources.length,7)
 assert.equal(panners[0].positionZ.value,4.91);assert.equal(panners[1].positionZ.value,.04)
 graph.position('desk',[.38,.8,1.8]);graph.motion('desk',.13,false);assert.equal(sources.length,8);assert.equal(sources[7].loop,true)
 graph.motion('desk',0,false);assert.equal(sources.length,9)
 graph.switchClick([1.114,1.225,4.90],true);graph.switchClick([1.114,1.225,4.90],false);assert.equal(sources.length,11)
 assert.notEqual(sources[9].buffer,sources[10].buffer)
 graph.airConditioner([2.69,2.31,1.9],true);assert.equal(sources.length,13);assert.equal(sources[12].loop,true)
 graph.airConditioner([2.69,2.31,1.9],true);assert.equal(sources.length,13)
 graph.airConditioner([2.69,2.31,1.9],false);assert.equal(sources.length,14)
 graph.dispose()
})

import {dogFoleyEvents,sniffDip} from './dogFoley.ts'
test('Poco Foley follows paw contact and sniff timing, with no idle, outside, or airborne footsteps',()=>{
 assert.deepEqual(dogFoleyEvents(.19,.23,true,true,true,true),['step'])
 assert.deepEqual(dogFoleyEvents(.23,.19,true,true,true,false),['step'])
 assert.deepEqual(dogFoleyEvents(2.06,2.08,true,true,true,true),['sniff'])
 assert.deepEqual(dogFoleyEvents(2.06,2.08,true,true,true,false),[])
 assert.deepEqual(dogFoleyEvents(.19,.23,false,true,true,true),[])
 assert.deepEqual(dogFoleyEvents(.19,.23,true,false,true,true),[])
 assert.deepEqual(dogFoleyEvents(11.5,11.5,false,true,false,true),[])
 assert.deepEqual(dogFoleyEvents(13.04,13.06,true,true,false,false),['land'])
 assert.deepEqual(dogFoleyEvents(2,11.5,true,true,true,true),[])
 assert.ok(sniffDip(2.07)>.1);assert.equal(sniffDip(11.5),0)
})

import {reflectionPaths} from './RoomReflections.ts'
test('room reflections use six boundary images and update delay with listener position',()=>{
 const a=reflectionPaths([.5,1,2],[1.4,1.3,3]),b=reflectionPaths([.5,1,2],[.6,1.1,2.2])
 assert.equal(a.length,6);assert.deepEqual(a[0].image,[-.5,1,2]);assert.deepEqual(a[1].image,[5.1,1,2])
 assert.ok(a.every(p=>p.delay>=.001&&p.delay<.05&&p.gain<.1));assert.notEqual(a[1].delay,b[1].delay)
})

import * as THREE from 'three'
import {hideFromCamera} from './CutawayShadow.ts'
import {roomLightLevels,daylightAperture} from './LightingModel.ts'
test('cutaway hides surfaces from the main pass but preserves their actual shadow casters',()=>{
 const group=new THREE.Group(),mat=new THREE.MeshStandardMaterial(),mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat);mesh.castShadow=true;group.add(mesh)
 const raycast=mesh.raycast,restore=hideFromCamera(group)
 assert.equal(group.visible,true);assert.equal(mesh.visible,true);assert.equal(mat.visible,true);assert.equal(mesh.castShadow,true)
 assert.equal(mat.colorWrite,false);assert.equal(mat.depthWrite,false);assert.notEqual(mesh.raycast,raycast)
 restore();assert.equal(mat.depthWrite,true);assert.equal(mat.colorWrite,true);assert.equal(mesh.raycast,raycast)
 mesh.geometry.dispose();mat.dispose()
})
test('shaded daylight comes from the window, follows blinds and never casts a direct solar beam',()=>{
 const w=ROOM.window
 for(const mode of ['day','sunset','night'] as const){
  const a=daylightAperture(mode),[x,y]=a.position
  assert.ok(x-a.width/2>=w.x&&x+a.width/2<=w.x+w.width)
  assert.ok(y-a.height/2>=w.bottom&&y+a.height/2<=w.bottom+w.height)
  const open=roomLightLevels(mode,.95,false),closed=roomLightLevels(mode,.05,false)
  assert.ok(open.window>closed.window&&open.rayWindow>closed.rayWindow&&open.environment>closed.environment)
  assert.equal(open.sun,0);assert.equal(open.ceilingDirect,0);assert.equal(open.ceilingArea,0)
  assert.ok(roomLightLevels(mode,.95,true).ceilingDirect>0)
 }
 assert.equal(daylightAperture('day').direction,'east')
 assert.ok(daylightAperture('day').position[0]>w.x+w.width/2)
 assert.ok(roomLightLevels('day',1,false).window>roomLightLevels('sunset',1,false).window)
 assert.ok(roomLightLevels('sunset',1,false).window>roomLightLevels('night',1,false).window)
})

import {localAudioMime,prepareLocalAudio} from './localAudioFile.ts'
test('iOS generic MP3 files are accepted and normalized without uploading bytes',async()=>{
 assert.equal(localAudioMime('Outra Vida.MP3','application/octet-stream'),'audio/mpeg')
 assert.equal(localAudioMime('track.mp3',''),'audio/mpeg')
 assert.equal(localAudioMime('rec.m4a',''),'audio/mp4')
 assert.equal(localAudioMime('document.pdf','application/pdf'),'')
 const track=await prepareLocalAudio(new File([new Uint8Array([255,251,0,0])],'test.mp3',{type:'application/octet-stream'}))
 assert.equal(track.name,'test.mp3');assert.equal(track.blob.type,'audio/mpeg');assert.deepEqual([...new Uint8Array(await track.blob.arrayBuffer())],[255,251,0,0])
 await assert.rejects(prepareLocalAudio(new File([],'test.mp3')))
 await assert.rejects(prepareLocalAudio(new File(['not audio'],'document.pdf',{type:'application/pdf'})))
})

import {PROBE_SIZE,PROBE_BOUNDS,probeCoord,probeDirections} from './raytraceModel.ts'
test('ray-tracing grid spans the real office and uses normalized spherical rays',()=>{
 assert.equal(probeCoord(PROBE_SIZE[0]-1,PROBE_SIZE[0],PROBE_BOUNDS[0]),2.8)
 assert.equal(probeCoord(PROBE_SIZE[2]-1,PROBE_SIZE[2],PROBE_BOUNDS[2]),4.92)
 assert.equal(probeDirections(18).length,18)
 assert.ok(probeDirections(18).every(d=>Math.abs(Math.hypot(...d)-1)<1e-9))
})

import {traceProbes,traceProbesCooperative} from './raytraceCore.ts'
test('actual BVH rays detect nearby geometry and reduce indirect visibility',()=>{
 const g=new THREE.BoxGeometry(1.4,2,.1);g.translate(1.4,1,2.46)
 const positions=Float32Array.from(g.attributes.position.array),indices=Uint32Array.from(g.index!.array),colors=new Float32Array(positions.length).fill(.5)
 const progress:number[]=[];const bytes=traceProbes({positions,indices,colors,windowPower:0,ceilingPower:0},v=>progress.push(v));assert.ok(progress.length>2);assert.equal(progress.at(-1),1);assert.ok(progress.every((p,i)=>i===0||p>=progress[i-1]))
 const [nx,ny,nz]=PROBE_SIZE,at=(x:number,y:number,z:number)=>bytes[((z*ny+y)*nx+x)*4+3]
 assert.equal(bytes.length,nx*ny*nz*4)
 // Near the box face is occluded; an empty corner is fully visible.
 assert.ok(at(6,5,10)<at(0,0,0))
 assert.equal(at(0,0,0),255)
 g.dispose()
})

import {CONCRETE_TEXTURE_SIZE,CONCRETE_REPEAT_METERS,concreteUV,seamlessNoise} from './wallTexture.ts'
test('concrete UVs use the same physical scale and periodic noise crosses texture edges smoothly',()=>{
 assert.equal(CONCRETE_TEXTURE_SIZE,1024)
 const a=concreteUV([0,1,1],[1,0,0]),b=concreteUV([0,2,2],[1,0,0])
 assert.ok(Math.abs((b[0]-a[0])-1/CONCRETE_REPEAT_METERS)<1e-9)
 assert.ok(Math.abs((b[1]-a[1])-1/CONCRETE_REPEAT_METERS)<1e-9)
 for(const v of [0,.23,.56,1]){
  assert.ok(Math.abs(seamlessNoise(0,v,6,7,9)-seamlessNoise(1,v,6,7,9))<1e-9)
  assert.ok(Math.abs(seamlessNoise(v,0,6,7,9)-seamlessNoise(v,1,6,7,9))<1e-9)
 }
})

import {SIDE_TABLE,sideTableFrame} from './sideTable.ts'
test('side table wire legs connect the lower ring to the top within the original footprint',()=>{
 const legs=sideTableFrame();assert.equal(legs.length,16)
 for(const {a,b} of legs){assert.ok(Math.abs(Math.hypot(a[0],a[2])-SIDE_TABLE.baseRadius)<1e-9);assert.ok(Math.abs(Math.hypot(b[0],b[2])-SIDE_TABLE.topRingRadius)<1e-9);assert.ok(b[1]>.48&&b[1]<SIDE_TABLE.height)}
 assert.equal(SIDE_TABLE.radius*2,.42)
})

import {frameStats,adjustedDpr,limits} from './performanceModel.ts'
test('adaptive performance uses observed high refresh rate and bounds resolution on tablets',()=>{
 assert.deepEqual(frameStats(Array(120).fill(1/120)),{fps:120,refresh:120})
 assert.deepEqual(frameStats(Array(60).fill(1/60)),{fps:60,refresh:60})
 assert.equal(adjustedDpr(.85,35,60,0,true,'auto'),.75)
 assert.equal(adjustedDpr(.85,60,60,2,true,'auto'),.85)
 assert.equal(adjustedDpr(.85,60,60,3,true,'auto'),.9)
 assert.equal(adjustedDpr(.55,25,60,0,true,'auto'),limits(true,'auto').min)
 assert.equal(adjustedDpr(.9,120,120,5,true,'fluid'),limits(true,'fluid').max)
})

test('maximum quality falls back only below 15 FPS, and restores cautiously',()=>{assert.equal(limits(true,'quality').start,1.5);assert.equal(adjustedDpr(1.5,25,120,0,true,'quality'),1.5);assert.equal(adjustedDpr(1.5,14,120,0,true,'quality'),1.3);assert.equal(adjustedDpr(1.3,15,120,0,true,'quality'),1.3);assert.equal(adjustedDpr(1.3,39,120,4,true,'quality'),1.3);assert.equal(adjustedDpr(1.3,39,120,5,true,'quality'),1.4)})

import {CORRIDOR_ENTER,CORRIDOR_EXIT} from './dogMotion.ts'
test('Poco approaches the doorway from the corridor and curves back out before the door can close',()=>{
 assert.equal(CORRIDOR_ENTER[0].t,DOG_TIME.start)
 assert.equal(CORRIDOR_EXIT.at(-1)!.t,DOG_TIME.end)
 assert.ok(CORRIDOR_ENTER[0].p[0]>ROOM.door.x+ROOM.door.width&&CORRIDOR_ENTER[0].p[2]>ROOM.length)
 assert.equal(CORRIDOR_ENTER.at(-1)!.p[0],.49)
 assert.deepEqual(CORRIDOR_ENTER.map(v=>v.p),CORRIDOR_EXIT.map(v=>v.p).reverse())
 assert.ok(CORRIDOR_EXIT[0].p[2]>ROOM.length&&CORRIDOR_EXIT[1].p[2]>CORRIDOR_EXIT[0].p[2])
})

import {dogCirclePose,dogSettle} from './dogMotion.ts'
import {DESK_PRESETS,nextDeskPreset,deskHeightAt,deskTravelSeconds} from './deskMotion.ts'
test('Poco finishes one turn with zero gait and a planted root before folding front then rear paws',()=>{
 const start=dogCirclePose(0,1.4,-2),end=dogCirclePose(1,1.4,-2)
 assert.equal(start.yaw,1.4);assert.equal(end.yaw,-2)
 assert.equal(end.angle,Math.PI*2)
 assert.ok(Math.hypot(end.x,end.z)<1e-8);assert.ok(end.gait<1e-8)
 const early=dogSettle(.24),late=dogSettle(1);assert.ok(early.front>0&&early.rear===0);assert.equal(late.front,1);assert.equal(late.rear,1);assert.equal(late.curl,1)
})
test('desk display switches exactly between 74cm and 118cm using continuous motion',()=>{
 assert.equal(nextDeskPreset(DESK_PRESETS[0]),DESK_PRESETS[1]);assert.equal(nextDeskPreset(DESK_PRESETS[1]),DESK_PRESETS[0])
 assert.equal(deskHeightAt(.74,1.18,0),.74);assert.equal(deskHeightAt(.74,1.18,1),1.18)
 assert.equal(deskHeightAt(.74,1.18,.5),.96);assert.ok(deskTravelSeconds(.74,1.18)>2)
})

test('the glass PC lights toggle independently of the monitors and room lamps',()=>{
 const initial=newSceneStates();assert.equal(initial.pcLeds,true)
 const next=changeSceneControl(initial,'pcLeds',false);assert.equal(next.pcLeds,false);assert.equal(next.ceiling,true);assert.equal(next.monitorMain,true);assert.equal(changeSceneControl(next,'pcLeds').pcLeds,true)
})

test("air conditioner power is independent of room lamps and PC LEDs",()=>{const s=newSceneStates();assert.equal(s.acOn,false);const on=changeSceneControl(s,"acOn",true);assert.equal(on.acOn,true);assert.equal(on.ceiling,s.ceiling);assert.equal(on.pcLeds,s.pcLeds)})

import {brazilianSocketGeometry,BR_SOCKET_HOLES} from './socketGeometry.ts'
test('Brazilian socket has three actual round holes within a recessed face',()=>{
 const g=brazilianSocketGeometry(),mesh=new THREE.Mesh(g.face,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),ray=new THREE.Raycaster()
 assert.equal(BR_SOCKET_HOLES.length,3)
 for(const [x,y] of BR_SOCKET_HOLES){ray.set(new THREE.Vector3(x,y,.1),new THREE.Vector3(0,0,-1));assert.equal(ray.intersectObject(mesh).length,0)}
 ray.set(new THREE.Vector3(.004,-.006,.1),new THREE.Vector3(0,0,-1));assert.ok(ray.intersectObject(mesh).length>0)
 g.face.dispose();g.rim.dispose();(mesh.material as THREE.Material).dispose()
})

test('cooperative Safari fallback computes identical real ray probes and supports cancellation',async()=>{
 const g=new THREE.BoxGeometry(1.4,2,.1);g.translate(1.4,1,2.46)
 const input=()=>{const positions=Float32Array.from(g.attributes.position.array);return {positions,indices:Uint32Array.from(g.index!.array),colors:new Float32Array(positions.length).fill(.5),windowPower:1,ceilingPower:1}}
 const expected=traceProbes(input()),progress:number[]=[]
 const actual=await traceProbesCooperative(input(),p=>progress.push(p))
 assert.deepEqual(actual,expected);assert.equal(progress.at(-1),1);assert.ok(progress.every((p,i)=>i===0||p>=progress[i-1]))
 await assert.rejects(traceProbesCooperative(input(),undefined,()=>true),/cancelado/)
 g.dispose()
})

import {windowProjection,WINDOW_VIEW} from './windowPerspective.ts'
test('window photograph has calibrated perspective and parallax without sampling beyond the original image',()=>{
 const p=WINDOW_VIEW,eye={x:p.centerX,y:p.centerY,z:p.z+p.referenceDistance},center=windowProjection(eye)
 assert.ok(Math.abs(center.scale-.78)<1e-9)
 assert.ok(Math.abs(center.u-.11)<1e-9)
 assert.ok(Math.abs(center.v-.0748)<1e-9)
 assert.ok(windowProjection({...eye,x:eye.x+.4}).u<center.u)
 assert.ok(windowProjection({...eye,x:eye.x-.4}).u>center.u)
 assert.ok(windowProjection({...eye,y:eye.y+.25}).v<center.v)
 assert.ok(windowProjection({...eye,z:eye.z+1}).scale<center.scale)
 assert.ok(windowProjection({...eye,z:eye.z-1}).scale>center.scale)
 assert.deepEqual(windowProjection({...eye,z:-3}),windowProjection(eye,true))
 for(const x of [-10,0,1.4,2.8,10])for(const y of [-3,0,1.65,8])for(const z of [-8,0,.25,2,8]){
  const {u,v,scale}=windowProjection({x,y,z})
  assert.ok(u>=0&&v>=0&&u+scale<=1&&v+scale<=1)
 }
})

import {ADDIT_BACK_ROWS,ADDIT_HEAD_ROWS,chairPanel,chairWeave} from './chairMesh.ts'
test('Addit mesh back and headrest are curved breathable surfaces inside the chair envelope',()=>{
 for(const [rows,bow,rail] of [[ADDIT_BACK_ROWS,.018,.014],[ADDIT_HEAD_ROWS,.012,.010]] as const){
  const {frame,fabric}=chairPanel(rows,bow,rail)
  frame.computeBoundingBox();fabric.computeBoundingBox()
  assert.ok(frame.boundingBox!.min.x>-.33&&frame.boundingBox!.max.x<.33)
  assert.ok(frame.boundingBox!.min.z>-.33&&frame.boundingBox!.max.y<1.25)
  assert.ok(fabric.boundingBox!.max.z-fabric.boundingBox!.min.z>.02)
  assert.ok(fabric.attributes.uv.count===fabric.attributes.position.count)
  assert.ok(fabric.index!.count<3000)
  frame.dispose();fabric.dispose()
 }
 const weave=chairWeave(72,86),data=weave.image.data as Uint8Array
 assert.ok(data.some((n,i)=>i%4===1&&n===0))
 assert.ok(data.some((n,i)=>i%4===1&&n===255))
 assert.equal(weave.generateMipmaps,true);weave.dispose()
})

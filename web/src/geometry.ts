export const ROOM = {width:2.8,length:4.92,wall:.25,ceiling:2.586,drop:2.536,notchX:2.173,notchZ:.6,window:{x:.09,width:1.55,bottom:.906,height:1.4},door:{x:.045,width:.95,height:2.15},light:{x:1.154,z:2.443}} as const
export const FLOOR_TILE_METERS=.6
export const FLOOR_TEXTURE_TILES=4
export const FLOOR_TEXTURE_SPAN=FLOOR_TILE_METERS*FLOOR_TEXTURE_TILES
export const FLOOR_REPEAT=[ROOM.width/FLOOR_TEXTURE_SPAN,ROOM.length/FLOOR_TEXTURE_SPAN] as const
export const AREA=ROOM.width*ROOM.length-(ROOM.width-ROOM.notchX)*ROOM.notchZ
export type Side='Norte'|'Sul'|'Oeste'|'Leste'
export type Vec=[number,number,number]
export const OUTLETS:{id:string,side:Side,x:number,z:number,h:number}[]=[
{id:'T1',side:'Oeste',x:0,z:2.053,h:.275},{id:'T2',side:'Oeste',x:0,z:2.293,h:.275},
{id:'T3',side:'Leste',x:2.8,z:.6+1.213,h:.265},{id:'T4',side:'Leste',x:2.8,z:.6+1.833,h:2.045},
{id:'T5',side:'Leste',x:2.8,z:4.92-1.717,h:.275},{id:'T6',side:'Leste',x:2.8,z:4.92-1.477,h:.275},
{id:'T7',side:'Sul',x:1.114,z:4.92,h:1.225}]
export type ItemId = 'desk'|'chair'|'rug'|'console'|'cabinet'|'sofa'|'table'|'lamp'|'picture'|'ac'|'pcRack'
export type Pose = {x:number,z:number,rotation:number}
export type Layout=Record<ItemId,Pose>
export const ITEMS:{id:ItemId,name:string,width:number,depth:number,height:number}[]=[
{id:'desk',name:'Mesa elétrica',width:1.9,depth:.75,height:1.2},
{id:'chair',name:'Cadeira ergonômica',width:.66,depth:.66,height:1.25},
{id:'rug',name:'Tapete emborrachado',width:1.3,depth:2.4,height:.012},
{id:'console',name:'Móvel da janela',width:2.17,depth:.4,height:.8},
{id:'cabinet',name:'Armário 4 portas',width:1.6,depth:.6,height:2.5},
{id:'sofa',name:'Sofá-cama Anitta',width:1.88,depth:.92,height:.90},
{id:'table',name:'Mesa lateral',width:.42,depth:.42,height:.52},
{id:'lamp',name:'Luminária de piso',width:.28,depth:.28,height:1.6},
{id:'picture',name:'Quadro',width:1.6,depth:.038,height:.8},
{id:'ac',name:'Ar-condicionado',width:1,depth:.21,height:.29},
{id:'pcRack',name:'Estante dos dois computadores',width:.60,depth:.52,height:.72}]
const PREVIOUS_DEFAULT:Omit<Layout,'pcRack'>={
desk:{x:.375,z:2.13,rotation:90},chair:{x:1.04,z:2.13,rotation:-90},rug:{x:1.05,z:2.40,rotation:0},
console:{x:1.085,z:.2,rotation:0},cabinet:{x:2,z:4.62,rotation:180},sofa:{x:2.35,z:2.55,rotation:-90},
table:{x:2.52,z:3.66,rotation:0},lamp:{x:2.58,z:3.95,rotation:-90},picture:{x:2.78,z:2.55,rotation:-90},ac:{x:2.695,z:2.433,rotation:-90}}
export const DEFAULT_LAYOUT:Layout={
 desk:{x:.37500000000000006,z:1.8,rotation:90},chair:{x:.8500000000000001,z:1.75,rotation:270},rug:{x:1,z:1.8,rotation:0},
 console:{x:1.085,z:.2,rotation:0},cabinet:{x:2,z:4.62,rotation:180},sofa:{x:2.34,z:1.8,rotation:270},
 table:{x:2.4000000000000004,z:3,rotation:0},lamp:{x:2.6500000000000004,z:3.25,rotation:270},
 picture:{x:2.7809999999999997,z:1.85,rotation:270},ac:{x:2.695,z:1.9000000000000001,rotation:270},
 pcRack:{x:.26,z:3.41,rotation:90}
}
export const BEFORE_DESK:Pose={x:2.425,z:1.6134,rotation:270}
export const BEFORE_CHAIR:Pose={x:1.9426,z:1.5658,rotation:90}
export const BEFORE_CAMERA_LAYOUT:Layout={...DEFAULT_LAYOUT,desk:BEFORE_DESK,chair:BEFORE_CHAIR}
export const LAYOUT_VERSION=5
export const LEGACY_STORAGE='roomplanner-2027-layout-v1'
export const PREVIOUS_STORAGE='roomplanner-2027-layout-v2'
export const V3_STORAGE='roomplanner-2027-layout-v3'
export const V4_STORAGE='roomplanner-2027-layout-v4'
export const STORAGE='roomplanner-2027-layout-v5'
export const snap=(x:number)=>Math.round(x/.05)*.05
export const clamp=(x:number,min:number,max:number)=>Math.min(max,Math.max(min,x))
export const normalize=(angle:number)=>((angle%360)+360)%360
export function bounds(id:ItemId,p:Pose){
 const item=ITEMS.find(i=>i.id===id)!, a=p.rotation*Math.PI/180
 const dx=(Math.abs(Math.cos(a))*item.width+Math.abs(Math.sin(a))*item.depth)/2
 const dz=(Math.abs(Math.sin(a))*item.width+Math.abs(Math.cos(a))*item.depth)/2
 return {minX:p.x-dx,maxX:p.x+dx,minZ:p.z-dz,maxZ:p.z+dz,dx,dz}
}
export function clearances(id:ItemId,p:Pose){
 const b=bounds(id,p)
 return {Oeste:b.minX,Leste:(b.minZ<ROOM.notchZ-1e-6?ROOM.notchX:ROOM.width)-b.maxX,Norte:b.minZ,Sul:ROOM.length-b.maxZ}
}
export function inside(id:ItemId,p:Pose){return Object.values(clearances(id,p)).every(d=>d>=-1e-5)}
export function fit(id:ItemId,p:Pose):Pose{
 const b=bounds(id,p), x=clamp(p.x,b.dx,ROOM.width-b.dx),z=clamp(p.z,b.dz,ROOM.length-b.dz)
 if(z-b.dz<ROOM.notchZ && x+b.dx>ROOM.notchX) {
  // Choose the closest valid side of the L-shaped corner.
  const ax=ROOM.notchX-b.dx,az=ROOM.notchZ+b.dz
  if(ax>=b.dx && (az>ROOM.length-b.dz || Math.abs(x-ax)<Math.abs(z-az)))return {...p,x:ax,z}
  return {...p,x,z:Math.min(ROOM.length-b.dz,az)}
 }
 return {...p,x,z}
}
export function parseLayout(data:unknown):Layout{
 if(!data||typeof data!=='object')throw new Error('Layout inválido.')
 const candidate=('layout' in data?data.layout:data) as Record<string,unknown>
 if(!candidate||typeof candidate!=='object')throw new Error('Layout inválido.')
 const result={} as Layout
 for(const {id} of ITEMS){
  const p=(candidate[id]??(id==='pcRack'&&(!('version' in data)||data.version===1)?DEFAULT_LAYOUT.pcRack:undefined)) as Pose
  if(!p||![p.x,p.z,p.rotation].every(Number.isFinite))throw new Error('Posição inválida: '+id)
  let pose={x:p.x,z:p.z,rotation:normalize(p.rotation)}
  if(id==='sofa'&&!inside(id,pose)&&(!('version' in data)||Number(data.version)<5))pose=fit(id,pose)
  if(!inside(id,pose))throw new Error('Móvel fora da sala: '+id)
  result[id]=pose
 }return result
}
/** Preserve edits from v1; upgrade only a previously untouched default. */
export function restoreLegacyLayout(data:unknown):Layout{
 const parsed=parseLayout(data)
 const untouched=Object.entries(PREVIOUS_DEFAULT).every(([id,p])=>{const q=parsed[id as ItemId];return Math.abs(p.x-q.x)<(id==='sofa'?.011:1e-6)&&Math.abs(p.z-q.z)<1e-6&&normalize(p.rotation)===q.rotation})
 return untouched?DEFAULT_LAYOUT:parsed
}
export const format=(v:number,digits=2)=>v.toLocaleString('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits})+' m'

/** Collision volumes match the modeled components and their vertical extents. */
type Part={x:number,z:number,w:number,d:number,lo:number,hi:number,rotation:number}
type WorldPart=Part&{c:number,s:number}
const part=(x:number,z:number,w:number,d:number,lo:number,hi:number,rotation=0):Part=>({x,z,w,d,lo,hi,rotation})
const CHAIR_PARTS:Part[]=[
 // Column, seat, arm stems/pads, inclined back and headrest.
 part(0,0,.074,.074,.04,.44),part(0,.008,.50,.48,.416,.516),
 part(-.265,-.02,.05,.10,.44,.68),part(.265,-.02,.05,.10,.44,.68),
 part(-.271,.031,.079,.247,.668,.704),part(.271,.031,.079,.247,.668,.704),
 part(0,-.207,.49,.10,.50,.67),part(0,-.201,.49,.105,.67,.90),part(0,-.263,.49,.095,.90,1.09),part(0,-.269,.305,.065,1.105,1.232),
 // Five actual radial feet and caster wheels, instead of a solid floor box.
 ...Array.from({length:5},(_,i)=>{const a=i*72*Math.PI/180;return [part(Math.sin(a)*.151,Math.cos(a)*.151,.054,.315,.05,.15,i*72),part(Math.sin(a)*.297,Math.cos(a)*.297,.058,.062,.001,.063,i*72)]}).flat()
]
function deskParts(h:number):Part[]{return [
 part(0,0,1.9,.75,h-.048,h),part(0,-.16,1.56,.07,h-.12,h-.04),
 ...[-.73,.73].flatMap(x=>[part(x,0,.075,.085,.033,h-.08),part(x,0,.11,.59,0,.066)])
]}
function worldPart(p:Pose,v:Part):WorldPart{
 const a=p.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),r=a+v.rotation*Math.PI/180
 return {...v,x:p.x+v.x*c+v.z*s,z:p.z-v.x*s+v.z*c,c:Math.cos(r),s:Math.sin(r)}
}
function depth(a:WorldPart,b:WorldPart){
 // The 9 mm tolerance represents rounded upholstery/underside edges and excludes mere contact.
 if(Math.min(a.hi,b.hi)-Math.max(a.lo,b.lo)<=.009)return 0
 const dx=b.x-a.x,dz=b.z-a.z
 if(Math.hypot(dx,dz)>(Math.hypot(a.w,a.d)+Math.hypot(b.w,b.d))/2)return 0
 const axes=[[a.c,-a.s],[a.s,a.c],[b.c,-b.s],[b.s,b.c]]
 let result=Infinity
 for(const [x,z] of axes){const ar=(Math.abs(x*a.c-z*a.s)*a.w+Math.abs(x*a.s+z*a.c)*a.d)/2,br=(Math.abs(x*b.c-z*b.s)*b.w+Math.abs(x*b.s+z*b.c)*b.d)/2,d=ar+br-Math.abs(x*dx+z*dz);if(d<=1e-6)return 0;result=Math.min(result,d)}
 return result
}
function wallPenetration(p:WorldPart){
 const dx=(Math.abs(p.c)*p.w+Math.abs(p.s)*p.d)/2,dz=(Math.abs(p.s)*p.w+Math.abs(p.c)*p.d)/2
 return [Math.max(0,dx-p.x),Math.max(0,p.x+dx-ROOM.width),Math.max(0,dz-p.z),Math.max(0,p.z+dz-ROOM.length)]
}
function obstacleVolumes(layout:Layout,deskHeight:number,before=false):WorldPart[]{
 const result=deskParts(deskHeight).map(v=>worldPart(layout.desk,v))
 if(before){
  // Before: two separate volumes preserve the walking area beside the L-shaped chaise.
  const sofa={x:1.90,z:3.00,rotation:0};result.push(worldPart(sofa,part(0,0,1.62,.74,0,.86)),worldPart(sofa,part(.49,.50,.64,1.08,0,.64)))
  result.push(worldPart({x:1.924,z:.183,rotation:0},part(0,0,.306,.251,0,1.23)),worldPart({x:1.974,z:4.70,rotation:0},part(0,0,1.30,.45,0,1.85)))
 }else for(const i of ITEMS)if(!['desk','chair','rug','picture','ac'].includes(i.id))result.push(worldPart(layout[i.id],part(0,0,i.width,i.depth,0,i.height)))
 // The northeast column is a distinct physical obstacle.
 result.push(worldPart({x:(ROOM.notchX+ROOM.width)/2,z:ROOM.notchZ/2,rotation:0},part(0,0,ROOM.width-ROOM.notchX,ROOM.notchZ,0,ROOM.ceiling)))
 return result
}
export function chairCanTransition(layout:Layout,from:Pose,to:Pose,deskHeight=.76,before=false){
 const obstacles=obstacleVolumes(layout,deskHeight,before)
 for(const v of CHAIR_PARTS){const old=worldPart(from,v),next=worldPart(to,v),w0=wallPenetration(old),w1=wallPenetration(next)
  if(w1.some((d,i)=>d>w0[i]+1e-6))return false
  for(const obstacle of obstacles){const penetration=depth(next,obstacle);if(penetration>1e-6&&penetration>depth(old,obstacle)+1e-6)return false}
 }return true
}
export function moveChair(layout:Layout,from:Pose,dx:number,dz:number,deskHeight=.76,before=false):Pose{
 let current=from
 // Axis sliding and small substeps prevent tunneling and let the seat tuck under the desk.
 for(const [x,z] of [[dx,0],[0,dz]]){if(Math.abs(x)+Math.abs(z)<1e-8)continue;const steps=Math.max(1,Math.ceil(Math.hypot(x,z)/.015));for(let i=0;i<steps;i++){const next={...current,x:current.x+x/steps,z:current.z+z/steps};if(!chairCanTransition(layout,current,next,deskHeight,before))break;current=next}}
 return current
}
export function turnChair(layout:Layout,from:Pose,target:number,deskHeight=.76,before=false):Pose{
 let current=from;const delta=((target-from.rotation+540)%360)-180;if(Math.abs(delta)<.025)return current
 const steps=Math.max(1,Math.ceil(Math.abs(delta)/2))
 for(let i=1;i<=steps;i++){const next={...current,rotation:normalize(from.rotation+delta*i/steps)};if(!chairCanTransition(layout,current,next,deskHeight,before))break;current=next}
 return current
}

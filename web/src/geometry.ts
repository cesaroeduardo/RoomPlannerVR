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
export type ItemId = 'desk'|'chair'|'rug'|'console'|'cabinet'|'sofa'|'table'|'lamp'|'shelves'|'picture'|'ac'|'pcRack'
export type Pose = {x:number,z:number,rotation:number}
export type Layout=Record<ItemId,Pose>
export const ITEMS:{id:ItemId,name:string,width:number,depth:number,height:number}[]=[
{id:'desk',name:'Mesa elétrica',width:1.9,depth:.75,height:1.2},
{id:'chair',name:'Cadeira ergonômica',width:.66,depth:.66,height:1.25},
{id:'rug',name:'Tapete emborrachado',width:1.3,depth:2.4,height:.012},
{id:'console',name:'Móvel da janela',width:2.17,depth:.4,height:.8},
{id:'cabinet',name:'Armário 4 portas',width:1.6,depth:.6,height:2.5},
{id:'sofa',name:'Sofá 2 lugares',width:1.6,depth:.9,height:.85},
{id:'table',name:'Mesa lateral',width:.42,depth:.42,height:.52},
{id:'lamp',name:'Luminária de piso',width:.28,depth:.28,height:1.6},
{id:'shelves',name:'Prateleiras',width:1.9,depth:.23,height:.40},
{id:'picture',name:'Quadro',width:1.6,depth:.038,height:1},
{id:'ac',name:'Ar-condicionado',width:1,depth:.21,height:.29},
{id:'pcRack',name:'Estante dos dois computadores',width:.60,depth:.52,height:.72}]
const PREVIOUS_DEFAULT:Omit<Layout,'pcRack'>={
desk:{x:.375,z:2.13,rotation:90},chair:{x:1.04,z:2.13,rotation:-90},rug:{x:1.05,z:2.40,rotation:0},
console:{x:1.085,z:.2,rotation:0},cabinet:{x:2,z:4.62,rotation:180},sofa:{x:2.35,z:2.55,rotation:-90},
table:{x:2.52,z:3.66,rotation:0},lamp:{x:2.58,z:3.95,rotation:-90},shelves:{x:.115,z:2.13,rotation:90},picture:{x:2.78,z:2.55,rotation:-90},ac:{x:2.695,z:2.433,rotation:-90}}
export const DEFAULT_LAYOUT:Layout={
 desk:{x:.37500000000000006,z:1.8,rotation:90},chair:{x:.8500000000000001,z:1.75,rotation:270},rug:{x:1,z:1.8,rotation:0},
 console:{x:1.085,z:.2,rotation:0},cabinet:{x:2,z:4.62,rotation:180},sofa:{x:2.3499999999999996,z:1.8,rotation:270},
 table:{x:2.4000000000000004,z:3,rotation:0},lamp:{x:2.6500000000000004,z:3.25,rotation:270},
 shelves:{x:.115,z:1.8,rotation:90},picture:{x:2.7809999999999997,z:1.85,rotation:270},ac:{x:2.695,z:1.9000000000000001,rotation:270},
 pcRack:{x:.26,z:3.41,rotation:90}
}
export const LAYOUT_VERSION=3
export const LEGACY_STORAGE='roomplanner-2027-layout-v1'
export const PREVIOUS_STORAGE='roomplanner-2027-layout-v2'
export const STORAGE='roomplanner-2027-layout-v3'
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
  const pose={x:p.x,z:p.z,rotation:normalize(p.rotation)}
  if(!inside(id,pose))throw new Error('Móvel fora da sala: '+id)
  result[id]=pose
 }return result
}
/** Preserve edits from v1; upgrade only a previously untouched default. */
export function restoreLegacyLayout(data:unknown):Layout{
 const parsed=parseLayout(data)
 const untouched=Object.entries(PREVIOUS_DEFAULT).every(([id,p])=>{const q=parsed[id as ItemId];return Math.abs(p.x-q.x)<1e-6&&Math.abs(p.z-q.z)<1e-6&&normalize(p.rotation)===q.rotation})
 if(untouched)return DEFAULT_LAYOUT
 // Align unchanged legacy floating shelves with the desk; preserve intentionally moved shelves.
 const shelf=parsed.shelves,desk=parsed.desk
 if(Math.abs(shelf.x-.115)<1e-6&&Math.abs(shelf.z-2.13)<1e-6&&shelf.rotation===90&&desk.rotation===90&&Math.abs(desk.x-.375)<1e-6)
  return {...parsed,shelves:fit('shelves',{...shelf,z:desk.z})}
 return parsed
}
export const format=(v:number,digits=2)=>v.toLocaleString('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits})+' m'

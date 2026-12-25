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
{id:'picture',name:'Quadro',width:1.6,depth:.038,height:1},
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

/** Oriented floor footprints: SAT catches corner collisions during chair rotation. */
function overlapDepth(a:ItemId,ap:Pose,b:ItemId,bp:Pose):number{
 const vertices=(id:ItemId,p:Pose)=>{const it=ITEMS.find(i=>i.id===id)!,r=p.rotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return [-1,1].flatMap(x=>[-1,1].map(z=>[p.x+x*it.width/2*c+z*it.depth/2*s,p.z-x*it.width/2*s+z*it.depth/2*c]))}
 const A=vertices(a,ap),B=vertices(b,bp)
 const axes=[ap,bp].flatMap(p=>{const r=p.rotation*Math.PI/180;return [[Math.cos(r),-Math.sin(r)],[Math.sin(r),Math.cos(r)]]})
 let depth=Infinity
 for(const [x,z] of axes){const aa=A.map(p=>p[0]*x+p[1]*z),bb=B.map(p=>p[0]*x+p[1]*z);const amin=Math.min(...aa),amax=Math.max(...aa),bmin=Math.min(...bb),bmax=Math.max(...bb);const d=Math.min(amax-bmin,bmax-amin);if(d<=1e-6)return 0;depth=Math.min(depth,d)}
 return depth
}
export function chairCanTransition(layout:Layout,from:Pose,to:Pose){
 const old=clearances('chair',from),next=clearances('chair',to)
 if(Object.keys(old).some(k=>next[k as Side]<Math.min(0,old[k as Side])-1e-6))return false
 // Floor coverings and wall-mounted elements do not occupy the chair's floor volume.
 // Existing tucked-under-desk overlap may be escaped, but never made worse.
 return ITEMS.filter(i=>!['chair','rug','picture','ac'].includes(i.id)).every(i=>overlapDepth('chair',to,i.id,layout[i.id])<=overlapDepth('chair',from,i.id,layout[i.id])+1e-6)
}
export function moveChair(layout:Layout,from:Pose,dx:number,dz:number):Pose{
 let current=from
 // Axis sliding prevents sticking on a wall while moving diagonally.
 for(const [x,z] of [[dx,0],[0,dz]]){const next={...current,x:current.x+x,z:current.z+z};if(chairCanTransition(layout,current,next))current=next}
 return current
}
export function turnChair(layout:Layout,from:Pose,target:number):Pose{
 let current=from;const delta=((target-from.rotation+540)%360)-180,steps=Math.max(1,Math.ceil(Math.abs(delta)/3))
 for(let i=1;i<=steps;i++){const next={...current,rotation:normalize(from.rotation+delta*i/steps)};if(!chairCanTransition(layout,current,next))break;current=next}
 return current
}

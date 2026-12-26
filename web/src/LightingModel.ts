import {ROOM,type Vec} from './geometry.ts'
export type DaylightMode='day'|'sunset'|'night'
// The reference photograph looks north; the owner observes sunlight on the
// east side of the exterior and almost no direct sun inside the room.
// The time presets intentionally model shaded daylight, not a sunbeam.
const sky={
 day:{direction:'east',bias:.065,color:'#e5edf9',hemisphere:'#e4eaf5',ambient:[.065,.125],sky:[.13,.35],window:2.25,ray:.95,environment:[.085,.17],reflection:3.1},
 sunset:{direction:'west',bias:-.055,color:'#f0e5d9',hemisphere:'#e8e3ed',ambient:[.05,.085],sky:[.10,.24],window:1.15,ray:.48,environment:[.06,.105],reflection:1.8},
 night:{direction:'none',bias:0,color:'#a8bbdb',hemisphere:'#b7c6e2',ambient:[.035,.025],sky:[.045,.075],window:.12,ray:.035,environment:[.025,.035],reflection:.35}
} as const
export function daylightAperture(mode:DaylightMode){
 const w=ROOM.window,s=sky[mode]
 // A slight bias towards the brighter side of the sky, but all light remains
 // broad and inside the measured aperture. No hard directional emitter.
 const position:Vec=[w.x+w.width/2+s.bias,w.bottom+w.height/2,.11]
 return {position,width:w.width-.06-2*Math.abs(s.bias),height:w.height-.06,direction:s.direction,color:s.color,hemisphere:s.hemisphere,reflection:s.reflection}
}
/** Shaded window illumination follows the physical blind, not camera zoom. */
export function roomLightLevels(mode:DaylightMode,transmission:number,ceilingOn:boolean){
 const t=Math.min(1,Math.max(0,transmission)),s=sky[mode]
 return {
  ambient:s.ambient[0]+s.ambient[1]*t,
  hemisphere:s.sky[0]+s.sky[1]*t,
  sun:0,
  window:s.window*t,
  rayWindow:s.ray*t,
  ceilingArea:ceilingOn?20:0,
  ceilingDirect:ceilingOn?(mode==='night'?3.7:2.7):0,
  environment:s.environment[0]+s.environment[1]*t+(ceilingOn?.055:0)
 }
}

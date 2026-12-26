import {ROOM,type Vec} from './geometry.ts'
export type DaylightMode='day'|'sunset'|'night'
export const SUN_TARGET:Vec=[1.4,.45,2.6]
/** Position the directional light so its central ray crosses the measured
 * north window, not the ceiling. Lower sun in the evening. */
export function sunlightPosition(mode:DaylightMode):Vec{
 const a=SUN_TARGET,window=ROOM.window
 const x=window.x+window.width*(mode==='sunset'?.72:.49)
 const y=window.bottom+window.height*(mode==='day'?.62:mode==='sunset'?.27:.40)
 const scale=3
 return [a[0]+(x-a[0])*scale,a[1]+(y-a[1])*scale,a[2]*(1-scale)]
}
/** Indirect window light follows the physical blind, not the camera. */
export function roomLightLevels(mode:DaylightMode,transmission:number,ceilingOn:boolean){
 const t=Math.min(1,Math.max(0,transmission)),night=mode==='night'
 return {
  ambient:night?.075+.035*t:.085+.16*t,
  hemisphere:(mode==='day'?1.1:mode==='sunset'?.9:.48)*(.15+.40*t),
  // Direct sun is occluded by actual window frames and slats in the shadow pass.
  sun:(mode==='day'?2.6:mode==='sunset'?1.7:.065)*(.30+.70*t),
  window:(night?.16:mode==='day'?3.0:1.95)*t,
  ceilingArea:ceilingOn?20:0,
  ceilingDirect:ceilingOn?(night?3.7:2.7):0,
  environment:(night?.045:.10)+(night?.035:.20)*t+(ceilingOn?.055:0)
 }
}

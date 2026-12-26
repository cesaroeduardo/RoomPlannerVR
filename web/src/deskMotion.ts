export const DESK_PRESETS=[.74,1.18] as const
export function nextDeskPreset(height:number){return height<(.74+1.18)/2?1.18:.74}
export function deskTravelSeconds(from:number,to:number){return Math.max(.28,Math.abs(to-from)/.13)}
export function deskHeightAt(from:number,to:number,progress:number){
 const u=Math.max(0,Math.min(1,progress)),ease=u*u*(3-2*u)
 return u===1?to:from+(to-from)*ease
}

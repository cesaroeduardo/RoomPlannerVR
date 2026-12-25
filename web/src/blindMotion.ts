export type BlindMotion={lift:number,tilt:number}
export const SLAT_COUNT=25
export const CLOSED_TILT=1.46
const clamp=(v:number)=>Math.min(1,Math.max(0,v))
const ease=(from:number,to:number,rate:number,dt:number)=>{const v=from+(to-from)*(1-Math.exp(-rate*dt));return Math.abs(v-to)<.002?to:v}
export function advanceBlind(state:BlindMotion,target:number,dt:number):BlindMotion{
 target=clamp(target);dt=Math.min(.08,Math.max(0,dt));let lift=state.lift,tilt=state.tilt
 if(target>0){
  tilt=ease(tilt,0,15,dt)
  if(tilt<.055)lift=ease(lift,target,5,dt)
 }else{
  lift=ease(lift,0,5,dt)
  if(lift===0)tilt=ease(tilt,CLOSED_TILT,12,dt)
  else tilt=ease(tilt,0,15,dt)
 }
 return {lift,tilt}
}
/** Raise the bottom rail; lower slats stack against it while upper slats stay put. */
export function blindSlatDistance(i:number,lift:number,height:number){
 const turns=SLAT_COUNT-1,pitch=(height-.055)/turns,stack=.008,rail=turns*(pitch+(stack-pitch)*clamp(lift))
 return Math.max(0,Math.min(i*pitch,rail-(turns-i)*stack))
}
/** Closed slats admit a little reflected daylight; lifted aperture controls the rest. */
export function blindTransmission(lift:number,tilt:number){
 return clamp(lift+(1-lift)*(.045+.68*Math.max(0,Math.cos(tilt))))
}

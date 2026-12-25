export const DOG_TIME={prep:6,takeoff:6.85,land:7.6,circles:10.2,hold:11.5,exit:12.3,exitLand:13.05,end:19} as const
export const JUMP_APPROACH=.92
export const REST_FRONT_DISTANCE=.09
export const CIRCLE_RADIUS=.105
const smooth=(a:number,b:number,v:number)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
/** Lift first; clear the furniture before crossing its front edge. On descent, move away first. */
export function dogLeap(u:number,startY:number,endY:number){
 u=Math.min(1,Math.max(0,u));const up=endY>startY
 const travel=up?smooth(.18,.94,u):smooth(.02,.82,u)
 const elevation=up?smooth(0,1,u):smooth(.40,1,u)
 const y=startY+(endY-startY)*elevation+Math.sin(Math.PI*u)*(up?.38:.19)
 return {travel,y}
}
export function dogCircle(u:number){const t=Math.min(1,Math.max(0,u)),angle=t*Math.PI*4;return {angle,x:CIRCLE_RADIUS*(1-Math.cos(angle)),z:-CIRCLE_RADIUS*Math.sin(angle)}}

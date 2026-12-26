export const DOG_TIME={start:-3,prep:6,takeoff:6.85,land:7.6,circles:10.2,hold:11.5,exit:12.3,exitLand:13.05,end:22} as const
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

/** The corridor runs parallel to the south wall; turn towards the opening,
 * then retrace the bend when leaving. The doorway remains at x=.49. */
export const CORRIDOR_ENTER=[{t:DOG_TIME.start,p:[3.65,0,5.78]},{t:-1.9,p:[1.95,0,5.78]},{t:-.85,p:[.62,0,5.72]},{t:0,p:[.49,0,5.18]}] as const
export const CORRIDOR_EXIT=[{t:19,p:[.49,0,5.18]},{t:19.85,p:[.62,0,5.72]},{t:20.9,p:[1.95,0,5.78]},{t:DOG_TIME.end,p:[3.65,0,5.78]}] as const

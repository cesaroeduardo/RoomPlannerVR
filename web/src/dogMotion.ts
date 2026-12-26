export const DOG_TIME={start:-2.2,prep:6,takeoff:6.85,land:7.6,circles:9.45,hold:11.5,exit:12.3,exitLand:13.05,end:21.2} as const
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
export function dogCircle(u:number){const t=Math.min(1,Math.max(0,u)),angle=smooth(0,1,t)*Math.PI*2;return {angle,x:CIRCLE_RADIUS*(1-Math.cos(angle)),z:-CIRCLE_RADIUS*Math.sin(angle)}}

/** A single walking loop with its tangent aligned to the arrival and
 * resting headings. The root approaches a stop before the paws fold. */
export function dogCirclePose(u:number,arrival:number,rest:number){
 const t=Math.max(0,Math.min(1,u)),d=Math.atan2(Math.sin(rest-arrival),Math.cos(rest-arrival))
 const point=(v:number)=>{const s=smooth(0,1,v),circle=dogCircle(v),r=arrival+d*s-Math.PI,c=Math.cos(r),k=Math.sin(r);return {x:circle.x*c+circle.z*k,z:-circle.x*k+circle.z*c,angle:circle.angle}}
 const p=point(t),a=point(Math.max(0,t-.002)),b=point(Math.min(1,t+.002))
 const yaw=t<.002?arrival:t>.998?rest:Math.atan2(b.x-a.x,b.z-a.z)
 return {...p,yaw,gait:Math.min(1,Math.sin(Math.PI*t)*1.7)}
}
export function dogSettle(u:number){
 const t=Math.max(0,Math.min(1,u))
 return {front:smooth(0,.54,t),rear:smooth(.27,.83,t),curl:smooth(.13,1,t),body:smooth(.08,.89,t)}
}
/** The corridor runs parallel to the south wall; turn towards the opening,
 * then retrace the bend when leaving. The doorway remains at x=.49. */
export const CORRIDOR_ENTER=[{t:DOG_TIME.start,p:[2.12,0,5.54]},{t:-1.45,p:[1.35,0,5.54]},{t:-.65,p:[.62,0,5.49]},{t:0,p:[.49,0,5.18]}] as const
export const CORRIDOR_EXIT=[{t:19,p:[.49,0,5.18]},{t:19.65,p:[.62,0,5.49]},{t:20.45,p:[1.35,0,5.54]},{t:DOG_TIME.end,p:[2.12,0,5.54]}] as const

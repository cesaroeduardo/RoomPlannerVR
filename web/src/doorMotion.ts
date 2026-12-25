/** Smooth, monotonic hinge easing with zero velocity at both ends. */
export function hingeAngle(from:number,to:number,elapsed:number,duration:number,delay=0){
 if(duration<=0)return to
 const t=Math.min(1,Math.max(0,(elapsed-delay)/duration))
 const eased=t*t*(3-2*t)
 return t===1?to:from+(to-from)*eased
}
export function hingeDuration(from:number,to:number,fullDuration:number){
 if(from===to)return 0
 return Math.max(.14,fullDuration*Math.min(1,Math.abs(to-from)/(Math.PI/2)))
}

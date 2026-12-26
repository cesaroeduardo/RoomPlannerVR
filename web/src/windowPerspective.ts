/**
 * Treat the supplied photo as a virtual plane beyond the actual glazing.
 * The view is the intersection of the eye-to-window rays with that plane.
 * Only the available photograph can be sampled, so compress the excursion
 * near its edges instead of repeating, stretching or inventing buildings.
 */
export const WINDOW_VIEW={z:-.10,width:1.48,height:1.33,centerX:.865,centerY:1.606,referenceDistance:2.4,virtualDepth:1.6,referenceCrop:.78,verticalFraming:.66} as const
type Eye={x:number,y:number,z:number}
export type WindowProjection={u:number,v:number,scale:number}
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n))
const neutral=():WindowProjection=>({u:(1-WINDOW_VIEW.referenceCrop)/2,v:(1-WINDOW_VIEW.referenceCrop)*(1-WINDOW_VIEW.verticalFraming),scale:WINDOW_VIEW.referenceCrop})
function boundedCenter(base:number,delta:number,scale:number){
 const lo=scale/2+.001,hi=1-scale/2-.001
 const c=clamp(base,lo,hi),room=delta>=0?hi-c:c-lo
 return room>0?c+room*Math.tanh(delta/room):c
}
export function windowProjection(eye:Eye,orthographic=false):WindowProjection{
 const p=WINDOW_VIEW,dist=eye.z-p.z
 if(orthographic||dist<=0||!Number.isFinite(eye.x+eye.y+eye.z))return neutral()
 // The virtual plane stays parallel to the glass. Its projected coverage
 // grows as a viewer approaches the window, and shrinks farther back.
 const distance=Math.max(.32,dist),gain=p.referenceCrop/(1+p.virtualDepth/p.referenceDistance)
 const scale=clamp(gain*(1+p.virtualDepth/distance),.53,.86)
 const dx=-(eye.x-p.centerX)*p.virtualDepth/distance*gain/p.width
 const dy=-(eye.y-p.centerY)*p.virtualDepth/distance*gain/p.height
 const cx=boundedCenter(.5,dx,scale)
 const cy=boundedCenter(.5-(1-p.referenceCrop)*(p.verticalFraming-.5),dy,scale)
 return {u:cx-scale/2,v:cy-scale/2,scale}
}

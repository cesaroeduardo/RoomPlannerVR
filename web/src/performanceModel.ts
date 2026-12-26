export type RenderMode='auto'|'fluid'|'quality'
export type FrameStats={fps:number,refresh:number,dpr:number}
export const cap=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n))
export function limits(mobile:boolean,mode:RenderMode){
 return mobile?mode==='fluid'?{min:.50,start:.70,max:.90}:mode==='quality'?{min:.55,start:1.5,max:1.5}:{min:.55,start:.85,max:1.15}
 :mode==='fluid'?{min:.65,start:.9,max:1.15}:mode==='quality'?{min:.65,start:1.5,max:1.5}:{min:.65,start:1.10,max:1.5}
}
/** RAF measurements, never the display's advertised specification. */
export function frameStats(seconds:number[]){
 const valid=seconds.filter(v=>v>0&&v<2)
 if(!valid.length)return {fps:0,refresh:60}
 const ordered=[...valid].sort((a,b)=>a-b),q=ordered[Math.floor(ordered.length*.12)]
 return {fps:Math.round(valid.length/valid.reduce((a,b)=>a+b,0)),refresh:q<.012?120:60}
}
export function adjustedDpr(dpr:number,fps:number,target:number,stable:number,mobile:boolean,mode:RenderMode){
 const q=limits(mobile,mode)
 // Quality is fixed at maximum unless a sustained measurement drops below 15.
 // Restore it slowly only with ample headroom; the saved preference is never changed.
 if(mode==='quality'){
  if(fps>0&&fps<15)return cap(Math.round((dpr-.20)*100)/100,q.min,q.max)
  if(fps>=35&&stable>=5)return cap(Math.round((dpr+.10)*100)/100,q.min,q.max)
  return cap(dpr,q.min,q.max)
 }
 if(fps<target*.85)return cap(Math.round((dpr-.10)*100)/100,q.min,q.max)
 if(fps>=target*.97&&stable>=3)return cap(Math.round((dpr+.05)*100)/100,q.min,q.max)
 return cap(dpr,q.min,q.max)
}

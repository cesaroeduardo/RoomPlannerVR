/** Meter-scale irradiance grid. Small enough for mobile WebGL2 devices. */
export const PROBE_SIZE=[13,12,22] as const
export const PROBE_BOUNDS=[2.8,2.586,4.92] as const
export type ProbeInput={positions:Float32Array,indices:Uint32Array,colors:Float32Array,windowPower:number,ceilingPower:number}
export function probeCoord(i:number,n:number,extent:number){return i/(n-1)*extent}
export function probeDirections(n:number){
 return Array.from({length:n},(_,i)=>{const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),theta=i*Math.PI*(3-Math.sqrt(5));return [Math.cos(theta)*r,y,Math.sin(theta)*r] as const})
}

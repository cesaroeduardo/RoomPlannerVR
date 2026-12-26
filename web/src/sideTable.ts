import type {Vec} from './geometry.ts'
export const SIDE_TABLE={radius:.21,height:.528,topY:.510,topThickness:.036,baseRadius:.164,topRingRadius:.184,legRadius:.0045,count:16} as const
/** Ring-base cage, with individual wire legs meeting the circular top frame. */
export function sideTableFrame(){
 const t=SIDE_TABLE
 return Array.from({length:t.count},(_,i)=>{
  const a=i*2*Math.PI/t.count,b=a+(i%2===0?.055:-.055)
  return {a:[Math.cos(a)*t.baseRadius,.010,Math.sin(a)*t.baseRadius] as Vec,b:[Math.cos(b)*t.topRingRadius,t.topY-t.topThickness/2,Math.sin(b)*t.topRingRadius] as Vec}
 })
}

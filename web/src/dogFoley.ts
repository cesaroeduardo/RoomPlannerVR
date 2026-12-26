import {DOG_TIME as T} from './dogMotion.ts'
export type DogFoleyEvent='step'|'sniff'|'land'
const sniffs=[2.07,2.28,3.56,3.77,4.78,4.97,5.58,5.78]
/** The animation uses sin(t*15) for each diagonal pair of paws. Each
 * half-wave crossing puts the opposite pair down on the tiled floor. */
export function dogFoleyEvents(previous:number,current:number,onFloor:boolean,inside:boolean,walk:boolean,entering:boolean):DogFoleyEvent[]{
 if(!inside||!Number.isFinite(previous)||Math.abs(current-previous)>.25)return []
 const events:DogFoleyEvent[]=[]
 if(onFloor&&walk&&Math.floor(previous*15/Math.PI)!==Math.floor(current*15/Math.PI))events.push('step')
 if(onFloor&&previous<T.exitLand&&current>=T.exitLand)events.push('land')
 if(onFloor&&entering&&sniffs.some(t=>previous<t&&current>=t))events.push('sniff')
 return events
}
/** Soft head dips, synced to the sniff clusters. */
export function sniffDip(t:number){
 if(t>T.prep)return 0
 const distance=Math.min(...sniffs.map(s=>Math.abs(t-s)))
 return Math.max(0,1-distance/.16)*.16
}

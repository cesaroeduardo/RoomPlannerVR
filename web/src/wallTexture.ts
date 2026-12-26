import type {Vec} from './geometry.ts'
export const CONCRETE_TEXTURE_SIZE=1024
export const CONCRETE_REPEAT_METERS=5.5
/** World-aligned, equal-metre UVs prevent stretching on narrow wall faces. */
export function concreteUV(point:Vec,normal:Vec):[number,number]{
 const [x,y,z]=point,m=CONCRETE_REPEAT_METERS
 if(Math.abs(normal[0])>.5)return [z/m+.02,y/m+.25]
 if(Math.abs(normal[1])>.5)return [x/m+.05,z/m+.02]
 return [x/m+.05,y/m+.25]
}
const wrap=(x:number,n:number)=>((x%n)+n)%n
const fract=(n:number)=>n-Math.floor(n)
const rand=(x:number,y:number,seed:number)=>fract(Math.sin(x*127.1+y*311.7+seed*71.9)*43758.5453)
/** Periodic smooth noise so opposing edges meet without a visible stripe. */
export function seamlessNoise(u:number,v:number,nx:number,ny:number,seed=0){
 const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,s=a*a*(3-2*a),t=b*b*(3-2*b)
 const sample=(x:number,y:number)=>rand(wrap(x,nx),wrap(y,ny),seed)
 const lo=sample(i,j)*(1-s)+sample(i+1,j)*s,hi=sample(i,j+1)*(1-s)+sample(i+1,j+1)*s
 return lo*(1-t)+hi*t
}

import * as THREE from 'three'
export type MaterialKind='wood'|'fabric'|'paint'|'concrete'|'rubber'|'metal'|'plastic'|'ceramic'
type Maps={color:THREE.CanvasTexture,bump:THREE.CanvasTexture,roughness:number,bumpScale:number}
const cache=new Map<string,Maps>()
const fract=(n:number)=>n-Math.floor(n)
const hash=(x:number,y:number)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453)
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function noise(x:number,y:number){const i=Math.floor(x),j=Math.floor(y);const fx=x-i,fy=y-j;const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}
function makeTexture(data:Uint8ClampedArray,n:number,srgb:boolean,repeat:number){
 const c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d')!.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>,n,n),0,0)
 const t=new THREE.CanvasTexture(c);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=4;return t
}
export function materialMaps(kind:MaterialKind):Maps{
 const found=cache.get(kind);if(found)return found
 const n=512,col=new Uint8ClampedArray(n*n*4),bump=new Uint8ClampedArray(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,i=(y*n+x)*4,grain=hash(x,y),soft=noise(u*45,v*45);let value=0.96,h=.5
  if(kind==='wood'){
   // Growth rings and fine longitudinal grain, with gently warped knots.
   const bend=(noise(u*4,v*7)-.5)*.065+Math.sin(u*10+v*8)*.008
   const ring=Math.sin((v+bend)*Math.PI*2*18),fine=Math.sin((v+bend*.50)*Math.PI*2*110)
   const pore=Math.pow(Math.max(0,Math.sin((v+bend*.3)*Math.PI*2*160)),8)
   value=.88+ring*.065+fine*.018+(noise(u*18,v*75)-.5)*.055-pore*.09+grain*.012
   h=.52+ring*.09+fine*.045-pore*.12
  }else if(kind==='fabric'){
   const w=Math.cos(u*Math.PI*2*92),f=Math.cos(v*Math.PI*2*92),weave=(w*f+1)/2
   value=.91+weave*.075+(grain-.5)*.045+(soft-.5)*.045
   h=.38+weave*.24+grain*.07
  }else if(kind==='rubber'){
   const q=Math.pow(Math.sin(u*Math.PI*2*56)*Math.sin(v*Math.PI*2*56),2)
   value=.88+q*.07+grain*.04;h=.42+q*.17
  }else if(kind==='concrete'){
   // Large irregular overlapping trowel clouds, warped directional swipes, fine pores.
   const warpX=u+(noise(u*3.3,v*4.1)-.5)*.20,warpY=v+(noise(u*4.7+13,v*3.7)-.5)*.17
   const clouds=noise(warpX*4.2,warpY*5.0),streak=noise((warpX+warpY*.60)*15,(warpY-warpX*.33)*4.7)
   const fine=noise(warpX*26,warpY*30),ridge=1-Math.abs(2*streak-1),sweep=Math.pow(ridge,7)
   value=.91+(clouds-.5)*.17+(streak-.5)*.065+(fine-.5)*.035-sweep*.025+(grain-.5)*.023
   h=.50+(clouds-.5)*.13+(streak-.5)*.10+(fine-.5)*.065-sweep*.035+(grain-.5)*.05
  }else if(kind==='paint'){
   value=.98+(soft-.5)*.014+(grain-.5)*.012;h=.49+(soft-.5)*.035+(grain-.5)*.035
  }else if(kind==='ceramic'){value=.91+(soft-.5)*.1+(grain-.5)*.03;h=.5+(soft-.5)*.14}
  else if(kind==='metal'){value=.96+Math.sin(v*1600)*.012+(grain-.5)*.025;h=.5+(grain-.5)*.035}
  else {value=.97+(grain-.5)*.027;h=.5+(grain-.5)*.06}
  for(let j=0;j<3;j++){col[i+j]=Math.max(0,Math.min(255,Math.round(value*255)));bump[i+j]=Math.round(h*255)}
  col[i+3]=bump[i+3]=255
 }
 const roughness={wood:.55,fabric:.98,paint:.92,concrete:.95,rubber:.95,metal:.43,plastic:.66,ceramic:.72}[kind]
 const bumpScale={wood:.003,fabric:.0012,paint:.0003,concrete:.0014,rubber:.0017,metal:.0004,plastic:.0006,ceramic:.0011}[kind]
 const repeat={wood:1,fabric:3,paint:3,concrete:1,rubber:3,metal:2,plastic:2,ceramic:1}[kind]
 const maps={color:makeTexture(col,n,true,repeat),bump:makeTexture(bump,n,false,repeat),roughness,bumpScale};cache.set(kind,maps);return maps
}

import * as THREE from 'three'
/** Addit President: tapered high back, lumbar curve and independent mesh headrest.
 * Dimensions in metres, based on the reference product and fitted to the
 * existing planner chair footprint. +Z is the seated person's forward axis. */
export const ADDIT_BACK_ROWS=[
 [.514,-.232,.171],[.535,-.218,.217],[.575,-.192,.229],
 [.655,-.169,.232],[.765,-.177,.232],[.90,-.219,.234],
 [1.017,-.268,.232],[1.060,-.282,.220],[1.075,-.284,.197]
] as const
export const ADDIT_HEAD_ROWS=[
 [1.115,-.251,.107],[1.127,-.259,.134],[1.167,-.276,.142],
 [1.207,-.266,.134],[1.222,-.252,.112]
] as const
type Row=readonly [number,number,number]
/** Two smooth surfaces share the same actual perimeter. UVs represent a
 * fabric sheet, not an opaque slab; frame encloses the holes on both sides. */
export function chairPanel(rows:readonly Row[],bow:number,rail:number){
 const profile=new THREE.CatmullRomCurve3(rows.map(([y,z,x])=>new THREE.Vector3(x,y,z)),false,'centripetal')
 const ny=32,nx=14,positions:number[]=[],uv:number[]=[],indices:number[]=[],left:THREE.Vector3[]=[],right:THREE.Vector3[]=[]
 const point=(r:THREE.Vector3,u:number)=>new THREE.Vector3(r.x*u,r.y,r.z-bow*(1-u*u))
 for(let j=0;j<=ny;j++){
  const r=profile.getPoint(j/ny);left.push(point(r,-1));right.push(point(r,1))
  for(let i=0;i<=nx;i++){const p=point(r,i/nx*2-1);positions.push(p.x,p.y,p.z);uv.push(i/nx,(r.y-rows[0][0])/(rows.at(-1)![0]-rows[0][0]))
   if(j<ny&&i<nx){const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,a+1,b,b,a+1,b+1)}
  }
 }
 const bottom=profile.getPoint(0),top=profile.getPoint(1)
 const points=[...left,...Array.from({length:7},(_,i)=>point(top,-1+(i+1)*.25)),...right.reverse(),...Array.from({length:7},(_,i)=>point(bottom,1-(i+1)*.25))]
 const fabric=new THREE.BufferGeometry()
 fabric.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));fabric.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));fabric.setIndex(indices);fabric.computeVertexNormals()
 const frame=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true,'centripetal'),88,rail,8,true)
 return {fabric,frame}
}
/** One repeating textile cell. Green is the alpha-map channel in Three.js.
 * Filtered mipmaps keep the fine open weave from shimmering at a distance. */
export function chairWeave(repeatX:number,repeatY:number){
 const size=32,pixels=new Uint8Array(size*size*4)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=Math.min(x,size-x),dy=Math.min(y,size-y),fiber=Math.max(Math.max(0,Math.min(1,(6.4-dx)/1.6)),Math.max(0,Math.min(1,(6.4-dy)/1.6)))
  const value=Math.round(fiber*255),i=(y*size+x)*4
  pixels[i]=pixels[i+1]=pixels[i+2]=value;pixels[i+3]=255
 }
 const texture=new THREE.DataTexture(pixels,size,size)
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeatX,repeatY);texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.anisotropy=4;texture.needsUpdate=true
 return texture
}

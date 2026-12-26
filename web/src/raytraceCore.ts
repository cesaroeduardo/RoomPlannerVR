import * as THREE from 'three'
import {MeshBVH,CENTER} from 'three-mesh-bvh'
import {PROBE_SIZE,PROBE_BOUNDS,probeCoord,probeDirections,type ProbeInput} from './raytraceModel.ts'
/** Actual triangle ray tracing: ambient visibility and one diffuse bounce. */
function* traceSlices(d:ProbeInput):Generator<number,Uint8Array,void>{
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.BufferAttribute(d.positions,3));g.setAttribute('color',new THREE.BufferAttribute(d.colors,3));g.setIndex(new THREE.BufferAttribute(d.indices,1))
  const bvh=new MeshBVH(g,{strategy:CENTER,maxLeafTris:12}),[nx,ny,nz]=PROBE_SIZE,[w,h,l]=PROBE_BOUNDS,rgba=new Uint8Array(nx*ny*nz*4)
  const origin=new THREE.Vector3(),ray=new THREE.Ray(),shadow=new THREE.Ray(),v=new THREE.Vector3(),normal=new THREE.Vector3(),hitPoint=new THREE.Vector3(),rgb=new THREE.Vector3(),target=new THREE.Vector3()
  const dirs=probeDirections(18).map(p=>new THREE.Vector3(...p)),maxDistance=1.05
  const emitters=[{p:[.865,1.60,.11],power:d.windowPower,color:[.91,.95,1]},{p:[1.154,2.45,2.443],power:d.ceilingPower,color:[1,.86,.69]}]
  try{
  yield .05
  for(let z=0;z<nz;z++){for(let y=0;y<ny;y++){for(let x=0;x<nx;x++){
   origin.set(probeCoord(x,nx,w),probeCoord(y,ny,h),probeCoord(z,nz,l));let blocked=0;rgb.set(0,0,0)
   for(const dir of dirs){
    ray.set(origin,dir);const hit=bvh.raycastFirst(ray,THREE.DoubleSide,.024,maxDistance)
    if(!hit||!hit.face)continue
    const weight=Math.pow(Math.max(0,1-hit.distance/maxDistance),1.65);blocked+=weight
    const i=hit.face.a*3
    normal.copy(hit.face.normal);if(normal.dot(dir)>0)normal.negate()
    hitPoint.copy(hit.point).addScaledVector(normal,.018)
    for(const light of emitters){
     if(light.power<=0)continue
     target.set(light.p[0],light.p[1],light.p[2]);v.subVectors(target,hitPoint);const length=v.length();if(length<.045)continue
     v.multiplyScalar(1/length);const cosine=Math.max(0,normal.dot(v));if(cosine<.035)continue
     shadow.set(hitPoint,v)
     if(bvh.raycastFirst(shadow,THREE.DoubleSide,.012,Math.max(.012,length-.045)))continue
     const power=weight*cosine*light.power/(.55+length*length)
     rgb.x+=d.colors[i]*light.color[0]*power;rgb.y+=d.colors[i+1]*light.color[1]*power;rgb.z+=d.colors[i+2]*light.color[2]*power
    }
   }
   const p=((z*ny+y)*nx+x)*4,occ=Math.max(.33,1-.90*blocked/dirs.length)
   rgba[p]=Math.min(255,Math.round(rgb.x/dirs.length*255));rgba[p+1]=Math.min(255,Math.round(rgb.y/dirs.length*255));rgba[p+2]=Math.min(255,Math.round(rgb.z/dirs.length*255));rgba[p+3]=Math.round(occ*255)
  }
   yield .05+.95*(z*ny+y+1)/(nz*ny)
  }}
  return rgba
  }finally{g.dispose()}
}

/** Synchronous path for the isolated worker. */
export function traceProbes(d:ProbeInput,onProgress?:(ratio:number)=>void){
 const slices=traceSlices(d)
 try{let step=slices.next();while(!step.done){onProgress?.(step.value);step=slices.next()}return step.value}
 finally{slices.return(undefined as never)}
}

/** Safari can reject a Worker even when WebGL2 is available. Run the same
 * rays cooperatively on the main thread, yielding to input and rendering. */
export async function traceProbesCooperative(d:ProbeInput,onProgress?:(ratio:number)=>void,aborted:()=>boolean=()=>false){
 const slices=traceSlices(d)
 try{
  let step=slices.next(),budget=performance.now()
  while(!step.done){
   if(aborted())throw new Error('Cálculo cancelado')
   onProgress?.(step.value)
   if(performance.now()-budget>=9){await new Promise<void>(resolve=>setTimeout(resolve,0));budget=performance.now();if(aborted())throw new Error('Cálculo cancelado')}
   step=slices.next()
  }
  return step.value
 }finally{slices.return(undefined as never)}
}

import {useEffect,useRef,useState} from 'react'
import {useThree} from '@react-three/fiber'
import * as THREE from 'three'
import {StagePainted} from './SceneLoading'
import RayWorker from './raytrace.worker?worker'
import {PROBE_SIZE,PROBE_BOUNDS,type ProbeInput} from './raytraceModel'

/** Capture the actual static room triangles. Hidden cutaway surfaces
 * participate, but translucent glass and the animated dog do not. */
function capture(scene:THREE.Scene,windowPower:number,ceilingPower:number):ProbeInput{
 scene.updateMatrixWorld(true)
 const meshes:THREE.Mesh[]=[]
 scene.traverseVisible(o=>{
  const m=o as THREE.Mesh;if(!m.isMesh||(m as THREE.InstancedMesh).isInstancedMesh||!m.geometry?.attributes.position)return
  if(!m.castShadow&&!m.name.startsWith('Piso'))return
  for(let parent:{name:string,parent:any}|null=m;parent;parent=parent.parent)if(parent.name==='isabella-dapple-dachshund')return
  const mat=Array.isArray(m.material)?m.material[0]:m.material
  if(!mat||mat.transparent&&mat.opacity<.9)return
  meshes.push(m)
 })
 let vertices=0,triIndices=0
 for(const m of meshes){const g=m.geometry;vertices+=g.attributes.position.count;triIndices+=g.index?.count??g.attributes.position.count}
 const positions=new Float32Array(vertices*3),colors=new Float32Array(vertices*3),indices=new Uint32Array(triIndices),v=new THREE.Vector3(),fallback=new THREE.Color(.5,.5,.5)
 let offset=0,io=0
 for(const m of meshes){
  const g=m.geometry,pos=g.attributes.position,mat=(Array.isArray(m.material)?m.material[0]:m.material) as THREE.MeshStandardMaterial,col=mat.color??fallback
  for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld);const i=(offset+j)*3;positions[i]=v.x;positions[i+1]=v.y;positions[i+2]=v.z;colors[i]=col.r;colors[i+1]=col.g;colors[i+2]=col.b}
  if(g.index)for(let j=0;j<g.index.count;j++)indices[io++]=offset+g.index.getX(j)
  else for(let j=0;j<pos.count;j++)indices[io++]=offset+j
  offset+=pos.count
 }
 return {positions,colors,indices,windowPower,ceilingPower}
}
function applyProbes(scene:THREE.Scene,texture:THREE.Data3DTexture){
 const materials=new Set<THREE.MeshStandardMaterial>(),restore:(()=>void)[]=[]
 scene.traverse(o=>{if(!(o as THREE.Mesh).isMesh)return;for(const m of Array.isArray((o as THREE.Mesh).material)?(o as THREE.Mesh).material as THREE.Material[]:[(o as THREE.Mesh).material as THREE.Material])if((m as THREE.MeshStandardMaterial).isMeshStandardMaterial)materials.add(m as THREE.MeshStandardMaterial)})
 const dims=new THREE.Vector3(...PROBE_SIZE),bounds=new THREE.Vector3(...PROBE_BOUNDS)
 for(const m of materials){
  const prior=m.onBeforeCompile,priorKey=m.customProgramCacheKey
  m.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer)
   shader.uniforms.roomIrradiance={value:texture};shader.uniforms.roomBounds={value:bounds};shader.uniforms.roomProbeSize={value:dims};shader.uniforms.roomWallSurface={value:m.userData.roomWallSurface?1:0}
   shader.vertexShader='varying vec3 roomWorldPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 roomLocal = vec4( transformed, 1.0 );
   #ifdef USE_INSTANCING
    roomLocal = instanceMatrix * roomLocal;
   #endif
   roomWorldPosition = (modelMatrix * roomLocal).xyz;`)
   shader.fragmentShader='varying vec3 roomWorldPosition;\nuniform highp sampler3D roomIrradiance;\nuniform vec3 roomBounds;\nuniform vec3 roomProbeSize;\nuniform float roomWallSurface;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   // Keep ray sampling independent of the wall's fine relief normal.
   vec3 roomNormal = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
   vec3 roomSample = roomWorldPosition + roomNormal * mix(0.105,0.20,roomWallSurface);
   vec3 roomRaw = roomSample / roomBounds;
   vec3 roomNormalized = clamp(roomRaw, vec3(0.0), vec3(1.0));
   vec3 roomUVW = (roomNormalized * (roomProbeSize - 1.0) + 0.5) / roomProbeSize;
   vec4 roomProbe = texture(roomIrradiance, roomUVW);
   if(roomWallSurface > 0.5){
    vec3 roomNext = clamp((roomSample + roomNormal * 0.15)/roomBounds,vec3(0.0),vec3(1.0));
    roomProbe = mix(roomProbe,texture(roomIrradiance,(roomNext*(roomProbeSize-1.0)+0.5)/roomProbeSize),0.42);
   }
   // Exterior faces must not leak interpolated indoor lighting.
   if(any(lessThan(roomRaw,vec3(-0.015))) || any(greaterThan(roomRaw,vec3(1.015)))) roomProbe=vec4(0.0,0.0,0.0,1.0);
   reflectedLight.indirectDiffuse *= mix(1.0, roomProbe.a, mix(0.82,0.64,roomWallSurface));
   reflectedLight.indirectSpecular *= mix(1.0, roomProbe.a, 0.44);
   reflectedLight.indirectDiffuse += diffuseColor.rgb * roomProbe.rgb * 0.14;`)
  }
  m.customProgramCacheKey=function(){return priorKey.call(this)+'|room-ray-probes-v2'}
  m.needsUpdate=true
  restore.push(()=>{m.onBeforeCompile=prior;m.customProgramCacheKey=priorKey;m.needsUpdate=true})
 }
 return ()=>restore.forEach(fn=>fn())
}
export default function RayTraceRig({signature,windowPower,ceilingPower,onStatus,onProgress,onReady,initial}:{signature:string,windowPower:number,ceilingPower:number,onStatus:(s:string)=>void,onProgress:(n:number)=>void,onReady:()=>void,initial:boolean}){
 const {scene,gl}=useThree(),cleanup=useRef<(()=>void)|null>(null),failed=useRef(false),preferCooperative=useRef(false),[paintToken,setPaintToken]=useState(0)
 const ready=useRef(onReady);ready.current=onReady
 const phase=useRef(initial);phase.current=initial
 useEffect(()=>{
  let worker:Worker|undefined,cancelled=false,timeout=0,cooperative=false,finished=false
  const mark=()=>{if(!cancelled){onProgress(1);setPaintToken(n=>n+1)}}
  const stopWorker=()=>{window.clearTimeout(timeout);worker?.terminate();worker=undefined}
  const fallback=(message:string)=>{if(cancelled)return;finished=true;stopWorker();cleanup.current?.();cleanup.current=null;onStatus(message);mark()}
  if(failed.current){mark();return}
  if(!gl.capabilities.isWebGL2){fallback('Ray tracing requer WebGL 2.');return}
  onStatus('Calculando raios de iluminação…');onProgress(0)
  let lastProgress=0
  const progress=(ratio:number)=>{if(cancelled||finished)return;const next=Math.min(.96,ratio*.96);if(next-lastProgress>=.025||next===.96){lastProgress=next;onProgress(next)}}
  const complete=(rgba:Uint8Array)=>{
   if(cancelled||finished)return
   finished=true;stopWorker();cleanup.current?.()
   const texture=new THREE.Data3DTexture(rgba,...PROBE_SIZE);texture.format=THREE.RGBAFormat;texture.type=THREE.UnsignedByteType;texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.unpackAlignment=1;texture.needsUpdate=true
   const remove=applyProbes(scene,texture),previous=gl.debug.onShaderError
   cleanup.current=()=>{gl.debug.onShaderError=previous;remove();texture.dispose()}
   gl.debug.onShaderError=(...args)=>{previous?.(...args);queueMicrotask(()=>{if(cancelled||failed.current)return;failed.current=true;fallback('Shader incompatível. Render padrão mantido.')})}
   onStatus(cooperative?'Ativo · iluminação por raios (compatibilidade)':'Ativo · oclusão e luz indireta');mark()
  }
  // Classic production worker; if Safari blocks it, compute exactly the
  // same irradiance grid in small cooperative batches, not an imitation.
  const runCooperative=async(reason?:unknown)=>{
   if(cancelled||finished||cooperative)return
   stopWorker();cooperative=true;preferCooperative.current=true
   if(reason)console.warn('Ray tracing: usando caminho compatível',reason)
   onStatus('Calculando raios (modo compatível)…')
   try{
    timeout=window.setTimeout(()=>fallback('Tempo de cálculo excedido. Render padrão mantido.'),30000)
    const {traceProbesCooperative}=await import('./raytraceCore')
    if(cancelled||finished)return
    const input=capture(scene,windowPower,ceilingPower)
    if(!input.indices.length)throw Error('Cena vazia')
    const rgba=await traceProbesCooperative(input,progress,()=>cancelled||finished)
    try{complete(rgba)}catch(error){console.warn('Ray tracing: aplicação dos raios falhou',error);fallback('Falha ao aplicar a iluminação. Render padrão mantido.')}
   }catch(error){
    if(!cancelled&&!finished){console.warn('Ray tracing: cálculo compatível falhou',error);fallback('Falha no cálculo dos raios. Render padrão mantido.')}
   }
  }
  // Initial scene has already settled. Only later layout edits need debounce.
  const timer=window.setTimeout(()=>{
   if(preferCooperative.current){void runCooperative();return}
   try{
    const input=capture(scene,windowPower,ceilingPower)
    if(!input.indices.length)throw Error('Cena vazia')
    worker=new RayWorker()
    timeout=window.setTimeout(()=>void runCooperative('Tempo do worker excedido'),30000)
    worker.onmessage=(event)=>{
     if(cancelled||finished||cooperative)return
     if(typeof event.data.progress==='number'){progress(event.data.progress);return}
     if(!event.data.ok){void runCooperative(event.data.error);return}
     try{complete(event.data.rgba)}catch(error){console.warn('Ray tracing: aplicação dos raios falhou',error);fallback('Falha ao aplicar a iluminação. Render padrão mantido.')}
    }
    worker.onerror=(event)=>{event.preventDefault();void runCooperative(event.message||'Worker indisponível')}
    worker.onmessageerror=()=>void runCooperative('Mensagem do worker incompatível')
    worker.postMessage(input,[input.positions.buffer,input.colors.buffer,input.indices.buffer])
   }catch(error){void runCooperative(error)}
  },phase.current?60:850)
  return()=>{cancelled=true;window.clearTimeout(timer);stopWorker()}
 },[signature,windowPower,ceilingPower,scene,gl,onStatus,onProgress])
 useEffect(()=>()=>{cleanup.current?.();cleanup.current=null},[])
 // R3F frame callbacks precede rendering; StagePainted waits for actual canvas paint.
 return paintToken>0?<StagePainted id={'raytrace-'+paintToken} onPaint={()=>ready.current()}/>:null
}

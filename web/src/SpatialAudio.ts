import {createRoomReflections} from './RoomReflections'
import {createDogAudio,type DogAudio} from './DogAudio'
import {createMechanicalAudio,type MechanicalAudio} from './MechanicalAudio'
/** An audio graph for the user's own audio file. No remote media is loaded. */
export type SpatialAudioGraph={context:AudioContext,panner:PannerNode,master:GainNode,mechanical:MechanicalAudio,dog:DogAudio,reflections:ReturnType<typeof createRoomReflections>,dispose:()=>void}

export function createSpatialAudio(audio:HTMLAudioElement,volume:number):SpatialAudioGraph{
 const Context=window.AudioContext??(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext
 if(!Context)throw Error('Áudio espacial indisponível.')
 const context=new Context()
 const panner=context.createPanner()
 panner.panningModel='HRTF'
 panner.distanceModel='inverse'
 panner.refDistance=.65
 panner.maxDistance=6
 panner.rolloffFactor=.8
 const master=context.createGain();master.gain.value=volume
 const dry=context.createGain();dry.gain.value=.88
 const wet=context.createGain();wet.gain.value=.085
 // Short, diffuse room response approximates a small furnished office.
 const convolver=context.createConvolver()
 const impulse=context.createBuffer(2,Math.round(context.sampleRate*.34),context.sampleRate)
 let seed=7321
 for(let c=0;c<2;c++){
  const data=impulse.getChannelData(c)
  for(let i=Math.round(context.sampleRate*.013);i<data.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   data[i]=(seed/4294967296*2-1)*Math.exp(-7*i/data.length)
  }
 }
 convolver.buffer=impulse
 const input=context.createGain()
 input.connect(panner)
 panner.connect(dry).connect(master)
 panner.connect(convolver).connect(wet).connect(master)
 master.connect(context.destination)
 const mechanicalReverb=context.createConvolver();mechanicalReverb.buffer=impulse
 const mechanical=createMechanicalAudio(context,mechanicalReverb)
 const dog=createDogAudio(context,mechanicalReverb)
 const reflections=createRoomReflections(context,input,master)
 const source=context.createMediaElementSource(audio);source.connect(input)
 return {context,panner,master,mechanical,dog,reflections,dispose:()=>{reflections.dispose();dog.dispose();mechanical.dispose();mechanicalReverb.disconnect();source.disconnect();input.disconnect();panner.disconnect();dry.disconnect();convolver.disconnect();wet.disconnect();master.disconnect();void context.close().catch(()=>{})}}
}

/** All audio bytes stay on this device in browser storage. */
const DB='roomplanner-alexa',STORE='audio',KEY='local-track'
async function withAudioStore<T>(mode:IDBTransactionMode,action:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(DB,1)
  open.onblocked=()=>reject(new Error('Armazenamento bloqueado'))
  open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains(STORE))open.result.createObjectStore(STORE)}
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction(STORE,mode),request=action(tx.objectStore(STORE))
   tx.oncomplete=()=>{db.close();resolve(request.result)}
   tx.onerror=()=>{db.close();reject(tx.error)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
export type LocalTrack={name:string,blob:Blob}
export const savedAudio=()=>withAudioStore<LocalTrack|undefined>('readonly',s=>s.get(KEY))
export const saveAudio=(track:LocalTrack)=>withAudioStore<IDBValidKey>('readwrite',s=>s.put(track,KEY))
export const removeAudio=()=>withAudioStore<undefined>('readwrite',s=>s.delete(KEY) as IDBRequest<undefined>)

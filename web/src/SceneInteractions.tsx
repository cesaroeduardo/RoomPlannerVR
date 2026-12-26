import {createContext,useContext,type RefObject} from 'react'
import type {ThreeEvent} from '@react-three/fiber'
import {newSceneStates,type SceneControl,type SceneStates} from './sceneControls'
type Interaction={state:SceneStates,enabled:boolean,toggle:(id:SceneControl)=>void,onAlexa:()=>void,alexaPlaying:boolean,alexaTitle:string,audioElement:RefObject<HTMLAudioElement|null>}
export const SceneInteractions=createContext<Interaction>({state:newSceneStates(),enabled:false,toggle:()=>{},onAlexa:()=>{},alexaPlaying:false,alexaTitle:'',audioElement:{current:null}})
export function useInteractions(){return useContext(SceneInteractions)}
export function sceneClick(scene:Interaction,id:SceneControl){
 if(!scene.enabled)return undefined
 return (e:ThreeEvent<MouseEvent>)=>{const touch=typeof window!=='undefined'&&window.matchMedia('(any-pointer: coarse)').matches;if(e.delta>(touch?11:5))return;e.stopPropagation();scene.toggle(id)}
}

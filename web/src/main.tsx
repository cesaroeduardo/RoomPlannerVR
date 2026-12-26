import React,{Suspense,useEffect,useRef,useState,type ReactNode,type ComponentType} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas} from '@react-three/fiber'
import Room,{xrStore,type View,type Palette,type LightMode,type Cutaway,type LookMode} from './Room'
import {AREA,ROOM,ITEMS,OUTLETS,DEFAULT_LAYOUT,STORAGE,V4_STORAGE,V3_STORAGE,PREVIOUS_STORAGE,LEGACY_STORAGE,LAYOUT_VERSION,restoreLegacyLayout,clearances,fit,normalize,parseLayout,format,snap,type Layout,type ItemId,type Pose} from './geometry'
import './style.css'
import {SceneLoading,ScenePending,type LoadStage} from './SceneLoading'
import {createSpatialAudio,savedAudio,saveAudio,removeAudio,type SpatialAudioGraph,type LocalTrack} from './SpatialAudio'
import {DESK_PRESETS,nextDeskPreset,deskTravelSeconds,deskHeightAt} from './deskMotion'
import {PerformanceReadout} from './PerformanceRig'
import {limits,type RenderMode} from './performanceModel'
import {prepareLocalAudio,AUDIO_ACCEPT} from './localAudioFile'
import {newSceneStates,changeSceneControl,allCabinetDoors,CABINET_KEYS,type SceneControl} from './sceneControls'
import {LayoutGrid,Compass,ArrowUp,ArrowDown,ArrowLeft,ArrowRight,PersonStanding,PanelRightOpen,PanelRightClose,X,RotateCcw,RotateCw,Download,Upload,RefreshCcw,ChevronDown,Camera,Maximize,Minimize,SlidersHorizontal,Check,Smartphone,Menu,Play,Pause} from 'lucide-react'
import type {LucideIcon} from 'lucide-react'
function ChairIcon({size=16,strokeWidth=1.7}:{size?:number,strokeWidth?:number}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="8" y="2.5" width="8" height="10" rx="3"/><path d="M7 13H5V9M17 13h2V9M7 13h10l1 3H6l1-3ZM12 16v4m-7 1 7-2 7 2M5 21v1m14-1v1"/></svg>}
const VIEWS:{value:View,label:string,icon:ComponentType<{size?:number,strokeWidth?:number}>}[]=[{value:'orbit',label:'Órbita livre',icon:Compass},{value:'top',label:'Planta baixa',icon:LayoutGrid},{value:'north',label:'Norte',icon:ArrowUp},{value:'south',label:'Sul',icon:ArrowDown},{value:'first',label:'Primeira pessoa',icon:PersonStanding},{value:'webcam',label:'Webcam',icon:Camera},{value:'seat',label:'Sentado',icon:ChairIcon}]
function QuestIcon(){return <svg width="20" height="19" viewBox="0 0 24 22" fill="none" aria-hidden="true"><path d="M3.25 6.4C4.15 4.85 7.15 4.1 12 4.1s7.85.75 8.75 2.3c.9 1.55.92 6.1-.1 7.73-.8 1.3-2.36 1.77-4.65 1.77-2.3 0-2.88-1.25-4-1.25s-1.7 1.25-4 1.25c-2.29 0-3.85-.47-4.65-1.77-1.02-1.63-1-6.18-.1-7.73Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><rect x="6.05" y="6.9" width="2.4" height="5.35" rx="1.2" fill="currentColor"/><rect x="10.8" y="6.9" width="2.4" height="5.35" rx="1.2" fill="currentColor"/><rect x="15.55" y="6.9" width="2.4" height="5.35" rx="1.2" fill="currentColor"/><path d="M4.4 15.2v1.5c0 1.2 1.25 1.5 2.7 1.7M19.6 15.2v1.5c0 1.2-1.25 1.5-2.7 1.7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>}
function initialLayout(){try{const stored=localStorage.getItem(STORAGE);if(stored)return parseLayout(JSON.parse(stored));const legacy=localStorage.getItem(V4_STORAGE)??localStorage.getItem(V3_STORAGE)??localStorage.getItem(PREVIOUS_STORAGE)??localStorage.getItem(LEGACY_STORAGE);return legacy?restoreLegacyLayout(JSON.parse(legacy)):DEFAULT_LAYOUT}catch{return DEFAULT_LAYOUT}}
function Toggle({label,detail,value,onChange}:{label:string,detail?:string,value:boolean,onChange:(v:boolean)=>void}){return <label className="toggle-row"><span>{label}{detail&&<small>{detail}</small>}</span><input type="checkbox" role="switch" checked={value} onChange={e=>onChange(e.target.checked)}/><span className="switch" aria-hidden="true"/></label>}
function Section({title,children}:{title:string,children:ReactNode}){return <section className="section"><h2>{title}</h2>{children}</section>}
function Seg<T extends string>({options,value,onChange}:{options:{value:T,label:string}[],value:T,onChange:(v:T)=>void}){return <div className="segment">{options.map(o=><button key={o.value} aria-pressed={value===o.value} onClick={()=>onChange(o.value)}>{o.label}</button>)}</div>}
const DEMO_AUDIO=import.meta.env.BASE_URL+'audio/alexa-demo.mp3'
const MOBILE_LAYOUT='(max-width: 850px), (any-pointer: coarse) and (max-width: 1366px)'
function App(){
 const [renderMode,setRenderMode]=useState<RenderMode>(()=>{try{const v=localStorage.getItem('roomplanner-render-mode-v2');return v==='fluid'||v==='auto'?v:'quality'}catch{return 'quality'}})
 useEffect(()=>{try{localStorage.setItem('roomplanner-render-mode-v2',renderMode)}catch{}},[renderMode])
 const [renderDpr,setRenderDpr]=useState(()=>limits(window.matchMedia(MOBILE_LAYOUT).matches,renderMode).start)
 const [rayTracing,setRayTracing]=useState(()=>{try{return localStorage.getItem('roomplanner-raytracing')!=='off'}catch{return true}}),[rayStatus,setRayStatus]=useState('')
 useEffect(()=>{try{localStorage.setItem('roomplanner-raytracing',rayTracing?'on':'off')}catch{}},[rayTracing])
 const [alexaNote,setAlexaNote]=useState(''),[alexaLoading,setAlexaLoading]=useState(false),[audioError,setAudioError]=useState(false)
 const [loadStage,setLoadStage]=useState<LoadStage>('floor'),[furnitureProgress,setFurnitureProgress]=useState(0),[rayProgress,setRayProgress]=useState(0),[showLoading,setShowLoading]=useState(true)
 const [view,setView]=useState<View>('orbit'),[palette,setPalette]=useState<Palette>('project'),[light,setLight]=useState<LightMode>('sunset'),[controls,setControls]=useState(newSceneStates),[keyLightBrightness,setKeyLightBrightness]=useState(45),[keyLightTemperature,setKeyLightTemperature]=useState(4500),[cutaway,setCutaway]=useState<Cutaway>('auto'),[dimensions,setDimensions]=useState(false),[outlets,setOutlets]=useState(false),[height,setHeight]=useState(DESK_PRESETS[0] as number),[dogInside,setDogInside]=useState(false),[blindHeight,setBlindHeight]=useState(100),[edit,setEdit]=useState(false),[selected,setSelected]=useState<ItemId|null>(null),[layout,setLayout]=useState<Layout>(initialLayout),[mobile,setMobile]=useState(()=>window.matchMedia(MOBILE_LAYOUT).matches),[sidebar,setSidebar]=useState(()=>!window.matchMedia(MOBILE_LAYOUT).matches),[viewMenu,setViewMenu]=useState(false),[step,setStep]=useState(90),[status,setStatus]=useState(''),[vr,setVr]=useState(false),[lookMode,setLookMode]=useState<LookMode>('idle'),[full,setFull]=useState(false),[gyroEnabled,setGyroEnabled]=useState(false),[sceneReady,setSceneReady]=useState(false),[sheetPercent,setSheetPercent]=useState(50),[sheetDragging,setSheetDragging]=useState(false),[alexaPlaying,setAlexaPlaying]=useState(false),[alexaFileName,setAlexaFileName]=useState(''),[alexaVolume,setAlexaVolume]=useState(55)
 const heightRef=useRef<number>(DESK_PRESETS[0]),deskTarget=useRef<number>(DESK_PRESETS[0]),deskFrame=useRef(0)
 const changeDeskHeight=(target:number,animate=false)=>{
  cancelAnimationFrame(deskFrame.current);deskTarget.current=target
  if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){heightRef.current=target;setHeight(target);return}
  const from=heightRef.current,duration=deskTravelSeconds(from,target)*1000,start=performance.now();let last=0
  const frame=(now:number)=>{const u=Math.min(1,(now-start)/duration);if(now-last>=28||u===1){last=now;const value=deskHeightAt(from,target,u);heightRef.current=value;setHeight(value)}if(u<1)deskFrame.current=requestAnimationFrame(frame)}
  deskFrame.current=requestAnimationFrame(frame)
 }
 const toggleDeskPreset=()=>changeDeskHeight(nextDeskPreset(deskTarget.current),true)
 useEffect(()=>()=>cancelAnimationFrame(deskFrame.current),[])
 useEffect(()=>{if(!sceneReady){setShowLoading(true);return}const timer=window.setTimeout(()=>setShowLoading(false),460);return()=>window.clearTimeout(timer)},[sceneReady])
 useEffect(()=>{const media=window.matchMedia(MOBILE_LAYOUT);const change=()=>{setMobile(media.matches);setSidebar(!media.matches);setViewMenu(false)};media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[])
 const compact=mobile&&!vr
 const bodyRef=useRef<HTMLDivElement>(null),sheetDrag=useRef<{pointer:number,startY:number,startPercent:number,raw:number}|null>(null)
 const clampSheet=(v:number)=>Math.max(20,Math.min(80,v))
 const openSheet=()=>{setSheetPercent(50);setViewMenu(false);setSidebar(true)}
 const closeSheet=()=>{sheetDrag.current=null;setSheetDragging(false);setViewMenu(false);setSidebar(false)}
 const resizeStart=(e:React.PointerEvent<HTMLDivElement>)=>{
  if(e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)
  sheetDrag.current={pointer:e.pointerId,startY:e.clientY,startPercent:sheetPercent,raw:sheetPercent};setSheetDragging(true)
 }
 const resizeMove=(e:React.PointerEvent<HTMLDivElement>)=>{
  const drag=sheetDrag.current,h=bodyRef.current?.getBoundingClientRect().height??0
  if(!drag||drag.pointer!==e.pointerId||!h)return
  drag.raw=drag.startPercent+(drag.startY-e.clientY)/h*100;setSheetPercent(clampSheet(drag.raw))
 }
 const resizeEnd=(e:React.PointerEvent<HTMLDivElement>)=>{
  const drag=sheetDrag.current;if(!drag||drag.pointer!==e.pointerId)return
  sheetDrag.current=null;setSheetDragging(false)
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)
  if(e.type==='pointerup'&&drag.raw<15)closeSheet()
 }
 const resizeKey=(e:React.KeyboardEvent<HTMLDivElement>)=>{
  if(!['ArrowUp','ArrowDown','Home','End','Escape'].includes(e.key))return;e.preventDefault()
  if(e.key==='Escape'){closeSheet();return}
  setSheetPercent(p=>e.key==='Home'?20:e.key==='End'?80:clampSheet(p+(e.key==='ArrowUp'?5:-5)))
 }

 const availableViews=VIEWS,currentView=availableViews.find(v=>v.value===view)??availableViews[0]
 const selectView=(v:View)=>{setView(v);setViewMenu(false);if(mobile&&!compact)setSidebar(false);if(v!=='first')setGyroEnabled(false);if(['first','webcam','seat'].includes(v)){setEdit(false);setSelected(null);setLookMode('idle')}}
 const toggleGyro=async()=>{
  if(gyroEnabled){setGyroEnabled(false);return}
  if(typeof DeviceOrientationEvent==='undefined'){setStatus('Giroscópio indisponível neste navegador.');return}
  try{const sensor=DeviceOrientationEvent as typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>};if(sensor.requestPermission&&await sensor.requestPermission()!=='granted'){setStatus('Permita acesso ao movimento nas configurações do Safari.');return}
   setGyroEnabled(true)
  }catch{setStatus('Não foi possível acessar o giroscópio.')}
 }
 const audioRef=useRef<HTMLAudioElement>(null),audioFileRef=useRef<HTMLInputElement>(null),audioUrl=useRef<string|null>(null),audioImport=useRef(0),spatialAudio=useRef<SpatialAudioGraph|null>(null)
 const setAudioFile=(track:LocalTrack)=>{
  const audio=audioRef.current;if(!audio)return
  audio.pause();const previous=audioUrl.current
  audioUrl.current=URL.createObjectURL(track.blob);audio.src=audioUrl.current;audio.load();if(previous)URL.revokeObjectURL(previous);setAlexaFileName(track.name);setAudioError(false)
 }
 useEffect(()=>{
  let active=true
  void savedAudio().then(track=>{if(active&&track&&!audioUrl.current&&audioImport.current===0){setAudioFile(track);setAlexaNote('Arquivo salvo neste dispositivo. Toque em Tocar.')}}).catch(()=>{})
  return()=>{active=false;if(audioUrl.current)URL.revokeObjectURL(audioUrl.current);spatialAudio.current?.dispose()}
 },[])
 useEffect(()=>{const g=spatialAudio.current;if(g)g.master.gain.setTargetAtTime(alexaVolume/100,g.context.currentTime,.04)},[alexaVolume])
 // Unlock Web Audio on a real gesture, including scene clicks and sliders.
 useEffect(()=>{
  const unlock=(event:Event)=>{
   if((event.target as HTMLElement|null)?.matches?.('input[type=file]'))return
   const audio=audioRef.current;if(!audio)return
   try{if(!spatialAudio.current)spatialAudio.current=createSpatialAudio(audio,alexaVolume/100)
    if(spatialAudio.current.context.state!=='running')void spatialAudio.current.context.resume().catch(()=>{})
   }catch{}
  }
  for(const event of ['pointerdown','pointerup','click','keydown','touchend'])window.addEventListener(event,unlock,{capture:true,passive:true})
  return()=>{for(const event of ['pointerdown','pointerup','click','keydown','touchend'])window.removeEventListener(event,unlock,true)}
 },[alexaVolume])
 const startAudio=()=>{
  const audio=audioRef.current;if(!audio||alexaLoading)return
  setAudioError(false)
  if(!audioUrl.current&&!audio.getAttribute('src'))audio.src=DEMO_AUDIO
  try{
   if(!spatialAudio.current)spatialAudio.current=createSpatialAudio(audio,alexaVolume/100)
   void spatialAudio.current.context.resume().catch(()=>{})
  }catch{audio.volume=alexaVolume/100;setStatus('Seu navegador está usando áudio sem espacialização.')}
  void audio.play().then(()=>setAlexaNote('')).catch(err=>{setAudioError(true);setAlexaNote(err?.name==='NotSupportedError'?'Este arquivo não pôde ser reproduzido. Tente outro MP3 ou M4A.':'Toque em Tocar novamente para iniciar o áudio.')})
 }
 const onAlexa=()=>{
  const audio=audioRef.current
  if(!audio)return
  if(audio.paused)startAudio();else audio.pause()
 }
 const chooseAudio=async(e:React.ChangeEvent<HTMLInputElement>)=>{
  const file=e.target.files?.[0];if(!file)return
  e.target.value=''
  const importId=++audioImport.current
  setAlexaLoading(true);setAudioError(false);setAlexaNote('Lendo '+file.name+'…')
  try{
   const track=await prepareLocalAudio(file)
   if(importId!==audioImport.current)return
   setAudioFile(track);setAlexaNote('Arquivo selecionado. Toque em Tocar.')
   void saveAudio(track).then(()=>{if(importId===audioImport.current)setAlexaNote(n=>n?'Salvo neste dispositivo. Toque em Tocar.':'')}).catch(()=>{if(importId===audioImport.current)setAlexaNote(n=>n?'Arquivo selecionado para esta sessão. Toque em Tocar.':'')})
  }catch(error){if(importId===audioImport.current){setAudioError(true);setAlexaNote(error instanceof Error?error.message:'Não foi possível ler o arquivo. Baixe-o no app Arquivos e tente de novo.')}}
  finally{if(importId===audioImport.current)setAlexaLoading(false)}
 }
 const clearAudio=()=>{
  const audio=audioRef.current;if(!audio)return;++audioImport.current;setAlexaLoading(false);setAudioError(false);setAlexaNote('');audio.pause();audio.removeAttribute('src');audio.load()
  if(audioUrl.current)URL.revokeObjectURL(audioUrl.current);audioUrl.current=null;setAlexaFileName('');setAlexaPlaying(false)
  void removeAudio().catch(()=>{})
 }
 const door=controls.roomDoor,keyLightOn=controls.keyLight,doors=CABINET_KEYS.every(k=>controls[k])
 const changeControl=(key:SceneControl,value?:boolean)=>setControls(s=>changeSceneControl(s,key,value))
 const setDoor=(v:boolean)=>changeControl('roomDoor',v),setKeyLightOn=(v:boolean)=>changeControl('keyLight',v),setDoors=(v:boolean)=>setControls(s=>allCabinetDoors(s,v))
 const fileRef=useRef<HTMLInputElement>(null),viewportRef=useRef<HTMLDivElement>(null),nativeFull=useRef(false)
 useEffect(()=>{const change=()=>{if(nativeFull.current&&!document.fullscreenElement&&!(document as any).webkitFullscreenElement){nativeFull.current=false;setFull(false)}};document.addEventListener('fullscreenchange',change);document.addEventListener('webkitfullscreenchange',change);return()=>{document.removeEventListener('fullscreenchange',change);document.removeEventListener('webkitfullscreenchange',change)}},[])
 const fullscreen=async()=>{const el=viewportRef.current;if(!el)return;if(full){setFull(false);nativeFull.current=false;try{if(document.fullscreenElement)await document.exitFullscreen();else if((document as any).webkitFullscreenElement)(document as any).webkitExitFullscreen?.()}catch{}return}
  setFull(true)
  // Safari/iPad native fullscreen is dismissed by a system downward swipe.
  // Use our fixed viewport overlay on touch devices, retaining orbit/pan gestures.
  const touch=navigator.maxTouchPoints>0&&(matchMedia('(any-pointer:coarse)').matches||navigator.platform==='MacIntel'||/iPad|iPhone|iPod|Android/i.test(navigator.userAgent))
  if(touch){nativeFull.current=false;return}
  try{if(el.requestFullscreen){nativeFull.current=true;await el.requestFullscreen()}else if((el as any).webkitRequestFullscreen){nativeFull.current=true;(el as any).webkitRequestFullscreen()}}catch{nativeFull.current=false}
 }
 useEffect(()=>{if(!full)return;const el=viewportRef.current;if(!el)return;const old=document.body.style.overflow;document.body.style.overflow='hidden'
  const prevent=(e:TouchEvent)=>{if(e.cancelable)e.preventDefault()};el.addEventListener('touchmove',prevent,{passive:false})
  return()=>{el.removeEventListener('touchmove',prevent);document.body.style.overflow=old}
 },[full])
 useEffect(()=>{const esc=(e:KeyboardEvent)=>{if(!compact&&e.key.toLowerCase()==='f'&&!e.repeat&&!['INPUT','SELECT','TEXTAREA'].includes((e.target as HTMLElement)?.tagName)){e.preventDefault();void fullscreen()}};window.addEventListener('keydown',esc);return()=>window.removeEventListener('keydown',esc)},[full,lookMode,compact])

 useEffect(()=>{try{localStorage.setItem(STORAGE,JSON.stringify({version:LAYOUT_VERSION,layout}))}catch{setStatus('Não foi possível salvar neste navegador. Exporte o JSON.')}},[layout])
 useEffect(()=>{let active=true;navigator.xr?.isSessionSupported('immersive-vr').then(v=>{if(active)setVr(v)}).catch(()=>{});return()=>{active=false}},[])
 const change=(id:ItemId,p:Pose)=>setLayout(l=>({...l,[id]:p}))
 const select=(id:ItemId|null)=>{setSelected(id);if(id)setEdit(true)}
 const rotate=(dir:number)=>{if(!selected)return;change(selected,fit(selected,{...layout[selected],rotation:normalize(layout[selected].rotation+dir*step)}))}
 const move=(dx:number,dz:number)=>{if(!selected)return;const p=layout[selected];change(selected,fit(selected,{...p,x:dx?snap(p.x+dx):p.x,z:dz?snap(p.z+dz):p.z}))}
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if(!edit||!selected||['INPUT','SELECT','TEXTAREA'].includes((e.target as HTMLElement)?.tagName)||document.pointerLockElement)return;const d:Record<string,[number,number]>={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]};if(e.key in d){e.preventDefault();move(...d[e.key])}else if(e.key.toLowerCase()==='r')rotate(e.shiftKey?-1:1)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[edit,selected,layout,step])
 const exportJSON=()=>{const blob=new Blob([JSON.stringify({version:LAYOUT_VERSION,layout},null,2)],{type:'application/json'}), url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='escritorio-2027.json';a.click();URL.revokeObjectURL(url);setStatus('Layout exportado.')}
 const importJSON=async(e:React.ChangeEvent<HTMLInputElement>)=>{const f=e.target.files?.[0];if(!f)return;try{setLayout(parseLayout(JSON.parse(await f.text())));setStatus('Layout importado.')}catch(err){setStatus(err instanceof Error?err.message:'Arquivo inválido.')}e.target.value=''}
 const enterVR=async()=>{try{if(!vr){setStatus('WebXR requer navegador compatível e HTTPS (ou localhost).');return;}setEdit(false);await xrStore.enterVR()}catch{setStatus('Não foi possível iniciar VR. Verifique permissões e navegador do headset.')}}
 const dist=selected?clearances(selected,layout[selected]):null
 return <main className={"app"+(compact?" mobile-shell":"")}>{!compact&&<header className="topbar"><div className="identity"><div><h1>Meu escritório</h1><p className="subtitle">Projeto 2027 · RoomPlannerVR</p></div></div><div className="top-info"><span>Escala <strong>1:1</strong></span><span><strong>{AREA.toFixed(2).replace('.',',')} m²</strong></span></div><button className="vr-button" onClick={enterVR} title={vr?'Entrar em realidade virtual':'Disponível em navegador WebXR com HTTPS'}><QuestIcon/> Entrar em VR</button><button className="small-button" onClick={()=>{setSidebar(v=>!v);setViewMenu(false)}} aria-expanded={sidebar} aria-label={sidebar?'Recolher painel':'Abrir painel'}>{mobile?<SlidersHorizontal size={19}/>:sidebar?<PanelRightClose size={19}/>:<PanelRightOpen size={19}/>}</button></header>}
 <div ref={bodyRef} className={"body"+(sheetDragging?" sheet-dragging":"")} style={compact?{"--sheet-size":(sidebar?sheetPercent:0)+"%"} as React.CSSProperties:undefined}><div className="viewport"><div className="view-bar" aria-label="Câmera">{availableViews.map(v=><button key={v.value} className={view===v.value?'active':''} aria-pressed={view===v.value} onClick={()=>selectView(v.value)} title={v.label}><v.icon size={15} strokeWidth={1.7}/>{v.label}</button>)}</div>

 <div ref={viewportRef} className={"canvas"+(full&&!compact?" canvas-full":"")}><Canvas shadows dpr={loadStage==='ready'||loadStage==='detail'||loadStage==='raytrace'?renderDpr:.70} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}} camera={{position:[6.8,6.6,-4.2],fov:46}} onPointerMissed={()=>{if(edit)setSelected(null)}}><color attach="background" args={[light==='night'?'#181818':'#1b1b1b']}/><Suspense fallback={<ScenePending onReady={setSceneReady}/>}><Room {...{mobile,renderMode,onDpr:setRenderDpr,rayTracing,onRayStatus:setRayStatus,onRayProgress:setRayProgress,onLoadStage:setLoadStage,onFurnitureProgress:setFurnitureProgress,onReady:setSceneReady,view,palette,light,keyLightOn,keyLightBrightness,keyLightTemperature,cutaway,dimensions,outlets,height,onHeight:toggleDeskPreset,onLookMode:setLookMode,gyroEnabled,door,onDogOccupied:setDogInside,doors,controls,toggleControl:changeControl,blindHeight,onBlindToggle:()=>setBlindHeight(h=>h>0?0:100),layout,edit,selected,onSelect:select,onMove:change,onAlexa,alexaPlaying,alexaTitle:alexaFileName,audioElement:audioRef,spatialAudio}}/></Suspense></Canvas>
 {showLoading&&<SceneLoading stage={loadStage} furnitureProgress={furnitureProgress} rayProgress={rayProgress}/>}
 {!compact&&<button className="fullscreen-toggle" onClick={fullscreen} aria-label={full?'Sair da tela cheia':'Tela cheia'} title={full?'Sair da tela cheia (F)':'Tela cheia (F)'}>{full?<Minimize size={18}/>:<Maximize size={18}/>}</button>}
 {view==='first'&&<>{mobile&&<button className="gyro-toggle" aria-pressed={gyroEnabled} onClick={toggleGyro}><Smartphone size={16}/>{gyroEnabled?'Giroscópio ligado':'Ativar giroscópio'}</button>}<button className={"walk-button"+(mobile?" compact-walk":"")+(lookMode!=='idle'||gyroEnabled?" walking":"")} id="walk-start">{mobile?"Mouse":"Clique para capturar o mouse · WASD / setas"}</button>{lookMode!=='idle'&&<div className="look-status"><span>{lookMode==='locked'?'Esc para liberar o mouse':lookMode==='fallback'?'Mouse guiado · Esc para sair':'Capturando mouse…'}</span>{lookMode==='fallback'&&<button onClick={()=>window.dispatchEvent(new Event('room-exit-look'))}>Sair</button>}</div>}</>}

 {view==='top'&&<div className="compass"><b>N</b><svg width="30" height="42" viewBox="0 0 30 42"><path d="M15 4 24 28 15 23 6 28Z" fill="#e5e5e5"/><path d="M15 4v19l-9 5Z" fill="#979797"/></svg></div>}
 </div></div>
 {compact&&!sidebar&&<button className="mobile-settings" onClick={openSheet} aria-label="Abrir painel" aria-expanded={false} title="Configurações"><Menu size={23} strokeWidth={1.8}/></button>}
 {(sidebar||compact)&&<>{!compact&&<button className="sheet-backdrop" onClick={()=>setSidebar(false)} aria-label="Fechar controles"/>}<aside className={"sidebar"+(compact?" split-sheet"+(sidebar?" sheet-open":" sheet-closed"):"")} role={mobile?'dialog':undefined} aria-modal={mobile&&!compact?true:undefined} aria-hidden={compact&&!sidebar?true:undefined} inert={compact&&!sidebar} aria-label="Configurações">{compact?<div className="sheet-resize" role="slider" tabIndex={sidebar?0:-1} aria-label="Altura do painel" aria-valuemin={20} aria-valuemax={80} aria-valuenow={Math.round(sheetPercent)} aria-valuetext={Math.round(sheetPercent)+"% da tela"} aria-orientation="vertical" onPointerDown={resizeStart} onPointerMove={resizeMove} onPointerUp={resizeEnd} onPointerCancel={resizeEnd} onLostPointerCapture={resizeEnd} onKeyDown={resizeKey}><span/></div>:<div className="sheet-grabber" aria-hidden="true"/>}<div className="panel-head"><div><h2>Configurações</h2><p className="subtitle">Personalize seu espaço</p></div><button className="small-button" onClick={compact?closeSheet:()=>setSidebar(false)} aria-label="Recolher painel"><X size={17}/></button></div>
 <div className="sheet-content">
 {mobile&&<Section title="Vistas"><div className="mobile-views"><button className="mobile-view-trigger" aria-label="Vistas" aria-expanded={viewMenu} aria-haspopup="menu" onClick={()=>setViewMenu(v=>!v)}><currentView.icon size={16} strokeWidth={1.7}/><span>{currentView.label}</span><ChevronDown size={15} className={viewMenu?'rotated':''}/></button>{viewMenu&&<><div className="mobile-view-popover" role="menu" aria-label="Selecionar vista">{availableViews.map(v=><button role="menuitemradio" aria-checked={view===v.value} key={v.value} onClick={()=>selectView(v.value)}><v.icon size={15}/><span>{v.label}</span>{view===v.value&&<Check size={15}/>}</button>)}</div></>}</div></Section>}
 <Section title="Ambiente"><Seg options={[{value:'original',label:'Antes'},{value:'project',label:'Depois'}]} value={palette} onChange={v=>{setPalette(v);setEdit(false);setSelected(null)}}/><div className="palette"><i style={{background:palette==='project'?'#46433f':'#babbbd'}}/><i style={{background:palette==='project'?'#817a71':'#babbbd'}}/><i style={{background:palette==='project'?'#e6e1d7':'#e9edf4'}}/><i style={{background:'#b9895b'}}/><small>{palette==='project'?'Grafite · cinza quente · carvalho':'Cinza claro · branco azulado'}</small></div>
 <label className="field">Iluminação</label><Seg options={[{value:'day',label:'Dia'},{value:'sunset',label:'Fim de tarde'},{value:'night',label:'Noite'}]} value={light} onChange={setLight}/>
 {<div className="keylight-controls"><Toggle label="Elgato Key Light" value={keyLightOn} onChange={setKeyLightOn}/><div className="range-label"><span>Intensidade</span><output>{keyLightBrightness}%</output></div><input className="slider" type="range" min="0" max="100" step="1" disabled={!keyLightOn} value={keyLightBrightness} onChange={e=>setKeyLightBrightness(+e.target.value)} aria-label="Intensidade da Key Light"/><div className="range-label"><span>Temperatura</span><output>{keyLightTemperature} K</output></div><input className="slider" type="range" min="2900" max="7000" step="100" disabled={!keyLightOn} value={keyLightTemperature} onChange={e=>setKeyLightTemperature(+e.target.value)} aria-label="Temperatura da Key Light"/></div>}
 <Toggle label="Ray tracing" detail={rayTracing?rayStatus||"Aguardando cena…":"Oclusão e iluminação indireta por raios"} value={rayTracing} onChange={v=>{setRayTracing(v);setRayStatus(v?"Aguardando cena…":"")}}/><label className="field margin">Paredes e teto</label><Seg options={[{value:'auto',label:'Auto'},{value:'all',label:'Ocultar'},{value:'none',label:'Mostrar'}]} value={cutaway} onChange={setCutaway}/></Section>
 <Section title="Desempenho"><Seg options={[{value:'auto',label:'Automático'},{value:'fluid',label:'Fluidez'},{value:'quality',label:'Qualidade'}]} value={renderMode} onChange={setRenderMode}/><PerformanceReadout/></Section><Section title="Inspecionar"><Toggle label="Cotas e medidas" detail="Dimensões internas e aberturas" value={dimensions} onChange={setDimensions}/><Toggle label="Rótulos das tomadas" detail="IDs T1–T7 e alturas" value={outlets} onChange={setOutlets}/>{outlets&&<div className="outlets-list">{OUTLETS.map(o=><span key={o.id}><b>{o.id}</b> {o.side} <small>{format(o.h,3)}</small></span>)}</div>}</Section>
 <Section title="Interações">{<><div className="range-label"><span>Altura da mesa</span><output>{format(height)}</output></div><input className="slider" type="range" min=".72" max="1.2" step=".01" value={height} onChange={e=>changeDeskHeight(+e.target.value)} aria-label="Altura da mesa elétrica"/><div className="range-ends"><span>72 cm</span><span>120 cm</span></div></>}<Toggle label="Porta da sala" detail={!door&&dogInside?'Aguardando o cachorrinho sair…':undefined} value={door} onChange={setDoor}/>{palette==='project'&&<Toggle label="Portas do armário" detail={CABINET_KEYS.filter(k=>controls[k]).length+" de 4 abertas"} value={doors} onChange={setDoors}/>}{palette==='project'&&<Toggle label="Ar-condicionado" value={controls.acOn} onChange={v=>changeControl('acOn',v)}/>}<Toggle label="Persiana aberta" value={blindHeight>0} onChange={v=>setBlindHeight(v?100:0)}/><div className="range-label"><span>Altura da persiana</span><output>{blindHeight}% aberta</output></div><input className="slider" type="range" min="0" max="100" step="1" value={blindHeight} onChange={e=>setBlindHeight(+e.target.value)} aria-label="Altura da persiana"/><div className="range-ends"><span>Abaixada</span><span>Recolhida</span></div></Section>
 <Section title="Alexa"><p className="hint audio-title">{alexaFileName?alexaFileName:'Reggae instrumental original · demonstração'}</p><div className="file-actions"><button onClick={onAlexa} disabled={alexaLoading}>{alexaPlaying?<Pause size={14}/>:<Play size={14}/>} {alexaPlaying?'Pausar':'Tocar'}</button><label className="audio-file-picker"><Upload size={14}/> {alexaLoading?'Lendo…':alexaFileName?'Trocar áudio':'Seu arquivo'}<input ref={audioFileRef} type="file" aria-label="Selecionar arquivo de áudio" accept={mobile?undefined:AUDIO_ACCEPT} onChange={chooseAudio} disabled={alexaLoading}/></label></div>{alexaNote&&<p role="status" className={"audio-note"+(audioError?" audio-error":"")}>{alexaNote}</p>}<div className="range-label margin"><span>Volume</span><output>{alexaVolume}%</output></div><input className="slider" type="range" min="0" max="100" value={alexaVolume} onChange={e=>{const v=+e.target.value;setAlexaVolume(v);if(!spatialAudio.current&&audioRef.current)audioRef.current.volume=v/100}} aria-label="Volume da Alexa"/>{alexaFileName&&<button className="reset" onClick={clearAudio}><X size={14}/> Voltar ao instrumental</button>}</Section>
 <Section title="Luzes e telas"><Toggle label="Luz do teto" value={controls.ceiling} onChange={v=>changeControl('ceiling',v)}/>
 {palette==='project'?<><Toggle label="Luminária da janela" value={controls.windowLamp} onChange={v=>changeControl('windowLamp',v)}/><Toggle label="Luminária de piso" value={controls.floorLamp} onChange={v=>changeControl('floorLamp',v)}/></>:<><Toggle label="Luminária do canto" value={controls.beforeLamp} onChange={v=>changeControl('beforeLamp',v)}/><Toggle label="TV" value={controls.tv} onChange={v=>changeControl('tv',v)}/></>}
 {palette==='project'&&<Toggle label="LEDs do gabinete de vidro" value={controls.pcLeds} onChange={v=>changeControl('pcLeds',v)}/>}<Toggle label="Monitor principal" value={controls.monitorMain} onChange={v=>changeControl('monitorMain',v)}/><Toggle label="Monitor secundário" value={controls.monitorSecondary} onChange={v=>changeControl('monitorSecondary',v)}/></Section>
 {palette==='project'&&<><Section title="Editar layout"><Toggle label="Mover e girar móveis" detail="Ajuste em passos de 5 cm" value={edit} onChange={v=>{setEdit(v);if(!v)setSelected(null)}}/>{edit&&<div className="edit-panel"><label className="field">Móvel<select value={selected??''} onChange={e=>select(e.target.value as ItemId||null)}><option value="">Selecione um móvel</option>{ITEMS.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
 {selected&&dist&&<><div className="position-readout"><span>X <b>{format(layout[selected].x)}</b></span><span>Z <b>{format(layout[selected].z)}</b></span><span>Ângulo <b>{Math.round(normalize(layout[selected].rotation))}°</b></span></div><div className="rotation"><button onClick={()=>rotate(-1)} aria-label="Girar para esquerda"><RotateCcw size={16}/></button><Seg options={[{value:'90',label:'90°'},{value:'15',label:'15°'}]} value={String(step)} onChange={v=>setStep(+v)}/><button onClick={()=>rotate(1)} aria-label="Girar para direita"><RotateCw size={16}/></button></div><div className="nudge"><button onClick={()=>move(0,-.05)} aria-label="Mover norte"><ArrowUp size={16}/></button><div><button onClick={()=>move(-.05,0)} aria-label="Mover oeste"><ArrowLeft size={16}/></button><span>5 cm</span><button onClick={()=>move(.05,0)} aria-label="Mover leste"><ArrowRight size={16}/></button></div><button onClick={()=>move(0,.05)} aria-label="Mover sul"><ArrowDown size={16}/></button></div><p className="field">Distâncias às paredes</p><div className="clearances">{Object.entries(dist).map(([k,v])=><span key={k}>{k}<b>{format(Math.max(0,v))}</b></span>)}</div></>}
 </div>}</Section>
 <Section title="Layout salvo"><p className="hint">As posições são salvas automaticamente neste navegador.</p><div className="file-actions"><button onClick={exportJSON}><Download size={14}/> Exportar JSON</button><button onClick={()=>fileRef.current?.click()}><Upload size={14}/> Importar JSON</button><input ref={fileRef} type="file" accept=".json,application/json" onChange={importJSON} hidden/></div><button className="reset" onClick={()=>{setLayout(DEFAULT_LAYOUT);setSelected(null);setEdit(false);setStatus('Layout padrão restaurado.')}}><RefreshCcw size={14}/> Restaurar layout padrão</button></Section></>}
 <footer>Projeto Escritório 2027 · RoomPlannerVR</footer>
 </div></aside></>}</div>
 <audio ref={audioRef} preload="metadata" loop playsInline onPlay={()=>{setAlexaPlaying(true);setAlexaNote('');setAudioError(false)}} onPause={()=>setAlexaPlaying(false)} onEnded={()=>setAlexaPlaying(false)} onError={()=>{if(audioUrl.current){setAlexaPlaying(false);setAudioError(true);setAlexaNote('O navegador não conseguiu abrir esse áudio. Tente outro MP3 ou M4A.')}}}/>
 {status&&<div role="status" className="toast">{status}<button onClick={()=>setStatus('')} aria-label="Fechar mensagem">×</button></div>}</main>
}
createRoot(document.getElementById('root')!).render(<App/>)

import {type ReactNode,useMemo,useLayoutEffect,useRef,useEffect} from 'react'
import {RoundedBox,useTexture} from '@react-three/drei'
import * as THREE from 'three'
import type {ItemId,Vec} from './geometry'
import HingedDoor from './HingedDoor'
import DoorClickArea from './DoorClickArea'
import {useFrame,type ThreeEvent} from '@react-three/fiber'
import {useInteractions,sceneClick} from './SceneInteractions'
import {CABINET_KEYS} from './sceneControls'
import {makeTwitter,makeTabletCursor,appleLogo,makeNowPlaying} from './DeviceScreens'
import {materialMaps,type MaterialKind} from './materials'
import {concreteUV} from './wallTexture'
import {nextDeskPreset} from './deskMotion'
import {SIDE_TABLE,sideTableFrame} from './sideTable'
import {ADDIT_BACK_ROWS,ADDIT_HEAD_ROWS,chairPanel,chairWeave} from './chairMesh'
const dark='#30302f', metal='#191a1c', wood='#b9895b', fabric='#b8aa95', leaf='#536640'
export function Box({p,s,c,r=0,rot=[0,0,0],em=0,map,surface,children}:{p:Vec,s:Vec,c:string,r?:number,rot?:Vec,em?:number,map?:THREE.Texture,surface?:MaterialKind,children?:ReactNode}){
 if(surface==='concrete')return <ConcreteWall p={p} s={s} c={c}/>
 const inferred:MaterialKind|undefined=surface??(c===wood?'wood':c===fabric||['#c2b6a4','#c3b8a7','#b6a891','#212223','#282929','#222222'].includes(c)?'fabric':c===metal?'metal':undefined)
 const maps=inferred&&inferred!=='wood'?materialMaps(inferred):undefined
 const mat=inferred==='wood'?<PhotoWood color={c}/>:<meshStandardMaterial userData={{roomWallSurface:surface==='paint'}} color={c} roughness={maps?.roughness??.80} metalness={inferred==='metal'?.25:0} map={map??maps?.color} bumpMap={maps?.bump} bumpScale={maps?.bumpScale??0} emissive={c} emissiveIntensity={em}/>
 return r?<RoundedBox position={p} args={s} radius={Math.min(r,...s.map(v=>v*.48))} smoothness={2} rotation={rot} castShadow receiveShadow>{mat}{children}</RoundedBox>:<mesh position={p} rotation={rot} castShadow receiveShadow><boxGeometry args={s}/>{mat}{children}</mesh>
}
function ConcreteWall({p,s,c}:{p:Vec,s:Vec,c:string}){
 const maps=materialMaps('concrete')
 // World-scaled UVs prevent stretched streaks on the narrow column and continuous wall pieces.
 const geometry=useMemo(()=>{const g=new THREE.BoxGeometry(...s),positions=g.attributes.position,normals=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<positions.count;i++){const point:Vec=[positions.getX(i)+p[0],positions.getY(i)+p[1],positions.getZ(i)+p[2]],normal:Vec=[normals.getX(i),normals.getY(i),normals.getZ(i)];uv.setXY(i,...concreteUV(point,normal))}return g},[...p,...s])
 useEffect(()=>()=>geometry.dispose(),[geometry])
 return <mesh position={p} geometry={geometry} castShadow receiveShadow><meshStandardMaterial userData={{roomWallSurface:true}} color={c} map={maps.color} bumpMap={maps.bump} bumpScale={maps.bumpScale} roughness={maps.roughness}/></mesh>
}
function PhotoWood({color}:{color:string}){
 const [diffuse,normal]=useTexture([import.meta.env.BASE_URL+'textures/oak-veneer.jpg',import.meta.env.BASE_URL+'textures/oak-veneer-normal.jpg'])
 diffuse.colorSpace=THREE.SRGBColorSpace;normal.colorSpace=THREE.NoColorSpace
 for(const t of [diffuse,normal]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4}
 const isDoor=['#a87445','#b38354','#785539'].includes(color)
 const pair=useMemo(()=>{if(!isDoor)return [diffuse,normal];return [diffuse,normal].map(t=>{const copy=t.clone();copy.center.set(.5,.5);copy.rotation=Math.PI/2;copy.needsUpdate=true;return copy})},[diffuse,normal,isDoor])
 return <meshStandardMaterial color={color===wood?'#fff8f2':isDoor?'#e3c6a5':color} map={pair[0]} normalMap={pair[1]} normalScale={new THREE.Vector2(.46,.46)} roughness={.6}/>
}
function Cylinder({p,top,bottom,h,c,rot=[0,0,0],em=0}:{p:Vec,top:number,bottom:number,h:number,c:string,rot?:Vec,em?:number}){
 return <mesh position={p} rotation={rot} castShadow receiveShadow><cylinderGeometry args={[top,bottom,h,20]}/><meshStandardMaterial color={c} roughness={.75} emissive={c} emissiveIntensity={em}/></mesh>
}
function Sphere({p,s,c,em=0}:{p:Vec,s:Vec,c:string,em?:number}){
 return <mesh position={p} scale={s} castShadow={!em}><sphereGeometry args={[1,18,12]}/><meshStandardMaterial color={c} roughness={.84} emissive={c} emissiveIntensity={em}/></mesh>
}
function Rod({a,b,r=.012,c=metal}:{a:Vec,b:Vec,r?:number,c?:string}){
 const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), mid=new THREE.Vector3(...a).addScaledVector(v,.5)
 return <mesh position={mid} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize())} castShadow><cylinderGeometry args={[r,r,v.length(),10]}/><meshStandardMaterial color={c} metalness={.25} roughness={.7}/></mesh>
}
const leafGeometry=(()=>{
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],indices:number[]=[], rows=16,cols=8
 for(let j=0;j<=rows;j++){
  const t=j/rows,outline=1
  for(let i=0;i<=cols;i++){
   const u=i/cols,s=(u-.5)*2
   const x=s*.50*outline,y=t-.32,z=.06*Math.sin(t*Math.PI)-.10*Math.pow(Math.abs(s),1.5)*Math.sin(t*Math.PI)-.14*t*t
   positions.push(x,y,z);uvs.push(u,t)
   const mid=1-Math.min(1,Math.abs(s)*12),vein=Math.max(0,Math.cos((t*12-Math.abs(s)*.62)*Math.PI*2)-.90)*2
   const variation=.86+.09*Math.sin(t*19+s*6)+.05*Math.cos(s*14-t*8)
   const base=new THREE.Color().setScalar(.93+variation*.03+mid*.02+vein*.01)
   colors.push(base.r,base.g,base.b)
   if(j<rows&&i<cols){const k=j*(cols+1)+i;indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g
})()
type LeafPose={p:Vec,dir:Vec,length:number,width:number,tone:number}
function Leaves({leaves}:{leaves:LeafPose[]}){
 const ref=useRef<THREE.InstancedMesh>(null)
 const leafMap=useTexture(import.meta.env.BASE_URL+'textures/leaf-real.png');leafMap.colorSpace=THREE.SRGBColorSpace;leafMap.anisotropy=4
 useLayoutEffect(()=>{if(!ref.current)return;const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),scale=new THREE.Vector3(),color=new THREE.Color()
  leaves.forEach((l,i)=>{const d=new THREE.Vector3(...l.dir).normalize();const n=new THREE.Vector3(0,1,0).addScaledVector(d,-d.y);if(n.lengthSq()<.001)n.set(0,0,1);n.normalize();const right=d.clone().cross(n).normalize();matrix.makeBasis(right,d,n);q.setFromRotationMatrix(matrix);scale.set(l.width,l.length,l.length);matrix.compose(new THREE.Vector3(...l.p),q,scale);ref.current!.setMatrixAt(i,matrix);color.setRGB(l.tone,l.tone*1.01,l.tone*.96);ref.current!.setColorAt(i,color)})
  ref.current.instanceMatrix.needsUpdate=true;if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true;ref.current.computeBoundingSphere()
 },[leaves])
 return <instancedMesh ref={ref} args={[leafGeometry,undefined,leaves.length]} castShadow receiveShadow frustumCulled={false}><meshStandardMaterial map={leafMap} alphaTest={.55} vertexColors side={THREE.DoubleSide} roughness={.59} metalness={0}/></instancedMesh>
}
export function Plant({p,size=.17,hang=false}:{p:Vec,size?:number,hang?:boolean}){
 const {stems,leaves,trails}=useMemo(()=>{
  const stems:{a:Vec,b:Vec}[]=[],leaves:LeafPose[]=[],trails:THREE.CatmullRomCurve3[]=[]
  for(let i=0;i<11;i++){
   const a=i*2.3999632,rad=size*(.18+(i%3)*.09),h=size*(.84+(i%4)*.25)
   const end:Vec=[Math.cos(a)*rad,h,Math.sin(a)*rad];stems.push({a:[0,size*.5,0],b:end})
   for(let j=0;j<3;j++){
    const b=a+(j-1)*.83,base:Vec=[end[0]*(.56+j*.2),end[1]-size*(.16+j*.08),end[2]*(.56+j*.2)]
    leaves.push({p:base,dir:[Math.cos(b),.72-j*.46,Math.sin(b)],length:size*(.58+(i%3)*.15+j*.07),width:size*(.43+(i%4)*.045),tone:.85+(i%5)*.045})
   }
  }
  if(hang)for(let vine=0;vine<2;vine++){
   const pts=Array.from({length:10},(_,i)=>new THREE.Vector3((vine-.5)*size*.67+Math.sin(i*.67+vine)*.019,size*.55-i*.057,size*.37+.022*i))
   const curve=new THREE.CatmullRomCurve3(pts);trails.push(curve)
   for(let i=1;i<pts.length;i++){const a=pts[i];for(const side of [-1,1])leaves.push({p:[a.x,a.y,a.z],dir:[side*.72,-.25,.38],length:size*(.52+(i%3)*.06),width:size*.32,tone:.88+(i%4)*.05})}
  }
  return {stems,leaves,trails}
 },[size,hang])
 return <group position={p}>
 <Cylinder p={[0,size*.29,0]} top={size*.43} bottom={size*.31} h={size*.58} c="#75675c"/>
 <Cylinder p={[0,size*.575,0]} top={size*.46} bottom={size*.46} h={size*.05} c="#817366"/>
 <Cylinder p={[0,size*.605,0]} top={size*.38} bottom={size*.38} h={.009} c="#302923"/>
 {stems.map((s,i)=><Rod key={i} a={s.a} b={s.b} r={.0025} c="#51623b"/>)}
 {trails.map((curve,i)=><mesh key={i}><tubeGeometry args={[curve,18,.0027,5,false]}/><meshStandardMaterial color="#546b38" roughness={.75}/></mesh>)}
 <Leaves leaves={leaves}/>
 </group>
}
export function landscapeTexture(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320;const ctx=canvas.getContext('2d')!
 const gradient=ctx.createLinearGradient(0,0,0,320);gradient.addColorStop(0,'#373f51');gradient.addColorStop(.48,'#dc9f70');gradient.addColorStop(1,'#f3c28e');ctx.fillStyle=gradient;ctx.fillRect(0,0,512,320)
 for(let j=0;j<5;j++){ctx.fillStyle=['#8d8589','#77737b','#575965','#414650','#2e353d'][j];ctx.beginPath();ctx.moveTo(0,320);for(let x=0;x<=512;x+=32){let y=134+j*30+Math.sin(x*.018+j*2)*23+Math.sin(x*.047+j)*12;ctx.lineTo(x,y)}ctx.lineTo(512,320);ctx.closePath();ctx.fill()}
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t
}
function ComponentLabel({p,w,h,text,color='#d5dbdc'}:{p:Vec,w:number,h:number,text:string,color?:string}){
 const texture=useMemo(()=>{const cv=document.createElement('canvas');cv.width=512;cv.height=96;const ctx=cv.getContext('2d')!;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 68px sans-serif';ctx.fillStyle=color;ctx.fillText(text,256,48,495);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t},[text,color])
 useEffect(()=>()=>texture.dispose(),[texture])
 return <mesh position={p} rotation={[0,-Math.PI/2,0]}><planeGeometry args={[w,h]}/><meshStandardMaterial map={texture} transparent roughness={.65} depthWrite={false}/></mesh>
}
function CaseFan({p,r=.045,rotation=[0,0,0],led}:{p:Vec,r?:number,rotation?:Vec,led?:boolean}){
 return <group position={p} rotation={rotation}>
 <mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[r*.80,r,30]}/><meshStandardMaterial color="#44474c" roughness={.8} side={THREE.DoubleSide}/></mesh>
 {led!==undefined&&<mesh position={[0,.0015,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[r*.83,r*.95,36]}/><meshStandardMaterial color={led?"#b8dcff":"#34383e"} emissive="#79b8ff" emissiveIntensity={led?2.1:0} roughness={.5} side={THREE.DoubleSide}/></mesh>}
 {Array.from({length:7},(_,i)=><group key={i} rotation={[0,i*Math.PI*2/7,0]}><Box p={[r*.46,0,0]} s={[r*.66,.003,r*.23]} c="#303438" rot={[0,.34,0]} r={.001}/></group>)}
 <Cylinder p={[0,0,0]} top={r*.25} bottom={r*.25} h={.006} c="#35383b"/>
 </group>
}
function CoolantTube({points}:{points:Vec[]}){
 const geom=useMemo(()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),28,.0052,8,false),[points])
 useEffect(()=>()=>geom.dispose(),[geom])
 return <mesh geometry={geom}><meshStandardMaterial color="#222327" roughness={.85}/></mesh>
}
function GlassComputer(){
 const scene=useInteractions(),led=scene.state.pcLeds
 return <group name="PC esquerdo · RTX 3060 Ti e water cooler" onClick={sceneClick(scene,'pcLeds')}>
 {/* Real case envelope and removable tempered glass on the left side. */}
 <Box p={[.089,.2315,0]} s={[.014,.463,.352]} c="#232426" r={.003}/>
 <Box p={[0,.009,0]} s={[.188,.018,.352]} c="#232426" r={.003}/>
 <Box p={[0,.454,0]} s={[.188,.018,.352]} c="#252629" r={.003}/>
 <Box p={[0,.2315,-.169]} s={[.188,.427,.014]} c="#1b1c1e"/>
 <Box p={[0,.232,.172]} s={[.188,.443,.014]} c="#202123" r={.006}/>
 <Box p={[0,.095,0]} s={[.171,.122,.335]} c="#242527" r={.004}/>
 {Array.from({length:9},(_,i)=><Box key={i} p={[0,.12+i*.029,.181]} s={[.126,.004,.002]} c="#414244"/>)}
 <Box p={[-.058,.426,.182]} s={[.012,.006,.003]} c={led?"#c9d3e7":"#424449"} em={led?.85:0} r={.002}/>
 {/* Motherboard and VRM. Components face the transparent left panel. */}
 <Box p={[.069,.278,-.022]} s={[.003,.275,.265]} c="#31343b"/>
 <Box p={[.063,.399,-.070]} s={[.011,.038,.125]} c="#515359"/>
 <Box p={[.064,.330,-.126]} s={[.010,.085,.024]} c="#4a4c50"/>
 {Array.from({length:6},(_,i)=><Box key={i} p={[.065,.245-i*.009,-.122]} s={[.004,.004,.025]} c="#55585b"/>)}
 {/* Two DDR4 HyperX Fury style DIMMs. */}
 {[.035,.052].map((z,i)=><group key={z}><Box p={[.045,.329,z]} s={[.037,.128,.010]} c="#292b2f" r={.002}/><Box p={[.031,.331,z]} s={[.004,.117,.008]} c="#55585c"/><Box p={[.029,.370,z]} s={[.002,.044,.007]} c="#c9cdd1"/><Box p={[.055,.386,z]} s={[.026,.006,.010]} c={led?"#a3d5ff":"#34363c"} em={led?1.5:0}/></group>)}
 {/* GPU: dual-fan RTX 3060 Ti reference-size shroud, backplate, heatsink, PCI bracket. */}
 <Box p={[.003,.191,-.012]} s={[.128,.043,.246]} c="#222428" r={.006}/>
 <Box p={[.003,.215,-.012]} s={[.124,.005,.244]} c="#44464a"/>
 <Box p={[-.059,.193,-.012]} s={[.004,.030,.226]} c="#313337"/>
 <ComponentLabel p={[-.062,.196,-.012]} w={.185} h={.016} text="GEFORCE RTX"/>
 <ComponentLabel p={[-.062,.180,.055]} w={.065} h={.010} text="3060 Ti" color="#a7c56d"/>
 {[-.072,.048].map(z=><CaseFan key={z} p={[.007,.167,z]} r={.045} rotation={[Math.PI,0,0]}/>)}
 <Box p={[.005,.192,-.143]} s={[.122,.034,.008]} c="#626569"/>
 {/* AIO pump on the CPU, two hoses to the radiator and top case fans. */}
 <Cylinder p={[.043,.325,-.035]} top={.035} bottom={.035} h={.034} c="#16171a" rot={[0,0,Math.PI/2]}/>
 <Cylinder p={[.024,.325,-.035]} top={.027} bottom={.027} h={.002} c={led?"#9fcfff":"#777c82"} em={led?1.3:0} rot={[0,0,Math.PI/2]}/>
 <Cylinder p={[.022,.325,-.035]} top={.022} bottom={.022} h={.003} c="#272a30" rot={[0,0,Math.PI/2]}/>
 <CoolantTube points={[[.030,.351,-.035],[.012,.396,-.064],[-.01,.422,-.09],[-.015,.434,-.135]]}/>
 <CoolantTube points={[[.028,.347,-.014],[.005,.391,-.015],[-.022,.423,-.050],[-.031,.434,-.124]]}/>
 <Box p={[0,.435,-.026]} s={[.144,.020,.258]} c="#282a2c" r={.002}/>
 {[-.089,.032].map(z=><CaseFan key={z} p={[0,.421,z]} r={.052} rotation={[Math.PI,0,0]} led={led}/>)}
 <CaseFan p={[0,.343,-.158]} r={.045} rotation={[Math.PI/2,0,0]} led={led}/>
 <Box p={[-.081,.424,0]} s={[.007,.004,.306]} c={led?"#c0e2ff":"#35373b"} em={led?2.1:0}/>
 <pointLight position={[-.035,.315,.025]} intensity={led?.25:0} color="#91c7ff" distance={.60} decay={2}/>
 {/* Four slender trim edges, screws, and translucent side panel. */}
 {[-.167,.167].map(z=><Box key={z} p={[-.094,.2315,z]} s={[.006,.440,.014]} c="#1e2022"/>)}
 {[.026,.437].map(y=><Box key={y} p={[-.094,y,0]} s={[.006,.019,.339]} c="#1d1e20"/>)}
 <mesh position={[-.097,.232,0]}><boxGeometry args={[.003,.411,.325]}/><meshPhysicalMaterial color="#a3b3c0" transparent opacity={.14} roughness={.18} metalness={.07} depthWrite={false}/></mesh>
 {[-.151,.151].flatMap(z=>[.041,.422].map(y=><Cylinder key={y+','+z} p={[-.099,y,z]} top={.0035} bottom={.0035} h={.002} c="#696d72" rot={[0,0,Math.PI/2]}/>))}
 </group>
}
function ComputerTower({p,variant=0}:{p:Vec,variant?:number}){
 return <group position={p}>
 {variant===0?<GlassComputer/>:<><Box p={[0,.2315,0]} s={[.192,.463,.352]} c="#262626" r={.012}/>
 <Box p={[0,.232,.178]} s={[.175,.445,.009]} c="#1b1b1c" r={.006}/>
 {Array.from({length:10},(_,i)=><Box key={i} p={[0,.10+i*.027,.184]} s={[.116,.004,.002]} c="#414141"/>)}
 <Box p={[.058,.426,.184]} s={[.020,.009,.004]} c="#77797b" r={.002}/>
 <Box p={[-.058,.426,.185]} s={[.012,.006,.003]} c="#dddddd" em={.3} r={.002}/>
 <Box p={[.098,.24,0]} s={[.003,.36,.275]} c="#303235" r={.001}/></>}
 {[-.06,.06].map(x=><Box key={x} p={[x,.008,-.005]} s={[.028,.015,.30]} c="#111111" r={.003}/>)}
 </group>
}
function EchoDot({height}:{height:number}){
 const fabric=materialMaps('fabric'),scene=useInteractions()
 const click=(e:ThreeEvent<MouseEvent>)=>{if(!scene.enabled||e.delta>5)return;e.stopPropagation();scene.onAlexa()}
 return <group name="Amazon Echo Dot 3ª geração cinza" position={[.795,height,-.235]} onClick={scene.enabled?click:undefined}>
 <mesh position={[0,.020,0]} castShadow receiveShadow><cylinderGeometry args={[.0485,.0495,.039,48]}/><meshStandardMaterial color="#77797c" map={fabric.color} bumpMap={fabric.bump} bumpScale={.0007} roughness={.98}/></mesh>
 <Cylinder p={[0,.003,0]} top={.049} bottom={.046} h={.006} c="#4f5052"/>
 <Cylinder p={[0,.040,0]} top={.048} bottom={.049} h={.005} c="#555658"/>
 <Cylinder p={[0,.043,0]} top={.047} bottom={.047} h={.002} c="#333537"/>
 <mesh position={[0,.044,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.0456,.0476,48]}/><meshStandardMaterial color={scene.alexaPlaying?"#36b8ff":"#78848e"} emissive="#33aaff" emissiveIntensity={scene.alexaPlaying?1.5:0} roughness={.5}/></mesh>
 {[[0,-.025],[.025,0],[0,.025],[-.025,0]].map(([x,z],i)=><group key={i} position={[x,.0445,z]}><Cylinder p={[0,0,0]} top={.007} bottom={.007} h={.002} c="#4a4c50"/>{i===0||i===2?<><Box p={[0,.0015,0]} s={[.008,.001,.0012]} c="#a8aaad"/>{i===0&&<Box p={[0,.0015,0]} s={[.0012,.001,.008]} c="#a8aaad"/>}</>:<Cylinder p={[0,.0015,0]} top={.0018} bottom={.0018} h={.001} c="#aaaeb2"/>}</group>)}
 </group>
}
function HuaweiRouter(){
 return <group name="Roteador Huawei Wi-Fi 6 preto (AX3-style)" position={[0,.72,-.045]}>
 <Box p={[0,.018,0]} s={[.225,.035,.148]} c="#1b1c1e" r={.006} surface="plastic"/>
 <Box p={[0,.036,0]} s={[.220,.003,.143]} c="#232427" r={.001} surface="plastic"/>
 {[-.09,-.030,.030,.09].map((x,i)=><group key={x} position={[x,.025,-.072]} rotation={[.10,0,(i-1.5)*.075]}><Cylinder p={[0,0,0]} top={.008} bottom={.008} h={.016} c="#242527" rot={[0,0,Math.PI/2]}/><Box p={[0,.076,0]} s={[.017,.151,.009]} c="#252628" r={.004} surface="plastic"/></group>)}
 <Box p={[0,.016,.075]} s={[.009,.002,.0015]} c="#5acb86" em={1.1} r={.0007}/>
 {[-.068,-.023,.023,.068].map(x=><Box key={x} p={[x,.018,-.075]} s={[.017,.012,.002]} c="#111111" r={.001}/>)}
 <Box p={[0,.038,-.012]} s={[.038,.001,.007]} c="#4b4c50" r={.0005}/>
 </group>
}
function Monitor({p,w,h,angle=0,model}:{p:Vec,w:number,h:number,angle?:number,model:'alienware'|'benq'}){
 const scene=useInteractions(),monitorId=model==='benq'?'monitorSecondary':'monitorMain',powered=scene.state[monitorId]
 const benq=model==='benq',bezel=benq?.032:.010,depth=benq?.060:.025
 const [source,avatar]=useTexture([import.meta.env.BASE_URL+'textures/moraine-lake.jpg',import.meta.env.BASE_URL+'textures/cesaroeduardo-x-avatar.jpg'])
 const landscape=useMemo(()=>{if(!benq)return makeTwitter(source.image as HTMLImageElement,avatar.image as HTMLImageElement);const t=source.clone(),aspect=(w-bezel)/(h-bezel-.006),photo=source.image.width/source.image.height;t.repeat.set(aspect/photo,1);t.offset.set((1-t.repeat.x)/2,0);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t},[source,avatar,benq,w,h,bezel])
 useEffect(()=>()=>landscape.dispose(),[landscape])
 const player=useMemo(()=>benq?makeNowPlaying(source.image as HTMLImageElement):null,[benq,source])
 useEffect(()=>()=>player?.texture.dispose(),[player])
 const playing=benq&&powered&&scene.alexaPlaying,screen=playing&&player?player.texture:landscape,lastUpdate=useRef(-1)
 useEffect(()=>{if(playing&&player){const a=scene.audioElement.current;player.update(scene.alexaTitle,a?.currentTime??0,a?.duration??0);lastUpdate.current=-1}},[playing,player,scene.alexaTitle,scene.audioElement])
 useFrame(()=>{if(!playing||!player)return;const a=scene.audioElement.current,t=a?.currentTime??0;if(Math.abs(t-lastUpdate.current)<.35)return;lastUpdate.current=t;player.update(scene.alexaTitle,t,a?.duration??0)})
 const clickPlayer=playing&&scene.enabled?(e:ThreeEvent<MouseEvent>)=>{const u=e.uv;if(!u||e.delta>5)return;if(Math.hypot((u.x-.5)*640,((1-u.y)-754/1100)*1100)<65){e.stopPropagation();scene.onAlexa()}}:undefined
 return <group position={p} rotation={[0,angle,0]} onClick={sceneClick(scene,monitorId)}>
 <Box p={[0,0,0]} s={[w,h,depth]} c={benq?'#151515':'#1d1e20'} r={.009} surface="plastic"/>
 <mesh name={benq?'Monitor secundário':'Monitor principal'} onClick={clickPlayer} position={[0,.004,depth/2+.001]}><planeGeometry args={[w-bezel,h-bezel-.006]}/><meshStandardMaterial map={powered?screen:null} emissiveMap={powered?screen:null} color={powered?"#ffffff":"#101215"} emissive={powered?"#ffffff":"#000000"} emissiveIntensity={powered?.32:0} roughness={.35}/></mesh>
 {!benq&&<Box p={[0,-.028,-.032]} s={[w*.55,h*.56,.037]} c="#252628" r={.012} surface="plastic"/>}
 <Box p={[0,-h*.5+.010,depth/2+.003]} s={[w*.17,.003,.001]} c={benq?'#777777':'#bababa'}/>
 <Box p={[0,-h*.5-.050,-.025]} s={[.042,.10,.045]} c={metal} surface="metal"/>
 <Box p={[0,-h*.5-.098,.006]} s={[benq?.22:.23,.012,.18]} c={metal} r={.012} surface="metal"/>
 </group>
}
function RoundedPanel({position,width,height,depth,radius,color,emissive=0}:{position:Vec,width:number,height:number,depth:number,radius:number,color:string,emissive?:number}){
 const geometry=useMemo(()=>{
  const w=width/2,h=height/2,r=Math.min(radius,w,h),path=new THREE.Shape()
  path.moveTo(-w+r,-h);path.lineTo(w-r,-h);path.quadraticCurveTo(w,-h,w,-h+r);path.lineTo(w,h-r);path.quadraticCurveTo(w,h,w-r,h);path.lineTo(-w+r,h);path.quadraticCurveTo(-w,h,-w,h-r);path.lineTo(-w,-h+r);path.quadraticCurveTo(-w,-h,-w+r,-h)
  const g=new THREE.ExtrudeGeometry(path,{depth,bevelEnabled:false,curveSegments:10});g.translate(0,0,-depth/2);return g
 },[width,height,depth,radius])
 useEffect(()=>()=>geometry.dispose(),[geometry])
 return <mesh position={position} geometry={geometry} castShadow receiveShadow><meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissive} roughness={.44}/></mesh>
}
function KeyLight({height,p,on,brightness,temperature}:{height:number,p:Vec,on:boolean,brightness:number,temperature:number}){
 const scene=useInteractions()
 const target=useRef<THREE.Object3D>(null),spot=useRef<THREE.SpotLight>(null)
 useLayoutEffect(()=>{if(target.current&&spot.current)spot.current.target=target.current as unknown as typeof spot.current.target},[])
 const mix=THREE.MathUtils.clamp((temperature-2900)/4100,0,1),color=new THREE.Color('#ffd2a0').lerp(new THREE.Color('#e6f1ff'),mix),power=on?brightness/100:0
 return <group name="Elgato Key Light" position={[p[0],height,p[2]]} onClick={sceneClick(scene,'keyLight')}>
 <Box p={[0,-.025,-.025]} s={[.082,.068,.072]} c="#161616" r={.008} surface="metal"/>
 <Rod a={[0,.018,-.045]} b={[0,.846,-.045]} r={.014} c="#282828"/>
 <Sphere p={[0,.85,-.045]} s={[.020,.020,.020]} c="#222222"/>
 <group position={[0,.90,.013]} rotation={[.16,0,0]}>
 <RoundedPanel position={[0,0,0]} width={.35} height={.25} depth={.030} radius={.042} color="#222326"/>
 <RoundedPanel position={[0,0,.016]} width={.328} height={.228} depth={.003} radius={.034} color={power?('#'+color.getHexString()):'#d2d0ca'} emissive={power*2.2}/>
 <Box p={[0,-.055,-.032]} s={[.056,.052,.038]} c="#222222" r={.006}/>
 </group>
 <object3D ref={target} position={[0,.46,1.02]}/>
 <spotLight ref={spot} position={[0,.90,.045]} color={color} intensity={power*17} angle={.68} penumbra={.85} distance={4} decay={2}/>
 </group>
}
function Microphone({height}:{height:number}){
 // C-clamp grips the right-hand vertical edge and underside, not a freestanding base.
 const a:Vec=[.958,height-.012,-.105],b:Vec=[.82,height+.50,.035],c:Vec=[.34,height+.38,.28],d:Vec=[.24,height+.365,.30]
 return <group>
 <Box p={[.958,height-.028,-.105]} s={[.026,.10,.056]} c="#1a1a1b" r={.004} surface="metal"/>
 <Box p={[.929,height-.068,-.105]} s={[.078,.018,.056]} c="#1a1a1b" r={.003} surface="metal"/>
 <Box p={[.934,height-.006,-.105]} s={[.035,.012,.052]} c="#222222" r={.003} surface="metal"/>
 <Cylinder p={[.925,height-.091,-.105]} top={.012} bottom={.012} h={.045} c="#212121"/>
 <Rod a={a} b={b} r={.012} c="#222225"/><Rod a={[a[0]-.027,a[1],a[2]-.018]} b={[b[0]-.025,b[1],b[2]-.018]} r={.009}/>
 <Rod a={b} b={c} r={.013}/><Rod a={[b[0],b[1]-.025,b[2]-.027]} b={[c[0],c[1]-.025,c[2]-.027]} r={.009}/>
 <Sphere p={b} s={[.025,.025,.025]} c="#292929"/><Sphere p={c} s={[.023,.023,.023]} c="#242424"/><Rod a={c} b={d} r={.010}/>
 {/* SoloCast: compact rounded body, metal grille, mute surface and red status LED. */}
 <group position={d}>
 <Cylinder p={[0,-.013,0]} top={.013} bottom={.013} h={.026} c="#141414"/>
 <Box p={[0,-.070,0]} s={[.061,.118,.059]} c="#1b1b1d" r={.025} surface="plastic"/>
 <Box p={[0,-.093,0]} s={[.062,.062,.060]} c="#363638" r={.021} surface="metal"/>
 {Array.from({length:8},(_,i)=><Box key={i} p={[0,-.069-i*.006,.0305]} s={[.041,.0015,.001]} c="#171719"/>)}
 <Sphere p={[0,-.043,.0305]} s={[.003,.003,.0017]} c="#ef3f39" em={1.5}/>
 <Box p={[0,-.028,.030]} s={[.025,.004,.001]} c="#bdbdbd"/>
 <Box p={[0,-.131,0]} s={[.039,.003,.038]} c="#272729" r={.001}/>
 </group>
 </group>
}
function DeskControl({height,onHeight}:{height:number,onHeight?:(x:number)=>void}){
 const scene=useInteractions()
 const display=useMemo(()=>{const cv=document.createElement('canvas');cv.width=384;cv.height=240;const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t},[])
 useEffect(()=>{
  const c=(display.image as HTMLCanvasElement).getContext('2d')!
  c.fillStyle='#131419';c.fillRect(0,0,384,240)
  c.textAlign='center';c.fillStyle='#d6e4ff';c.font='bold 56px monospace';c.fillText((height*100).toFixed(1),194,95)
  c.font='28px sans-serif';c.fillText('⌃',55,90);c.fillText('⌄',55,173)
  c.font='26px sans-serif';c.fillText('Ⅰ  74',135,166);c.fillText('Ⅱ  118',260,166)
  c.font='20px sans-serif';c.fillStyle='#a6abb5';c.fillText('ELEMENTS',194,214);display.needsUpdate=true
 },[display,Math.round(height*1000)])
 useEffect(()=>()=>display.dispose(),[display])
 const select=(e:ThreeEvent<MouseEvent>)=>{if(!scene.enabled||e.delta>11)return;e.stopPropagation();onHeight?.(nextDeskPreset(height))}
 return <group name="Display da mesa · 74 / 118 cm" position={[.785,height+.0015,.255]} rotation={[-Math.PI/2,0,0]} onClick={scene.enabled?select:undefined}>
 <RoundedPanel position={[0,0,0]} width={.125} height={.078} depth={.003} radius={.012} color="#292a2e"/>
 <RoundedPanel position={[0,0,.002]} width={.113} height={.066} depth={.002} radius={.009} color="#101116"/>
 <mesh position={[0,0,.0035]}><planeGeometry args={[.108,.061]}/><meshStandardMaterial map={display} emissiveMap={display} emissive="#ffffff" emissiveIntensity={.25} roughness={.26}/></mesh>
 {scene.enabled&&<mesh position={[0,0,.005]} onPointerDown={e=>e.stopPropagation()}><planeGeometry args={[.132,.085]}/><meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false}/></mesh>}
 </group>
}
function Tablet({height}:{height:number}){
 // iPad Pro 11-inch (2018): 247.6 × 178.5 × 5.9 mm.
 const picture=useMemo(makeTabletCursor,[])
 useEffect(()=>()=>picture.dispose(),[picture])
 return <group name="iPad Pro 2018" position={[-.20,height,.015]}>
 {/* Stand stays level on the desk; the tablet alone tilts at 75 degrees. */}
 <Box p={[0,.009,-.013]} s={[.145,.018,.105]} c="#242424" r={.006} surface="metal"/>
 <Box p={[0,.055,-.027]} s={[.118,.105,.015]} c="#303236" r={.005} rot={[Math.PI/12,0,0]} surface="metal"/>
 <Box p={[0,.010,.024]} s={[.155,.018,.014]} c="#2a2b2d" r={.003}/>
 <group position={[0,.092,0]} rotation={[75*Math.PI/180,0,0]}>
 <Box p={[0,0,0]} s={[.2476,.0059,.1785]} c="#606267" r={.0028} surface="metal"/>
 <Box p={[0,.0032,0]} s={[.245,.001,.176]} c="#121315" r={.0005}/>
 <mesh position={[0,.0039,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.235,.164]}/><meshStandardMaterial map={picture} emissiveMap={picture} emissive="#ffffff" emissiveIntensity={.33} roughness={.33}/></mesh>
 <Sphere p={[.120,.004,0]} s={[.0015,.0007,.0015]} c="#25262a"/>
 <Box p={[.124,0,0]} s={[.001,.0025,.009]} c="#161719" r={.0005}/>
 </group></group>
}

function MacBookDock({height}:{height:number}){
 const logo=useMemo(appleLogo,[]);useEffect(()=>()=>logo.dispose(),[logo])
 return <group name="Dual graphite MacBook stand" position={[-.77,height,-.17]}>
 <Box p={[0,.012,0]} s={[.157,.024,.177]} c="#48494b" r={.011} surface="metal"/>
 {/* Two adjustable, padded slots, narrow Air and thicker 2012 Pro. */}
 {[-.062,-.012,.058].map((x,i)=><group key={x}><Box p={[x,.050,0]} s={[i===1?.029:.033,.073,.177]} c="#535458" r={.008} surface="metal"/><Box p={[x+(i===2?-.015:.015),.051,0]} s={[.003,.056,.162]} c="#222325" r={.001}/></group>)}
 <group name="MacBook Air M5 13-inch Midnight" position={[-.036,.024+.215/2,0]}>
 <Box p={[0,0,0]} s={[.0113,.215,.3041]} c="#293746" r={.0054} surface="metal"/>
 <Box p={[.0046,0,0]} s={[.001,.212,.301]} c="#364554" r={.0004} surface="metal"/>
 <mesh position={[.0058,0,0]} rotation={[0,Math.PI/2,0]}><planeGeometry args={[.043,.043]}/><meshStandardMaterial map={logo} transparent roughness={.4}/></mesh>
 {[-.125,-.105,-.078].map(z=><Box key={z} p={[0,-.106,z]} s={[.003,.002,.012]} c="#34373b" r={.0007}/>)}
 </group>
 <group name="MacBook Pro 13-inch 2012" position={[.029,.024+.227/2,0]}>
 <Box p={[0,0,0]} s={[.0241,.227,.325]} c="#b7b9ba" r={.008} surface="metal"/>
 <Box p={[.008,0,0]} s={[.008,.223,.321]} c="#d4d5d5" r={.0037} surface="metal"/>
 <Box p={[.0035,.112,0]} s={[.001,.002,.314]} c="#46484a"/>
 <mesh position={[.0123,0,0]} rotation={[0,Math.PI/2,0]}><planeGeometry args={[.045,.045]}/><meshStandardMaterial map={logo} transparent roughness={.5}/></mesh>
 {[-.127,-.098,-.068,-.041,-.014].map((z,i)=><Box key={z} p={[-.002,-.112,z]} s={[i===0?.014:.008,.003,i===0?.016:.012]} c="#3b3c3d" r={.001}/>)}
 <Box p={[-.003,.112,.045]} s={[.003,.003,.12]} c="#4c4d50"/>
 </group>
 </group>
}
function LandscapeFrame(){
 // Full-bleed reproduction with the original geometry undistorted; the photographic paper
 // continues to either side, so the wide frame has no separate white mat.
 const source=useTexture(import.meta.env.BASE_URL+'textures/kandinsky-triangle.jpg')
 const picture=useMemo(()=>{const im=source.image as HTMLImageElement,cv=document.createElement('canvas');cv.width=1560;cv.height=760;const ctx=cv.getContext('2d')!,sx=im.width*.025,sw=im.width*.95,sh=im.height*.72,sy=(im.height-sh)*.5,dw=sw*cv.height/sh,left=(cv.width-dw)/2
  ctx.drawImage(im,sx,sy,im.width*.10,sh,0,0,left+.5,cv.height)
  ctx.drawImage(im,im.width*.875,sy,im.width*.10,sh,left+dw-.5,0,cv.width-left-dw+.5,cv.height)
  ctx.drawImage(im,sx,sy,sw,sh,left,0,dw,cv.height)
  const img=ctx.getImageData(0,0,cv.width,cv.height),d=img.data;for(let i=0;i<d.length;i+=4){const y=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];d[i]=d[i+1]=d[i+2]=y}ctx.putImageData(img,0,0)
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t},[source])
 useEffect(()=>()=>picture.dispose(),[picture])
 return <group name="Vassily Kandinsky – Triangle noir sur fond blanc (1922–1933)">
 <Box p={[0,1.54,0]} s={[1.6,.80,.038]} c="#202020" surface="wood"/>
 <mesh position={[0,1.54,.020]}><planeGeometry args={[1.556,.756]}/><meshStandardMaterial map={picture} roughness={.83}/></mesh>
 </group>
}
function ProKeyboard({p}:{p:Vec}){
 const keycaps=useRef<THREE.InstancedMesh>(null)
 const keys=useMemo(()=>{
  const result:{x:number,z:number,w:number,label:string}[]=[],unit=.0183
  const rows=[['Esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'],['~','1','2','3','4','5','6','7','8','9','0','-','=','⌫'],['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],['Caps','A','S','D','F','G','H','J','K','L',';',"'","Enter"],['Shift','Z','X','C','V','B','N','M',',','.','/','Shift'],['Ctrl','Win','Alt','', 'Alt','Fn','Menu','Ctrl']]
  rows.forEach((row,j)=>{let x=-.170;row.forEach((label,i)=>{let n=label===''?6.25:label==='⌫'?2:label==='Tab'||label==='\\'?1.5:label==='Caps'?1.75:label==='Enter'?2.25:label==='Shift'?(i===0?2.25:2.75):j===5?1.25:1;if(j===0&&(i===1||i===5||i===9))x+=.009;const w=n*unit;result.push({x:x+w/2,z:-.052+j*.021,w:w-.0025,label});x+=w})})
  ;[['Prt','Scr','Pause'],['Ins','Home','PgUp'],['Del','End','PgDn'],[],['','↑',''],['←','↓','→']].forEach((r,j)=>r.forEach((label,i)=>{if(label)result.push({x:.119+i*.019,z:-.052+j*.021,w:.0165,label})}))
  return result
 },[])
 useLayoutEffect(()=>{if(!keycaps.current)return;const o=new THREE.Object3D();keys.forEach((k,i)=>{o.position.set(k.x,.025,k.z);o.scale.set(k.w,.012,.0165);o.updateMatrix();keycaps.current!.setMatrixAt(i,o.matrix)});keycaps.current.instanceMatrix.needsUpdate=true},[keys])
 const labels=useMemo(()=>{const cv=document.createElement('canvas');cv.width=1444;cv.height=612;const ctx=cv.getContext('2d')!;ctx.fillStyle='#c9d2e1';ctx.textAlign='center';ctx.textBaseline='middle';for(const k of keys){ctx.font=(k.label.length>2?'23':'29')+'px sans-serif';ctx.fillText(k.label,(k.x/.361+.5)*cv.width,(k.z/.153+.5)*cv.height)}const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t},[keys])
 useEffect(()=>()=>labels.dispose(),[labels])
 return <group name="Logitech G PRO TKL" position={p}>
 <Box p={[0,.011,0]} s={[.361,.022,.153]} c="#18191b" r={.006} surface="plastic"/>
 <instancedMesh ref={keycaps} args={[undefined,undefined,keys.length]} castShadow receiveShadow><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#303135" roughness={.77}/></instancedMesh>
 <mesh position={[0,.032,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.361,.153]}/><meshStandardMaterial map={labels} transparent depthWrite={false} roughness={.7}/></mesh>
 <Box p={[.151,.023,-.067]} s={[.019,.003,.004]} c="#80b2cf" em={.4} r={.001}/>
 </group>
}
function ProMouse({p}:{p:Vec}){
 return <group name="Logitech G PRO Wireless" position={p}>
 <Sphere p={[0,.018,.003]} s={[.03175,.020,.0625]} c="#1e2023"/>
 <Sphere p={[0,.020,.016]} s={[.031,.020,.047]} c="#24262a"/>
 <Box p={[-.015,.024,-.032]} s={[.028,.014,.052]} c="#232529" r={.009} surface="plastic"/>
 <Box p={[.015,.024,-.032]} s={[.028,.014,.052]} c="#232529" r={.009} surface="plastic"/>
 <Cylinder p={[0,.035,-.020]} top={.009} bottom={.009} h={.009} c="#131313" rot={[0,0,Math.PI/2]}/>
 <Box p={[-.031,.018,.003]} s={[.004,.008,.014]} c="#303236" r={.002}/>
 <Box p={[-.031,.018,.020]} s={[.004,.008,.013]} c="#303236" r={.002}/>
 <group position={[0,.039,.032]} rotation={[-Math.PI/2,0,0]}><RoundedPanel position={[0,0,0]} width={.012} height={.002} depth={.001} radius={.001} color="#d6e2f5" emissive={.6}/></group>
 </group>
}
function TuftedSurface({width,depth,position,rotation=[0,0,0]}:{width:number,depth:number,position:Vec,rotation?:Vec}){
 const maps=materialMaps('fabric'),geom=useMemo(()=>{
  const g=new THREE.PlaneGeometry(width,depth,96,42),p=g.attributes.position
  // A continuous padded surface, with asymmetric depressions and seam tension from button tufting.
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),u=x/width+.5,v=y/depth+.5;let dent=0
   for(const a of [.24,.50,.76])for(const b of [.27,.72]){const d=((u-a)/.060)**2+((v-b)/.105)**2;dent=Math.max(dent,Math.exp(-d)*.022)}
   const seams=Math.exp(-(((v-.50)/.028)**2))*.007+Math.max(...[.24,.50,.76].map(a=>Math.exp(-(((u-a)/.021)**2))*.006))
   const edge=Math.min(1,Math.min(u,1-u)*12,Math.min(v,1-v)*12)
   p.setZ(i,edge*(.012+.011*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)-dent-seams))
  }g.computeVertexNormals();return g
 },[width,depth])
 useEffect(()=>()=>geom.dispose(),[geom])
 return <mesh position={position} rotation={rotation} geometry={geom} castShadow receiveShadow><meshStandardMaterial color="#767275" roughness={.98} map={maps.color} bumpMap={maps.bump} bumpScale={.0008}/></mesh>
}
function AnittaSofa(){
 return <group name="Sofá-cama Anitta suede cinza">
 {/* Closed size 1.88 × .92 × .90 m; low armless click-clack sofa, fixed seat, tapered wood feet. */}
 {[-.80,.80].flatMap(x=>[-.32,.31].map(z=><Cylinder key={x+','+z} p={[x,.087,z]} top={.031} bottom={.018} h={.174} c="#76533b"/>))}
 <Box p={[0,.226,-.005]} s={[1.86,.15,.87]} c="#625e61" r={.045} surface="fabric"/>
 <Box p={[0,.357,.10]} s={[1.88,.155,.72]} c="#777376" r={.069} surface="fabric"/>
 <TuftedSurface width={1.76} depth={.60} position={[0,.426,.10]} rotation={[-Math.PI/2,0,0]}/>
 <group position={[0,.405,-.258]} rotation={[-.22,0,0]}>
 <Box p={[0,.24,0]} s={[1.88,.54,.18]} c="#777376" r={.075} surface="fabric"/>
 <TuftedSurface width={1.76} depth={.43} position={[0,.24,.086]}/>
 </group>
 </group>
}
function SecondBrainBook({height}:{height:number}){
 const cover=useTexture(import.meta.env.BASE_URL+'textures/segundo-cerebro.jpg');cover.colorSpace=THREE.SRGBColorSpace;cover.anisotropy=4
 const w=.160,d=.230,h=.018
 return <group name="Criando um Segundo Cérebro · Tiago Forte · Sextante" position={[.016,height+.001,0]} rotation={[0,.22,0]}>
  <Box p={[0,h/2,0]} s={[w-.004,h-.002,d-.004]} c="#eee9d9" r={.001}/>
  <Box p={[0,.0008,0]} s={[w,.0016,d]} c="#e7e2d3" r={.0005}/>
  <Box p={[-w/2+.0015,h/2,0]} s={[.003,h,d]} c="#e8e1d1" r={.0007}/>
  {Array.from({length:10},(_,i)=><group key={i}><Box p={[w/2-.0012,.002+i*.0015,0]} s={[.0005,.00022,d-.003]} c="#cfc8b8"/><Box p={[0,.002+i*.0015,d/2-.0012]} s={[w-.004,.00022,.0005]} c="#cfc8b8"/></group>)}
  <mesh position={[0,h+.001,0]} rotation={[-Math.PI/2,0,0]} castShadow receiveShadow><planeGeometry args={[w,d]}/><meshStandardMaterial map={cover} roughness={.72} color="#ffffff"/></mesh>
 </group>
}
function SideTable(){
 const t=SIDE_TABLE,legs=sideTableFrame()
 return <group name="Mesa lateral de madeira e arame circular">
  <mesh position={[0,t.topY,0]} castShadow receiveShadow><cylinderGeometry args={[t.radius,t.radius-.002,t.topThickness,64]}/><PhotoWood color="#916947"/></mesh>
  <mesh position={[0,.010,0]} rotation={[-Math.PI/2,0,0]} castShadow receiveShadow><torusGeometry args={[t.baseRadius,t.legRadius,10,64]}/><meshStandardMaterial color="#252526" metalness={.56} roughness={.45}/></mesh>
  <mesh position={[0,t.topY-t.topThickness/2,0]} rotation={[-Math.PI/2,0,0]} castShadow receiveShadow><torusGeometry args={[t.topRingRadius,t.legRadius,10,64]}/><meshStandardMaterial color="#252526" metalness={.56} roughness={.45}/></mesh>
  {legs.map((l,i)=><Rod key={i} a={l.a} b={l.b} r={t.legRadius} c="#252526"/>)}
  <SecondBrainBook height={t.height}/>
 </group>
}
function MeshChairPanel({head=false}:{head?:boolean}){
 const panel=useMemo(()=>chairPanel(head?ADDIT_HEAD_ROWS:ADDIT_BACK_ROWS,head?.012:.018,head?.010:.014),[head])
 const weave=useMemo(()=>chairWeave(head?40:72,head?17:86),[head])
 useEffect(()=>()=>{panel.fabric.dispose();panel.frame.dispose();weave.dispose()},[panel,weave])
 return <group>
  <mesh name={head?'Tela do apoio de cabeça':'Tela mesh do encosto'} geometry={panel.fabric} receiveShadow><meshStandardMaterial color="#343638" alphaMap={weave} alphaTest={.39} alphaToCoverage side={THREE.DoubleSide} roughness={.94}/></mesh>
  <mesh geometry={panel.frame} castShadow receiveShadow><meshStandardMaterial color="#202123" roughness={.74}/></mesh>
 </group>
}
function AdditChair(){
 return <group name="Frisokar Addit Presidente">
 <Cylinder p={[0,.21,0]} top={.026} bottom={.037} h={.26} c="#202123"/><Cylinder p={[0,.36,0]} top={.022} bottom={.022} h={.15} c="#303133"/>
 {Array.from({length:5},(_,i)=><group key={i} rotation={[0,i*Math.PI*2/5,0]}>
  <Box p={[0,.099,.151]} s={[.054,.050,.315]} c="#222325" r={.012} rot={[.16,0,0]}/>
  <Cylinder p={[0,.055,.297]} top={.019} bottom={.019} h={.043} c="#232426"/>
  {[-.018,.018].map(x=><Cylinder key={x} p={[x,.032,.297]} top={.031} bottom={.031} h={.021} rot={[0,0,Math.PI/2]} c="#131416"/>)}
 </group>)}
 <Box p={[0,.416,-.015]} s={[.42,.035,.43]} c="#232426" r={.016}/><Box p={[0,.469,.008]} s={[.50,.093,.48]} c="#212223" r={.043} surface="fabric"/>
 <Box p={[0,.394,-.02]} s={[.18,.037,.23]} c="#202124" r={.008}/>
 <Rod a={[.07,.394,.04]} b={[.20,.366,.10]} r={.009}/><Box p={[.208,.364,.10]} s={[.045,.018,.027]} c="#151617" r={.007}/>
 {/* Independent open mesh backrest, with the distinctive rear Y support. */}
 <MeshChairPanel/>
 <Rod a={[0,.43,-.18]} b={[0,.524,-.252]} r={.031} c="#232426"/>
 <Box p={[0,.639,-.208]} s={[.072,.23,.038]} c="#28292b" r={.013} rot={[.20,0,0]}/>
 <Rod a={[0,.735,-.201]} b={[-.087,1.058,-.292]} r={.019} c="#262729"/>
 <Rod a={[0,.735,-.201]} b={[.087,1.058,-.292]} r={.019} c="#262729"/>
 <Rod a={[-.038,1.070,-.290]} b={[-.038,1.141,-.283]} r={.009} c="#27282a"/>
 <Rod a={[.038,1.070,-.290]} b={[.038,1.141,-.283]} r={.009} c="#27282a"/>
 <MeshChairPanel head/>
 {/* T-shaped height-adjustable armrests and textured arm pads. */}
 {[-1,1].map(sign=><group key={sign}>
  <Box p={[sign*.23,.424,-.046]} s={[.091,.025,.15]} c="#232426" r={.008}/>
  <Rod a={[sign*.258,.444,-.049]} b={[sign*.271,.635,.008]} r={.020} c="#232426"/>
  <Box p={[sign*.271,.639,.008]} s={[.043,.071,.039]} c="#292a2c" r={.007}/>
  <Box p={[sign*.271,.686,.031]} s={[.079,.036,.247]} c="#252628" r={.015}/>
  <Box p={[sign*.287,.627,.011]} s={[.014,.025,.027]} c="#141516" r={.004}/>
 </group>)}
 </group>
}
export function Furniture({id,height,doors,light,onHeight,keyLightOn=true,keyLightBrightness=45,keyLightTemperature=4500}:{id:ItemId,height:number,doors:boolean,light:number,onHeight?:(x:number)=>void,keyLightOn?:boolean,keyLightBrightness?:number,keyLightTemperature?:number}){
 const scene=useInteractions()
 switch(id){
 case 'desk':return <group>
 <Box p={[0,height-.024,0]} s={[1.9,.048,.75]} c={wood} r={.02} surface="wood"/>
 {[-.73,.73].map(x=><group key={x}><Box p={[x,(height-.08)/2,0]} s={[.075,height-.08,.085]} c={metal} r={.01}/><Box p={[x,.033,0]} s={[.11,.066,.59]} c={metal} r={.015}/></group>)}
 <Box p={[0,height-.08,-.16]} s={[1.56,.08,.07]} c={dark}/>
 <Box p={[0,height+.006,.16]} s={[.9,.012,.34]} c="#26282a" r={.02} surface="fabric"/>
 <ProKeyboard p={[-.10,height+.012,.17]}/>
 <ProMouse p={[.31,height+.012,.18]}/>
 {/* Low monitor riser, with separate feet and model-specific stands. */}
 <Box p={[.075,height+.096,-.23]} s={[1.12,.035,.25]} c="#4c4d50" r={.009} surface="metal"/>
 {[-.44,.58].map(x=><Box key={x} p={[x,height+.042,-.23]} s={[.075,.084,.22]} c="#424347" r={.005} surface="metal"/>)}
 <Monitor p={[-.20,height+.3775,-.245]} w={.556} h={.325} model="alienware"/>
 <group name="webcam" position={[-.20,height+.563,-.234]}>
 <Box p={[0,-.019,-.006]} s={[.037,.027,.035]} c="#202123" r={.004}/>
 <RoundedPanel position={[0,0,0]} width={.082} height={.034} depth={.031} radius={.010} color="#232426"/>
 <Cylinder p={[0,0,.017]} top={.011} bottom={.011} h={.004} c="#100f12" rot={[Math.PI/2,0,0]}/>
 <Sphere p={[0,0,.020]} s={[.0065,.0065,.0025]} c="#323e4d"/>
 <Sphere p={[.026,.005,.016]} s={[.0015,.0015,.001]} c="#adadaf"/>
 </group>
 <Monitor p={[.32,height+.505,-.22]} w={.350} h={.579} angle={-.15} model="benq"/>
 <MacBookDock height={height}/>
 <EchoDot height={height}/><Tablet height={height}/><DeskControl height={height} onHeight={onHeight}/><KeyLight height={height} p={[-.20,0,-.295]} on={keyLightOn} brightness={keyLightBrightness} temperature={keyLightTemperature}/><Microphone height={height}/>
 </group>
 case 'chair':return <AdditChair/>
 case 'rug':return <Box p={[0,.006,0]} s={[1.3,.012,2.4]} c="#424341" r={.025} surface="rubber"/>
 case 'console':return <group><Box p={[0,.39,0]} s={[2.17,.78,.4]} c={dark}/><Box p={[0,.79,0]} s={[2.17,.02,.4]} c={wood} r={.006}/>
 {Array.from({length:4},(_,i)=><group key={i}><Box p={[-.81375+i*.5425,.41,.203]} s={[.533,.69,.017]} c="#353432" r={.003}/><Box p={[-.81375+i*.5425,.72,.217]} s={[.10,.012,.019]} c={metal}/></group>)}
 <Plant p={[-.7,.8,0]} size={.2}/><group onClick={sceneClick(scene,'windowLamp')}><Cylinder p={[.75,.815,0]} top={.075} bottom={.075} h={.03} c={metal}/><Sphere p={[.75,.925,0]} s={[.115,.115,.115]} c={scene.state.windowLamp?"#ffe3ad":"#dedbd3"} em={scene.state.windowLamp?light*1.9:0}/></group><pointLight position={[.75,.95,.05]} color="#ffc886" intensity={scene.state.windowLamp?light*4:0} distance={2}/></group>
 case 'cabinet':return <group><Box p={[0,1.25,0]} s={[1.6,2.5,.6]} c="#343332"/>
 <Box p={[0,.08,.29]} s={[1.56,.12,.01]} c="#282725"/>
 {Array.from({length:4},(_,i)=>{const left=i%2===0, hinge=-.8+i*.4+(left?.008:.392), sign=left?1:-1,open=scene.state[CABINET_KEYS[i]];return <group key={i}><DoorClickArea control={CABINET_KEYS[i]} position={[-.6+i*.4,1.27,.327]} width={.4} height={2.43}/><HingedDoor name={'cabinet-door-hinge-'+(i+1)} position={[hinge,1.27,.31]} angle={open?(left?-Math.PI/2:Math.PI/2):0} seconds={open?.48:.40} delay={.045*(open?i:3-i)}><group onClick={sceneClick(scene,CABINET_KEYS[i])}><Box p={[sign*.192,0,0]} s={[.384,2.43,.024]} c="#393836" r={.004}/><Box p={[sign*.34,-.05,.025]} s={[.016,.28,.027]} c="#141414" r={.006}/></group></HingedDoor></group>})}</group>
 case 'sofa':return <AnittaSofa/>
 case 'table':return <SideTable/>
 case 'lamp':return <group onClick={sceneClick(scene,'floorLamp')}><Cylinder p={[0,.03,0]} top={.14} bottom={.14} h={.06} c={metal}/><Rod a={[0,.045,0]} b={[0,1.25,0]} r={.015}/><Rod a={[0,1.25,0]} b={[0,1.58,.15]} r={.014}/><Rod a={[0,1.58,.15]} b={[0,1.52,.31]} r={.014}/><Cylinder p={[0,1.45,.31]} top={.065} bottom={.155} h={.14} c={metal}/><Sphere p={[0,1.38,.31]} s={[.071,.028,.071]} c={scene.state.floorLamp?"#ffdeb0":"#dedbd3"} em={scene.state.floorLamp?light*2:0}/><spotLight position={[0,1.37,.31]} angle={.8} penumbra={.8} intensity={scene.state.floorLamp?light*4:0} color="#ffd39b" distance={2.0}/></group>
 case 'picture':return <LandscapeFrame/>
 case 'pcRack':return <group>
 {/* Open frame: top at minimum desk height, no side or rear panels. */}
 {[-.285,.285].flatMap(x=>[-.245,.245].map(z=><Box key={x+','+z} p={[x,.365,z]} s={[.026,.71,.026]} c="#292929" r={.004} surface="metal"/>))}
 <Box p={[0,.045,0]} s={[.60,.028,.52]} c="#343434" r={.004} surface="metal"/>
 <Box p={[0,.707,0]} s={[.60,.026,.52]} c="#383634" r={.006} surface="wood"/>
 {[-.145,.145].map((x,i)=><ComputerTower key={x} p={[x,.059,-.025]} variant={i}/>)}
 <HuaweiRouter/>
 </group>
 case 'ac':return <group name="Ar-condicionado split preto" onClick={sceneClick(scene,'acOn')}><Box p={[0,2.365,0]} s={[1,.29,.21]} c="#202122" r={.033}/><Box p={[0,2.264,.082]} s={[.92,.04,.044]} c="#08090a" r={.008}/><group position={[0,2.267,.104]} rotation={[scene.state.acOn?-.35:0,0,0]}><Box p={[0,-.013,.014]} s={[.91,.012,.035]} c="#26272a" r={.003}/></group><Box p={[.38,2.405,.107]} s={[.04,.015,.002]} c={scene.state.acOn?"#85cac5":"#343638"} em={scene.state.acOn?1.2:0}/></group>
 }
}

import {type ReactNode,useMemo} from 'react'
import {RoundedBox} from '@react-three/drei'
import * as THREE from 'three'
import type {ItemId,Vec} from './geometry'
import HingedDoor from './HingedDoor'
const dark='#30302f', metal='#191a1c', wood='#b9895b', fabric='#b8aa95', leaf='#536640'
export function Box({p,s,c,r=0,rot=[0,0,0],em=0,map,children}:{p:Vec,s:Vec,c:string,r?:number,rot?:Vec,em?:number,map?:THREE.Texture,children?:ReactNode}){
 const mat=<meshStandardMaterial color={c} roughness={.84} metalness={0} map={map} emissive={c} emissiveIntensity={em}/>
 return r?<RoundedBox position={p} args={s} radius={Math.min(r,...s.map(v=>v*.48))} smoothness={3} rotation={rot} castShadow receiveShadow>{mat}{children}</RoundedBox>:<mesh position={p} rotation={rot} castShadow receiveShadow><boxGeometry args={s}/>{mat}{children}</mesh>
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
export function Plant({p,size=.17,hang=false}:{p:Vec,size?:number,hang?:boolean}){
 return <group position={p}><Cylinder p={[0,size*.35,0]} top={size*.42} bottom={size*.30} h={size*.7} c="#6d6658"/><Cylinder p={[0,size*.71,0]} top={size*.35} bottom={size*.35} h={.012} c="#322b22"/>
 {Array.from({length:12},(_,i)=>{const a=i*2.39996, l=size*(.65+(i%3)*.20), y=size*(.87+(i%4)*.17);return <group key={i}><Rod a={[0,size*.7,0]} b={[Math.cos(a)*l,y,Math.sin(a)*l]} r={.003} c={leaf}/><group position={[Math.cos(a)*l,y,Math.sin(a)*l]} rotation={[.4,a,.55]}><Sphere p={[0,0,0]} s={[size*.23,size*.51,size*.13]} c={i%3?'#52683a':'#75854c'}/></group></group>})}
 {hang&&Array.from({length:9},(_,i)=><Sphere key={i} p={[.04*Math.sin(i),-.04-i*.055,.095+.014*i]} s={[.053,.037,.028]} c={i%2?'#637e40':'#435b31'}/>)}</group>
}
export function landscapeTexture(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320;const ctx=canvas.getContext('2d')!
 const gradient=ctx.createLinearGradient(0,0,0,320);gradient.addColorStop(0,'#373f51');gradient.addColorStop(.48,'#dc9f70');gradient.addColorStop(1,'#f3c28e');ctx.fillStyle=gradient;ctx.fillRect(0,0,512,320)
 for(let j=0;j<5;j++){ctx.fillStyle=['#8d8589','#77737b','#575965','#414650','#2e353d'][j];ctx.beginPath();ctx.moveTo(0,320);for(let x=0;x<=512;x+=32){let y=134+j*30+Math.sin(x*.018+j*2)*23+Math.sin(x*.047+j)*12;ctx.lineTo(x,y)}ctx.lineTo(512,320);ctx.closePath();ctx.fill()}
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t
}
function ComputerTower({p,variant=0}:{p:Vec,variant?:number}){
 // Approximately 19.2 × 35.2 × 46.3 cm, based on the original PC asset case dimensions.
 return <group position={p}>
 <Box p={[0,.2315,0]} s={[.192,.463,.352]} c={variant?'#262626':'#18191a'} r={.012}/>
 <Box p={[0,.232,.178]} s={[.175,.445,.009]} c="#1b1b1c" r={.006}/>
 {Array.from({length:10},(_,i)=><Box key={i} p={[0,.10+i*.027,.184]} s={[.116,.004,.002]} c="#414141"/>)}
 <Box p={[.058,.426,.184]} s={[.020,.009,.004]} c="#77797b" r={.002}/>
 <Box p={[-.058,.426,.185]} s={[.012,.006,.003]} c="#dddddd" em={.3} r={.002}/>
 <Box p={[.098,.24,0]} s={[.003,.36,.275]} c="#303235" r={.001}/>
 {[-.06,.06].map(x=><Box key={x} p={[x,.008,-.005]} s={[.028,.015,.30]} c="#111111" r={.003}/>)}
 </group>
}
function Monitor({p,w,h,landscape,angle=0}:{p:Vec,w:number,h:number,landscape:THREE.Texture,angle?:number}){
 return <group position={p} rotation={[0,angle,0]}><Box p={[0,0,0]} s={[w,h,.037]} c={metal} r={.011}/><mesh position={[0,0,.019]}><planeGeometry args={[w-.024,h-.025]}/><meshStandardMaterial map={landscape} emissiveMap={landscape} emissive="#ffffff" emissiveIntensity={.29}/></mesh><Box p={[0,-h*.5-.082,-.019]} s={[.035,.16,.036]} c={metal}/><Box p={[0,-h*.5-.154,.005]} s={[w*.37,.013,.15]} c={metal}/></group>
}
export function Furniture({id,height,doors,light}:{id:ItemId,height:number,doors:boolean,light:number}){
 const landscape=useMemo(landscapeTexture,[])
 switch(id){
 case 'desk':return <group>
 <Box p={[0,height-.024,0]} s={[1.9,.048,.75]} c={wood} r={.02}/>
 {[-.73,.73].map(x=><group key={x}><Box p={[x,(height-.08)/2,0]} s={[.075,height-.08,.085]} c={metal} r={.01}/><Box p={[x,.033,0]} s={[.11,.066,.59]} c={metal} r={.015}/></group>)}
 <Box p={[0,height-.08,-.16]} s={[1.56,.08,.07]} c={dark}/>
 <Box p={[0,height+.006,.16]} s={[.9,.012,.34]} c="#26282a" r={.02}/>
 <Box p={[-.10,height+.019,.17]} s={[.43,.018,.15]} c="#353738" r={.009}/>
 {Array.from({length:44},(_,i)=><Box key={i} p={[-.30+(i%11)*.039,height+.03,.115+Math.floor(i/11)*.033]} s={[.031,.006,.026]} c="#252729" r={.002}/>)}
 <Sphere p={[.31,height+.019,.18]} s={[.032,.018,.055]} c="#242628"/>
 <Monitor p={[-.12,height+.405,-.24]} w={.62} h={.35} landscape={landscape}/>
 <Monitor p={[.40,height+.405,-.22]} w={.31} h={.48} landscape={landscape} angle={-.15}/>
 <Box p={[-.76,height+.027,-.18]} s={[.15,.054,.15]} c={metal} r={.012}/>
 <Box p={[-.76,height+.18,-.18]} s={[.029,.30,.23]} c="#a6a5a1" r={.006}/>
 <group position={[.66,height+.067,.04]} rotation={[-.55,0,0]}><Box p={[0,0,0]} s={[.20,.015,.26]} c="#232423" r={.01}/><Box p={[0,.009,0]} s={[.182,.006,.24]} c="#62717b" r={.008}/></group>
 </group>
 case 'chair':return <group><Cylinder p={[0,.24,0]} top={.025} bottom={.035} h={.40} c={metal}/>
 {Array.from({length:5},(_,i)=><group key={i} rotation={[0,i*Math.PI*2/5,0]}><Box p={[0,.075,.17]} s={[.045,.045,.32]} c={metal} r={.01}/><Cylinder p={[0,.04,.30]} top={.035} bottom={.035} h={.038} rot={[0,0,Math.PI/2]} c="#111111"/></group>)}
 <Box p={[0,.46,0]} s={[.49,.10,.47]} c="#212223" r={.06}/>
 <group position={[0,.77,-.20]} rotation={[-.13,0,0]}><Box p={[0,0,0]} s={[.45,.56,.074]} c="#282929" r={.11}/><Box p={[0,.36,-.01]} s={[.29,.15,.09]} c="#222222" r={.045}/></group>
 {[-.27,.27].map(x=><group key={x}><Box p={[x,.59,0]} s={[.035,.22,.035]} c={metal}/><Box p={[x,.70,0]} s={[.068,.04,.28]} c="#242424" r={.016}/></group>)}</group>
 case 'rug':return <Box p={[0,.006,0]} s={[1.3,.012,2.4]} c="#424341" r={.025}/>
 case 'console':return <group><Box p={[0,.39,0]} s={[2.17,.78,.4]} c={dark}/><Box p={[0,.79,0]} s={[2.17,.02,.4]} c={wood} r={.006}/>
 {Array.from({length:4},(_,i)=><group key={i}><Box p={[-.81375+i*.5425,.41,.203]} s={[.533,.69,.017]} c="#353432" r={.003}/><Box p={[-.81375+i*.5425,.72,.217]} s={[.10,.012,.019]} c={metal}/></group>)}
 <Plant p={[-.7,.8,0]} size={.2}/><Cylinder p={[.75,.815,0]} top={.075} bottom={.075} h={.03} c={metal}/><Sphere p={[.75,.925,0]} s={[.115,.115,.115]} c="#ffe3ad" em={light*1.9}/><pointLight position={[.75,.95,.05]} color="#ffc886" intensity={light*4} distance={2}/></group>
 case 'cabinet':return <group><Box p={[0,1.25,0]} s={[1.6,2.5,.6]} c="#343332"/>
 <Box p={[0,.08,.29]} s={[1.56,.12,.01]} c="#282725"/>
 {Array.from({length:4},(_,i)=>{const left=i%2===0, hinge=-.8+i*.4+(left?.008:.392), sign=left?1:-1;return <HingedDoor key={i} name={'cabinet-door-hinge-'+(i+1)} position={[hinge,1.27,.31]} angle={doors?(left?-Math.PI/2:Math.PI/2):0} seconds={doors?.48:.40} delay={.045*(doors?i:3-i)}><Box p={[sign*.192,0,0]} s={[.384,2.43,.024]} c="#393836" r={.004}/><Box p={[sign*.34,-.05,.025]} s={[.016,.28,.027]} c="#141414" r={.006}/></HingedDoor>})}</group>
 case 'sofa':return <group>
 <Box p={[0,.18,0]} s={[1.60,.36,.90]} c={fabric} r={.09}/>
 {[-.35,.35].map(x=><group key={x}><Box p={[x,.40,.05]} s={[.68,.19,.68]} c="#c2b6a4" r={.07}/><Box p={[x,.645,-.30]} s={[.68,.43,.19]} c="#c3b8a7" r={.08} rot={[-.11,0,0]}/></group>)}
 {[-.745,.745].map(x=><Box key={x} p={[x,.41,0]} s={[.11,.53,.87]} c="#b6a891" r={.055}/>)}
 <Box p={[0,.60,-.39]} s={[1.48,.39,.12]} c={fabric} r={.055}/></group>
 case 'table':return <group><Cylinder p={[0,.51,0]} top={.21} bottom={.21} h={.036} c={wood}/>{[0,1,2].map(i=><Rod key={i} a={[Math.cos(i*2.094)*.15,0,Math.sin(i*2.094)*.15]} b={[Math.cos(i*2.094)*.11,.50,Math.sin(i*2.094)*.11]} r={.013}/>)}<Plant p={[0,.53,0]} size={.13}/></group>
 case 'lamp':return <group><Cylinder p={[0,.03,0]} top={.14} bottom={.14} h={.06} c={metal}/><Rod a={[0,.045,0]} b={[0,1.25,0]} r={.015}/><Rod a={[0,1.25,0]} b={[0,1.58,.15]} r={.014}/><Rod a={[0,1.58,.15]} b={[0,1.52,.31]} r={.014}/><Cylinder p={[0,1.45,.31]} top={.065} bottom={.155} h={.14} c={metal}/><Sphere p={[0,1.38,.31]} s={[.071,.028,.071]} c="#ffdeb0" em={light*2}/><spotLight position={[0,1.37,.31]} angle={.8} penumbra={.8} intensity={light*4} color="#ffd39b" distance={2.0}/></group>
 case 'shelves':return <group>{[1.59,1.99].map((y,i)=><group key={y}><Box p={[0,y,0]} s={[1.9,.045,.23]} c="#383633" r={.005}/><Box p={[0,y-.027,.075]} s={[1.83,.008,.014]} c="#ffcb85" em={light*3}/><pointLight position={[0,y-.07,.12]} color="#ffbe73" intensity={light*3} distance={1.3}/><Plant p={[i?.7:-.72,y+.025,0]} size={.13} hang={!!i}/>{Array.from({length:5},(_,j)=><Box key={j} p={[-.1+j*.055,y+.105,0]} s={[.045,.16,.14]} c={['#686358','#888378','#b8aa94','#464640','#a28870'][j]}/>)}</group>)}</group>
 case 'picture':return <group><Box p={[0,1.54,0]} s={[1.6,1,.038]} c="#202020"/><Box p={[0,1.54,.023]} s={[1.54,.94,.018]} c="#d4c9b4"/><mesh position={[0,1.54,.034]}><planeGeometry args={[1.46,.86]}/><meshStandardMaterial map={landscape} roughness={.7}/></mesh></group>
 case 'pcRack':return <group>
 {/* Slim, ventilated rack, dark side panels shield the towers from side view. */}
 {[-.291,.291].map(x=><Box key={x} p={[x,1.125,0]} s={[.018,2.25,.52]} c="#303030" r={.004}/>)}
 {[.055,.66,1.28,1.79,2.24].map(y=><Box key={y} p={[0,y,0]} s={[.564,.025,.52]} c="#363433" r={.003}/>)}
 <Box p={[0,.025,0]} s={[.59,.05,.51]} c="#222222"/>
 <ComputerTower p={[0,.07,-.012]}/><ComputerTower p={[0,.675,-.012]} variant={1}/>
 <Box p={[0,1.38,-.035]} s={[.40,.16,.31]} c="#484746" r={.012}/>
 {Array.from({length:5},(_,i)=><Box key={i} p={[-.18+i*.072,1.91,-.035]} s={[.055,.22,.17]} c={['#77716b','#a0978d','#454443','#555453','#8c8276'][i]} r={.002}/>)}
 </group>
 case 'ac':return <group><Box p={[0,2.365,0]} s={[1,.29,.21]} c="#202122" r={.033}/><Box p={[0,2.264,.082]} s={[.92,.04,.044]} c="#08090a" r={.008}/><Box p={[.38,2.405,.107]} s={[.04,.015,.002]} c="#74a5a4" em={.5}/></group>
 }
}

import {type ReactNode,useMemo,useLayoutEffect,useRef} from 'react'
import {RoundedBox,useTexture} from '@react-three/drei'
import * as THREE from 'three'
import type {ItemId,Vec} from './geometry'
import HingedDoor from './HingedDoor'
import {materialMaps,type MaterialKind} from './materials'
const dark='#30302f', metal='#191a1c', wood='#b9895b', fabric='#b8aa95', leaf='#536640'
export function Box({p,s,c,r=0,rot=[0,0,0],em=0,map,surface,children}:{p:Vec,s:Vec,c:string,r?:number,rot?:Vec,em?:number,map?:THREE.Texture,surface?:MaterialKind,children?:ReactNode}){
 const inferred:MaterialKind|undefined=surface??(c===wood?'wood':c===fabric||['#c2b6a4','#c3b8a7','#b6a891','#212223','#282929','#222222'].includes(c)?'fabric':c===metal?'metal':undefined)
 const maps=inferred&&inferred!=='wood'?materialMaps(inferred):undefined
 const mat=inferred==='wood'?<PhotoWood color={c}/>:<meshStandardMaterial color={c} roughness={maps?.roughness??.80} metalness={inferred==='metal'?.25:0} map={map??maps?.color} bumpMap={maps?.bump} bumpScale={maps?.bumpScale??0} emissive={c} emissiveIntensity={em}/>
 return r?<RoundedBox position={p} args={s} radius={Math.min(r,...s.map(v=>v*.48))} smoothness={3} rotation={rot} castShadow receiveShadow>{mat}{children}</RoundedBox>:<mesh position={p} rotation={rot} castShadow receiveShadow><boxGeometry args={s}/>{mat}{children}</mesh>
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
function Monitor({p,w,h,angle=0,model}:{p:Vec,w:number,h:number,angle?:number,model:'alienware'|'benq'}){
 const benq=model==='benq',bezel=benq?.032:.010,depth=benq?.060:.066
 const landscape=useTexture(import.meta.env.BASE_URL+'textures/'+(benq?'mac-portrait.jpg':'mac-desktop.jpg'));landscape.colorSpace=THREE.SRGBColorSpace;landscape.anisotropy=4
 return <group position={p} rotation={[0,angle,0]}>
 <Box p={[0,0,0]} s={[w,h,depth]} c={benq?'#151515':'#1d1e20'} r={.009} surface="plastic"/>
 <mesh position={[0,.004,depth/2+.001]}><planeGeometry args={[w-bezel,h-bezel-.006]}/><meshStandardMaterial map={landscape} emissiveMap={landscape} emissive="#ffffff" emissiveIntensity={.32} roughness={.35}/></mesh>
 <Box p={[0,-h*.5+.010,depth/2+.003]} s={[w*.17,.003,.001]} c={benq?'#777777':'#bababa'}/>
 <Box p={[0,-h*.5-.050,-.025]} s={[.042,.10,.045]} c={metal} surface="metal"/>
 <Box p={[0,-h*.5-.098,.006]} s={[benq?.22:.23,.012,.18]} c={metal} r={.012} surface="metal"/>
 </group>
}
function KeyLight({height,p}:{height:number,p:Vec}){
 return <group position={[p[0],height,p[2]]}>
 <Box p={[0,-.012,0]} s={[.09,.065,.11]} c="#161616" r={.008} surface="metal"/>
 <Rod a={[0,.018,0]} b={[0,.76,0]} r={.016} c="#282828"/>
 <Rod a={[0,.66,0]} b={[0,.82,.075]} r={.012} c="#252525"/>
 <group position={[0,.83,.08]} rotation={[.18,-.16,0]}>
 <Box p={[0,0,0]} s={[.35,.25,.035]} c="#242427" r={.012} surface="plastic"/>
 <Box p={[0,0,.020]} s={[.326,.228,.009]} c="#e5e6e3" em={.30} r={.009}/>
 <Box p={[0,-.111,-.022]} s={[.09,.03,.025]} c="#222222" r={.006}/>
 </group></group>
}
function Microphone({height}:{height:number}){
 const a:Vec=[.87,height+.035,.255],b:Vec=[.82,height+.48,.19],c:Vec=[.30,height+.36,.30],d:Vec=[.21,height+.33,.32]
 return <group>
 <Box p={[.87,height-.021,.255]} s={[.075,.07,.09]} c="#191919" r={.005} surface="metal"/>
 <Rod a={a} b={b} r={.012} c="#222225"/><Rod a={[a[0]-.027,a[1]+.04,a[2]]} b={[b[0]-.027,b[1],b[2]]} r={.009}/>
 <Rod a={b} b={c} r={.013}/><Rod a={[b[0],b[1]-.025,b[2]-.027]} b={[c[0],c[1]-.025,c[2]-.027]} r={.009}/>
 <Sphere p={b} s={[.025,.025,.025]} c="#292929"/><Sphere p={c} s={[.023,.023,.023]} c="#242424"/><Rod a={c} b={d} r={.011}/>
 <group position={d} rotation={[.15,0,Math.PI/2-.14]}><Cylinder p={[0,0,0]} top={.032} bottom={.035} h={.145} c="#232326"/><Cylinder p={[0,.061,0]} top={.033} bottom={.033} h={.045} c="#39393a"/>
 {Array.from({length:7},(_,i)=><Cylinder key={i} p={[0,.044+i*.006,0]} top={.034} bottom={.034} h={.0015} c="#1a1a1a"/>)}</group>
 </group>
}
function LandscapeFrame(){
 const photo=useTexture(import.meta.env.BASE_URL+'textures/moraine-lake.jpg');photo.colorSpace=THREE.SRGBColorSpace;photo.anisotropy=4
 return <group><Box p={[0,1.54,0]} s={[1.6,1,.038]} c="#202020" surface="wood"/><Box p={[0,1.54,.023]} s={[1.54,.94,.018]} c="#ded7cb"/><mesh position={[0,1.54,.034]}><planeGeometry args={[1.46,.86]}/><meshStandardMaterial map={photo} roughness={.83}/></mesh></group>
}
export function Furniture({id,height,doors,light}:{id:ItemId,height:number,doors:boolean,light:number}){
 switch(id){
 case 'desk':return <group>
 <Box p={[0,height-.024,0]} s={[1.9,.048,.75]} c={wood} r={.02} surface="wood"/>
 {[-.73,.73].map(x=><group key={x}><Box p={[x,(height-.08)/2,0]} s={[.075,height-.08,.085]} c={metal} r={.01}/><Box p={[x,.033,0]} s={[.11,.066,.59]} c={metal} r={.015}/></group>)}
 <Box p={[0,height-.08,-.16]} s={[1.56,.08,.07]} c={dark}/>
 <Box p={[0,height+.006,.16]} s={[.9,.012,.34]} c="#26282a" r={.02} surface="fabric"/>
 <Box p={[-.10,height+.019,.17]} s={[.43,.018,.15]} c="#353738" r={.009}/>
 {Array.from({length:44},(_,i)=><Box key={i} p={[-.30+(i%11)*.039,height+.03,.115+Math.floor(i/11)*.033]} s={[.031,.006,.026]} c="#252729" r={.002}/>)}
 <Sphere p={[.31,height+.019,.18]} s={[.032,.018,.055]} c="#242628"/>
 {/* Low monitor riser, with separate feet and model-specific stands. */}
 <Box p={[.075,height+.066,-.23]} s={[1.12,.035,.25]} c="#353331" r={.009} surface="wood"/>
 {[-.44,.58].map(x=><Box key={x} p={[x,height+.027,-.23]} s={[.075,.054,.22]} c="#262626" r={.005} surface="metal"/>)}
 <Monitor p={[-.20,height+.3475,-.245]} w={.556} h={.325} model="alienware"/>
 <Monitor p={[.32,height+.475,-.22]} w={.350} h={.579} angle={-.15} model="benq"/>
 <Box p={[-.76,height+.027,-.18]} s={[.15,.054,.15]} c={metal} r={.012}/>
 <Box p={[-.76,height+.18,-.18]} s={[.029,.30,.23]} c="#a6a5a1" r={.006}/>
 <group position={[.66,height+.067,.04]} rotation={[-.55,0,0]}><Box p={[0,0,0]} s={[.20,.015,.26]} c="#232423" r={.01}/><Box p={[0,.009,0]} s={[.182,.006,.24]} c="#62717b" r={.008}/></group>
 <KeyLight height={height} p={[-.85,0,-.13]}/><Microphone height={height}/>
 </group>
 case 'chair':return <group><Cylinder p={[0,.24,0]} top={.025} bottom={.035} h={.40} c={metal}/>
 {Array.from({length:5},(_,i)=><group key={i} rotation={[0,i*Math.PI*2/5,0]}><Box p={[0,.075,.17]} s={[.045,.045,.32]} c={metal} r={.01}/><Cylinder p={[0,.04,.30]} top={.035} bottom={.035} h={.038} rot={[0,0,Math.PI/2]} c="#111111"/></group>)}
 <Box p={[0,.46,0]} s={[.49,.10,.47]} c="#212223" r={.06}/>
 <group position={[0,.77,-.20]} rotation={[-.13,0,0]}><Box p={[0,0,0]} s={[.45,.56,.074]} c="#282929" r={.11}/><Box p={[0,.36,-.01]} s={[.29,.15,.09]} c="#222222" r={.045}/></group>
 {[-.27,.27].map(x=><group key={x}><Box p={[x,.59,0]} s={[.035,.22,.035]} c={metal}/><Box p={[x,.70,0]} s={[.068,.04,.28]} c="#242424" r={.016}/></group>)}</group>
 case 'rug':return <Box p={[0,.006,0]} s={[1.3,.012,2.4]} c="#424341" r={.025} surface="rubber"/>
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
 case 'picture':return <LandscapeFrame/>
 case 'pcRack':return <group>
 {/* Open frame: top at minimum desk height, no side or rear panels. */}
 {[-.285,.285].flatMap(x=>[-.245,.245].map(z=><Box key={x+','+z} p={[x,.365,z]} s={[.026,.71,.026]} c="#292929" r={.004} surface="metal"/>))}
 <Box p={[0,.045,0]} s={[.60,.028,.52]} c="#343434" r={.004} surface="metal"/>
 <Box p={[0,.707,0]} s={[.60,.026,.52]} c="#383634" r={.006} surface="wood"/>
 {[-.145,.145].map((x,i)=><ComputerTower key={x} p={[x,.059,-.025]} variant={i}/>)}
 </group>
 case 'ac':return <group><Box p={[0,2.365,0]} s={[1,.29,.21]} c="#202122" r={.033}/><Box p={[0,2.264,.082]} s={[.92,.04,.044]} c="#08090a" r={.008}/><Box p={[.38,2.405,.107]} s={[.04,.015,.002]} c="#74a5a4" em={.5}/></group>
 }
}

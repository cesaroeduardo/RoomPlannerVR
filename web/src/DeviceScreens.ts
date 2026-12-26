import * as THREE from 'three'
const white='#e7e9ea',muted='#71767b',blue='#1d9bf0',border='#2f3336'
function canvas(w:number,h:number){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function draw(c:CanvasRenderingContext2D,text:string,x:number,y:number,size=15,color=white,bold=false){c.font=(bold?'600 ':'400 ')+size+'px system-ui,sans-serif';c.fillStyle=color;c.fillText(text,x,y)}
function line(c:CanvasRenderingContext2D,x1:number,y1:number,x2:number,y2:number,color=border){c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,fill:string,r=0){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function tex(c:HTMLCanvasElement){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
export function makeTwitter(photo:HTMLImageElement,avatar:HTMLImageElement){
 const cv=canvas(1280,720),c=cv.getContext('2d')!;rect(c,0,0,1280,720,'#000000')
 const profile=(x:number,y:number,size:number)=>{c.save();c.beginPath();c.arc(x+size/2,y+size/2,size/2,0,Math.PI*2);c.clip();c.drawImage(avatar,x,y,size,size);c.restore()}
 // A neutral, illustrative X home timeline; never represents the user's real account.
 c.save();c.translate(130,15);c.strokeStyle=white;c.lineWidth=3.2;c.beginPath();c.moveTo(0,0);c.lineTo(23,27);c.moveTo(24,0);c.lineTo(0,27);c.stroke();c.restore()
 const menu=[['⌂','Página inicial'],['⌕','Explorar'],['♧','Notificações'],['✉','Mensagens'],['◌','Grok'],['▱','Itens salvos'],['◯','Perfil'],['···','Mais']]
 menu.forEach(([icon,label],i)=>{const y=82+i*48;draw(c,icon,130,y,25,white,true);draw(c,label,174,y,20,white,i===0)})
 rect(c,124,480,220,48,white,24);draw(c,'Postar',203,511,19,'#000',true)
 profile(128,645,47);draw(c,'Duda',187,665,17,white,true);draw(c,'@cesaroeduardo',187,686,14,muted);draw(c,'···',328,671,18,white)
 line(c,366,0,366,720);line(c,914,0,914,720)
 draw(c,'Para você',461,35,16,white,true);draw(c,'Seguindo',719,35,16,muted,true);rect(c,474,48,58,4,blue,2);line(c,366,55,914,55)
 profile(385,78,45);draw(c,'O que está acontecendo?',447,102,21,muted);draw(c,'▧    ◉    GIF    ☷    ☺',448,145,18,blue);rect(c,799,126,96,34,white,17);draw(c,'Postar',817,149,15,'#000',true);line(c,366,172,914,172)
 rect(c,384,188,44,44,'#415b70',22);draw(c,'Design & tecnologia',444,207,17,white,true);draw(c,'· Agora',672,207,15,muted);draw(c,'Inspiração para o próximo projeto.',444,233,17)
 c.save();c.beginPath();c.roundRect(444,253,447,242,13);c.clip();const a=447/242,pa=photo.width/photo.height;let sw=photo.width,sh=photo.height;if(pa>a)sw=sh*a;else sh=sw/a;c.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)/2,sw,sh,444,253,447,242);c.restore()
 draw(c,'💬      ↻      ♡      ▥      ⤴',447,524,19,muted);line(c,366,546,914,546)
 rect(c,384,561,44,44,'#867b6b',22);draw(c,'Comunidade criativa',445,583,17,white,true);draw(c,'· Hoje',662,583,15,muted);draw(c,'Explorando novas maneiras de construir na web.',445,610,17);draw(c,'⌘ Design  ·  Desenvolvimento  ·  Three.js',445,638,15,muted)
 rect(c,938,12,300,43,'#202327',23);draw(c,'⌕  Buscar',954,39,17,muted)
 rect(c,937,75,301,152,'#000000',18);c.strokeStyle=border;c.beginPath();c.roundRect(937,75,301,152,18);c.stroke();draw(c,'Assine o Premium',954,109,22,white,true);draw(c,'Mais recursos e personalização.',954,141,14);rect(c,954,164,110,36,blue,18);draw(c,'Assinar',976,188,15,white,true)
 c.strokeStyle=border;c.beginPath();c.roundRect(937,240,301,303,18);c.stroke();draw(c,'O que está acontecendo',953,275,20,white,true)
 const trends=[['Tecnologia · Assunto do momento','Design de produto'],['Design · Assunto do momento','Interfaces 3D'],['Brasil · Assunto do momento','Fim de ano']]
 trends.forEach(([sub,label],i)=>{let y=310+i*70;draw(c,sub,953,y,13,muted);draw(c,label,953,y+26,17,white,true)})
 draw(c,'Mostrar mais',953,525,15,blue)
 return tex(cv)
}
export function makeTabletCursor(){
 const cv=canvas(1120,780),c=cv.getContext('2d')!;rect(c,0,0,1120,780,'#131416')
 rect(c,0,0,1120,28,'#0d0e10');draw(c,'9:41',22,20,13,white,true);draw(c,'Wi-Fi    100% ▮',990,20,12,white)
 rect(c,0,28,1120,40,'#232528');draw(c,'◈ Cursor',20,53,16,white,true);draw(c,'RoomPlannerVR  /  web',442,53,14,'#a7a9ae')
 rect(c,0,68,220,688,'#1a1c1f');draw(c,'Explorer',17,98,17,white,true)
 const files=['⌄ RoomPlannerVR','   ⌄ web','      ⌄ src','         Room.tsx','         Furniture.tsx','         DeviceScreens.ts','         geometry.ts','         main.tsx','      package.json','      README.md']
 files.forEach((v,i)=>{let y=137+i*32;if(i===4)rect(c,5,y-21,210,31,'#2b3038',4);draw(c,v,14,y,14,i===4?'#f1dd96':'#b7bac1')})
 rect(c,220,68,900,36,'#222428');draw(c,'✕  Room.tsx',233,92,14,'#a8adb2');draw(c,'Furniture.tsx  ×',365,92,14,'#eddb99',true)
 const code=['import { useMemo } from "react"','import * as THREE from "three"','','export function Office() {','  const layout = useRoomLayout()','  return (','    <group name="Office 2027">','      <Desk height={layout.height} />','      <Monitor model="Alienware" />','      <Tablet model="iPad Pro" />','      <MacBookDock slots={2} />','    </group>','  )','}']
 code.forEach((v,i)=>{const y=145+i*36;draw(c,String(i+1).padStart(2,' '),238,y,15,'#606572');c.font='17px monospace';c.fillStyle=i<2?'#c39bdb':v.includes('<')?'#82b9ce':'#d4d7df';c.fillText(v,290,y)})
 rect(c,834,104,286,652,'#191b1e');line(c,834,104,834,756,'#34363a');draw(c,'Agent',851,139,18,white,true);draw(c,'Office planner',851,181,15,'#b3b8c0');draw(c,'Atualizar o setup',851,224,15,white);draw(c,'✓  Dispositivos',851,262,15,'#a2c8a8');draw(c,'✓  Texturas',851,292,15,'#a2c8a8');rect(c,847,665,260,73,'#282b31',9);draw(c,'Peça uma alteração…',859,690,15,'#9ca2ac');draw(c,'Agent  ▾     ↑',858,724,13,white)
 rect(c,0,753,1120,27,'#1e2024');draw(c,'main  ◦  TypeScript  JSX',12,771,12,'#9b9fab');rect(c,482,767,156,4,'#efefef',2)
 return tex(cv)
}
export function appleLogo(){
 const cv=canvas(128,128),c=cv.getContext('2d')!;c.fillStyle='#44484d';c.beginPath();c.moveTo(65,38);c.bezierCurveTo(49,22,20,33,17,59);c.bezierCurveTo(13,83,29,112,48,112);c.bezierCurveTo(57,112,61,104,68,104);c.bezierCurveTo(76,104,80,112,91,111);c.bezierCurveTo(102,110,111,96,117,78);c.bezierCurveTo(94,69,94,49,111,39);c.bezierCurveTo(91,25,78,32,65,38);c.fill();c.beginPath();c.moveTo(65,27);c.bezierCurveTo(66,12,80,3,94,4);c.bezierCurveTo(92,19,81,30,65,27);c.fill();return tex(cv)
}

/** Portrait now-playing card, drawn into the actual secondary monitor texture. */
export function makeNowPlaying(photo:HTMLImageElement){
 const cv=canvas(640,1100),c=cv.getContext('2d')!,texture=tex(cv)
 const update=(title:string,time:number,duration:number)=>{
  const aspect=cv.width/cv.height,pa=photo.width/photo.height
  const sw=pa>aspect?photo.height*aspect:photo.width,sh=pa>aspect?photo.height:photo.width/aspect
  c.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)/2,sw,sh,0,0,640,1100)
  rect(c,0,0,640,1100,'rgba(0,0,0,.24)')
  rect(c,28,282,584,552,'#161719',24)
  draw(c,'Tocando na Alexa',58,328,24,'#a8acb2',true)
  const grad=c.createLinearGradient(58,354,582,534);grad.addColorStop(0,'#373b43');grad.addColorStop(1,'#787161')
  c.fillStyle=grad;c.beginPath();c.roundRect(58,350,524,178,18);c.fill()
  // Neutral artwork, independent of any recording or service.
  c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2
  for(let i=0;i<7;i++){c.beginPath();c.arc(320,439,22+i*10,0,Math.PI*2);c.stroke()}
  draw(c,'♪',302,463,65,'#ffffff')
  const name=title.replace(/\.[a-zA-Z0-9]{2,5}$/,'')||'Reggae instrumental'
  c.save();c.beginPath();c.rect(58,548,524,58);c.clip();draw(c,name,58,580,32,'#f4f4f4',true);c.restore()
  draw(c,title?'Arquivo local':'Demonstração original',58,614,24,'#a0a0a0')
  const total=Number.isFinite(duration)&&duration>0?duration:0,progress=total?Math.min(1,Math.max(0,time/total)):0
  rect(c,58,644,524,7,'#484a4e',4);rect(c,58,644,524*progress,7,'#ededed',4)
  const stamp=(t:number)=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
  draw(c,stamp(time),58,679,22,'#b4b4b4');c.textAlign='right';draw(c,total?stamp(total):'–:–',582,679,22,'#b4b4b4');c.textAlign='left'
  c.fillStyle='#ededed';c.beginPath();c.arc(320,754,42,0,2*Math.PI);c.fill()
  rect(c,305,736,11,36,'#202124',2);rect(c,324,736,11,36,'#202124',2)
  texture.needsUpdate=true
 }
 update('',0,0)
 return {texture,update}
}

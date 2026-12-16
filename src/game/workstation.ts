import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {desktopArt} from './desktop'
import type {materials} from './materials'

type Kit=ReturnType<typeof materials>
// Local +Z points toward the person using the computer, irrespective of the room.
export function workstation(scene:T.Scene,kit:Kit,textures:T.Texture[],home:boolean,z:number,registration:string,radial:T.Texture){
 const group=new T.Group()
 const h=home?.76:.91
 group.position.set(0,h,z)
 group.rotation.y=home?Math.PI:0
 scene.add(group)
 const prop=kit.prop
 const finish=(color:string,roughness=.45,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const graphite=finish('#1b1a21'),silver=finish('#9599a4',.33,.75),black=finish('#080a0f',.68),pad=finish('#202222',.98,0)
 const mint=new T.MeshBasicMaterial({color:'#86ffcf'})
 const amber=new T.MeshBasicMaterial({color:'#ffad5c'})
 function shape(g:T.BufferGeometry,m:T.Material,x:number,y:number,d:number){
 const item=new T.Mesh(g,m)
 item.position.set(x,y,d)
 item.castShadow=item.receiveShadow=!m.transparent&&m instanceof T.MeshStandardMaterial
 group.add(item);return item
 }
 function part(x:number,y:number,d:number,w:number,b:number,l:number,r:number,m:T.Material){
 return shape(new RoundedBoxGeometry(w,b,l,2,r),m,x,y,d)
 }
 function cord(points:number[][],r=.003,m:T.Material=black){
 const curve=new T.CatmullRomCurve3(points.map(([x,y,d])=>new T.Vector3(x,y,d)))
 return shape(new T.TubeGeometry(curve,28,r,7),m,0,0,0)
 }
 function imageMap(c:HTMLCanvasElement){
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;textures.push(map)
 return map
 }
 function contact(x:number,d:number,w:number,l:number,y=.003){
 const shadow=shape(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({map:radial,color:0x100807,transparent:true,opacity:.88,depthWrite:false}),x,y,d)
 shadow.rotation.x=-Math.PI/2
 }
 const w=home?.754:.49,b=w*9/16,cy=home?.417:.189,screenZ=home?-.167:-.039
 const cover=part(0,cy,screenZ-.015,w+.029,b+.033,.026,.012,graphite)
 cover.castShadow=false
 const screenMap=imageMap(desktopArt(home,true))
 const display=shape(new T.PlaneGeometry(w,b),new T.MeshBasicMaterial({map:screenMap,color:new T.Color().setScalar(1.42)}),0,cy,screenZ)
 let morning=false
 function setMorning(active:boolean){
 if(!home||active===morning)return
 morning=active
 screenMap.image=desktopArt(home,true,active)
 screenMap.needsUpdate=true
 }
 const bezel=part(0,cy,screenZ-.004,w+.011,b+.012,.004,.002,black)
 bezel.castShadow=false
 part(w*.41,cy-b/2-.009,screenZ,.012,.002,.001,.0004,mint)
 shape(new T.SphereGeometry(.003,10,6),black,0,cy+b/2+.011,screenZ)
 if(home){
 part(0,.134,-.198,.057,.256,.039,.006,graphite)
 part(0,.012,-.178,.31,.023,.196,.01,graphite)
 part(0,.023,-.117,.284,.004,.018,.002,silver)
 contact(0,-.17,.73,.45)
 part(0,.005,.202,.925,.009,.395,.004,pad)
 for(const x of [-.512,.512]){
 prop('studio-monitor-speaker',x,0,-.165,.313,-x*.42,group)
 contact(x,-.15,.42,.41)
 cord([[x,.036,-.205],[x,.01,-.308],[x*.76,.009,-.39],[0,.008,-.452],[0,-.19,-.615]])
 }
 prop('gaming-pc-tower',-1.024,.001,-.156,.552,1.77,group)
 contact(-1.025,-.155,.91,.85)
 for(let j=0;j<3;j++){
 cord([[-.95,.09+j*.034,-.31],[-.92,.025+j*.012,-.46],[-.7,.009,-.48],[.12*j,.009,-.51],[.13*j,-.4,-.64]])
 }
 prop('black-over-ear-headphones',-.735,.016,.132,.264,.17,group)
 part(-.736,.125,.129,.015,.25,.015,.003,graphite)
 part(-.736,.009,.132,.156,.016,.126,.008,graphite)
 contact(-.73,.145,.34,.29)
 const mouse=shape(new T.SphereGeometry(1,28,18).scale(.042,.03,.069),graphite,.317,.023,.232)
 mouse.rotation.y=-.09
 part(.317,.053,.208,.007,.008,.024,.003,silver)
 part(.317,.044,.268,.012,.002,.006,.001,mint)
 cord([[.309,.025,.166],[.323,.016,.081],[.232,.013,.024],[.27,.008,-.061],[.405,.009,-.12],[.36,.009,-.46],[.36,-.25,-.61]])
 cord([[-.12,.025,.117],[-.152,.018,.041],[-.287,.008,-.006],[-.313,.009,-.14],[-.133,.01,-.341]])
 contact(.32,.23,.147,.21,.011)
 }else{
 part(0,.024,screenZ-.014,.471,.034,.033,.01,black)
 part(0,.012,.124,.512,.024,.336,.009,silver)
 part(0,.024,.223,.171,.002,.094,.001,graphite)
 part(0,.025,.223,.168,.002,.092,.001,finish('#61626b'))
 part(-.234,.025,.235,.024,.002,.032,.001,finish('#284e66'))
 contact(0,.125,.944,.626)
 cord([[-.252,.011,.029],[-.32,.014,.025],[-.41,.006,-.171],[-.51,.005,-.436],[-.552,-.038,-.619],[-.554,-.66,-.631]])
 part(-.272,.014,.03,.039,.015,.021,.004,black)
 }
 // Each keycap has a separate legend and bevel. One mesh for the entire keyboard.
 const keys=[
 ['Esc','1','2','3','4','5','6','7','8','9','0','-','=','←'],
 ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
 ['Caps','A','S','D','F','G','H','J','K','L',';','‟','Enter'],
 ['Shift','Z','X','C','V','B','N','M',',','.','/','Shift'],
 ['Ctrl','Fn','Alt',' ','Alt','←','↑','↓','→']
 ]
 const kw=home?.472:.429,kl=home?.162:.134,kx=home?-.072:0,kz=home?.206:.081,ky=home?.038:.026
 part(kx,home?.022:.025,kz,kw+.009,home?.024:.002,kl+.008,.004,black)
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=512
 const g=canvas.getContext('2d')!
 const cap=new T.InstancedMesh(new RoundedBoxGeometry(1,1,1,1,.078),graphite,keys.flat().length)
 const dummy=new T.Object3D()
 let index=0
 keys.forEach((row,j)=>{
 const widths:number[]=row.map(v=>v===' '?6.3:v.length>1?1.55:1)
 const count=widths.reduce((a,b)=>a+b)
 let start=0
 row.forEach((letter,i)=>{
 const fraction=widths[i]/count
 const center=start+fraction/2
 dummy.scale.set(kw*fraction-.003,home?.013:.006,kl/5-.003)
 dummy.position.set(kx+(center-.5)*kw,ky,kz+(j/5-.4)*kl)
 dummy.updateMatrix();cap.setMatrixAt(index++,dummy.matrix)
 g.textAlign='center';g.fillStyle=letter==='Enter'||letter==='Esc'?'#ffbf81':'#d7e6ff'
 g.font='500 '+(letter.length>1?'26':'35')+'px Arial'
 g.fillText(letter,center*1536,(j+.62)*102.4)
 start+=fraction
 })
 })
 group.add(cap)
 shape(new T.PlaneGeometry(kw,kl),new T.MeshBasicMaterial({map:imageMap(canvas),transparent:true,depthWrite:false}),kx,ky+(home?.007:.0035),kz).rotation.x=-Math.PI/2
 // The handwritten slip uses the same registration as the current job and car.
 const slip=document.createElement('canvas');slip.width=480;slip.height=340
 const ctx=slip.getContext('2d')!
 ctx.fillStyle='#ffdc87';ctx.fillRect(0,0,480,340);ctx.fillStyle='#ffbf5d';ctx.fillRect(0,0,480,36)
 ctx.rotate(-.048);ctx.fillStyle='#182234';ctx.font='italic 49px Georgia'
 ctx.fillText(home?'Копия сайта':'Миш, твоя',34,115)
 ctx.font='italic bold '+(home?60:92)+'px Georgia';ctx.fillText(home?'каждые 5 мин':registration,24,214,420)
 ctx.font='italic 44px Georgia';ctx.fillText('Даня',287,301)
 const slipMat=new T.MeshStandardMaterial({map:imageMap(slip),roughness:.93,side:T.DoubleSide})
 const note=shape(new T.PlaneGeometry(.165,.117),slipMat,-(w*.5+.047),cy+.019,screenZ+.017)
 note.rotation.z=-.116;note.rotation.x=-.078
 part(-(w*.5+.038),cy+.073,screenZ+.025,.053,.009,.002,.001,amber).rotation.z=-.116
 const panelLight=new T.PointLight('#85bcff',home?.33:.19,1.14,2)
 panelLight.position.set(0,cy,screenZ+.088);group.add(panelLight)
 const chair=new T.Group()
 scene.add(chair)
 if(home)prop('executive-leather-office-chair',0,0,0,1.169,Math.PI,chair)
 else prop('bar_chair_round_01',0,0,0,.686,0,chair)
 const shadow=new T.Mesh(new T.PlaneGeometry(1.45,1.36),new T.MeshBasicMaterial({map:radial,color:0x070810,opacity:.8,transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.008;chair.add(shadow)
 function pose(t:number){
 const offset=(home?-.89:.77)*(1-t)
 const light=kit.shadowLights[home?1:0]
 if(light&&chair.position.x!==offset)light.shadow.needsUpdate=true
 chair.position.set(offset,0,z+(home?-1:1)*(1.02+.32*Math.sin(Math.PI*t)))
 chair.rotation.y=(home?Math.PI:0)+(1-t)*.57
 }
 pose(0)
 return {pose,chair,setMorning,height:h+cy,plane:Math.abs(z)-display.position.z,width:w}
}

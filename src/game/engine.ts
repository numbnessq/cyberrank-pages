import * as T from 'three'
import {city,cafeZ,homeZ} from './city'
import {driving} from './story'

export type HUD={step:number,near:boolean,dist:number,speed:number,angle:number,place:string}
const pi=Math.PI, clamp=T.MathUtils.clamp
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const smooth=(t:number)=>T.MathUtils.smootherstep(t,0,1)
export function engine(canvas:HTMLCanvasElement,onHUD:(h:HUD)=>void,sound:(kind:string,speed:number)=>void,registration:string){
 const gl=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap
 const world=city(registration),cam=new T.PerspectiveCamera(67,1,.035,130)
 const {scene,car,dash,wheel}=world
 const rearCam=new T.PerspectiveCamera(29,3,.12,95)
 let lastRear=-1000
 const keys=new Set<string>()
 let x=0,z=3,yaw=0,pitch=0,step=-1,blocked=true,frame=0,last=0,travel=0,velocity=0,steer=0,foot=0
 let carX=5,carZ=1.86
 let near=false,drag=false,dx=0,dy=0,previous='',intro=true
 let desktop=false
 let sit:{start:number,yaw:number,after:()=>void}|null=null
 const carStep=()=>[1,4,7].includes(step)
 function target(){
 if(carStep())return [carX,carZ]
 if(step===0)return [0,cafeZ+.55]
 if(step===6||step===11)return [0,homeZ-.55]
 if(step===2||step===3)return [38,step===2?0:-4.43]
 if(step===5)return [0,0]
 return [-36,step===8?0:-4.98]
 }
 function state(index:number,pause:boolean,menu:boolean,pc:boolean){
 desktop=pc&&!menu
 blocked=pause;intro=menu
 if(blocked){keys.clear();drag=false}
 if(!blocked&&!sit)world.stations.forEach(a=>a.pose(0))
 if(index===step)return
 step=index;world.stations.forEach(a=>{a.pose(0);a.setMorning(step>=11)})
 carX=step<3?5:step<6?38:step<9?0:-36
 carZ=step<3?1.86:step<6||step>=9?-1.98:1.98
 if(step===0){x=0;z=3.09;yaw=0}
 if(step===1){x=0;z=cafeZ+1.55;yaw=pi}
 if(step===3||step===9){x=carX;z=-3.78;yaw=0}
 if(step===4){x=38;z=-3.86;yaw=pi}
 if(step===6){x=0;z=3.82;yaw=pi}
 if(step===11){x=0;z=6.47;yaw=pi}
 if(step===12){x=0;z=8.12;yaw=pi}
 if(step===7){x=0;z=homeZ-1.6;yaw=0}
 if(driving(step)){x=carX;z=carZ;yaw=step===2?-pi/2:pi/2}
 pitch=-.07;near=false;steer=velocity=0;previous='';sit=null
 }
 function sitDown(after:()=>void){
 if(sit)return
 keys.clear()
 sit={start:performance.now(),yaw,after}
 }
 function valid(X:number,Z:number){
 if(Math.abs(X)>47||Math.abs(Z)>11.21)return false
 if(Math.abs(Z)>5.07&&Math.abs(X)>4.4)return false
 if(Math.abs(Z- Math.sign(Z)*5.31)<.33&&Math.abs(X)>.69)return false
 if(world.stations.some(({chair})=>Math.hypot(X-chair.position.x,Z-chair.position.z)<.535))return false
 if(Math.abs(X-carX)<2.33&&Math.abs(Z-carZ)<1.17)return false
 return !world.obstacles.some(([a,b,w,d])=>Math.abs(X-a)<w&&Math.abs(Z-b)<d)
 }
 const held=(...codes:string[])=>Number(codes.some(k=>keys.has(k)))
 function update(now:number){
 frame=requestAnimationFrame(update)
 const dt=Math.max(.001,Math.min(.08,(now-last)/1000))
 last=now
 if(document.hidden||desktop||step<0)return
 const drive=driving(step)
 let zoom=1
 const [tx,tz]=target()
 if(!blocked&&!sit){
 const forward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
 const right=held('KeyD')-held('KeyA')
 const turn=held('ArrowRight','KeyR')-held('ArrowLeft','KeyQ')
 if(drive){
 const dir=step===2?1:-1
 const left=(tx-x)*dir
 const max=Math.min(13,Math.sqrt(Math.max(0,22*left)))
 velocity=T.MathUtils.damp(velocity,held('Space')?0:forward>0?max:forward*4,forward?2.45:5,dt)
 steer=T.MathUtils.damp(steer,clamp(right+turn,-1,1)*.42,5,dt)
 const delta=velocity*dt
 x=clamp(x+dir*delta*Math.cos(steer),-46,46)
 z=clamp(z+dir*delta*Math.sin(steer),-1.84,1.84)
 if((tx-x)*dir<.1){x=tx;velocity=0}
 yaw=-pi/2*dir-steer
 wheel.rotation.z=-steer*1.94
 sound('engine',Math.abs(velocity))
 }else{
 yaw-=turn*dt*2.15
 const ratio=(held('ShiftLeft','ShiftRight')?4.65:2.65)/Math.max(1,Math.hypot(forward,right))
 const u=(right*Math.cos(yaw)-forward*Math.sin(yaw))*ratio
 const v=(-forward*Math.cos(yaw)-right*Math.sin(yaw))*ratio
 dx=T.MathUtils.damp(dx,u,13,dt);dy=T.MathUtils.damp(dy,v,13,dt)
 const ox=x,oz=z
 if(valid(x+dx*dt,z))x+=dx*dt
 if(valid(x,z+dy*dt))z+=dy*dt
 const length=Math.hypot(x-ox,z-oz);travel+=length
 velocity=T.MathUtils.damp(velocity,length/dt,10,dt)
 if(travel>foot+.72){foot=travel;sound(Math.abs(z)>5.3?'wood':'step',velocity)}
 }
 }else{velocity=dx=dy=0}
 const dist=drive?Math.abs(tx-x):Math.hypot(tx-x,tz-z)
 near=drive?dist<2.6:dist<(carStep()?2.98:1.82)
 const angle=Math.atan2(tx-x,z-tz)+yaw
 const h={step,near,dist:Math.ceil(dist),speed:Math.round(Math.abs(velocity)*3.6),angle:Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))*180/pi),place:drive?'Литейная':z>5?'Квартира 12':z< -5?'Кафе «Маяк»':x>30?'Мойка 24':x< -27?'Дежурная часть':'Литейная'}
 const changed=JSON.stringify(h)
 if(previous!==changed){previous=changed;onHUD(h)}
 const sway=reduce()?0:Math.min(1,velocity/2.5)
 const phase=travel/.72*pi
 let height=drive?1.18:1.63+Math.sin(phase*2)*.021*sway-.09*(1-smooth((Math.abs(z)-3.12)*2.9))
 let look=yaw,tilt=pitch,px=x,pz=z
 if(intro){
 px=1.1;pz=3.15;look=.43+Math.sin(now*.00018)*(reduce()?0:.043);height=1.42;tilt=.03
 }
 if(sit){
 const home=step===6||step===11,sg=home?1:-1,goal=home?pi:0
 const t=clamp((now-sit.start)/(reduce()?80:2900),0,1)
 const align=smooth(t/.46),down=smooth((t-.29)/.44),lean=smooth((t-.63)/.37)
 const station=world.stations[home?1:0]
 station.pose(smooth((t-.08)/.51))
 px=x*(1-align)+.19*Math.sin(pi*down)
 const distance=home?.76:.575
 pz=T.MathUtils.lerp(z,sg*9.39,align)+sg*.12*down
 pz=T.MathUtils.lerp(pz,sg*(station.plane-distance),lean)
 height=T.MathUtils.lerp(1.63,station.height,down)-.043*Math.sin(pi*down)
 look=sit.yaw+Math.atan2(Math.sin(goal-sit.yaw),Math.cos(goal-sit.yaw))*align
 tilt=T.MathUtils.lerp(pitch,-.21,align)*(1-lean)
 const screenFov=2*Math.atan(station.width*.5/Math.max(cam.aspect,16/9)/distance)
 zoom=T.MathUtils.lerp(1,Math.tan(cam.fov*pi/360)/Math.tan(screenFov/2),lean)
 if(t>=1){const after=sit.after;sit=null;desktop=true;after()}
 }
 if(cam.zoom!==zoom){cam.zoom=zoom;cam.updateProjectionMatrix()}
 cam.position.set(px,height,pz);cam.rotation.set(tilt,look,drive?-steer*.025:Math.sin(phase)*.006*sway,'YXZ')
 car.visible=!drive;car.position.set(carX,-.07,carZ);car.rotation.y=step<3?-pi/2:pi/2
 dash.visible=drive;dash.position.copy(cam.position);dash.quaternion.copy(cam.quaternion)
 world.tick(dt);world.speed(velocity)
 if(drive&&now-lastRear>85){
 lastRear=now
 rearCam.position.copy(cam.position);rearCam.rotation.set(-.05,look+pi,0,'YXZ')
 dash.visible=false;world.mirror.visible=false;world.rearRoad.visible=true
 gl.setRenderTarget(world.rearView);gl.render(scene,rearCam);gl.setRenderTarget(null)
 dash.visible=true;world.mirror.visible=true;world.rearRoad.visible=false
 }
 gl.render(scene,cam)
 }
 function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 cam.aspect=w/h;cam.fov=w<h?79:66;cam.updateProjectionMatrix()
 gl.setPixelRatio(Math.min(window.devicePixelRatio,2,Math.sqrt(8294400/(w*h))))
 gl.setSize(w,h,false)
 }
 let cx=0,cy=0
 canvas.onpointerdown=e=>{if(!blocked){drag=true;cx=e.clientX;cy=e.clientY;canvas.setPointerCapture(e.pointerId)}}
 canvas.onpointermove=e=>{
 if(!drag||blocked||driving(step))return
 yaw-=(e.clientX-cx)*.005
 pitch=clamp(pitch-(e.clientY-cy)*.004,-1.05,1.03)
 cx=e.clientX;cy=e.clientY
 }
 canvas.onlostpointercapture=()=>{drag=false}
 const clear=()=>{keys.clear();drag=false;sound('stop',0)}
 window.addEventListener('blur',clear)
 window.addEventListener('resize',resize);resize()
 frame=requestAnimationFrame(update)
 return {state,keys,sitDown,near:()=>near,dispose(){
 cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('blur',clear)
 canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null
 world.dispose();gl.dispose()
 }}
}

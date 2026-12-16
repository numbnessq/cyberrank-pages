import * as T from 'three'
import {studioOffset} from './materials'

// Track in metres. The door, landing and studio share the same world coordinates.
export const duration=16.8
const {lerp,clamp,smootherstep}=T.MathUtils
const ease=(t:number,a:number,b:number)=>smootherstep(t,a,b)
export function journey(t:number){
 const hx=studioOffset.x
 const u=clamp(t/6.6,0,1)
 const carX=lerp(38,hx,.5-.5*Math.cos(Math.PI*u))
 const carZ=lerp(-1.98,.44,ease(t,0,2.4))+1.56*ease(t,4.2,6.54)
 const speed=(38-hx)*Math.PI*Math.sin(u*Math.PI)/13.2
 const yaw=Math.PI/2+.24*(Math.sin(Math.PI*clamp(t/2.4,0,1))+Math.sin(Math.PI*clamp((t-4.2)/2.34,0,1)))
 const cockpit=t>=2.15&&t<4.4
 const walk=t>=6.8
 const z=lerp(3.41,7.85,clamp((t-6.8)/3.12,0,1))+6*clamp((t-9.92)/4.48,0,1)+3.12*ease(t,14.4,duration)
 const rise=clamp((z-7.85)/6,0,1)*3.8
 const phase=clamp((z-3.41)/4.44,0,1)*6+rise/.19+clamp((z-13.85)/3.12,0,1)*5
 const pos=new T.Vector3(),aim=new T.Vector3()
 if(t<2.15){
 pos.set(carX-4.91+.28*t,.77+.15*t,Math.min(2.40,carZ+3.81-.15*t))
 aim.set(carX-.19,.636,carZ)
 }else if(cockpit){
 pos.set(carX,1.18,carZ);aim.set(carX-8,.74,carZ)
 }else if(!walk){
 pos.set(carX+5.23,1.17+.18*(t-4.4),carZ-3.28)
 aim.set(carX-.22,1.01,carZ+.55)
 }else{
 const up=ease(z,6.15,8.35)*(1-ease(z,11.38,13.89))
 const sway=1-ease(t,16.15,duration)
 pos.set(hx+.032*Math.sin(Math.PI*phase)*sway,1.618+rise-.022*Math.cos(2*Math.PI*phase)*sway,z)
 aim.set(hx+.37*Math.exp(-((z-5.8)**2)),1.442+rise+up*.97-.085*Math.sin(phase*Math.PI)*sway,z+2.55)
 }
 return {carX,carZ,yaw,speed,cockpit,walk,phase,pos,aim,
 entrance:-1.64*ease(z,3.55,5.08)*(1-ease(z,6.86,8.24)),
 door:-1.65*ease(z,14.07,15.77),
 place:t<6.8?'Литейная':z<7.7?'Дом 12 · Подъезд':z<13.7?'Лестница':'Этаж 2 · Квартира 12'}
}

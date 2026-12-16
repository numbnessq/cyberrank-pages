import {coupe} from './vehicle'
import * as T from 'three'
import {workstation} from './workstation'
import {materials,studioOffset} from './materials'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Reflector} from 'three/addons/objects/Reflector.js'

export const cafeZ=-10.55, homeZ=10.55
export function city(registration:string){
 const scene=new T.Scene()
 scene.background=new T.Color('#364966')
 scene.fog=new T.FogExp2('#25384e',.019)
 const obstacles:number[][]=[]
 let seed=1531
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const textures:T.Texture[]=[]
 function paint(w:number,h:number,fn:(g:CanvasRenderingContext2D)=>void){
 const c=document.createElement('canvas');c.width=w;c.height=h
 fn(c.getContext('2d')!)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;textures.push(t);return t
 }
 const kit=materials(scene,textures)
 const stations:ReturnType<typeof workstation>[]=[]
 const {wood,stone,brick,road,plaster,oak:timber,rust,red,shutter,prop,panel}=kit
 const radial=paint(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.24,'#ffffff90');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,128,128)})
 function glow(x:number,y:number,z:number,size:number,color:string,power=.35){
 const s=new T.Sprite(new T.SpriteMaterial({map:radial,color,opacity:power,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 s.scale.setScalar(size);s.position.set(x,y,z);scene.add(s)
 }
 function shade(x:number,z:number,w:number,d:number,y=.015){
 const a=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:radial,color:0,depthWrite:false,transparent:true,opacity:.93}))
 a.position.set(x,y,z);a.rotation.x=-Math.PI/2;scene.add(a)
 }
 // Bake light falloff into static geometry. Batch by texture, including trim and window frames.
 const emitters:{p:T.Vector3,c:T.Color,r:number}[]=[]
 function lamp(x:number,y:number,z:number,hex:string,r:number,intensity=1){
 emitters.push({p:new T.Vector3(x,y,z),c:new T.Color(hex).multiplyScalar(intensity),r})
 }
 let inStudio=false
 const groups=new Map<T.Texture|null,T.BufferGeometry[]>()
 function add(geo:T.BufferGeometry,x:number,y:number,z:number,color:string,map:T.Texture|null=null,rx=0,ry=0,rz=0){
 geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z)
 geo.userData={color,inStudio}
 if(!groups.has(map))groups.set(map,[])
 groups.get(map)!.push(geo)
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c:string,t:T.Texture|null=null,ry=0,rz=0){
 const seg=(v:number)=>Math.min(64,Math.ceil(v/1.1))
 const b=new T.BoxGeometry(w,h,d,seg(w),seg(h),seg(d))
 if(t){
 const uv=b.attributes.uv,n=b.attributes.normal
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(n.getX(i)?d:w)/2,uv.getY(i)*(n.getY(i)?d:h)/2)
 }
 add(b,x,y,z,c,t,0,ry,rz)
 }
 function solid(x:number,z:number,w:number,d:number,h:number,col:string,t:T.Texture|null=null){
 box(x,h/2,z,w,h,d,col,t);obstacles.push([x,z,w/2+.24,d/2+.24])
 }
 function tube(x:number,y:number,z:number,r:number,h:number,col:string,r2=r){
 add(new T.CylinderGeometry(r,r2,h,16),x,y,z,col)
 }
 function sign(x:number,y:number,z:number,w:number,h:number,label:string,fg:string,bg:string,flip=false){
 const t=paint(768,Math.max(64,Math.round(768*h/w)),g=>{
 const ht=g.canvas.height
 g.fillStyle=bg;g.fillRect(0,0,768,ht);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle'
 g.font='bold '+Math.floor(ht*.69)+'px Arial';g.fillText(label,384,ht*.53,720)
 })
 const s=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,alphaTest:.3}));s.position.set(x,y,z);s.rotation.y=flip?Math.PI:0;scene.add(s)
 }
 function wire(x:number,y:number,z:number,X:number,Y:number,Z:number,sag=.4){
 const curve=new T.QuadraticBezierCurve3(new T.Vector3(x,y,z),new T.Vector3((x+X)/2,(y+Y)/2-sag,(z+Z)/2),new T.Vector3(X,Y,Z))
 add(new T.TubeGeometry(curve,12,.014,4,false),0,0,0,'#131521')
 }
 const ink='#19202c',metal='#5c6065',gold='!#ffe1a0',teal='!#78f6e8'
 // Wet asphalt. Sample the reflected street through two scales of surface roughness.
 const mirror=new Reflector(new T.PlaneGeometry(125,6.6),{textureWidth:1280,textureHeight:720,multisample:0,clipBias:.001})
 const rearRoad=new T.Mesh(new T.PlaneGeometry(125,6.6),new T.MeshBasicMaterial({color:'#242a39'}))
 rearRoad.rotation.x=-Math.PI/2;rearRoad.position.y=-.095;rearRoad.visible=false;scene.add(rearRoad)
 const mat=mirror.material as T.ShaderMaterial
 const driver=new T.Vector4()
 mat.uniforms.driver={value:driver}
 mat.uniforms.grit={value:road};mat.uniforms.bump={value:kit.normals.get(road)}
 mat.vertexShader='varying vec2 ground;\n'+mat.vertexShader.replace('vUv = textureMatrix','ground = position.xy; vUv = textureMatrix')
 mat.fragmentShader='varying vec2 ground; uniform sampler2D grit; uniform sampler2D bump; uniform vec4 driver;\n'+mat.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 coords=ground*0.215;
 float grain=texture2D(grit,coords).r;
 vec2 relief=texture2D(bump,coords).rg-.5;
 float pool=smoothstep(.016,.099,texture2D(grit,coords*.51).r);
 vec2 p=vUv.xy/vUv.w;
 float r=0.16+.84*pool;
 p+=relief*r*vec2(.036,.16);
 vec4 base=texture2D(tDiffuse,p);
 base.rgb=base.rgb*.5+.25*(texture2D(tDiffuse,p+vec2(.001,.012)*r).rgb+texture2D(tDiffuse,p-vec2(.001,.012)*r).rgb);
 float stripe=step(abs(ground.x),1.04)*step(.30,fract((ground.y+.15)*1.32))*step(abs(ground.y),3.12);
 stripe=max(stripe,step(1.4,abs(ground.x))*step(abs(ground.y),.046)*step(.5,fract(ground.x*.25)));
 float worn=smoothstep(.015,.13,grain)*(1.-.6*smoothstep(.37,.85,abs(relief.x)*3.));
 vec2 delta=vec2(ground.x,-ground.y)-driver.xy;
 float along=dot(delta,driver.zw);
 float side=abs(dot(delta,vec2(driver.w,-driver.z)));
 float beam=smoothstep(0.,3.8,along)*(1.-smoothstep(5.,22.,along))*(1.-smoothstep(.72,2.1+.14*along,side));
 base.rgb+=vec3(.76,.80,.85)*beam*(grain+0.048);
 base.rgb=vec3(.18,.24,.31)*grain+base.rgb*(.72-.28*pool)+stripe*worn*vec3(.21,.213,.226);
 `).replace('blendOverlay( base.rgb, color )','base.rgb')
 mirror.position.y=-.095;mirror.rotation.x=-Math.PI/2;scene.add(mirror)
 for(const s of [-1,1]){
 for(const x of [-23,-4,4,20,34]){
 prop('utility_box_02',x,0,4.96*s,1.26,s>0?Math.PI:0)
 shade(x,4.85*s,1.75,1.1)
 obstacles.push([x,4.91*s,.55,.49])
 }
 for(const x of [-29,-12,11,26,43]){
 prop('power_box_01',x,.89,5.01*s,.76,s>0?Math.PI:0)
 prop('metal_trash_can',x-1,0,4.74*s,.83,.44+x)
 shade(x-1,4.74*s,1.42,1.58)
 obstacles.push([x-1,4.74*s,.51,.51])
 }
 }
 for(const x of [-3.1,14.4,-20.4]){
 prop('painted_wooden_bench',x,0,-4.53,.81)
 shade(x,-4.53,3.8,1.76)
 obstacles.push([x,-4.53,1.19,.58])
 }
 prop('trashbag',-4.76,0,-4.43,.57,.53);shade(-4.76,-4.43,1.3,1.2)
 prop('cardboard_box_01',3.24,0,-4.64,.52,-.22)
 prop('cardboard_box_01',2.76,0,-4.49,.31,.11)
 for(const x of [-3.24,3.24]){
 prop('security_light',x,2.83,-4.95,.38)
 glow(x,3,-4.71,1.37,'#ffb96a',.51)
 box(x,3,-4.83,.148,.14,.08,gold)
 lamp(x,2.68,-4.47,'#ffa352',3.75,2.6)
 }
 for(const x of [-2.4,2.4]){
 wire(x-.42,2.5,-4.96,x+.47,2.51,-4.96,.21)
 for(let i=0;i<8;i++){
 const j=i/7, y=2.48-.42*j*(1-j),u=x-.42+.89*j
 tube(u,y-.04,-4.96,.015,.05,ink)
 add(new T.SphereGeometry(.027,10,7),u,y-.079,-4.96,gold)
 glow(u,y-.079,-4.92,.29,'#ff9727',.61)
 }
 }
 // Trailing vines break up the silhouettes of the storefront and its windows.
 for(const x of [-4.3,4.35,-1.85,2.07]){
 for(let i=0;i<14;i++){
 const u=x+rnd()*.67-.34, count=3+Math.floor(rnd()*(Math.abs(x)>4?19:8))
 for(let j=0;j<count;j++){
 const size=.038+rnd()*.057
 const leaf=new T.SphereGeometry(1,6,4).scale(size*.53,size,.012)
 add(leaf,u+.112*Math.sin(j+.7*i),3.74-.074*j,-4.85+rnd()*.16,['#39603a','#4d643b','#29492a','#606937'][j%4],null,rnd()-.5,rnd()-.5,rnd()*2-1)
 }
 }
 }

 // Recesses have their own reveals and sills. Window textures share one draw call.
 const windows=kit.texture('windows'), retail=kit.texture('retail'), vista=kit.texture('vista')
 function windowPane(a:number,y:number,z:number,s:number,w:number,h:number,tile:number){
 const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setXY(j,(tile%4+.022+.956*uv.getX(j))/4,(3-Math.floor(tile/4)+.022+.956*uv.getY(j))/4)
 add(geo,a,y,z,'!#ffffff',windows,0,s>0?Math.PI:0)
 }
 function balcony(x:number,base:number,s:number,span:number,depth:number){
 box(x,base,s*(5.32-depth*.5),span,.14,depth+.19,'#9b9083',rust)
 const front=s*(5.32-depth)
 for(const h of [.14,.79,.96])box(x,base+h,front,span,.039,.037,ink)
 for(let j=0;j<=16;j++){
 const u=x-span/2+j*span/16
 box(u,base+.51,front,.022,.87,.022,ink)
 if(j%2===1){
 add(new T.TorusGeometry(.098,.011,4,12),u,base+.51,front,ink)
 }
 }
 for(const i of [-1,1]){
 const u=x+i*(span*.5-.02)
 box(u,base+.96,front+s*depth*.5,.039,.039,depth,ink)
 for(let j=1;j<=6;j++)box(u,base+.51,front+s*depth*j/6,.021,.87,.021,ink)
 box(u,base-.17,front+s*.52*depth,.095,.25,.38,'#706c65',rust)
 }
 }
 const parked=[{x:16,s:-1},{x:25,s:1},{x:-8,s:1},{x:-27,s:-1}]
 for(const s of [-1,1]){
 // Parking bays have lowered kerbs. The drivable lane stays clear.
 let edge=-62
 for(const x of parked.filter(p=>p.s===s).map(p=>p.x).sort((a,b)=>a-b).concat([65])){
 const len=x-3-edge
 box(edge+len/2,-.16,s*4.35,len,.32,2.1,'#fafbff',stone)
 box(edge+len/2,-.065,s*3.32,len,.13,.1,'#bab5ae')
 if(x<64){
 box(x,-.16,4.99*s,6,.32,.82,'#e0e0df',stone)
 box(x,-.185,3.94*s,6,.18,1.3,'#4c515c',road)
 prop(s>0?'blue-hatchback-car':'silver-sedan-car',x,-.095,s*3.72,s>0?1.49:1.425,s*Math.PI/2,scene,true)
 shade(x,s*3.72,6.35,2.86,-.083)
 obstacles.push([x,3.72*s,2.49,1.12])
 }
 edge=x+3
 }
 for(let i=-6;i<=6;i++){
 const x=i*9.6,style=(i+8+s)%4,levels=[5,4,6,5][style]
 const wall=[rust,brick,red,plaster][style],wash=['#d9b688','#cbc4ba','#e3c5a5','#9eb4b6'][style]
 const width=[1.49,1.61,1.29,1.75][style],h=[2.09,1.95,2.18,1.93][style]
 const floor=[3.45,3.15,3.12,3.54][style]
 const top=3.8+floor*levels
 const entry=i===-2&&s===1
 if(!entry)box(x,(top+3.8)*.5,s*9.66,9.599,top-3.8,8,wash,wall)
 if(i!==0&&!entry){
 box(x,1.9,s*9.4,9.58,3.8,8,'#b4a9a0',rust)
 if(Math.abs(i)===4||i===-6){
 for(let k=-1;k<=1;k++){
 box(x+k*2.9,1.56,s*5.36,2.72,2.92,.1,metal)
 box(x+k*2.9,1.52,s*5.28,2.52,2.7,.1,'#66859b',shutter)
 }
 }else{
 const commercial=(s===-1?i===1||i===-3:i===-2||i===3)
 panel(commercial?retail:kit.shops,x,1.78,s*5.28,9.33,3.56,s>0,commercial?.73:.51)
 for(const j of [-1,1]){
 box(x+j*1.53,1.78,s*5.23,.115,3.56,.16,'#4e4b45',timber)
 if(commercial){
 const hue=j===s?'#50fabe':'#ff203c',a=x+j*3.13
 lamp(a,1.72,s*4.67,hue,4.5,2.03)
 glow(a,2.25,s*5.08,3.7,hue,.16)
 }
 }
 }
 for(const j of [-1,1]){
 box(x+j*4.55,1.8,s*5.09,.39,3.6,.59,'#beb5ac',rust)
 box(x+j*4.55,.29,s*4.98,.52,.57,.53,'#646057',plaster)
 }
 }
 for(let f=0;f<levels;f++){
 const base=3.8+f*floor,y=base+floor*.496,offset=s*5.47
 box(x,base+(floor-h)/4,offset,9.59,(floor-h)/2,.38,wash,wall)
 box(x,base+floor-(floor-h)/4,offset,9.59,(floor-h)/2,.38,wash,wall)
 for(let k=-1;k<=1;k++){
 const a=x+k*3.2,tile=Math.floor(rnd()*16)
 for(const j of [-1,1]){
 box(a+j*(width+3.2)/4,y,offset,(3.2-width)/2,h+.037,.38,wash,wall)
 box(a+j*(width/2+.033),y,s*5.24,.099,h+.15,.14,'#b9ada2',plaster)
 }
 windowPane(a,y,s*5.545,s,width+.025,h+.05,tile)
 box(a,y-h/2,s*5.26,width+.32,.106,.61,'#beb6a8',plaster)
 box(a,y+h/2+.055,s*5.17,width+.28,.134,.254,'#c7bca9',plaster)
 if(style===0||style===3){
 box(a,y+h/2+.125,s*5.114,width+.41,.06,.29,'#cac5b4',plaster)
 box(a,y+h/2+.041,s*5.041,.22,.295,.13,'#c6af8a',plaster)
 }
 if((k===0&&style!==1&&f%2===0)||(style===1&&k!==0&&f%3===1)){
 balcony(a,y-h/2-.06,s,width+.61,style===3?.95:.61)
 }
 }
 if(f===0||style===0||style===3)box(x,base,s*5.2,9.6,.16,.41,'#cdbfb1',plaster)
 }
 for(const j of [-1,1])box(x+j*4.63,(3.8+top)/2,s*5.22,.265,top-3.8,.234,'#9f9285',rust)
 box(x,top,s*5.18,9.63,.37,.87,'#857f77',plaster)
 box(x,top+.29,s*5.03,9.63,.18,1.17,ink)
 box(x,3.76,s*5.1,9.62,.19,.72,metal)
 tube(x+4.37,top/2,s*4.91,.083,top,metal)
 for(let j=.24;j<top;j+=2.66)tube(x+4.37,j,s*4.91,.095,.089,ink)
 if(i%2!==0){
 const px=x-2
 tube(px,2.76,s*3.6,.072,5.55,ink);tube(px,.53,s*3.6,.14,1.1,'#353a3f')
 box(px,5.55,s*2.91,.1,.09,1.5,metal);box(px,5.48,s*2.29,.39,.135,1.12,ink)
 box(px,5.408,s*2.29,.31,.022,.96,gold)
 for(const q of [-1,1])box(px+.164*q,5.414,s*2.29,.024,.044,1.03,metal)
 for(const h of [.14,.98,1.1,1.38,4.17,5.41])tube(px,h,s*3.6,.151,.056,ink)

 glow(px,5.39,s*2.29,3.8,'#ffc386',.55);lamp(px,4.9,s*2.4,'#ffb47c',8,2.2)
 wire(px,5,s*3.6,px+19.2,5,s*3.6,1.4);wire(px,5.24,s*3.57,px+19.2,5.24,s*3.57,1.1)
 }
 }
 // The skyline sits beyond the last accessible block.
 const far=panel(vista,s*62,2.77,0,22,22,false,.85)
 far.rotation.y=-s*Math.PI/2
 far.material.fog=false
 far.material.transparent=true;far.material.depthWrite=false
 far.material.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 coords=vMapUv;
 float vignette=smoothstep(.04,.31,coords.x)*(1.-smoothstep(.69,.96,coords.x));
 diffuseColor.a*=vignette*smoothstep(.33,.455,coords.y)*(1.-smoothstep(.68,.935,coords.y));
 diffuseColor.rgb=mix(vec3(.019,.036,.067),diffuseColor.rgb,.64);
 `)
 }

 }
 for(let i=-5;i<=5;i++){
 const x=i*9.6+1.6
 wire(x,7.12,-5.24,x+.78,7.24,5.24,1.86)
 wire(x+.2,7.17,-5.24,x+1.02,7.33,5.24,1.36)
 if(i%2===0){
 tube(x+.39,5.99,0,.026,.55,ink)
 tube(x+.39,5.65,0,.092,.183,ink,.33)
 tube(x+.39,5.543,0,.26,.044,gold)
 glow(x+.39,5.49,0,3.2,'#ffb465',.52)
 lamp(x+.39,5.3,0,'#ffb760',7.9,2.9)
 }
 }
 sign(38,3,5.17,6.6,.93,'ШИНОМОНТАЖ','#97ccfa','#203459',true)
 sign(38,3.15,-5.15,7,.96,'М О Й К А   24','#302017','#ffd44b')
 box(38,3.83,-4.58,8,.13,1.68,'#e1aa27')
 for(const j of [-1,1]){
 box(38+j*2.75,1.52,-5.02,.16,3,.18,'!#fffad4')
 lamp(38+j*2.75,2,-4.3,'#ffdf8a',5,3);glow(38+j*2.75,2,-4.8,2,'#ffd659')
 }
 solid(38,-4.91,1.44,.69,2,'#ffc52a')
 for(let i=0;i<3;i++){box(38,i*.62+.4,-4.55,1.25,.56,.05,'#cf811f');box(38.45,i*.62+.42,-4.51,.1,.18,.06,ink)}
 sign(38,1.66,-4.505,.65,.38,'24','#111311','#f8c64b')
 lamp(38,2.3,-3.95,'#ffd779',3,2)
 sign(-36,3.11,-5.16,6.85,.88,'ДЕЖУРНАЯ ЧАСТЬ','#effaff','#1b5794')
 box(-36,1.3,-5.12,2.16,2.6,.2,'#12459a')
 for(const i of [-1,1]){
 box(-36+i*.49,1.8,-5,.85,1.18,.08,'!#a2c3dd');box(-36+i*.15,1,-4.95,.05,.35,.1,metal)
 lamp(-36+i*2,2.6,-4.4,'#479aff',5,3);glow(-36+i*2,2.65,-4.8,3,'#479aff')
 }
 for(const [x,name] of [[-28.8,'24   АПТЕКА'],[19,'Ф О Т О'],[29,'С Е В Е Р'],[-10,'Ц В Е Т Ы']] as const){
 sign(x,3.04,5.15,4.3,.54,name,'#f8d7bf','#342237',true)
 lamp(x,2,4.48,'#ec557b',6,1.6);glow(x,3,4.94,3,'#fa5289')
 }
 function pot(x:number,z:number){
 shade(x,z,1.3,1.3);prop('potted_plant_01',x,0,z,1.44,x*.8)
 }
 const oak='#d69e68'
 const porcelain=new T.MeshStandardMaterial({color:'#b8a78d',roughness:.28})
 const espresso=new T.MeshStandardMaterial({color:'#421e0b',roughness:.13})
 function ceramic(shape:T.BufferGeometry,x:number,y:number,z:number){
 const item=new T.Mesh(shape,porcelain)
 item.castShadow=item.receiveShadow=true
 item.position.set(x,y,z);scene.add(item)
 return item
 }
 const dish=new T.LatheGeometry([[.001,.002],[.064,.002],[.11,.014],[.115,.019],[.114,.022],[.11,.021],[.075,.011],[.05,.008],[0,.008]].map(([r,y])=>new T.Vector2(r,y)),40)
 const bowl=new T.LatheGeometry([[.03,0],[.035,.001],[.036,.007],[.046,.018],[.053,.035],[.058,.061],[.059,.084],[.058,.086],[.055,.086],[.054,.084],[.053,.06],[.045,.025],[0,.013]].map(([r,y])=>new T.Vector2(r,y)),48)
 function plate(x:number,y:number,z:number,size:number){
 shade(x,z,.38*size,.38*size,y+.001)
 ceramic(dish,x,y,z).scale.set(size,1,size)
 }
 function mug(x:number,y:number,z:number){
 plate(x,y,z,.83)
 ceramic(bowl,x,y+.008,z)
 const grip=ceramic(new T.TorusGeometry(.025,.006,10,26),x+(z>0?-.061:.061),y+.056,z)
 grip.scale.x=.9
 const coffee=new T.Mesh(new T.CircleGeometry(.054,40),espresso)
 coffee.rotation.x=-Math.PI/2;coffee.position.set(x,y+.082,z);scene.add(coffee)
 add(new T.TorusGeometry(.051,.002,6,40),x,y+.082,z,'#d59b5a',null,Math.PI/2)
 }
 // Hinges are in world space. A door can swing open from either approach.
 function door(x:number,y:number,z:number,width:number,glass:boolean,shade:string){
 const hinge=new T.Group()
 hinge.position.set(x-width/2,y,z);scene.add(hinge)
 const frame=new T.MeshStandardMaterial({color:shade,roughness:.46,metalness:.28})
 const brass=new T.MeshStandardMaterial({color:'#d2a864',roughness:.29,metalness:.68,envMapIntensity:3})
 const edge=new T.MeshStandardMaterial({color:'#1e2426',roughness:.48})
 const piece=(a:number,b:number,c:number,w:number,h:number,d:number,m:T.Material)=>{
 const obj=new T.Mesh(new T.BoxGeometry(w,h,d),m);obj.position.set(a,b,c);hinge.add(obj)
 }
 const pane=glass?new T.MeshStandardMaterial({color:'#75adb6',transparent:true,opacity:.23,metalness:.7,roughness:.12,depthWrite:false,envMapIntensity:2}):frame
 piece(width/2,1.171,0,width-.075,2.29,.048,pane)
 for(const side of [-1,1]){
 piece(width/2+side*(width/2-.046),1.17,0,.088,2.33,.096,frame)
 box(x+side*(width/2+.047),y+1.207,z,.089,2.414,.19,shade,timber)
 for(const h of [.134,2.276])piece(width*.5,h,side*.025,width,h<1?.25:.12,.045,frame)
 piece(width-.15,1.11,side*.108,.033,.52,.034,brass)
 for(const h of [.91,1.31])piece(width-.15,h,side*.062,.119,.021,.082,brass)
 for(let i=0;i<3;i++)piece(.012,.35+i*.817,side*.045,.028,.12,.038,brass)
 if(!glass)for(const h of [.62,1.647]){
 for(const i of [-1,1]){
 piece(width*.5+i*width*.324,h,side*.029,.021,.855,.026,edge)
 piece(width*.5,h+i*.421,side*.029,width*.655,.021,.026,edge)
 }
 }
 }
 box(x,y+2.378,z,width+.18,.088,.18,shade,timber)
 return hinge
 }
 const cafeDoor=door(0,0,-5.318,1.61,true,'#284643')
 // Centre muntins and the etched band travel with the glass.
 for(const j of [-1,1]){
 const bar=new T.Mesh(new T.BoxGeometry(.035,2.05,.082),new T.MeshStandardMaterial({color:'#284643'}))
 bar.position.set(.805+j*.403,1.253,0);cafeDoor.add(bar)
 }
 const etched=paint(768,158,g=>{
 g.fillStyle='#192e2a';g.fillRect(0,0,768,158)
 g.strokeStyle='#e3b478';g.lineWidth=4;g.strokeRect(7,7,754,144)
 g.font='bold 69px Georgia';g.textAlign='center';g.fillStyle='#ffdfa6';g.fillText('ОТКРЫТО   ·   до 23:00',384,103,718)
 })
 const plaque=panel(etched,0,0,0,.693,.143)
 plaque.position.set(.81,1.532,.053);cafeDoor.add(plaque)
 box(0,2.537,-5.315,1.8,.213,.16,'#214b41',timber)
 box(0,.01,-5.97,1.74,.017,.86,'#50362a',rust)
 // A closed shop now occupies the lot opposite the cafe.
 box(0,1.906,8.6,9.57,3.81,6.6,'#8e7965',brick)
 panel(kit.shops,0,1.643,5.245,9.38,3.24,true,.57)
 for(const x of [-4.56,-1.49,1.49,4.56])box(x,1.8,5.197,.176,3.61,.203,'#5d4741',timber)
 box(0,3.389,5.152,9.48,.721,.284,'#304343',rust)
 sign(0,3.394,4.996,4.47,.54,'Б У К И Н И С Т','#ffcd88','#243934',true)
 const hx=studioOffset.x
 const frontDoor=door(hx,0,5.223,1.32,true,'#344e49')
 const flatDoor=door(hx,3.8,15.84,1.17,false,'#77432c')
 for(const j of [-1,1]){
 box(hx+j*2.779,1.9,5.437,4.06,3.8,.401,'#b89776',brick)
 box(hx+j*2.74,.3,5.209,3.91,.601,.128,'#706864',stone)
 box(hx+j*2.9,1.704,5.21,1.75,1.75,.089,ink)
 windowPane(hx+j*2.9,1.704,5.158,1,1.6,1.595,j===1?8:11)
 box(hx+j*.899,1.356,5.148,.27,2.712,.289,'#b9a184',rust)
 box(hx+j*1.52,3.67,10.59,.18,7.53,10.62,'#d0c1a8',plaster)
 box(hx+j*.993,5.64,15.73,.659,3.72,.133,'#a9a489',plaster)
 }
 box(hx,3.05,5.4,1.63,1.24,.32,'#c6af94',stone)
 box(hx,2.812,4.869,2.62,.147,1.304,'#364143',rust)
 box(hx,2.728,4.722,.718,.025,.244,gold)
 sign(hx,3.31,5.159,1.37,.518,'ЛИТЕЙНАЯ   12','#ffefd7','#19394e',true)
 sign(hx-.962,1.64,4.993,.279,.45,'12','#ffefd7','#19394e',true)
 box(hx+.916,1.312,4.973,.145,.264,.063,ink)
 for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)box(hx+.916+j*.036,1.341-i*.035,4.937,.021,.021,.011,'#aea5a0')
 box(hx+.916,1.404,4.939,.091,.022,.011,teal)
 lamp(hx,2.63,4.445,'#ffd293',4.04,3.35);glow(hx,2.669,4.718,1.82,'#ffc177',.46)
 box(hx,-.1,6.66,3.02,.198,2.98,'#a9a197',stone)
 box(hx,3.735,14.894,3.02,.13,2.215,'#d1c6b1',stone)
 box(hx,7.35,10.5,3.11,.15,10.81,'#e3cfb2',plaster)
 box(hx,3.57,6.591,3.11,.13,2.61,'#d3c9b9',plaster)
 box(hx,6.729,15.7,1.4,1.194,.164,'#bbc3b7',plaster)
 for(const j of [-1,1]){
 box(hx+j*1.41,.626,6.585,.068,1.25,2.8,'#487d71',plaster)
 box(hx+j*1.41,4.448,14.836,.068,1.29,1.989,'#46776a',plaster)
 for(let i=0;i<20;i++){
 const y=(i+1)*.19,z=8+i*.3
 if(j===1){
 box(hx,y-.109,z,2.89,.217,.3,'#c5c6bb',stone)
 box(hx,y-.017,z-.147,2.879,.034,.027,'#e6d7a4')
 }

 if(i%3===0)tube(hx+j*1.202,y+.443,z,.021,.916,'#413931')
 }
 add(new T.BoxGeometry(.061,1.36,7.57),hx+j*1.407,2.411,10.854,'#4e8174',plaster,-Math.atan2(3.8,6))
 add(new T.BoxGeometry(.068,.045,7.18),hx+j*1.391,3.187,10.854,'#ccb997',null,-Math.atan2(3.8,6))
 add(new T.CylinderGeometry(.044,.044,7.11,14),hx+j*1.202,2.899,10.856,'#a45d31',null,Math.atan2(6,3.8))
 }
 for(let i=0;i<12;i++){
 const y=.83+.231*(i%4),z=6.01+.36*Math.floor(i/4)
 box(hx+1.324,y,z,.114,.219,.349,'#536675')
 box(hx+1.259,y+.058,z,.026,.025,.248,ink)
 box(hx+1.251,y-.038,z,.019,.054,.093,'#f8eaca')
 }
 for(const [z,y] of [[6.62,3.47],[10.61,5.278],[14.78,7.21]]){
 box(hx,y,z,1.118,.092,.259,metal)
 box(hx,y-.057,z,.976,.027,.169,gold)
 glow(hx,y-.092,z,1.76,'#ffc98b',.37)
 lamp(hx,y-.23,z,'#ffe0ab',5.15,3.91)
 }
 box(hx,3.814,15.12,1.226,.022,.698,'#806240',rust)
 for(let i=0;i<15;i++)box(hx-.541+.077*i,3.826,15.12,.01,.004,.604,'#492d20')
 sign(hx-.989,5.514,15.651,.5,.5,'2','#f7f6de','#31564e',true)
 const flatNumber=panel(paint(300,186,g=>{g.fillStyle='#c89c5b';g.fillRect(0,0,300,186);g.font='bold 126px Georgia';g.fillStyle='#2d2117';g.fillText('12',72,137)}),0,0,0,.242,.15,true)
 flatNumber.position.set(.585,1.59,-.068);flatDoor.add(flatNumber)
 const sconce=new T.PointLight('#ffd29e',4.2,5.6);sconce.position.set(hx,2.44,6.59);scene.add(sconce)
 const hallLight=new T.PointLight('#ffd29e',6,5.9);hallLight.position.set(hx,6.61,14.59);scene.add(hallLight)
 for(const s of [-1,1]){
 const home=s===1
 const firstChild=scene.children.length
 inStudio=home
 box(0,-.11,s*8.59,9.6,.22,6.6,home?'#c5c6e1':'#e0c3ad',wood)
 box(0,3.8,s*8.6,9.6,.12,6.8,'#573d38',wood)
 box(0,.073,s*11.726,9.3,.146,.066,'#63402f',wood)
 box(0,1.9,s*11.87,9.6,3.8,.22,home?'#84929e':'#c79070',home?plaster:brick)
 for(const j of [-1,1]){
 box(j*4.614,.074,s*8.65,.066,.148,6.6,'#744e37',wood)
 box(j*4.614,3.682,s*8.65,.066,.119,6.6,'#744e37',wood)
 box(j*4.74,1.9,s*8.65,.18,3.8,6.6,home?'#aab0ad':'#c49478',home?plaster:brick)
 if(home){
 box(j*2.762,1.87,5.34,3.88,3.74,.146,'#d0bfa1',plaster)
 box(j*2.76,.06,5.43,3.86,.125,.047,'#77503b',timber)
 continue
 }
 box(j*2.83,.4,s*5.34,3.9,.8,.17,'#785445',red)
 const glass=new T.Mesh(new T.PlaneGeometry(3.77,1.83),new T.MeshStandardMaterial({color:'#78c3ce',roughness:.16,metalness:.61,opacity:.22,transparent:true,side:T.DoubleSide,depthWrite:false,envMapIntensity:3.3}))
 glass.position.set(j*2.82,1.73,s*5.32);scene.add(glass)

 box(j*2.83,2.1,s*5.34,3.95,.055,.16,ink)
 for(let i=0;i<5;i++)box(j*(.93+i*.94),1.78,s*5.34,.09,3.56,.19,ink)
 box(j*2.8,.84,s*5.34,3.89,.12,.34,oak,wood)
 pot(j*4.16,s*6.01)
 }
 if(home){
 box(0,3.06,5.33,1.91,1.38,.16,'#c7b598',plaster)
 for(const j of [-1,1])box(j*.718,1.2,5.34,.265,2.4,.22,oak,timber)
 box(0,.01,5.93,1.38,.014,.85,'#75433b',rust)
 // The kitchenette shares the living space with the bed and desk.
 box(-2.44,.45,5.744,2.83,.9,.625,'#856344',timber)
 box(-2.44,.933,5.745,2.94,.07,.718,'#efeee6',stone)
 for(let k=0;k<4;k++){
 const X=-3.48+k*.69
 box(X,.49,6.065,.677,.77,.03,'#496362',plaster)
 box(X,.798,6.102,.22,.02,.036,'#ceb487')
 box(X,2.15,5.622,.678,.78,.362,'#cca778',timber)
 box(X,1.751,5.753,.65,.012,.024,'!#ffce87')
 }
 box(-1.612,.984,5.77,.832,.028,.48,'#29282d')
 for(const X of [-1.83,-1.41])add(new T.TorusGeometry(.144,.007,6,40),X,1,5.772,'#a5a4a6',null,Math.PI/2)
 prop('drip-coffee-maker',-3.454,.975,5.736,.46,.2)
 mug(-3,.97,5.862)
 lamp(-2.31,1.65,5.99,'#ffb678',2.52,2.62)
 obstacles.push([-2.44,5.75,1.64,.63])
 box(2.119,1.52,5.519,1.4,1.14,.11,'#3b2721',wood)
 panel(kit.texture('courtyard'),2.119,1.52,5.581,1.27,1,false,.77)
 lamp(1.34,2,6,'#ffd9a1',3,1.75)
 }else{
 box(0,3.15,-5.28,9.48,1.06,.25,'#215956',rust)
 box(0,2.65,-5.06,9.48,.04,.16,teal)
 sign(0,3.12,-5.11,4.7,.83,'М  А  Я  К','#8cfff3','#00000000')
 lamp(0,2.47,-4.71,'#2ae4cf',5.5,2)
 glow(0,2.55,-5.01,3,'#48fcce')
 }
 for(const j of [-1,1]){
 for(const zz of [6.9,9.85]){
 if(home)continue
 const x=2.85*j,z=s*zz
 prop('hanging_industrial_lamp',x,2.34,z,1.42)
 tube(x,2.375,z,.188,.025,gold)
 lamp(x,2.31,z,'#ffb170',4.4,2.15);glow(x,2.36,z,1.48,'#ffb364',.44)
 shade(x,z,2.76,2.47);glow(x,2.284,z,.98,'#ffbc67',.57)
 if(!home){
 prop('round_wooden_table_01',x,0,z,.91)
 plate(x-.115,.91,z+.04,1.4)
 prop(zz>8?'carrot_cake':'butter-croissant',x-.115,.919,z+.04,.091,x)
 shade(x,z,2.32,2.2)

 obstacles.push([x,z,.88,.88]);mug(x+.25,.91,z)
 for(const d of [-1,1]){
 const a=x+d*.84
 prop('bar_chair_round_01',a,0,z,.61,d*Math.PI/2);shade(a,z,1.13,.91)

 obstacles.push([a,z,.48,.52])
 }
 }
 }
 }
 const z=home?homeZ:cafeZ
 const h=home?.76:.91
 if(home){
 prop('vintage_day_bed',3.53,0,8.47,1.43,-Math.PI/2)
 shade(3.57,8.47,3.2,5.47);obstacles.push([3.56,8.47,.84,1.61])
 prop('sofa_02',-3.87,0,8.14,1.01,Math.PI/2)
 prop('throw_pillows_01',-3.91,.427,8.14,.42,Math.PI/2)
 obstacles.push([-3.87,8.14,.82,1.57]);shade(-3.87,8.14,3.23,5.28)
 const kilim=paint(1024,928,g=>{
 g.fillStyle='#77352a';g.fillRect(0,0,1024,928)
 for(const d of [14,21,30,72,76,88]){
 g.strokeStyle=d%2?'#8f623b':'#c89666';g.lineWidth=d===30?7:3;g.strokeRect(d,d,1024-2*d,928-2*d)
 }
 for(let q=0;q<7;q++)for(let r=0;r<7;r++){
 g.save();g.translate(152+q*120,146+r*106);g.scale(1,.87);g.rotate(Math.PI/4)
 for(const d of [36,29,25,11]){
 g.fillStyle=d===29?'#bd8959':d===25?'#802d21':d===11?'#d3a363':'#373532'
 g.fillRect(-d,-d,2*d,2*d)
 }
 g.restore()
 }
 for(let x=0;x<1024;x+=2){g.fillStyle='#f0ddd422';g.fillRect(x,0,1,928)}
 for(let y=0;y<928;y+=3){g.fillStyle='#0f080831';g.fillRect(0,y,1024,1)}
 })
 const rug=new T.Mesh(new T.BoxGeometry(2.98,.013,2.7),new T.MeshStandardMaterial({map:kilim,roughness:1}))
 rug.position.set(.08,.007,7.63);rug.receiveShadow=true;scene.add(rug)
 prop('wooden_bookshelf_worn',-3.04,0,11.31,2.45,Math.PI)
 for(let row=0;row<5;row++){
 const y=[.082,.453,.78,1.126,1.493][row]
 prop('encyclopedia-book-set',-3.39,y,11.154,row===2?.254:.283,Math.PI)
 if(row!==3)prop('encyclopedia-book-set',-2.743,y,11.129,.223+.03*(row%3),Math.PI)
 else prop('portable_cassette_player',-2.7,y,11.13,.221,Math.PI-.108)
 }
 obstacles.push([-3.04,11.31,1.08,.56]);shade(-3.04,11.31,3.65,2.19)
 prop('wall_clock',2.93,2.27,11.59,.66,Math.PI)
 prop('cardboard_box_01',-3.48,1.96,11.32,.37,-.08)
 prop('cardboard_box_01',-2.85,1.96,11.34,.32,.08)
 shade(1.76,11.07,1.79,1.69)
 for(const j of [-1,1])shade(j*1.19,z,1.14,2.37)

 for(const [name,x,y,w,angle] of [['courtyard',.33,2.32,1.87,0],['friends',-1.13,2.36,.63,.03],['summer',-1.27,1.84,.57,-.06]] as const){
 box(x,y,11.688,w+.11,w*.56+.11,.11,'#211914',null,0,angle)
 const picture=panel(kit.texture(name),x,y,11.622,w,w*.56,true,.61)
 picture.rotation.z=angle
 }
 prop('potted_plant_01',1.76,0,11.07,1.96,.61)
 // A line of warm bulbs, with each cable sagging between two clips.
 for(let k=0;k<3;k++){
 const x=k*3-4.5
 wire(x,3.41,11.5,x+3,3.41,11.5,.74)
 for(let j=0;j<10;j++){
 const u=x+.3*j,v=3.36-1.48*(j/10)*(1-j/10)
 tube(u,v,11.5,.022,.085,ink)
 add(new T.SphereGeometry(.043,12,8),u,v-.07,11.5,gold)
 glow(u,v-.07,11.44,.45,'#ff9b43',.64)
 }
 lamp(x+1.5,2.82,11.28,'#ff9c4d',2.1,2.1)
 }

 }else{
 solid(0,z+.04,4.12,.93,.87,'#d9b281',timber)
 for(let i=0;i<69;i++)box((i-34)*.059,.432,z+.517,.042,.847,.043,'#d5a176',timber)
 box(0,.083,z+.547,4.14,.012,.014,'!#f8af59')
 box(0,.815,z+.558,4.14,.019,.011,'!#f0aa56')
 panel(kit.ledge,0,2.025,-11.71,9.32,3.45,false,.87)
 glow(0,3.25,-11.35,1.89,'#ff9944',.36)
 for(const j of [-1,1]){
 box(j*2.8,2.81,-11.56,3.4,.039,.29,'#442d24',wood)
 box(j*2.8,2.765,-11.53,2.68,.016,.027,'!#ffb355')
 glow(j*2.8,2.74,-11.26,1.86,'#ff8b38',.22)
 }

 }
 shade(0,z,6.45,3.54);shade(0,z,4.46,2.51);shade(0,z,1.66,1.08,h+.003)
 box(0,h-.05,z,home?2.74:4.29,.1,1.15,'#ebc7a6',wood)
 obstacles.push([0,z,home?1.58:2.34,.81])
 if(home)for(const j of [-1,1])box(j*1.19,.36,z,.14,.72,.92,'#503733',wood)
 const station=workstation(scene,kit,textures,home,z,registration,radial)
 stations.push(station)
 const signX=home?-1:1
 const beam=new T.SpotLight('#ffc48b',home?4.25:5.1,4,1.22,.71,2)
 beam.position.set(home?-.84:-.75,h+.697,z+(home?.105:-.1))
 beam.target.position.set(home?-.34:-.31,h-.08,z+(home?-.31:.26))
 beam.castShadow=true;beam.shadow.mapSize.set(1024,1024)
 beam.shadow.camera.near=.04;beam.shadow.camera.far=4
 beam.shadow.bias=-.00042;beam.shadow.normalBias=.0018;beam.shadow.radius=3
 beam.shadow.autoUpdate=false;beam.shadow.needsUpdate=true
 scene.add(beam,beam.target);kit.shadowLights.push(beam)
 const cord=new T.CatmullRomCurve3([
 new T.Vector3(-1.046,h+.013,z+s*.285),new T.Vector3(-1.184,h+.005,z+s*.392),
 new T.Vector3(-1.12,h+.005,z+s*.51),new T.Vector3(-1.065,h+.004,z+s*.582),
 new T.Vector3(-1.041,h-.163,z+s*.604),new T.Vector3(-1.15,.085,z+s*.653)])
 add(new T.TubeGeometry(cord,28,.0045,7),0,0,0,'#1c1513')
 tube(-1.046,h+.012,z+s*.195,.123,.024,'#442d22',.135)
 tube(-1.046,h+.026,z+s*.195,.107,.005,'#62432f')
 tube(-1.046,h+.046,z+s*.195,.026,.046,'#a16a42',.05)
 prop('desk_lamp_arm_01',-1.046,h+.026,z+s*.195,.782,-Math.PI/2)
 shade(-1.046,z+s*.195,.49,.5,h+.003)
 glow(-.91,h+.605,z+s*.195,.82,'#ffa459',.42)
 lamp(-.86,1.53,z-s*.23,'#ffb062',2.2,1.35)
 glow(0,station.height,z-s*.08,.92,'#3bb9ee',.13)
 lamp(0,2.94,s*7.61,'#ffcf97',6.3,.81)
 mug(signX*(home?.582:.466),h,z-s*.204)
 prop('binder_notebook',home?-1.026:-1.6,h+.003,z-s*.285,.025,.13)
 shade(home?-1.026:-1.6,z-s*.285,.73,.38,h+.003)
 if(home){
 prop('acoustic-guitar',2.132,0,10.718,1.18,Math.PI+.24)
 shade(2.132,10.718,.95,.56)
 prop('modern-floor-lamp',-3.984,0,10.183,1.84,Math.PI)
 tube(-3.984,1.59,10.183,.173,.013,gold)
 glow(-3.984,1.58,10.162,1.72,'#ffb367',.46)
 lamp(-3.984,1.53,10.184,'#ff9945',4.03,3.8)
 // Front faces of the records look toward the desk.
 box(-4.536,1.746,8.35,.206,.041,2.851,oak,wood)
 for(const j of [-1,0,1]){
 const disc=panel(kit.texture(['summer','courtyard','friends'][j+1]),-4.47,2.046,8.31+.78*j,.633,.522,false,.79)
 disc.rotation.y=Math.PI/2
 }
 box(-2.272,.428,10.19,1.021,.075,.61,oak,wood)
 for(const j of [-1,1])box(-2.272+j*.421,.215,10.19,.052,.429,.534,ink)
 prop('turntable-record-player',-2.27,.467,10.173,.428,Math.PI-.13)
 shade(-2.27,10.173,2.23,1.37)
 obstacles.push([-2.27,10.173,.743,.546])
 }else{
 // Shelves and stock at different depths above the brick backing.
 box(0,.513,-11.446,9.21,1.01,.482,'#67422e',timber)
 box(0,1.022,-11.36,9.23,.071,.586,'#ac8460',wood)
 box(0,2.232,-11.558,9.28,.064,.272,'#714930',timber)
 for(const j of [-1,1]){
 for(let k=0;k<6;k++){
 const px=j*(.88+.187*k)
 prop('blank-coffee-bag',px,2.267,-11.498,.231+.04*(k%2),j*.061*k)
 box(px,2.397,-11.441,.072,.062,.007,k%2?'#9b7955':'#e5cead')
 }
 for(let i=0;i<3;i++){
 const a=j*(1.71+i*.255)
 tube(a,1.275,-11.187,.082,.43,'#814d21')
 tube(a,1.50,-11.187,.093,.027,'#b3894b')
 tube(a,1.263,-11.187,.084,.085,'#dbbd85')
 }
 }
 prop('electric-coffee-grinder',1.331,h,z-.04,.636,-.218)
 prop('drip-coffee-maker',1.752,h,z-.066,.48,-.251)
 for(let j=0;j<3;j++){
 prop('paper-takeaway-coffee-cup',.765+.131*j,h,z-.207,.172,.12*j)
 shade(.765+.131*j,z-.207,.314,.298,h+.003)
 }
 const menu=paint(768,990,g=>{
 g.fillStyle='#172326';g.fillRect(0,0,768,990)
 g.strokeStyle='#c19c60';g.lineWidth=3;g.strokeRect(21,21,726,948)
 g.textAlign='center';g.fillStyle='#ffd994';g.font='italic 93px Georgia';g.fillText('Маяк',384,156)
 g.fillStyle='#fff5dc';g.font='33px monospace';g.fillText('КОФЕ  •  ДО 23:00',384,226)
 const rows=[['Эспрессо','140'],['Американо','170'],['Капучино','220'],['Фильтр','180'],['Круассан','190'],['Пирог','240']]
 rows.forEach(([label,price],j)=>{
 g.textAlign='left';g.font='italic 55px Georgia';g.fillText(label,81,358+j*92)
 g.textAlign='right';g.font='48px Georgia';g.fillText(price,687,358+j*92)
 })
 g.fillStyle='#ffcd82';g.textAlign='center';g.font='32px monospace';g.fillText('ЛИТЕЙНАЯ  •  7',384,927)
 })
 box(-1.835,1.462,z-.161,.506,.638,.037,'#ab7941',wood)
 panel(menu,-1.835,1.462,z-.139,.465,.595,false,.954)
 box(-1.835,1.033,z-.171,.063,.229,.072,'#624022',timber)
 box(-1.835,.931,z-.177,.36,.038,.228,'#86603b',timber)
 prop('potted-coffee-plant',-1.343,h,z-.154,.564,.45)
 shade(-1.343,z-.154,.71,.712,h+.003)
 box(1.52,h+.009,z+.289,.769,.018,.32,'#99532b',timber)
 for(const k of [-1,1]){
 box(1.52,h+.032,z+.289+k*.155,.77,.033,.011,'#bf965f')
 box(1.52+k*.377,h+.032,z+.289,.012,.033,.31,'#bf965f')
 }
 for(let j=0;j<3;j++){
 const u=1.285+j*.235
 plate(u,h+.018,z+.289,.96)
 prop('butter-croissant',u,h+.027,z+.289,.09,j*.26-.16)
 shade(u,z+.289,.485,.473,h+.002)
 }
 for(const i of [-1,1]){
 for(const [index,v] of [-8.41,-6.93].entries()){
 box(i*4.605,1.526,v,.08,.834,1.298,'#2d1f17',timber)
 box(i*4.559,1.526,v,.014,.761,1.22,'#796048')
 const art=panel(kit.texture(['courtyard','summer','friends','vista'][index+(i===1?0:2)]),i*4.546,1.526,v,1.082,.616,false,.45)
 art.rotation.y=-i*Math.PI/2
 }
 // Ceiling conduit and high shelves at the side of the room.
 tube(i*4.486,1.88,-9.246,.048,3.76,'#7c5235')
 box(i*4.503,2.154,-8.32,.259,.074,3.598,'#856141',wood)
 for(const v of [-9.66,-7.12])prop('potted-coffee-plant',i*4.485,2.192,v,.704)
 }
 }
 if(home){
 const room=new T.Group()
 room.add(...scene.children.slice(firstChild))
 room.position.copy(studioOffset);scene.add(room)
 }
 }
 inStudio=false
 // Static geometry is lit once so the street doesn't require dozens of shadow maps.
 const p=new T.Vector3(),n=new T.Vector3(),delta=new T.Vector3(),light=new T.Color(),col=new T.Color()
 for(const [map,all] of groups){
 for(const b of all){
 const pos=b.attributes.position,norm=b.attributes.normal,cs=new Float32Array(pos.count*3)
 const hex=b.userData.color as string,source=new T.Color(hex.replace('!',''))
 for(let i=0;i<pos.count;i++){
 col.copy(source)
 if(!hex.startsWith('!')){
 p.fromBufferAttribute(pos,i);n.fromBufferAttribute(norm,i)
 light.setRGB(.22,.285,.44).multiplyScalar(.72+n.y*.35+n.x*.09)
 for(const a of emitters){
 delta.subVectors(a.p,p);const d=delta.lengthSq()
 if(d>=a.r*a.r)continue
 const dist=Math.sqrt(d),f=1-dist/a.r
 const gain=f*f*(.4+Math.max(0,delta.dot(n)/Math.max(.1,dist)));light.r+=a.c.r*gain;light.g+=a.c.g*gain;light.b+=a.c.b*gain
 }
 col.multiply(light)
 if(p.y<.048&&Math.abs(p.z)>3.31)col.multiplyScalar(.47+.53*Math.min(1,Math.abs(Math.abs(p.z)-5.35)*1.26))
 }
 col.toArray(cs,i*3)
 }
 if(b.userData.inStudio)b.translate(studioOffset.x,studioOffset.y,studioOffset.z)
 b.setAttribute('color',new T.BufferAttribute(cs,3))
 }
 const merged=mergeGeometries(all)
 const batch=new T.Mesh(merged,map===windows?new T.MeshBasicMaterial({map,vertexColors:true}):kit.finish(map))
 batch.receiveShadow=true
 scene.add(batch)
 all.forEach(g=>g.dispose())
 }
 groups.clear()
 const {car,dash,wheel,roll,speed,rearView}=coupe(scene,textures,prop,radial,registration)
 const rain=new Float32Array(2100*3)
 for(let i=0;i<rain.length;i+=3){rain[i]=rnd()*110-55;rain[i+1]=rnd()*10;rain[i+2]=rnd()*10-5}
 const rainGeo=new T.BufferGeometry()
 rainGeo.setAttribute('position',new T.BufferAttribute(rain,3))
 const drops=new T.Points(rainGeo,new T.PointsMaterial({color:'#bfd5f9',transparent:true,opacity:.48,size:.018,depthWrite:false}));scene.add(drops)
 function tick(dt:number){
 if(dash.visible){
 const gaze=new T.Vector3(0,0,-1).applyQuaternion(dash.quaternion)
 driver.set(dash.position.x,dash.position.z,gaze.x,gaze.z)
 }else driver.set(car.position.x,car.position.z,-Math.sin(car.rotation.y),0)
 for(let i=1;i<rain.length;i+=3)rain[i]=(rain[i]+10-dt*5)%10
 rainGeo.attributes.position.needsUpdate=true
 }
 function dispose(){
 scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Sprite||o instanceof T.Points){o.geometry.dispose();o.material.dispose()}})
 kit.close();textures.forEach(t=>t.dispose());mirror.dispose();rearView.dispose()
 }
 return {scene,obstacles,cafeDoor,frontDoor,flatDoor,car,dash,wheel,roll,tick,dispose,speed,mirror,rearView,rearRoad,stations}
}

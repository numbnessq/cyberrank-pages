import * as T from 'three'
import type {materials} from './materials'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export function coupe(scene:T.Scene,textures:T.Texture[],prop:ReturnType<typeof materials>['prop'],radial:T.Texture,registration:string){
 const car=new T.Group(),dash=new T.Group(),wheel=new T.Group()
 scene.add(car,dash)
 const paint=new T.MeshPhysicalMaterial({color:'#8a1627',metalness:.67,roughness:.25,clearcoat:1,clearcoatRoughness:.15,envMapIntensity:2})
 const chrome=new T.MeshStandardMaterial({color:'#a1b0bf',metalness:.82,roughness:.24,envMapIntensity:1.75})
 const trim=new T.MeshStandardMaterial({color:'#1e2025',metalness:.14,roughness:.49})
 const rubber=new T.MeshStandardMaterial({color:'#0d0e11',roughness:.86})
 const red=new T.MeshBasicMaterial({color:'#ff3525'})
 function mesh(parent:T.Group,g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
 const item=new T.Mesh(g,m);item.position.set(x,y,z);parent.add(item);return item
 }
 function part(p:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,r:number,m:T.Material){
 return mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
 }
 // The model faces +Z. The game places the front at -Z.
 prop('burgundy-coupe-car',0,-.024,0,1.32,Math.PI,car,true)
 function shadow(x:number,z:number,w:number,d:number){
 const m=mesh(car,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:radial,transparent:true,opacity:.98,depthWrite:false,color:0x010207}),x,-.018,z)
 m.rotation.x=-Math.PI/2
 }
 shadow(0,0,3.54,7.36)
 for(const i of [-1,1])for(const j of [-1,1])shadow(i*.823,j*1.41,.84,1.59)
 const key=new T.PointLight('#ffbc82',8,6)
 key.position.set(1.38,4.2,-.86);car.add(key)
 const rim=new T.PointLight('#60c4ff',2.45,5.6)
 rim.position.set(-2.45,2,1.34);car.add(rim)
 const housing=new T.MeshPhysicalMaterial({color:'#10161f',clearcoat:1,roughness:.19,metalness:.51})
 const glass=new T.MeshPhysicalMaterial({color:'#96b6da',clearcoat:1,roughness:.055,transparent:true,opacity:.32,depthWrite:false,envMapIntensity:3.2})
 const lens=new T.MeshPhysicalMaterial({color:'#557b9b',metalness:.73,roughness:.13,envMapIntensity:2,clearcoat:1})
 const led=new T.MeshBasicMaterial({color:'#fff5d9'})
 const blue=new T.MeshBasicMaterial({color:'#b0dcff'})
 const plate=document.createElement('canvas');plate.width=1024;plate.height=220
 const ctx=plate.getContext('2d')!
 ctx.fillStyle='#efece3';ctx.fillRect(0,0,1024,220)
 ctx.fillStyle=ctx.strokeStyle='#151720';ctx.lineWidth=7;ctx.strokeRect(7,7,1010,206)
 ctx.fillRect(774,7,6,205);ctx.font='bold 176px Arial';ctx.fillText(registration+' МР',25,180,725)
 ctx.font='bold 122px Arial';ctx.fillText('78',827,129);ctx.font='bold 55px Arial';ctx.fillText('RUS',835,190)
 const plateMap=new T.CanvasTexture(plate);plateMap.colorSpace=T.SRGBColorSpace;textures.push(plateMap)
 part(car,0,.403,-2.262,.543,.133,.041,.013,rubber)
 mesh(car,new T.PlaneGeometry(.521,.112),new T.MeshStandardMaterial({map:plateMap,roughness:.36,side:T.DoubleSide}),0,.403,-2.285).rotation.y=Math.PI
 for(let k=0;k<4;k++)part(car,0,.228+k*.03,-2.206,.634,.009,.017,.004,trim)
 function bulb(x:number,y:number,z:number,size:number,color:string,strength:number){
 const item=new T.Sprite(new T.SpriteMaterial({map:radial,transparent:true,color,opacity:strength,depthWrite:false,blending:T.AdditiveBlending}))
 item.scale.setScalar(size);item.position.set(x,y,z);car.add(item)
 }
 for(const s of [-1,1]){
 const line=(list:number[][],r:number,m:T.Material)=>seam(list.map(([x,y,z])=>[x*s,y,z]),r,m,car)
 line([[.389,.605,-2.162],[.455,.558,-2.154],[.59,.563,-2.052],[.695,.602,-1.979],[.783,.658,-1.865]],.016,blue)
 line([[.433,.612,-2.137],[.529,.646,-2.061],[.662,.685,-1.94],[.78,.698,-1.826]],.007,chrome)
 const pod=new T.Group()
 pod.position.set(.589*s,.628,-2.066)
 pod.rotation.order='YXZ';pod.rotation.y=-s*.64;pod.rotation.x=.45
 car.add(pod)
 mesh(pod,new T.SphereGeometry(1,36,16).scale(.228,.091,.058),housing,0,0,0)
 mesh(pod,new T.SphereGeometry(1,36,16).scale(.23,.092,.069),glass,0,0,-.013)
 for(const x of [-.096,.034,.137]){
 const r=x>.1?.031:.044
 mesh(pod,new T.TorusGeometry(r+.007,.006,8,36),chrome,x,0,-.049)
 mesh(pod,new T.SphereGeometry(r,20,12).scale(1,1,.43),lens,x,0,-.055)
 mesh(pod,new T.TorusGeometry(r,.0038,6,40),blue,x,0,-.059)
 mesh(pod,new T.CircleGeometry(.014,20),led,x,0,-.077).rotation.y=Math.PI
 }
 bulb(.58*s,.6,-2.18,.87,'#d7efff',.34)
 line([[.455,.652,-2.076],[.538,.783,-1.782],[.576,.87,-1.25],[.64,.884,-.91]],.005,trim)
 line([[.831,.892,-.586],[.892,.709,-.754],[.907,.421,-.749],[.903,.236,-.636],[.896,.229,.42],[.905,.28,.747],[.91,.677,.777],[.852,.878,.782]],.005,trim)
 line([[.826,.899,-.56],[.802,.906,.021],[.801,.913,.73],[.83,.93,1.17]],.009,chrome)
 line([[.798,.923,.405],[.745,1.026,.405],[.647,1.202,.405]],.021,trim)
 part(car,.879*s,.816,.591,.026,.029,.186,.012,chrome)
 line([[.29,.728,2.242],[.584,.701,2.181],[.721,.714,2.114],[.839,.762,1.942]],.015,red)
 for(let n=0;n<3;n++)line([[.312,.687+n*.018,2.246],[.567,.672+n*.018,2.197],[.72,.69+n*.018,2.132],[.821,.734+n*.018,1.987]],.005,red)
 bulb(.666*s,.73,2.136,.68,'#ff290e',.29)
 part(car,s*.592,.189,2.17,.188,.075,.104,.033,chrome)
 part(car,s*.592,.19,2.222,.16,.057,.017,.024,rubber)
 }
 const brake=new T.MeshBasicMaterial({color:'#810508'})
 part(car,0,.746,2.242,.654,.013,.024,.005,brake)
 part(car,0,.444,2.259,.574,.152,.042,.011,rubber)
 mesh(car,new T.PlaneGeometry(.521,.112),new T.MeshStandardMaterial({map:plateMap,roughness:.37}),0,.444,2.282)
 for(let n=-3;n<=3;n++)part(car,n*.128,.156,2.122,.013,.075,.218,.004,trim)
 // Individually profiled tyre shoulders and paired spokes retain their edges at street level.
 const alloy=new T.MeshStandardMaterial({color:'#73818a',roughness:.27,metalness:.8,envMapIntensity:2.4})
 const spokes=new T.InstancedMesh(new RoundedBoxGeometry(.013,.18,.017,2,.004),alloy,64)
 const spoke=new T.Object3D()
 const hubs:{x:number,y:number,z:number}[]=[]
 for(const x of [-1,1])for(const z of [-1.352,1.323]){
 const y=.331
 function disc(r:number,offset:number,depth:number,material:T.Material){
 mesh(car,new T.CylinderGeometry(r,r,depth,48),material,x*offset,y,z).rotation.z=Math.PI/2
 }
 disc(.321,.905,.027,rubber)
 disc(.231,.918,.012,trim)
 disc(.172,.927,.008,alloy)
 disc(.14,.931,.006,trim)
 disc(.055,.949,.027,chrome)
 disc(.041,.962,.012,trim)
 mesh(car,new T.TorusGeometry(.298,.033,10,56),rubber,x*.893,y,z).rotation.y=Math.PI/2
 mesh(car,new T.TorusGeometry(.228,.011,10,56),chrome,x*.935,y,z).rotation.y=Math.PI/2
 part(car,x*.936,y+.038,z+.15,.012,.137,.051,.006,paint)
 hubs.push({x,y,z})
 for(let n=0;n<3;n++)mesh(car,new T.TorusGeometry(.252+n*.012,.0018,6,48),rubber,x*.923,y,z).rotation.y=Math.PI/2
 mesh(car,new T.TorusGeometry(.204,.004,6,56),alloy,x*.948,y,z).rotation.y=Math.PI/2
 }
 let previous=-1
 function roll(distance:number,braking:boolean){
 brake.color.set(braking?'#ff3421':'#810508')
 if(previous===distance)return
 previous=distance
 let index=0
 for(const {x,y,z} of hubs)for(let k=0;k<8;k++)for(const d of [-1,1]){
 const angle=k*2*Math.PI/8+d*.109-distance/.331
 spoke.position.set(x*.948,y+.132*Math.cos(angle),z+.132*Math.sin(angle))
 spoke.rotation.x=angle+d*.084;spoke.updateMatrix()
 spokes.setMatrixAt(index++,spoke.matrix)
 }
 spokes.instanceMatrix.needsUpdate=true
 }
 roll(0,false);car.add(spokes)
 // Interior in driver's eye coordinates, with pebbled dash, piping and instrument hood.
 const grain=document.createElement('canvas');grain.width=grain.height=512
 const grainCtx=grain.getContext('2d')!
 let salt=3271
 const noise=()=>((salt=Math.imul(salt,1664525)+1013904223>>>0)/4294967296)
 for(let row=0;row<512;row++)for(let col=0;col<512;col++){
 const n=125+Math.floor(noise()*104)
 grainCtx.fillStyle='rgb('+n+','+n+','+n+')';grainCtx.fillRect(col,row,1,1)
 }
 const leather=new T.CanvasTexture(grain);leather.wrapS=leather.wrapT=T.RepeatWrapping;leather.repeat.set(3.2,1.35);textures.push(leather)
 trim.map=leather;trim.bumpMap=leather;trim.bumpScale=.00014
 rubber.bumpMap=leather;rubber.bumpScale=.0002
 part(dash,.248,-.329,-.93,1.85,.106,1.36,.05,paint).rotation.x=-.048
 part(dash,.21,-.343,-.65,1.87,.228,.39,.063,trim)
 part(dash,.542,-.243,-.65,.63,.183,.39,.049,trim)
 part(dash,-.49,-.243,-.65,.521,.183,.39,.049,trim)
 part(dash,.213,-.242,-.444,1.88,.014,.026,.006,chrome)
 part(dash,0,-.158,-.589,.481,.243,.23,.087,rubber)
 const accent=new T.MeshBasicMaterial({color:'#e4ad6d'})
 function seam(points:number[][],radius:number,mat:T.Material,group=dash){
 const line=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
 return mesh(group,new T.TubeGeometry(line,48,radius,6),mat,0,0,0)
 }
 for(const s of [-1,1]){
 seam([[.198*s,-.239,-.433],[.224*s,-.159,-.44],[.36*s,-.141,-.47],[.53*s,-.143,-.51],[.9*s,-.118,-.58]],.0048,chrome)
 seam([[.198*s,-.226,-.435],[.224*s,-.148,-.443],[.36*s,-.13,-.474],[.53*s,-.132,-.52],[.9*s,-.113,-.58]],.0012,accent)
 part(dash,s*.181,-.171,-.382,.118,.016,.018,.008,trim).rotation.z=s*.24
 part(dash,s*.218,-.161,-.382,.044,.024,.024,.009,rubber).rotation.z=s*.24
 }
 part(dash,.374,.337,-.81,.346,.118,.055,.022,trim)
 const rearView=new T.WebGLRenderTarget(480,160,{depthBuffer:true})
 const mirror=mesh(dash,new T.PlaneGeometry(.32,.096),new T.MeshBasicMaterial({map:rearView.texture}),.374,.337,-.781)
 const uv=mirror.geometry.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setX(j,1-uv.getX(j))
 part(dash,.374,.49,-.823,.044,.23,.048,.013,trim)
 for(const j of [-1,1]){
 part(dash,j*.86+.166,.18,-.78,.086,1.04,.144,.03,trim).rotation.x=.47
 part(dash,j*.86+.148,.18,-.764,.023,1.02,.12,.011,rubber).rotation.x=.47
 }
 // Recessed air vents and physical rocker switches.
 for(const x of [-.358,.613]){
 part(dash,x,-.195,-.453,.184,.078,.044,.016,chrome)
 part(dash,x,-.195,-.444,.178,.073,.035,.014,rubber)
 for(let j=0;j<6;j++)part(dash,x,-.222+j*.011,-.424,.168,.005,.006,.002,trim)
 part(dash,x,-.194,-.419,.041,.009,.011,.003,chrome)
 }
 part(dash,.336,-.147,-.414,.236,.149,.034,.012,rubber)
 const lcd=document.createElement('canvas');lcd.width=736;lcd.height=396
 const screen=new T.CanvasTexture(lcd);screen.colorSpace=T.SRGBColorSpace;textures.push(screen)
 mesh(dash,new T.PlaneGeometry(.221,.119),new T.MeshBasicMaterial({map:screen}),.336,-.147,-.395)
 const lcdCtx=lcd.getContext('2d')!
 let lastSpeed=-1
 function updateDisplay(kph:number){
 const g=lcdCtx
 g.fillStyle='#06101b';g.fillRect(0,0,736,396)
 g.save();g.beginPath();g.rect(0,0,736,386);g.clip()
 g.translate(440,96);g.rotate(-.43)
 for(let x=-5;x<6;x++)for(let y=-6;y<7;y++){
 g.fillStyle=((x+y)%3===0)?'#132838':'#112433'
 g.fillRect(x*117,y*75,105,66)
 }
 g.strokeStyle='#e7b463';g.lineWidth=13;g.lineJoin='round'
 g.beginPath();g.moveTo(-162,406);g.lineTo(-162,-7);g.lineTo(72,-7);g.lineTo(72,-208);g.stroke()
 g.fillStyle='#eaffff';g.beginPath();g.moveTo(-162,60);g.lineTo(-136,117);g.lineTo(-162,106);g.lineTo(-188,117);g.fill()
 g.restore()
 g.fillStyle='#06111b';g.fillRect(0,0,174,396);g.fillRect(0,325,736,71)
 g.fillStyle='#fff5cd';g.font='600 64px Arial';g.fillText(String(kph),40,110)
 g.font='32px Arial';g.fillStyle='#9dc4db';g.fillText('км/ч',40,162)
 g.fillStyle='#f3f6ef';g.font='bold 34px Arial';g.fillText('Литейная',34,372)
 g.fillText('FM   98.4',534,372);screen.needsUpdate=true
 }
 for(let j=0;j<6;j++){
 const x=.254+j*.033
 part(dash,x,-.235,-.409,.03,.021,.023,.004,trim)
 part(dash,x,-.233,-.395,.014,.002,.003,.001,j===3?red:accent)
 }
 const needles:T.Group[]=[]
 for(const k of [-1,1]){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const g=canvas.getContext('2d')!
 g.fillStyle='#060b10';g.fillRect(0,0,512,512)
 g.translate(256,256);g.textAlign='center';g.textBaseline='middle'
 for(let i=0;i<=40;i++){
 g.save()
 const a=(i/40-.5)*Math.PI*1.56
 g.rotate(a)
 g.fillStyle=i>=35?'#ff3e23':'#ffe6c4'
 g.fillRect(-2,-241,i%5?3:6,i%5?17:32)
 if(i%5===0){
 g.translate(0,-172);g.rotate(-a);g.font='600 33px Arial'
 g.fillText(String(k>0?i*4:i/5),0,0)
 }
 g.restore()
 }
 g.fillStyle='#f6dec1';g.font='bold 24px Arial';g.fillText(k===1?'km/h':'x1000',0,100)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;textures.push(map)
 const x=.069*k
 mesh(dash,new T.TorusGeometry(.068,.003,8,48),chrome,x,-.137,-.468)
 mesh(dash,new T.CircleGeometry(.066,48),new T.MeshBasicMaterial({map}),x,-.137,-.466)
 const needle=new T.Group();needle.position.set(x,-.137,-.462);dash.add(needle);needles.push(needle)
 part(needle,0,.023,0,.003,.061,.002,.001,red)
 mesh(needle,new T.CircleGeometry(.007,16),trim,0,0,.002)
 }
 dash.add(wheel);wheel.position.set(0,-.227,-.394);wheel.rotation.x=-.19
 prop('car-steering-wheel',0,-.196,0,.392,0,wheel,true)
 // Light from the instrument cluster grazes the leather rim.
 const instruments=new T.PointLight('#ffd29e',.034,.39,2)
 instruments.position.set(0,-.027,-.24);dash.add(instruments)
 // Fine droplets catch sodium and blue light on the outside of the windshield.
 const c=document.createElement('canvas');c.width=2048;c.height=1024
 const g=c.getContext('2d')!
 let seed=52
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<9500;i++){
 const x=rnd()*2048,y=rnd()*1024
 if(Math.hypot((x-917)/1067,(y-969)/836)<1&&rnd()<.95)continue
 const r=.64+Math.pow(rnd(),6)*5
 g.beginPath();g.ellipse(x,y,r,1.29*r,0,0,Math.PI*2);g.fillStyle='#00061565';g.fill()
 g.beginPath();g.arc(x,y,r,.5,2.63);g.lineWidth=.46+r*.24;g.strokeStyle='#c5def29a';g.stroke()
 }
 const film=new T.CanvasTexture(c);film.colorSpace=T.SRGBColorSpace;textures.push(film)
 mesh(dash,new T.PlaneGeometry(1.674,.91),new T.MeshBasicMaterial({map:film,transparent:true,opacity:.86,depthWrite:false}),0,.134,-.688).rotation.x=.25
 return {car,dash,wheel,rearView,roll,speed:(speed:number)=>{
 const next=Math.round(Math.abs(speed)*3.6)
 if(next!==lastSpeed){lastSpeed=next;updateDisplay(next)}
 needles[0].rotation.z=1.93-Math.abs(speed)*.128
 needles[1].rotation.z=2.45-Math.abs(speed)*.11
 }}
}

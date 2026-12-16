import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'

const files=import.meta.glob<string>('./art/*',{eager:true,query:'?url',import:'default'})
export const studioOffset=new T.Vector3(-19.2,3.8,10.5)
export function materials(scene:T.Scene,textures:T.Texture[]){
 const urls=(name:string)=>files['./art/'+name]
 const loader=new T.TextureLoader()
 const normals=new Map<T.Texture,T.Texture>()
 let closed=false
 const shadowLights:T.SpotLight[]=[]
 function texture(name:string,linear=false){
 const t=loader.load(urls(name+'.webp'))
 t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping
 if(!linear)t.colorSpace=T.SRGBColorSpace
 textures.push(t)
 return t
 }
 function surface(name:string){
 const t=texture(name)
 normals.set(t,texture(name+'_n',true))
 return t
 }
 const wood=surface('wood_floor_worn'),stone=surface('precast_stone_paving'),brick=surface('brick_wall_005'),road=surface('asphalt_02'), plaster=surface('grey_plaster_02'),oak=surface('wood_table_001'),rust=surface('rough_plaster_03'),red=surface('red_brick_03'),shutter=surface('painted_metal_shutter')
 const ledge=texture('backbar'),shops=texture('fronts')
 function panel(t:T.Texture,x:number,y:number,z:number,w:number,h:number,flip=false,brightness=1){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,color:new T.Color().setScalar(brightness)}))
 mesh.position.set(x,y,z);mesh.rotation.y=flip?Math.PI:0;scene.add(mesh);return mesh
 }
 const hemi=new T.HemisphereLight('#bed7ff','#d89669',.99)
 scene.add(hemi)
 const sun=new T.DirectionalLight('#c2d5ff',1.03)
 sun.position.set(6,9,3);scene.add(sun)
 for(const s of [-1,1]){
 const key=new T.PointLight('#ffb26a',9,5.7,2)
 key.position.set(-1.5,2.52,9.3*s);if(s>0)key.position.add(studioOffset);scene.add(key)
 }
 const hdr=new HDRLoader().load(urls('city.hdr'),t=>{
 if(closed){t.dispose();return}
 t.mapping=T.EquirectangularReflectionMapping
 scene.environment=t;scene.environmentIntensity=.38
 })
 textures.push(hdr)
 function finish(map:T.Texture|null){
 if(!map)return new T.MeshBasicMaterial({vertexColors:true})
 const wet=map===stone
 return new T.MeshStandardMaterial({map,normalMap:normals.get(map),normalScale:new T.Vector2(.82,.82),vertexColors:true,
 roughness:wet?.34:map===oak||map===wood?.47:.87,metalness:wet?.14:.01,envMapIntensity:wet?.61:.24})
 }
 const models=new Map<string,Promise<T.Group>>()
 const gltf=new GLTFLoader()
 function prop(name:string,x:number,y:number,z:number,height:number,angle=0,parent:T.Object3D=scene, automotive=false){
 // Reserve the node synchronously so room transforms apply while the mesh loads.
 const anchor=new T.Group();parent.add(anchor)
 if(!models.has(name))models.set(name,gltf.loadAsync(urls(name+'.glb')).then(g=>{
 g.scene.traverse(o=>{
 if(o instanceof T.Mesh){
 const material=o.material as T.MeshStandardMaterial
 for(const t of Object.values(material))if(t instanceof T.Texture){if(closed)t.dispose();else textures.push(t)}
 if(closed){o.geometry.dispose();material.dispose()}
 }
 })
 return g.scene
 }))
 models.get(name)!.then(group=>{
 if(closed)return
 const model=group.clone(),bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3())
 const scale=height/(bounds.max.y-bounds.min.y)
 model.position.sub(new T.Vector3(center.x,bounds.min.y,center.z))
 const pivot=new T.Group();pivot.position.set(x,y,z);pivot.rotation.y=angle
 pivot.scale.setScalar(scale);pivot.add(model)
 if(automotive)model.traverse(o=>{
 if(!(o instanceof T.Mesh))return
 const m=o.material as T.MeshStandardMaterial
 m.envMapIntensity=2.2
 m.roughness=name==='car-steering-wheel'?.58:.305
 if(name==='burgundy-coupe-car'){
 const lacquer=new T.MeshPhysicalMaterial()
 T.MeshStandardMaterial.prototype.copy.call(lacquer,m)
 lacquer.clearcoat=1;lacquer.clearcoatRoughness=.085
 lacquer.color.setRGB(1.12,.315,.385)
 lacquer.envMapIntensity=1.55
 // Normalized model coordinates keep the laminated glass independent of body colour.
 lacquer.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 localCar;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localCar=position;')
 shader.fragmentShader='varying vec3 localCar;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float x=abs(localCar.x),y=localCar.y,z=localCar.z;
 float windshield=step(.024,z)*step(z,.318)*step(x,.248+.197*z);
 float sides=step(.266,x)*step(-.45,z)*step(z,.202)*step(.107,y);
 float back=step(z,-.345)*step(-.752,z)*step(x,.257-.042*z);
 float mask=max(max(sides,windshield),back);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.003,.008,.015),mask);
 `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor, .079,mask);')
 }

 o.material=lacquer
 m.dispose()
 }
 })
 if(!automotive){
 model.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=name!=='desk_lamp_arm_01';o.receiveShadow=true}})
 for(const light of shadowLights)light.shadow.needsUpdate=true
 }
 anchor.add(pivot)
 })
 }
 return {shadowLights,texture,wood,stone,brick,road,plaster,oak,rust,red,shutter,ledge,shops,prop,finish,panel,normals,close:()=>{closed=true;shadowLights.forEach(l=>l.dispose())}}
}

import {makeInlet} from './dawn.js'
import {embark,bendText,sight,clearing,advance,crossSection,distance,newVoyage,rowTo,framing} from './dawn-path.js'
import {dawnAir,dawnWater} from './dawn-light.js'
import {cadence} from './cadence.js'
import {prepareLight} from './prelight.js'
import {visibilityList,visibleRiver,updateVisible,onInlet} from './sightline.js'
import {bindHost} from './elder-rig.js'
import {performanceTrack} from './elder-voice.js'
import lines from '../assets/company/dialogue.json'
import {makeWardrobe} from './wardrobe.js'
import {creekMist,airLight,channel,terrace,bankEdge,headwaters} from './headwaters.js'
import {makeReader} from './reading.js'
import {woodenScreen,porch} from './porch.js'
import {replacesHouse,byways} from './cottages.js'
import {sideGrove} from './bamboo.js'
import {ambient,fieldTrack} from './wild.js'
import {latticeLight,motes} from './lantern.js'
import {peachSurface} from './petals.js'
import {egrets} from './heron.js'
import {outside,onOuterBank,bankBlock,outerGround} from './ford.js'
import {rainWave,waterWeather,streamWeather,silverSky} from './drizzle.js'
import {branches} from './bough.js'
import {limestone,corridor,wall,lastBend,tunnelCoord} from './limestone.js'
import {floorFinish,meadowMap,plantGrass} from './undergrowth.js'
import {foothills,twigs} from './grove.js'
import {candidate,lens,clear as clearPortrait} from './closeup.js'
import {reactions} from './company.js'
import {washHouse,fordSeat,rinse,washBlock,washGesture} from './riverside.js'
import {meeting} from './courtyard.js'
import {branchCountry,course,bearing,shallow} from './confluence.js'
import {followMarks} from './trail.js'
import {levelAt,groundSampler} from './footing.js'
import {crossing,arch} from './bridge.js'
import {stoneMaterial,leaflets,farLight,waymarks} from './rock.js'
import {springBank,fallenFlowers} from './brook.js'
import {fishingBoat,canopy} from './boat.js'
import {bankTrees} from './trees.js'
import {respondToWords} from './utterance.js'
import {annotation,pick,replyGesture} from './encounter.js'
import {fieldsAt,flowersAt,reap} from './harvest.js'
import {banquetRoom,study,groundRoom} from './home.js'
import {dog,rooster} from './farm.js'
import {tailor} from './actor.js'
import {palmSurface} from './skin.js'
import {loadResidents} from './portrait.js'
import {loadCast,decode,maps} from './kit.js'
import {measure,surfaceReady} from './lod.js'
import {villagePath} from './routes.js'
import {movingShade,shadowSampler} from './sunlight.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
;(async()=>{
const $=x=>document.getElementById(x),V=(...a)=>new T.Vector3(...a),C=x=>new T.Color(x),{sin,cos,exp,abs,PI,sqrt,max,min,pow}=Math,cl=x=>min(1,max(0,x)),S=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},sq=x=>x*x
let seed=397,r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),R=(a,b)=>a+(b-a)*r()
const wardrobe=makeWardrobe(window.payload.tailor,window.payload.heads,matchMedia('(pointer:coarse)').matches,!!window.payload.elderRig)
const scripted=performanceTrack(window.payload.dialogue,!!window.capture&&!window.testAudio)
const neighbours=performanceTrack(window.payload.lines,!!window.capture&&!window.testAudio,lines)
delete window.payload.lines
let speakingTo=null,visitMode=null,answeredOutside=-1
delete window.payload.dialogue
delete window.payload.tailor
const gl=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'}),cam=new T.PerspectiveCamera(68,1,.055,900),scene=new T.Scene()
document.body.append(gl.domElement);gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap
const quality=cadence()
function resize(){quality.clear();cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();gl.setPixelRatio(min(devicePixelRatio,1920/innerWidth,1.65,sqrt(2400000/(innerWidth*innerHeight))));gl.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
scene.fog=new T.FogExp2(0x9bacab,.0058)
const fill=new T.DirectionalLight(0xffe4c7,.94);fill.position.set(7,4,4);scene.add(fill)
const sun=new T.DirectionalLight(0xffe4b9,2.35),skyLight=new T.HemisphereLight(0xc5e6ff,0x918063,1.48)
sun.position.set(-39,66,-110);sun.target.position.set(0,0,-37);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-74,right:74,top:74,bottom:-74,near:1,far:240});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.045;sun.shadow.bias=-.00025;scene.add(sun,sun.target,skyLight)
function mesh(g,m,shadow=false){let a=new T.Mesh(g,m);a.receiveShadow=true;a.castShadow=shadow;scene.add(a);return a}
function texture(n,fn,repeat=false){let el=document.createElement('canvas');el.width=el.height=n;let c=el.getContext('2d');fn(c,n);let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
let noise=texture(512,(c,n)=>{c.fillStyle='white';c.fillRect(0,0,n,n);for(let k=4;k<=512;k*=2){let e=document.createElement('canvas');e.width=e.height=k;let a=e.getContext('2d');for(let i=0;i<k*k;i++){let x=R(15,255);a.fillStyle='rgb('+x+','+x+','+x+')';a.fillRect(i%k,i/k|0,1,1)}c.globalAlpha=k===4?1:.31;c.drawImage(e,0,0,n,n)}},true)
noise.colorSpace=T.NoColorSpace
const panorama=new T.TextureLoader().load('data:image/jpeg;base64,'+window.payload.vista);
const creekSky={value:1},firstLight={value:V()}
const sky=mesh(new T.SphereGeometry(610,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{firstLight,isCreek:creekSky,mist:{value:0},pan:{value:panorama},tex:{value:noise}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;uniform sampler2D tex,pan;uniform float mist;
${airLight}
void main(){vec3 p=normalize(v);float h=max(.0,p.y);
vec3 c=scenery(p,pan,tex);
${silverSky}}`}))
sky.renderOrder=77
const dummy=new T.Object3D(),obstacles=[[-12, 56, 0, 0.29], [12, 60, 1, -0.33], [-23, 61, 1, 0.18], [23, 68, 2, -0.52], [-6, 74, 2, 0.14], [7, 82, 0, -0.12], [-20, 79, 0, 0.66], [21, 92, 1, 0.2], [-31, 94, 2, 0.06], [6, 102, 1, 0.36], [24, 32, 0, -0.5], [-22, 29, 0, 0.59]],river=x=>43+5*sin(.096*x),tunnel=y=>2.18*sin(.415*y)*(1-S(-6,0,y))+lastBend(y),path=y=>y<.743?tunnel(tunnelCoord(y)):3.35*sin(y*.151)*S(0,12,y)*(1-S(25,37,y)),cx=z=>path(-z),rad=z=>1.44+.16*sin(-2*z)+2.7*S(-1.3,2,-z)-.33*exp(-sq((2.3-z)/1.24))
function height(x,y){return 13-12.3*S(-2,32,y)+.085*sin(x*.84+y)*cos(.57*y)+S(26,68,abs(x))*(8+4*sin(.22*y+.06*x))+S(4,20,-y)*S(2,13,abs(x))*12-1.86*(1-S(4.7,6.1,abs(y-river(x))))*(1-S(25,39,abs(x)))}
$('loading').textContent='正在载入山林与溪水'
let model=await new GLTFLoader().parseAsync(decode('land').buffer,'')
$('loading').textContent='正在载入村民与衣饰'
const [elderModel]=await Promise.all([
   new GLTFLoader().parseAsync(decode('elderRig').buffer,'').then(g=>g.scene),
   loadCast(),loadResidents()
])
palmSurface();delete window.payload.vista
// Keep browser JPEG decoding and mip generation inside the loading screen.
// The first close-up should not pay for all four skin maps at once.
for(const tex of Object.values(maps))gl.initTexture(tex)
let batches=new Map();model.scene.updateMatrixWorld(true)
model.scene.traverse(m=>{if(!m.isMesh)return;let a=batches.get(m.geometry)||[];a.push(m);batches.set(m.geometry,a)})
function touchWidth(){return innerWidth<710&&innerHeight>innerWidth}
const lists=visibilityList()
const waterEye=new T.Vector3(1e4,0,0),waterLook=new T.Quaternion()
let waterLens=-10
let mirror=new T.PerspectiveCamera(),reflector=new T.WebGLRenderTarget(touchWidth()?432:786,touchWidth()?468:472),cut=new T.Plane(V(0,1,0),-.175),stream,refTime=-1
let lakeMat=new T.ShaderMaterial({uniforms:{firstLight,isCreek:creekSky,rainAmount:{value:0},stern:{value:new T.Vector4()},clock:{value:0},reflection:{value:reflector.texture},ripples:{value:noise},pano:{value:panorama},uvMat:{value:new T.Matrix4()},closeMix:{value:0}},
vertexShader:`varying vec3 world;
void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
fragmentShader:`varying vec3 world;
uniform vec4 stern;uniform sampler2D reflection,ripples,pano;uniform float clock,closeMix;uniform mat4 uvMat;
${airLight}
${rainWave}
void main(){
 vec3 eye=normalize(cameraPosition-world);
 vec2 p=world.xz*vec2(.093,.32);
 float a=texture2D(ripples,p+clock*.021).r-.5;
 float b=texture2D(ripples,p*.57-vec2(clock*.041,.0)).r-.5;
 vec2 wake=vec2(0.);float foam=0.;
 if(stern.w>0.001){
   vec2 rel=world.xz-stern.xy;
   float c=cos(stern.z),s=sin(stern.z);
   vec2 q=vec2(c*rel.x-s*rel.y,s*rel.x+c*rel.y);
   float near=abs(q.x)-(.722+.202*(q.y+1.))-.058*a;
   float band=smoothstep(-3.2,-1.7,q.y)*(1.-smoothstep(2.5,7.1,q.y))*stern.w;
   float wave=sin(near*37.+8.*b-clock*4.1);
   float rim=exp(-8.02*abs(near))*band;
   wake=(vec2(c,-s)*sign(q.x)+vec2(s,c)*.34)*wave*rim*.217;
   foam=rim*smoothstep(-.04,.147,a+b+.067*wave);
 }
 ${streamWeather}
 vec3 n=normalize(vec3(.44*a+wake.x,1.,.47*b+wake.y));
 vec3 ray=reflect(-eye,n);
 float facing=clamp(dot(eye,n),.0,1.);
 float fresnel=.239+.699*pow(1.-facing,3.);
 vec4 proj=uvMat*vec4(world.x,.17,world.z,1.);
 vec2 uv=proj.xy/max(.001,proj.w)*.5+.5+vec2(a,b)*.046+wake*.216;
 vec3 distant=vec3(.179,.236,.222);
 vec2 margin=min(uv,1.-uv);
 float inside=smoothstep(.002,.052,min(margin.x,margin.y))*step(.001,proj.w);
 float blend=closeMix*inside;
 if(blend<.9999){
   vec3 light=scenery(ray,pano,ripples);
   distant=mix(distant,pow(max(vec3(.003),light),vec3(2.2)),.215+.577*smoothstep(-.14,.37,ray.y));
 }
 vec3 refl=mix(distant,texture2D(reflection,clamp(uv,.001,.999)).rgb,blend);
 float glint=pow(max(.0,dot(ray,normalize(vec3(-.38,.51,-1.)))),290.);
 float flash=pow(max(.0,dot(ray,normalize(vec3(-.38,.51,-1.)))),49.)*smoothstep(.113,.238,a+b);
 glint+=flash*1.957;
 
 vec3 col=mix(vec3(.021,.101,.083)*(.878+.814*a),refl,fresnel)+glint*vec3(.78,.61,.36);
 ${dawnWater}
 ${waterWeather}
 gl_FragColor=vec4(col+foam*vec3(.136,.183,.172),1.);
 #include <colorspace_fragment>
}`})
// Make the water plane the reflected view's near plane. All materials,
// including alpha-tested boughs and morphing skin, can now share the
// main view's program. The x/y/w rows used for projection are unchanged.
const waterClip=new T.Plane(),opposite=new T.Vector4()
function clipReflection(){
   waterClip.copy(cut).applyMatrix4(mirror.matrixWorldInverse)
   const {normal:n,constant:h}=waterClip
   opposite.set(Math.sign(n.x)||1,Math.sign(n.y)||1,1,1).applyMatrix4(mirror.projectionMatrixInverse)
   const span=n.x*opposite.x+n.y*opposite.y+n.z*opposite.z+h*opposite.w
   if(span<.00005)return false
   const m=mirror.projectionMatrix.elements,s=2/span
   m[2]=s*n.x;m[6]=s*n.y;m[10]=s*n.z+1;m[14]=s*h
   mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
   return true
}
function reflectLake(){
 leafTime.value=t
 if(afloat||!onOuterBank(idx))peachBranch(cam.position,t,afloat,idx<5?inlet.branch:null)
 updateVisible(scene)
 lakeMat.uniforms.clock.value=t
 let weight=afloat||onOuterBank(idx)?1:1-S(15,27,abs(cam.position.z+43))
 // Facing inland beyond the riverbank, no visible water needs a mirror pass.
 if(!afloat)weight*=1-S(50.47,54.2,d)*S(.581,.87,cos(yaw))
 lakeMat.uniforms.closeMix.value=weight
 // In particular the visit to the house and looking up at the sky
 // should not redraw the village and the full speaking cast twice.
 if(!stream||weight===0||!afloat&&!onOuterBank(idx)&&!riverInView(cam))return
 const shift=waterEye.distanceToSquared(cam.position)>.047||abs(waterLook.dot(cam.quaternion))<.99968||abs(waterLens-cam.fov)>.65||mirror.aspect!==cam.aspect
 if(!shift&&t-refTime<(quality.record.load?.102:.068)&&t>=refTime)return
 waterEye.copy(cam.position);waterLook.copy(cam.quaternion);waterLens=cam.fov;refTime=t
 mirror.copy(cam);mirror.zoom=.812;mirror.updateProjectionMatrix();mirror.position.y=.34-cam.position.y
 let dir=cam.getWorldDirection(V());dir.y*=-1;mirror.up.set(0,-1,0);mirror.lookAt(mirror.position.clone().add(dir));mirror.updateMatrixWorld()
 if(!clipReflection()){refTime=-1;return}
 lakeMat.uniforms.uvMat.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 stream.visible=false;flare.visible=false
 sky.position.copy(mirror.position);sky.updateMatrixWorld()
 if(afloat||!onOuterBank(idx))lists.draw(mirror,afloat,gl.shadowMap.needsUpdate,afloat&&idx===18)
 gl.setRenderTarget(reflector);gl.render(scene,mirror);gl.setRenderTarget(null)
 sky.position.copy(cam.position);sky.updateMatrixWorld();stream.visible=true;flare.visible=true
}

const leafTime={value:0}
const trunks=[];const groups=[],tmp=V(),cloudTex=texture(64,c=>{for(let j=0;j<14;j++){let a=j*2.4,d=5*sqrt(j);c.fillStyle='white';c.beginPath();c.arc(32+d*sin(a),32+d*cos(a),R(6,13),0,PI*2);c.fill()}})
const earthTone=n=>Array.from(batches.values()).flat().find(o=>o.material.name===n).material
const patches=meadowMap()
const walkingSurface=groundSampler(batches,height)
byways(scene,obstacles,height,noise,earthTone('Timber').map,earthTone('Karst limestone').map)
const cavern=limestone(scene,earthTone('Karst limestone'),earthTone('Wet moss'),noise)
for(let [geo,items] of batches){
let m=items[0].material;m.side=T.DoubleSide
if(replacesHouse(m,geo,items))continue
if(m.name==='Earth'||m.name==='Meadow')m=floorFinish(m,m.name,noise,patches)
if(m.name==='Karst limestone'&&geo.index.count===18240)continue
if(m.name==='Timber'&&geo.index?.count===13680){crossing(scene,m);continue}
if(m.name==='Cedar'&&geo.index?.count===1500&&items.length===1)continue
if(items.length===1&&[30450,1998,2136,2244,2322].includes(geo.index.count))continue
if(items.length===1&&m.name.startsWith('Petal')&&[2058,2070,2076,2184,2112].includes(geo.index.count)){leaflets(geo,m,scene,false);continue}
if([193440,27648,51840].includes(geo.index?.count)&&items.length===1)continue
if(m.name==='Hay'&&geo.index?.count===9540)continue
if(items[0].parent?.name.includes('春草黄花')||[5616,5796,5832].includes(geo.index?.count)&&['Ripened grain','Petal4','Lime plaster'].includes(m.name)){
 flowersAt(scene,geo,{'Ripened grain':0xe3ab32,'Petal4':0xe99f96,'Lime plaster':0xf9efd8}[m.name],height)
 continue
}
if(m.name==='Wet moss'&&geo.index.count===86184){
 const pts=geo.attributes.position
 for(let k=0;k<pts.count;k++)if(abs(pts.getX(k)+17)<1.179&&-pts.getZ(k)<37.89)pts.setY(k,min(.478,pts.getY(k)))
 geo.computeVertexNormals()
}
if(items[0].parent?.name.includes('田畴')||geo.name?.includes('田畴')||m.name==='Ripened grain'&&geo.index?.count===111720||m.name.startsWith('Leaf')&&[31554,31938,32268].includes(geo.index?.count))continue
if(m.name==='Lime plaster'||m.name==='Cedar'||m.name==='Fired tile'){
 m.onBeforeCompile=sh=>{sh.uniforms.grit={value:noise};sh.vertexShader='varying vec3 stone;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstone=position;')
 sh.fragmentShader='varying vec3 stone; uniform sampler2D grit;\n'+sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec2 q=vec2(stone.x+stone.y,stone.z);
 float grain=texture2D(grit,q*.54).x-.5;
 float detail=texture2D(grit,q*1.63).x-.5;
 diffuseColor.rgb*=clamp(.86+grain*1.43+detail*.76,.24,1.35)*(.42+.58*smoothstep(.34,1.65,stone.z));`)}
}
m=bankTrees(geo,items,m,noise,height)
let petal=m.name.startsWith('Petal'),leaf=m.name.startsWith('Leaf')
if(m.name.includes('Jade'))m=lakeMat
if(m.name.startsWith('Blossom')){
 m=peachSurface(geo,m,noise,leafTime)
 m.transparent=false;m.alphaToCoverage=true;m.alphaTest=.411;m.depthWrite=true
 m.emissiveMap=m.map;m.emissive.setRGB(.277,.208,.204);m.map.anisotropy=4
 // The stream uses the same Blender mesh and wind phase as the grove.
 for(const item of items)item.material=m
}
if(leaf){m.color.multiplyScalar(.71);m.emissive=m.color.clone().multiplyScalar(.28)}if(petal)m.emissive=m.color.clone().multiplyScalar(.26)
let a=items.map(o=>({mat:o.matrixWorld,pos:V().setFromMatrixPosition(o.matrixWorld)}))
if(geo.index?.count===2016)a=a.filter(q=>q.pos.y<3.37)
if(items.length>180&&m.name.startsWith('Leaf')&&geo.index.count<=175)continue
let inst=new T.InstancedMesh(geo,m,a.length)
if(m===lakeMat){stream=inst;stream.castShadow=false}else inst.castShadow=inst.receiveShadow=true;
if((leaf||petal)&&geo.boundingBox&&geo.boundingBox.max.y>1.5){for(let {pos} of a)if(pos.length()>1&&!trunks.some(o=>o.distanceTo(pos)<.1))trunks.push(pos)}
inst.frustumCulled=false;scene.add(inst)
const title=items[0].material.name
if(m===lakeMat)inst.userData.read='pond'
else if(petal||title.startsWith('Blossom')||title==='Cedar'&&(geo.userData.trunk||geo.index.count===30852)&&items.length!==65)inst.userData.read='peach'
else if(title==='Fired tile'||title==='Ridge')inst.userData.read='roof'
else if(title==='Earth')inst.userData.read='path'
let distant=null
if((leaf||petal)&&items.length>=8&&items.length<200){
 let points=[],attr=geo.attributes.position,idx=geo.index
 for(let i=0;i<idx.count;i+=(petal?36:18)){tmp.fromBufferAttribute(attr,idx.getX(i));points.push(tmp.x,tmp.y,tmp.z)}
 let pg=new T.InstancedBufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(points,3))
 let mat=new T.PointsMaterial({size:petal?.40:.571,color:m.color.clone().multiplyScalar(petal?.837:.554),map:cloudTex,alphaTest:.39})
 mat.onBeforeCompile=shader=>{shader.vertexShader='attribute mat4 treeMatrix; '+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed = (treeMatrix*vec4(position,1.)).xyz;')}
 pg.setAttribute('treeMatrix',new T.InstancedBufferAttribute(new Float32Array(a.length*16),16))
 distant=new T.Points(pg,mat);distant.frustumCulled=false;scene.add(distant)
}
if(m!==lakeMat&&a.length*(geo.index?.count||geo.attributes.position.count)>624)lists.track(inst,'town')
groups.push({a,inst,distant})
}
const distanceSet=foothills(scene,height,noise)
const strawPiles=reap(scene,obstacles,height)
lists.track(scene.children.at(-1),'slope')
let lastLOD=V(999,0,0),lastTile=V(999,0,0)
function lod(){
 if(lastLOD.distanceTo(cam.position)<.85)return
 if(!afloat&&cam.position.distanceTo(lastTile)>12){gl.shadowMap.needsUpdate=true;lastTile.copy(cam.position)}
 lastLOD.copy(cam.position)
 for(let {a,inst,distant} of groups){
 let count=0,far=0
 for(let {mat,pos} of a){
 if(a.length>6&&a.length<200&&((Math.abs(pos.x-17)<6&&Math.abs(-pos.z-78)<6)||(Math.abs(pos.x+13)<6&&Math.abs(-pos.z-91)<6)||(Math.abs(pos.x)<5&&Math.abs(-pos.z-65)<5)))continue
 let dist=pos.distanceTo(cam.position)
 if(distant&&dist>39){mat.toArray(distant.geometry.attributes.treeMatrix.array,16*far++);continue}
 if(a.length>500&&dist>32||a.length>100&&dist>52||a.length>=8&&a.length<=90&&dist>48)continue
 inst.setMatrixAt(count++,mat)}
 inst.count=count;inst.visible=count>0;inst.instanceMatrix.needsUpdate=true;lists.cache(inst)
 if(distant){distant.geometry.instanceCount=far;distant.visible=far>0;distant.geometry.attributes.treeMatrix.needsUpdate=true}
 }
}
const bend=channel
const driftFlowers=fallenFlowers(scene,bend,height)
let flare=new T.Sprite(new T.SpriteMaterial({map:texture(512,c=>{let g=c.createRadialGradient(256,256,0,256,256,256);for(let [p,k] of [[0,'#fffef8'],[.044,'#fff4dc'],[.083,'#ffcc7b97'],[.22,'#ffa75e4e'],[.53,'#ffb85920'],[1,'#ffbd7200']])g.addColorStop(p,k);c.fillStyle=g;c.fillRect(0,0,512,512)}),transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,fog:false}))
flare.scale.setScalar(93);flare.renderOrder=9;scene.add(flare)
let lamp=new T.PointLight(0xffdaa7,3.5,7);scene.add(lamp)
let x,d,yaw,pitch,auto,keys={},joyX=0,joyY=0,t=0,walk=0,drag=null,old='',revealed=0
const el=gl.domElement,stick=$('stick'),grip=$('grip'),touchUI=matchMedia('(pointer:coarse)').matches
let nearSeat=0,freeLook=false,zoom=1,zoomGoal=1,quiet=false,replyTime=-23,targetId=null
let following=null,restoreAngle=null,lensMove=null
let closeView=null,nearFace=null,recheck=-1
const gazeControl=$('portrait')
function updateGazeButton(a){
 const visit=visitMode?.a===a
 const active=!!closeView&&!(visit&&visitMode?.wide)
 const label=active?(visit?'看动作':'还原视野'):'近看神情'
 if(nearFace===a&&gazeControl.getAttribute('aria-pressed')===String(active)&&gazeControl.querySelector('span').textContent===label)return
 nearFace=a
 gazeControl.classList.toggle('near',!!a)
 gazeControl.setAttribute('aria-pressed',String(active))
 gazeControl.querySelector('span').textContent=label
 gazeControl.title=active?label+'  C':a?'近看'+a.avatar.spec.name+'  C':'近看神情  C'
 gazeControl.setAttribute('aria-label',active?label:a?'近看神情，'+a.avatar.spec.name:'近看神情')
}
function examine(a){
 if(closeView&&visitMode&&closeView.a===visitMode.a){
   visitMode.wide=!visitMode.wide
   visitMode.watched=false
   visitMode.resumed=null
   updateGazeButton(visitMode.a)
   return
 }
 if(closeView){turnZoom(1);return}
 if(!a||afloat||moving)return
 restoreAngle??={x:yaw,y:pitch}
 following=a
 const prior=zoom
 turnZoom(1.57)
 lensMove=null
 closeView=lens(cam,actors,rooms,a,yaw,pitch,prior)
 a.focusStart=t
 updateGazeButton(a)
 if(a.role==='bridge'&&t<stopAtBridge)stopAtBridge=max(stopAtBridge,t+5.19)
}
function faceCamera(dt){
 if(closeView){
  const base=cam.fov*zoom
  const q=closeView.follow(dt,base,!!visitMode?.wide,!!visitMode)
  if(q){
    ;[yaw,pitch,zoom]=q
    zoomGoal=max(zoom,1.57)
    cam.rotation.set(pitch,yaw,0,'YXZ')
    cam.fov=base/zoom;cam.updateProjectionMatrix()
  }else{
    if(visitMode)visitMode.retry=t+.823
    turnZoom(1)
  }
 }
 if(!closeView&&t>=recheck){
   cam.updateMatrixWorld(true)
   updateGazeButton(moving?null:candidate(cam,actors,rooms,targetId))
   recheck=t+.157
 }
}
gazeControl.onclick=()=>{examine(nearFace);gazeControl.blur()}
function faceNearby(){
 let best=.76,result=null
 for(let a of actors){
  if(!a.root.visible||!a.avatar?.rig.visible)continue
  const p=a.root.position.clone();p.y+=a.size*(a.avatar.hip.y+.311)
  if(cam.position.distanceTo(p)>6.1)continue
  p.project(cam)
  let off=Math.hypot(p.x,p.y*.67)
  if(p.z<-1||p.z>1)continue
  if(a.id===targetId&&off<1.17)return a
  if(off<best){best=off;result=a}
 }
 return result
}
function tracking(dt,walking){
 if(walking||moving||afloat){
  if(closeView)turnZoom(1)
  following=restoreAngle=null;return
 }
 if(closeView)return
 if(following&&!following.root.visible)following=null
 let aim=restoreAngle
 if(following&&zoomGoal>1.035){
  const {root,size,avatar}=following,P=root.position
  const length=Math.hypot(x-P.x,d+P.z)
  if(length>6.42){following=null;return}
  let y=P.y+(avatar.hip.y+.311+.152*(1-S(.5,1.67,length/size)))*size
  aim={x:Math.atan2(x-P.x,-P.z-d),y:Math.atan2(y-cam.position.y,length)}
 }else if(!following)return
 if(!aim)return
 // A return from a face opens the field of view first. Recentring
 // immediately would swing a narrow lens across the entire face.
 if(lensMove?.restore&&zoomGoal<=1.035){
    const m=lensMove
    const q=S(m.wait,m.duration,m.age)
    yaw=m.x+q*diffAngle(aim.x,m.x)
    pitch=m.y+q*(aim.y-m.y)
    if(q>=1)following=restoreAngle=null
    return
 }
 const ease=lensMove?S(.0,.231,lensMove.age):1
 const weight=1-exp(-7.48*dt*ease)
 let w=diffAngle(aim.x,yaw),h=aim.y-pitch
 yaw+=w*weight;pitch+=h*weight
 if(zoomGoal<=1.035&&abs(w)+abs(h)<.001)following=restoreAngle=null
}
const turnZoom=(amount,assist=false)=>{
 const wasClose=!!closeView
 if(closeView){closeView=null;recheck=-1;updateGazeButton(following)}

 if(assist&&amount>1.04&&!afloat&&!moving){
   following=faceNearby()
   if(following)restoreAngle={x:yaw,y:pitch}
 }

 zoomGoal=min(1.89,max(1,amount))
 lensMove=wasClose||assist?{restore:zoomGoal<=1.035,x:yaw,y:pitch,age:0,wait:wasClose?.195:.052,
   initial:Math.log(zoom),duration:wasClose?.843:.529}:null
 $('focus').classList.toggle('engaged',zoomGoal>1.04)
 $('focus').setAttribute('aria-pressed',String(zoomGoal>1.04))
 $('focus').title=zoomGoal>1.04?'还原视野  Z':'看近一点  Z'
}
function visibility(hide){
 if(panel.open)return
 quiet=hide
 document.body.classList.toggle('clean',hide)
 $('hud').inert=hide
 $('unhide').tabIndex=hide?0:-1
 if(hide)document.activeElement?.blur()
}
function resetPad(){
 joyX=joyY=0
 grip.style.transform='translate(0,0)'
}
function clearInput(){
 keys={};drag=null;resetPad()
}
new ResizeObserver(()=>{
 const h=$('readout').getBoundingClientRect().height
 $('hud').style.setProperty('--copy',h+'px')
}).observe($('readout'))
function clearReply(){
 if(!visitMode)endGreeting()
 replyTime=-20;targetId=null
 $('reply').classList.remove('shown')
}
const readPlace=makeReader(gl,scene,cam,()=>trail.lost)
let replyLine=0
function hail(X,Y,coarse=false){
 if(panel.open)return
 if(!moving&&afloat&&!quiet){
   const hit=trail.select(cam,X,Y,coarse)
   if(hit){trailAct('shore',hit.side);return}
 }
 const a=afloat?null:pick(cam,actors,animals,rooms,X,Y,coarse)
 recheck=-1
 if(closeView&&a&&a!==closeView.a)turnZoom(1)
 if(visitMode&&(!a||a!==visitMode.a))leaveFaces()
 if(!a){
   const note=quiet||closeView?null:readPlace.at(X,Y,coarse,idx,!afloat&&onOuterBank(idx)?crossingLost.root:null)
   if(note)showReply('scene',...note)
   else clearReply()
   return
 }
 if(moving)stop()
 if(a.role&&zoomGoal>1.04){following=a;restoreAngle??={x:yaw,y:pitch}}
 let dog=a.role?null:!!a.tail
 // Keep the interaction independent of the body animation's cooldown.
 // While he is speaking, tapping reads the original phrase without cutting audio.
 if(a===visitMode?.a){speakHere(true);return}
 if(a.id===0&&idx>=10&&idx<=15&&!scripted.playing){
    if(idx===10&&scripted.last==='ask')giveAnswer()
    else hearHost()
    return
 }
 // A second tap during the same greeting refreshes the reading card
 // without restarting a raised hand from the resting pose.
 if(t>=(a.talkUntil??-1)){
   a.calledAt=t
   a.talkUntil=t+(a.role==='walk'?3.16:a.role?2.96:a.tail?2.786:2.394)
   a.sourceAngle=a.turn
   a.callSide=Math.sign(diffAngle(Math.atan2(x-a.root.position.x,-a.root.position.z-d),a.turn))||1
   if(a.role==='bridge'){
      if(t>stopAtBridge){spokenAt=t;passedAt=-99}
      stopAtBridge=max(stopAtBridge,t+2.835)
   }
   if(!a.role){
      // The paws finish the current stride before the animal faces the
      // visitor. Stop the orbit here even if steering had displaced it.
      let vx=a.momentum?.[0]||0,vy=a.momentum?.[1]||0
      const run=Math.min(.137,Math.hypot(vx,vy)/(a.tail?10.08:8.917))
      a.greeting=[a.root.position.x+vx*run,-a.root.position.z+vy*run]
      animalSound(a)
   }
 }
 if(a.role&&a.id>0){
    if(visitMode)leaveFaces()
    greet(a,!scripted.muted)
 }
 if(a.id===3&&idx<=10){showReply(3,'溪边浣衣人',9,'其中往来种作','“种作”指耕种劳作。溪畔浣衣是依据村居生活补写的场景。');return}
 showReply(a.id??(dog?'dog':'hen'),dog==null?a.avatar.spec.name:dog?'黄犬':'村鸡',...annotation(a.id,idx,dog))
}
function showReply(target,who,line,quote,comment){
 targetId=target;replyTime=t;replyLine=line
 $('who').textContent=who
 $('phrase').textContent=quote
 $('meaning').textContent=comment
 const text=typeof target==='number'&&target>0&&target<19&&speakingTo?.id===target?lines[voiceKey(target)]?.text:''
 $('streetLine').hidden=!text
 $('streetLine').textContent=text?'「'+text+'」':''
 $('streetVoice').hidden=!text
 $('streetVoice').textContent=scripted.muted?'听对白':'再听一次'
 if(notes&&innerWidth<601){notes=false;show()}
 $('reply').classList.add('shown')
}
onkeyup=e=>keys[e.code]=false
onblur=clearInput
el.onpointerdown=e=>{
 if(drag||panel.open||e.button!==0)return
 document.activeElement?.blur()
 drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,path:0,etch:trail.trace(cam,e.clientX,e.clientY)}
 el.setPointerCapture(e.pointerId)
}
el.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.pointer)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 drag.x=e.clientX;drag.y=e.clientY;drag.path+=Math.hypot(dx,dy)
 if(drag.etch){trail.draw(cam,drag.etch,e.clientX,e.clientY);return}
 if(trail.editing||drag.path<4)return
 leaveFaces();stop();faceStream=false;if(closeView)turnZoom(1);following=restoreAngle=null;freeLook=true
 const k=(e.pointerType==='touch'?.0051:.0042)/zoom
 yaw-=dx*k;pitch=min(1.23,max(-1.25,pitch-dy*k))
}
el.onpointerup=e=>{
 if(e.pointerId!==drag?.pointer)return
 if(!trail.editing&&!drag.etch&&drag.path<7)hail(e.clientX,e.clientY,e.pointerType==='touch')
 drag=null
}
el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===drag?.pointer)drag=null}
el.onwheel=e=>{if(!e.ctrlKey&&!panel.open){e.preventDefault();turnZoom(closeView?1:zoomGoal*Math.exp(-.00179*e.deltaY))}}
stick.onpointerdown=e=>{leaveFaces();stop();stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 const b=stick.getBoundingClientRect(),rx=e.clientX-b.x-b.width*.5,ry=b.y+b.height*.5-e.clientY
 const mag=max(b.width*.353,Math.hypot(rx,ry))
 joyX=rx/mag;joyY=ry/mag
 grip.style.transform='translate('+joyX*b.width*.26+'px,'+(-joyY*b.height*.26)+'px)'
}
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=resetPad
$('focus').onclick=()=>turnZoom(zoomGoal>1.08?1:1.57,true)
$('hide').onclick=()=>visibility(true)
$('unhide').onclick=()=>visibility(false)
$('dismiss').onclick=clearReply
$('sourceLine').onclick=()=>{clearReply();openPanel(2,replyLine)}
function soundLabel(on){
 const b=$('sound')
 b.classList.toggle('off',!on)
 b.classList.toggle('engaged',on)
 b.setAttribute('aria-pressed',String(on))
 b.title=on?'关闭声音和对白':'开启声音和对白'
}
let ac,soundBed=null
function petState(a){return {x:a.root.position.x,z:a.root.position.z,dog:!!a.tail,bird:a.n}}
function earshot(){
 const {x:X,z:Z}=cam.position,D=-Z
 let hen=null,dog=null,hd=21,dd=19
 if(!afloat&&!onOuterBank(idx))for(let a of animals){
   if(!a.root.visible)continue
   const dist=Math.hypot(X-a.root.position.x,Z-a.root.position.z)
   if(a.tail&&dist<dd){dog=petState(a);dd=dist}
   else if(!a.tail&&dist<hd&&(a.n===0||a.n===3)){hen=petState(a);hd=dist}
 }
 return {idx,x:X,d:D,yaw:cam.rotation.y,afloat:!!afloat,glide:afloat?glide:0,
  inner:afloat?0:fx.uniforms.inside.value,
  over:!afloat&&!onOuterBank(idx)&&abs(X)<2.21&&D>34.66&&D<51.69,
  shore:idx===20&&abs(X+17)<.89&&D>31.026,
  hen,dog,elderStep:idx>=10&&idx<=11&&host.root.visible&&host.avatar?.footfall&&t-host.avatar.footfall.t<.13?host.avatar.footfall:null}
}
function signal(sound){
 if(!sound)return
 const a=animals.find(o=>o.n===sound.n)
 if(a){a.noise=t+.117;a.singing=sound}
}
function animalSound(a){
 signal(soundBed?.call(earshot(),petState(a))||(!soundBed&&{key:a.tail?'bark':a.n===0||a.n===3?'crow':'hen',n:a.n,tune:1}))
}
function walkSound(){
 if(soundBed)signal(soundBed.update(earshot()))
}
function shut(){
 const ctx=ac;ac=null;soundLabel(false)
 scripted.detach();neighbours.detach();speakingTo=null
 const loaded=!!soundBed
 soundBed?.close();soundBed=null
 if(ctx)setTimeout(()=>{if(ctx.state!=='closed')ctx.close().catch(()=>{})},loaded?196:0)
}
$('sound').onclick=()=>ac?shut():wakeSound()
async function wakeSound(){
 if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
 let ctx
 try{
   ctx=ac=new AudioContext()
   soundLabel(true)
   const waking=ctx.resume()
   scripted.attach(ctx);neighbours.attach(ctx)
   const mix=await ambient(ctx)
   await waking
   if(ctx===ac&&mix){soundBed=mix;walkSound()}
 }catch(err){
   if(ctx===ac){shut();$('sound').title='暂时无法播放环境声'}
 }
}
document.addEventListener('visibilitychange',()=>{
 if(!ac||ac.state==='closed')return
 const op=document.hidden||panel.open?ac.suspend():ac.resume()
 op?.catch(()=>{})
})
const rt=new T.WebGLRenderTarget(2,2,{depthTexture:new T.DepthTexture(2,2),samples:0,type:gl.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType}),post=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
const fx=new T.ShaderMaterial({uniforms:{firstLight,speed:{value:1},streamView:creekSky,tide:{value:noise},flowClock:leafTime,optic:{value:0},arrival:{value:0},cave:{value:0},roomCenter:{value:V()},pinhole:{value:V()},inside:{value:0},toWorld:{value:new T.Matrix4()},colorT:{value:rt.texture},depthT:{value:rt.depthTexture},source:{value:new T.Vector2()},day:{value:1},ratio:{value:1},shine:{value:0},pixel:{value:new T.Vector2()}},
vertexShader:'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`varying vec2 u;uniform float speed,streamView,flowClock;uniform vec3 firstLight;uniform sampler2D colorT,depthT,tide;uniform vec2 source,pixel;uniform float day,shine,ratio,inside,cave,optic,arrival;uniform vec3 roomCenter,pinhole;
${latticeLight}uniform mat4 toWorld;
${shadowSampler}
float depth(vec2 uv){return .055/(1.-.999938889*texture2D(depthT,uv).x);}
float hash(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711,.00584))));}
void main(){
 float z=depth(u);float f=hash(gl_FragCoord.xy);vec2 delta=source-u;vec2 dir=delta*vec2(ratio,1.);
 float dist=length(dir);vec3 col=texture2D(colorT,u).rgb;
 vec3 top=texture2D(colorT,u+vec2(0.,pixel.y)).rgb,bot=texture2D(colorT,u-vec2(0.,pixel.y)).rgb,l=texture2D(colorT,u-vec2(pixel.x,0.)).rgb,r=texture2D(colorT,u+vec2(pixel.x,0.)).rgb;
 float tag=texture2D(colorT,u).a;
 bool saving=speed>1.5;
 bool lean=speed>.5;
 bool tight=speed>2.5;
 float cornea=1.-smoothstep(.264,.371,tag);
 float skinPass=1.-smoothstep(.381,.505,tag);
 // Apply a small antialias filter in the original render pass. Contrast
 // along the line is cheap to sample and leaves iris and textile detail intact.
 float ex=length(l-r),ey=length(top-bot);
 vec3 balanced=(l+r+top+bot)*.25;
 float vecLen=ex+ey;
 float edge=smoothstep(.116,.53,vecLen);
 if(lean&&edge>.01&&cornea<.5){
   vec2 dir=vec2(dot(top-bot,vec3(.299,.587,.114)),dot(r-l,vec3(.299,.587,.114)));
   dir*=pixel*.81/max(.035,max(abs(dir.x),abs(dir.y)));
   vec3 along=.5*(texture2D(colorT,u+dir).rgb+texture2D(colorT,u-dir).rgb);
   balanced=mix(balanced,along,.51);
 }
 col=mix(col,balanced,edge*(lean?.63:.41)*(1.-.437*skinPass-.494*cornea));
 float human=1.-smoothstep(.61,.896,texture2D(colorT,u).a);
 // Antialias only the fibre coverage encoded by the fitted elder.
 float fibre=1.-smoothstep(.006,.019,abs(tag-.505));
 col=mix(col,(l+r+top+bot)*.25,fibre*.52);
 // Limit one-pixel hot spots where folded cloth turns back onto itself.
 col=mix(col,min(col,.013+1.31*max(max(l,r),max(top,bot))),human*(.82-.801*cornea));
 col*=1.-nearShade(u,z,f)*vec3(1.,.949,.834)*(1.-.849*human);
 col*=1.+human*max(0.,1.-col.g*3.)*.128;
 float central=depth(vec2(.5,.5));
 float subject=1.-smoothstep(.61,.91,texture2D(colorT,vec2(.5)).a);
 float focus=portrait>0.?mix(portrait,central,(1.-optic)*subject*(1.-smoothstep(.59,1.09,abs(central-portrait)))):max(.734,central);
 float wide=mix(.00202+.00998*subjectWeight,clamp(focus*.025,.022,.166),optic);
 float coc=clamp((1./max(.65,focus)-1./max(.15,z))*wide,0.,.012+.0119*optic);
 coc*=1.-.971*human*(1.-smoothstep(.52,1.61,z-focus));
 if(coc>.0008){
   float seedWeight=1.-.963*optic;vec3 sum=col*seedWeight;float total=seedWeight;
   int taps=coc>.008&&optic>.031?(saving?28:44):optic>.031?20:tight?8:lean?12:20;
   for(int k=0;k<44;k++){
    if(k>=taps)break;
    float a=float(k)*2.39996+f;
    vec2 q=u+vec2(cos(a)/ratio,sin(a))*sqrt((float(k)+.5)/float(taps))*coc;
    float tz=depth(q);float weight=smoothstep(focus+.19,focus+.51,tz);
    vec3 tap=texture2D(colorT,q).rgb;
    
    sum+=tap*weight;total+=weight;
   }
   col=mix(col,sum/total,smoothstep(.0008,.002,coc));
 }
 float oc=0.;
 int countAO=optic>.14||!lean?12:tight?4:saving?5:7;
 if(coc<.00491&&z<86.)for(int i=0;i<12;i++){
 if(i>=countAO)break;
 float x=float(i),a=x*2.4+f;
 float k=x*12./float(countAO);
 float radius=mix(.05+.072*k,.007+.0091*k+.0026*k*k,human);
 vec2 d=vec2(cos(a)/ratio,sin(a))*radius/max(.768,z);
 float da=z-depth(u+d);float db=z-depth(u-d);
 float sense=mix(.22,.012+radius*.41,human);
 oc+=smoothstep(.0024,sense,da+db)*exp(-mix(.47,1./(.041+radius*2.7),human)*(abs(da)+abs(db)));
 }
 // Contact shadows soften in the same focal plane as the objects
 // casting them. Otherwise the roof and tree edges show through bokeh.
 col*=1.-(.51-.219*skinPass-.228*cornea)*oc/float(countAO)*(1.-smoothstep(.0006,.0049,coc));
 float outOfFocus=optic*smoothstep(.00093,.006,coc);
 col*=mix(vec3(1.),vec3(.847,.863,.908),outOfFocus);
 if(inside>.01){
   vec4 point=toWorld*vec4(u*2.-1.,texture2D(depthT,u).x*2.-1.,1.);
   vec3 room=point.xyz/point.w-roomCenter;
   col=mix(col,chamber(col,room,pinhole,human,outOfFocus,z,f),inside);
 }
 if(firstLight.z<.5){${creekMist}}
 ${dawnAir}
 if(cave>.002){
   // Steam and fine moisture refract the leak of daylight at the bend.
   float space=smoothstep(1.4,10.,z);
   col*=mix(vec3(1.),vec3(.576,.647,.717),cave*(1.-smoothstep(3.,12.,z)));
   col+=vec3(.006,.01,.015)*space*cave;
   col+=vec3(.031,.023,.012)*cave*space*exp(-4.3*length((u-vec2(.545,.528))*vec2(ratio,1.)));
 }
 float haze=smoothstep(22.,147.,z)*(1.-smoothstep(260.,370.,z))*(1.-outOfFocus);
 col=mix(col,vec3(.611,.599,.473),.091*haze*day);
 float fade=smoothstep(11.,73.,z)*(1.-smoothstep(160.,350.,z))*(1.-outOfFocus);
 col=mix(col,vec3(.69,.64,.51),.031*fade*day);
 float rays=0.;
 int shaftN=lean?(saving?11:17):31;
 if(shine>.00004)for(int j=0;j<31;j++){if(j>=shaftN)break;float t=(float(j)+f)*.806/float(shaftN);
 vec2 q=u+delta*t; float vd=depth(clamp(q,.002,.998));
 rays+=smoothstep(14.,105.,vd)*(1.-t)*(1.054/float(shaftN));}
 float energy=shine*(.13+.87*day);
 col+=vec3(1.,.68,.31)*energy*(.121*rays*exp(-dist*1.813)+.122*exp(-dist*6.1));
 // Bright exterior retained through the aperture, with a fast
 // pupillary response when the sky clears the rock edge.
 float outside=smoothstep(4.1,17.6,z);
 // A little defocus in the far valley and veiling light along the
 // sunlit rim. All radiance is in the same linear space as the sky.
 float farLens=(1.-outOfFocus)*smoothstep(31.,103.,z)*(1.-smoothstep(210.,350.,z));
 float cliff=(1.-outside)*cave;
 if(farLens>.01||cliff>.01){
    float total=0.;
    vec3 sum=vec3(0.);
    float spread=cliff*(.047+.014*arrival)+farLens*pixel.y*1.81;
    float v=0.;
    int farN=cliff>.01||!lean?13:saving?5:7;
    for(int i=0;i<13;i++){
       if(i>=farN)break;
       float di=(float(i)+.5)/float(farN);
       float theta=float(i)*2.39996+f;
       vec2 s=clamp(u+vec2(sin(theta)/ratio,cos(theta))*spread*sqrt(di),.002,.998);
       float q=depth(s);
       vec3 sampleL=texture2D(colorT,s).rgb;
       float w=smoothstep(24.,45.,q);
       sum+=w*sampleL;total+=w;
       v+=w*(1.-di*.56)*max(.03,dot(sampleL,vec3(.321,.55,.131)));
    }
    if(total>.05&&farLens>.01)col=mix(col,sum/total,.748*farLens);
    col+=vec3(1.,.747,.392)*(v/float(farN))*cliff*(.456+arrival*.735);
 }

 // Meter exposure for the shadowed rock. Only surfaces past the
 // actual mouth and viewed through the aperture pick up the daylight.
 if(arrival>.001){
    vec4 mouth=toWorld*vec4(u*2.-1.,texture2D(depthT,u).x*2.-1.,1.);
    float into=-mouth.z/mouth.w;
    float beam=smoothstep(.743,11.2,into)*smoothstep(1.3,5.9,z);
    float rim=arrival*beam;
    float wash=rim*(.65+.35*smoothstep(-.56,.68,u.y));
    vec3 warm=vec3(1.,.786,.467);
    float metered=dot(col,vec3(.29,.61,.1));
    col*=1.+rim*1.249;
    col+=warm*(.016*arrival*exp(-dist*2.86)+wash*(.579+.471*metered));
    col=mix(col,warm*(1.59+min(metered,1.)),rim*rim*.306);
 }
 col=max(col,vec3(.00001));
 float lum=dot(col,vec3(.2126,.7152,.0722));
 col=mix(vec3(lum),col,.948);
 col*=1.143;
 vec3 reflected=mix(vec3(.81,1.019,1.134),vec3(1.033,1.002,.957),cornea);
 col*=mix(reflected,vec3(1.027,1.014,.994),smoothstep(.021,.368,lum)*(1.-.45*inside));
 col=mix(col,col*vec3(1.065,.993,.962),.72*skinPass);
 
 col=col*(2.03*col+.13)/(col*(1.98*col+.75)+.19);
 col+=mix(vec3(.005,.012,.016),vec3(.0024,.002,.0016),cornea)*(1.-smoothstep(.0,.22,lum));
 col=pow(col,vec3(1.061));
 col=mix(col,col*vec3(.75,.93,1.085),(1.-.552*skinPass)*(1.-smoothstep(.0,.29,col.g)));
 col=pow(col,vec3(.97,.99,1.01));
 col*=1.03-.68*dot(u-.5,u-.5);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(f-.5)*.009;
}`})
post.add(new T.Mesh(new T.PlaneGeometry(2,2),fx))
const movingShadow=movingShade(gl,cam,fx)
let drawn=-1
function finish(){
 fx.uniforms.optic.value=S(1.89,4.239,zoom)
 fx.uniforms.speed.value=quality.record.choice==='高清'?0:1+quality.record.load
 fx.uniforms.arrival.value=afloat?0:S(-9.16,-6.46,d)*(1-S(-1.56,1.258,d))*(reduceMotion.matches?.53:1.)
 const hp=(afloat||onOuterBank(idx))?null:rooms.find(q=>q.base.visible&&abs(x-q.X)<5.52&&abs(d-q.D)<6.42)
 const inside=hp&&(abs(x-hp.X)<4.4&&abs(d-hp.D)<3.81)
 fx.uniforms.inside.value=hp?(1-S(3.21,6.4,abs(d-hp.D)))*(1-S(3.9,5.51,abs(x-hp.X))):0
 if(hp||afloat||fx.uniforms.arrival.value>.001){
  cam.updateMatrixWorld(true)
  fx.uniforms.toWorld.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
  fx.uniforms.pinhole.value.copy(cam.position)
  if(hp){
     fx.uniforms.roomCenter.value.copy(hp.base.position)
     fx.uniforms.pinhole.value.sub(hp.base.position)
  }
 }
 let portraitRange=0
 if(closeView&&zoom>1.57){
   const {eyes}=closeView.a.avatar.head
   portraitRange=eyes[0].pivot.getWorldPosition(V()).lerp(eyes[1].pivot.getWorldPosition(V()),.5).distanceTo(cam.position)
 }
 movingShadow(actors,animals,inside,idx===20||idx===18,t-drawn,!afloat,portraitRange)
 drawn=t
 let w=gl.domElement.width,h=gl.domElement.height
 quality.size(w,h,rt)
 w=rt.width;h=rt.height
 if(afloat||!onOuterBank(idx))lists.draw(cam,afloat,gl.shadowMap.needsUpdate,afloat&&idx===18)
 flare.visible=false;gl.setRenderTarget(rt);gl.render(scene,cam);gl.setRenderTarget(null)
 let su=V(-.373+.846*firstLight.value.x,.509-.181*firstLight.value.x,-1).add(cam.position).project(cam)
 fx.uniforms.pixel.value.set(1/w,1/h);fx.uniforms.source.value.set(.5+.5*su.x,.5+.5*su.y)
 fx.uniforms.ratio.value=w/h;fx.uniforms.day.value=S(-3.7,1.9,d);fx.uniforms.shine.value=idx!==18&&idx!==20&&su.z<1?(1-S(1,1.7,abs(su.x)))*(1-S(1,1.9,abs(su.y))):0
 fx.uniforms.shine.value*=1+.431*firstLight.value.x+1.071*firstLight.value.y
 gl.render(post,eye)
}

const smokeT=texture(128,(c,n)=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff7e3da');g.addColorStop(.5,'#ffffff49');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
let smoke=[]
for(let [X,D,key,theta]of obstacles.filter(r=>r[2]===1))for(let j=0;j<13;j++){
 let x=X-2*cos(theta)-sin(theta),z=-D+2*sin(theta)-cos(theta)
 let a=new T.Sprite(new T.SpriteMaterial({map:smokeT,transparent:true,depthWrite:false,opacity:.12}));scene.add(a);smoke.push({a,x,z,j,y0:height(X,D)+8.624})}
const liftBirds=egrets(scene)
function animateLife(){
 for(let {a,x,z,j,y0} of smoke){let u=(j/13+t*.084)%1;
 const curl=sin(10*u+t*.677+x*.91)
 a.position.set(x+u*u*4.4+u*.67*curl,y0+u*10.92,z+.54*cos(x+u*11.2+t*.34))
 a.scale.set(1.21+5.18*u,1.89+6.53*u,1);a.material.opacity=(.175+.061*S(15,51,abs(d+z)))*(1-u)*S(0,.113,u)}
 const clock=revealed>0?t-revealed:idx===6&&!moving?t-epoch+1.396:-80
 liftBirds(t,clock)
}

let marginBamboo=null
function blocked(xx,dd){
 return things(xx,dd)||fixedBlock(xx,dd)
}
function fixedBlock(xx,dd){
 if(onOuterBank(idx))return bankBlock(xx,dd,idx)
 if(dd>34.55&&dd<51.3&&abs(abs(xx)-1.49)<.39)return true
 if(wall(xx,dd)||marginBamboo?.obstruct(xx,dd)||washBlock(xx,dd,idx<=10))return true
 if(abs(dd-river(xx))<5.98&&abs(xx)>1.12)return true
 if(strawPiles.some(([X,D])=>sq(xx-X)+sq(dd-D)<.427))return true
 if(trunks.some(o=>sq(xx-o.x)+sq(dd+o.z)<.43&&!rooms.some(q=>abs(o.x-q.X)<6&&abs(-o.z-q.D)<6)))return true
 for(let [a,b,i,h] of obstacles){
  let u=(xx-a)*cos(h)+(dd-b)*sin(h),v=(dd-b)*cos(h)-(xx-a)*sin(h),w=abs(u)
  if(w<[4.1,4.6,5.6][i]&&abs(v)<3.74||w<1.62&&abs(v)<4.38)return true
  if(abs(v+6.7)<.38&&w>1.22&&w<5.89)return true
  if(v<-1.8&&v>-6.92&&abs(w-5.65)<.38)return true
  if(sq(u+3.18)+sq(v+4.6)<.9||sq(u-3)+sq(v+4.5)<.83)return true
 }
 return false
}

const titles=['缘溪遇林','舍船入洞','桃源人家','避秦旧事','再寻无路']
const rows=[
[0,'晋太元中，武陵人捕鱼为业。','东晋太元年间，有个武陵人以捕鱼为生。','为业｜作为职业。太元是东晋孝武帝的年号。','沿溪划船',-embark],
[0,'缘溪行，忘路之远近。','他沿着溪流划船，忘记了走了多远。','缘｜沿着。忘路之远近，为后来迷路埋下伏笔。','转过山弯',-bendText],
[0,'忽逢桃花林，夹岸数百步，中无杂树，芳草鲜美，落英缤纷。','忽然遇到一片桃林，沿溪流两岸绵延数百步，中间没有别的树。芳草鲜嫩美好，花瓣纷纷飘落。','鲜美｜鲜嫩美好。落英｜这里指落花。','划向林尽处',-clearing],
[0,'渔人甚异之，复前行，欲穷其林。','渔人对此非常惊异，又向前划去，想走到桃林的尽头。','异之｜对眼前的景象感到惊异。穷｜走到尽头。','寻找水源',-7],
[1,'林尽水源，便得一山，山有小口，仿佛若有光。','桃林在溪水发源处到了尽头。渔人发现一座山，山上有个小洞口，隐约好像透着光。','仿佛｜隐隐约约，形容看不真切。','舍船入洞',0],
[1,'便舍船，从口入。初极狭，才通人。','他便离船上岸，从洞口进去。起初洞非常狭窄，只容一个人通过。','舍（shě）｜离开。才｜仅仅。','循光出洞',-11],
[1,'复行数十步，豁然开朗。','又走了几十步，眼前一下子变得开阔明亮。','豁（huò）然｜开阔的样子。开朗在这里写空间和光线。','沿小路下山',6],
[2,'土地平旷，屋舍俨然，有良田、美池、桑竹之属。','土地平坦开阔，房屋整齐排列，有肥沃的田地、美丽的池塘以及桑树、竹子之类。','屋舍（shè）｜房屋。俨（yǎn）然｜整齐的样子。属｜类。','走向木桥',20],
[2,'阡陌交通，鸡犬相闻。','田间小路交错相通，村落间能听见彼此的鸡鸣狗叫声。','阡陌（qiān mò）｜田间小路。交通｜交错相通。','过桥进村',35],
[2,'其中往来种作，男女衣着，悉如外人。黄发垂髫，并怡然自乐。','人们在田间来来往往，耕种劳作。男女的穿戴都和桃花源外的人一样。老人和小孩都安适快乐。','悉、并｜都。黄发指老人，垂髫（tiáo）指小孩，两处都用特征代指人。','拜访村民',52,0],
[3,'见渔人，乃大惊，问所从来。具答之。','村民见到渔人，竟十分惊讶，问他从哪里来。渔人详细地回答了他们。','具｜详细。前两句的主语是村民，“具答之”的主语换成了渔人。','应邀赴宴',52,0],
[3,'便要还家，设酒杀鸡作食。村中闻有此人，咸来问讯。','村民就邀请渔人到自己家里去，摆酒杀鸡做饭。村里听说来了这么个人，都来打听消息。','要（yāo）｜同“邀”，邀请。咸｜都。问讯｜询问消息。','问村民为何来此',52,1],
[3,'自云先世避秦时乱，率妻子邑人来此绝境，不复出焉，遂与外人间隔。','村民说，祖先为躲避秦时的战乱，带着妻子儿女和乡邻来到这个与外界隔绝的地方，此后再没出去，就同外界隔绝了。','妻子｜妻子和儿女。邑（yì）人｜同乡。绝境｜与世隔绝的地方。','听他们问朝代',52,1],
[3,'问今是何世，乃不知有汉，无论魏晋。','村民问现在是什么朝代，竟然连有过汉朝都不知道，更不必说魏、晋了。','乃｜竟然。无论｜更不必说。联系上文“不复出焉”，就能理解他们为何不知。','讲述外面的世界',52,1],
[3,'此人一一为具言所闻，皆叹惋。余人各复延至其家，皆出酒食。','渔人把自己听说的事一件件详细告诉他们，村民都感叹惋惜。其余的人也各自邀请他到家里，都拿出酒饭招待。','为（wèi）｜向、对。延｜邀请。原文未具体写出村民叹惋的对象。','数日后辞行',52,1],
[3,'停数日，辞去。此中人语云：“不足为外人道也。”','渔人住了几天，告辞离开。村民告诉他说：“这里的事不值得向外面的人说。”','语（yù）｜告诉。足｜值得。村民的叮嘱和渔人后来的做法形成对照。','回到船上',52,0],
[4,'既出，得其船，便扶向路，处处志之。','出来以后，渔人找到了自己的船，就沿着先前的路回去，沿途到处做了标记。','扶｜沿着、顺着。向｜先前的。志｜做标记，作动词。','沿途做标记',0],
[4,'及郡下，诣太守，说如此。','到了郡城，他去拜见太守，讲述了这番经历。','及｜到。诣（yì）｜到、拜访。如此｜指在桃花源的所见所闻。','随太守派的人再寻',-39],
[4,'太守即遣人随其往，寻向所志，遂迷，不复得路。','太守立即派人跟着他前往，寻找从前所做的标记，结果迷了路，再也找不到去桃花源的路。','寻｜寻找。所志｜所做的标记。原文只说迷路，没说入口消失。','再听一位寻访者的故事',-24,2],
[4,'南阳刘子骥，高尚士也，闻之，欣然规往。','南阳的刘子骥是位品德高尚的读书人。听说这件事，高兴地计划前往。','规｜计划。“南阳刘子骥，高尚士也”为判断句。','读到最后',-24,2],
[4,'未果，寻病终。后遂无问津者。','计划没能实现，他不久就病故了。此后就再没有人探寻桃花源了。','寻｜不久。津｜渡口。问津本指询问渡口，这里指探寻。','回顾全文',-24,2]]
const tests=[
['“欲穷其林”里的“穷”是什么意思？',['走到尽头','陷入贫困','弄清来历'],0,'“复前行”紧接着“林尽水源”，写的是渔人想看看桃林的尽头。'],
['“豁然开朗”为什么能让人印象深刻？',['渔人突然想通了一个道理','前面写了洞口狭窄、光线隐约','渔人终于找到了回家的路'],1,'从“仿佛若有光”“才通人”转到开阔明亮，前后的反差让人惊喜。'],
['“阡陌交通”描写了什么？',['交通工具很多','村民常与外人往来','田间小路交错相通'],2,'“阡陌”是田间小路。村内道路相通，村民却“遂与外人间隔”。'],
['“乃不知有汉，无论魏晋”应怎样理解？',['不管汉魏晋，都不想谈论','连汉朝都不知道，更不必说魏晋','知道汉朝，不清楚魏晋'],1,'祖先避秦乱后世代不出。“乃”写意外，“无论”表示更不必说。'],
['“寻向所志”和“寻病终”的“寻”分别指什么？',['寻找、不久','不久、寻找','两处都是寻找'],0,'渔人按标记寻找，刘子骥不久病故。一个迷路，一个未能成行。']]

const mainSet=scene.children.filter(o=>o!==sky&&!o.isLight&&o!==sun.target),creek=new T.Group()
scene.add(creek)
const litWood=Array.from(batches.values()).flat().find(o=>o.material.name==='Timber').material
const hull=fishingBoat(litWood);creek.add(hull);hull.userData.read='boat'
const pool=new T.InstancedMesh(new T.PlaneGeometry(120,210).rotateX(-PI/2),lakeMat,1)
pool.setMatrixAt(0,new T.Matrix4().makeTranslation(0,.17,26));creek.add(pool);pool.userData.read='creek'
const bankMat=Array.from(batches.values()).flat().find(o=>o.material.name==='Meadow').material
const shoreline=[]
function shore(a){
 let g=new T.PlaneGeometry(22,154,44,224),p=g.attributes.position
 for(let i=0;i<p.count;i++){
   let j=Math.floor(i/45),l=(i%45)/2,z=j<153?73-j*96/152:73+(j-152)*.794
   // Keep the original vertex ordering of the first 153 rows; the new
   // reach is stored first in the final grid, walking downstream to source.
   let k=j<153?i+72*45:i-153*45
   if(j>152)k=(224-j)*45+i%45
   let y=terrace(z,l,a)+(j<153?.12*r():.063*sin(l*7.-z)+.058)
   p.setXYZ(k,bend(z)+a*(bankEdge(z,a)+l),y,z);g.attributes.uv.setXY(k,l/5,z/5)}
 g.computeVertexNormals()
 const shoreMaterial=bankMat.clone(),last=bankMat.onBeforeCompile
 shoreMaterial.customProgramCacheKey=()=> 'mottled creek banks'
 shoreMaterial.onBeforeCompile=sh=>{
    last.call(shoreMaterial,sh)
    sh.uniforms.humus={value:noise};sh.uniforms.earlyLight=firstLight
    sh.vertexShader='varying vec3 bankPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>','bankPoint=position;\n#include <begin_vertex>')
    sh.fragmentShader='uniform sampler2D humus;uniform vec3 earlyLight;varying vec3 bankPoint;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float under=texture2D(humus,bankPoint.xz*.132+bankPoint.y*.058).r;
       float lean=smoothstep(43.,56.,bankPoint.z);
       float bluff=smoothstep(1.38,3.82,bankPoint.y)*lean;
       diffuseColor.rgb*=mix(vec3(1.),vec3(.527,.688,.756)*(.55+.66*under),lean);
       diffuseColor.rgb*=mix(vec3(1.),vec3(.392,.554,.727),bluff);
    `).replace('#include <opaque_fragment>',`
       if(earlyLight.z>.5){
          float vines=texture2D(humus,bankPoint.xz*.591+bankPoint.y*.371).r;
          float dapple=smoothstep(.367,.633,under*.86+.443*(vines-.387));
          float rows=smoothstep(9.,23.,bankPoint.z)*(1.-smoothstep(34.,44.,bankPoint.z));
          outgoingLight*=mix(vec3(1.),vec3(.677,.861,.793)*(.623+.573*dapple),rows);
       }
       float retreat=1.-exp(-.00365*max(0.,length(cameraPosition-bankPoint)-14.));
       outgoingLight=mix(outgoingLight,vec3(.49,.58,.61),min(.47,retreat)*lean);
       #include <opaque_fragment>
    `)
 }
 let o=new T.Mesh(g,shoreMaterial);creek.add(o);o.userData.read='bank';shoreline.push(o);o.receiveShadow=true
}
shore(-1);shore(1)
const beyond=headwaters(creek,noise,earthTone("Karst limestone"),earthTone("Wet moss"))
const treeSpots=[],rocks=[]
for(let a of [-1,1])for(let z=-3;z<52;z+=R(2.55,4.3)){
 treeSpots.push([bend(z)+a*R(5.3,7.9),.82,z,R(1.05,1.72),R(0,6.28)])
 for(let j=0;j<4;j++){let q=z+R(-2,2);rocks.push([bend(q)+a*R(3.96,5.65),.19,q,R(.27,1.04),R(0,6.28)])}
}
for(let j=0;j<48;j++){let xx=R(-19,19),h=R(3,10);if(abs(xx-bend(-7))<3)continue;rocks.push([xx,h*.12,-10-R(1,4)-(abs(xx-bend(-7))<8?3.417:0),min(h,abs(xx-bend(-7))-1),R(0,6)])}
rocks.push([bend(-7)-4.4,1,-8,3.5,.2],[bend(-7)+4.4,1,-8,3.5,.7],[bend(-7),5.4,-9,3.14,.3])
// A second staggered line breaks up regular intervals along the bank.
for(let side of [-1,1])for(let i=0;i<17;i++){
 const z=-1+i*3.67+sin(i*7.916+side)
 let offset=8.24+.473*cos(i*9.17+side)
 treeSpots.push([bend(z)+side*offset,.761,z,1.012+.237*sin(i*5.71+side),i*2.4])
}
const firstBendTree=treeSpots.length
for(let a of [-1,1])for(let i=0;i<6;i++){
 const z=52.41+i*3.08+a*.858, l=2.146+.55*sin(i*12.7+a)+1.17*S(52,59,z)
 treeSpots.push([bend(z)+a*(bankEdge(z,a)+l),terrace(z,l,a),z,.856+.183*sin(.574*i+1.2),i*2.373+a*3])
}
for(let [geo,list] of batches){
 let spots=list.length===8?treeSpots:list.length>210&&list.length<500?rocks:null
 if(!spots)continue
 let o=new T.InstancedMesh(geo,list[0].material,spots.length)
 o.userData.read=spots===treeSpots?'peach':'shoreRock'
 spots.forEach(([u,v,w,l,a],i)=>{
  if(spots===treeSpots){
    dummy.position.set(u,i>=firstBendTree?v-.14:.782+.075*cos(w*3.27),w)
    dummy.rotation.set(.136*cos(a*2.13),a,.171*sin(3.93*w+a),'YXZ')
    dummy.scale.set(l*.917,l*(.844+.109*sin(3.13*i+a)),l*.926)
  }else{
    dummy.position.set(u,v,w)
    if(w> -5)dummy.rotation.set(.167*cos(i),a,.174*sin(i))
    else dummy.rotation.set(0,a,0)
    dummy.scale.set(l,w> -5?l*(.812+.276*sin(i*9.384)):l,l)
  }
  dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)
 })
 if(spots===rocks)shoreline.push(o)
 o.castShadow=o.receiveShadow=true;creek.add(o);lists.track(o,'stream',.413)}
const border=new T.Group();creek.add(border)
springBank(border,shoreline,bend,treeSpots,noise)
const inlet=makeInlet({creek,beyond,shoreline,border,noise,stone:earthTone('Karst limestone').map,
    lichen:earthTone('Wet moss').map,wood:litWood.map,clock:leafTime,firstLight,lists})
const sourceBank=new T.Group();creek.add(sourceBank)
farLight(sourceBank,bend,earthTone('Karst limestone'),earthTone('Wet moss'),noise)
const peachBranch=branches(scene,creek,treeSpots,noise)
const notch=waymarks(creek,bend,noise)
const trail=followMarks(notch,$,trailAct)
const chooseDelta=branchCountry(creek,shoreline.slice(0,2),sourceBank,noise,leafTime,earthTone('Karst limestone').map,earthTone('Wet moss').map)
const spill=new T.PointLight(0xffde9e,0,9.7);scene.add(spill)
let moor=0,glide=0,lastBoat=null,faceStream=false
scene.matrixWorldAutoUpdate=false
const riverInView=visibleRiver(stream.geometry,lists)
let baseStream=stream,afloat=null,dist=-embark,drift=0
function swap(on,relight=false){
 if(on===afloat&&!relight)return;afloat=on;creekSky.value=on?1:0
 document.body.classList.toggle('afloat',on)
 mainSet.forEach(o=>o.visible=!on);roomLamps.forEach(o=>o.visible=!on);creek.visible=on;stream=on?pool:baseStream
 lastLOD.setScalar(999);if(!on)lod()
 const dawn=on&&idx<5
 const lim=on?(dawn?60:40):74
 if(on){
   sun.position.set(-36,71,dawn?-10:-30);sun.target.position.set(0,0,dawn?44:24)
   fill.intensity=.849
 }else{sun.position.set(-39,66,-110);sun.target.position.set(0,0,-37)}
 Object.assign(sun.shadow.camera,{left:-lim,right:lim,top:lim,bottom:-lim})
 sun.shadow.camera.updateProjectionMatrix()
 gl.shadowMap.needsUpdate=true;refTime=-1
}
function trailAct(order,side){
 if(moving)return
 if(order!=='refresh')clearReply()
 if(order==='launch'){
   clearInput();turnZoom(1);zoom=1;lensMove=null;recheck=-1;updateGazeButton(null)
   notes=false
   trail.launch()
   chooseDelta(true)
   swap(true)
   dist=-41;drift=moor=glide=yaw=0;pitch=-.104;lastBoat=null
   refTime=-1e4
   gl.shadowMap.needsUpdate=true
 }else{
   const m=trail.command(order,side)
   if(m){
     notes=false;clearInput();turnZoom(1)
     const span=abs(m.end-dist)
     const dur=m.node?min(7.12,(m.kind==='auto'?3.33:2.443)+.113*span+.46*min(1,abs(yaw))):m.kind==='backwater'?9.32:min(11.26,1.984+.263*span)
     moving={...m,calm:reduceMotion.matches,from:dist,age:0,dur,start:yaw,tilt:pitch,offset:drift,lens:moor}
   }
 }
 marks=trail.count
 if(order==='commit'||order==='cancel')faceStream=true
 show()
}
function navigation(q,arm,returning){
 const X=returning?course(q,arm):bend(-q)
 const island=returning?S(-3.06,1.047,q)*(1-S(2.64,8.49,q)):0
 const rot=bearing(q,returning?arm:0)-.168*island
 const limit=1.74-(returning?.538*S(0,6,q):0)
 return {X,island,rot,limit}
}
function sail(dt){
 t+=dt
 const rain=idx===18,drive=idx===16?-1:1,early=idx<5
 const phase=trail.mode
 if(!moving&&!panel.open&&!trail.editing){
    const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+joyY
    const steer=joyX+(keys.KeyD?1:0)-(keys.KeyA?1:0)
    const side=max(-1.74,min(1.74,drift+dt*steer*2.3*drive))
    const travel=dt*4*drive*forward
    const before=dist
    dist=early?(-advance(-dist,travel)||0):rain?trail.row(dist,travel,side).q:min(0,max(-42,dist+travel))
    if(idx<4&&dist>before)readAlong(before,dist)
    drift=side
    yaw+=dt*1.65*((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))
    if(keys.ArrowLeft||keys.ArrowRight)faceStream=false
    if(forward||steer||keys.ArrowLeft||keys.ArrowRight)moor*=exp(-2.162*dt)
    if((forward||steer)&&faceStream){
       yaw*=exp(-2.39*dt)
       pitch+=(-.113-pitch)*(1-exp(-dt*2.17))
       if(abs(yaw)<.008)faceStream=false
    }
 }
 if(phase!==trail.mode)show()
 const lane=early?crossSection(-dist):navigation(dist,trail.branch,rain)
 drift=max(-lane.limit,min(lane.limit,drift))
 const z=-dist,X=lane.X+drift,island=lane.island
 const rot=lane.rot+(idx===16?PI:0)
 // Keep a hand on the wood while drawing. A rocking camera would
 // otherwise turn a straight pen stroke into a moving target.
 const steady=trail.editing||moving?.kind==='etch'?1-S(1.41,2.012,moor):1
 const portrait=1-S(.51,1.15,cam.aspect),frame=early?framing(z,portrait):null
 const tilt=frame&&!reduceMotion.matches?frame.tilt+.104:0
 cam.position.set(X,1.45+.035*sin(t*1.6)*steady,z);cam.rotation.set(pitch+tilt,rot+yaw+(frame&&!reduceMotion.matches?frame.gaze:0),.009*sin(t*1.7)*steady,'YXZ')
 hull.position.set(X,.065+.034*sin(t*1.6),z);hull.rotation.set(0,rot,.019*sin(t*1.6))
 cam.fov=((frame&&!reduceMotion.matches?frame.fov:62)-16*moor+(6+21*island)*portrait)/zoom
 cam.updateProjectionMatrix()
 sky.material.uniforms.mist.value=rain?.956:0
 lakeMat.uniforms.rainAmount.value=rain?.803:0
 const morning=early?inlet.update(z,t,hull,reduceMotion.matches):0
 scene.fog.color.setHex(rain?0xa9bfc5:0x9bacab)
 scene.fog.density=rain?.041+.019*S(-2,23,dist):.0066+.0081*morning
 sun.intensity=rain?1.32:3.16-1.014*morning;skyLight.intensity=rain?1.741:1.36-.104*morning
 fill.intensity=.849-.489*morning
 lamp.position.copy(cam.position);lamp.color.setHex(rain?0xffe7cf:0xffe2bb);lamp.intensity=moor*2.793
 sky.position.copy(cam.position)
 trail.update()
 spill.intensity=rain?0:(1-S(3,19,z))*5.317
 spill.position.set(bend(-7)+.115,1.34,-6.412);spill.color.setHex(0xffcc73)
 const rate=lastBoat==null?0:(early?abs(distance(-dist)-distance(-lastBoat)):abs(dist-lastBoat))/max(.001,dt)
 glide+=(cl(rate*.331)-glide)*(1-exp(-dt*3.1))
 lastBoat=dist
 lakeMat.uniforms.stern.value.set(hull.position.x,z,rot,glide)
 fx.uniforms.cave.value=0
 driftFlowers(t,cam.position,true,-99,early)
 if(early)inletCue(z)
 d=8;reflectLake();finish();gl.shadowMap.autoUpdate=false
}

const darkWood=0x48231b;const life=new T.Group();scene.add(life)
const tendFields=fieldsAt(life,height)
const actors=[],animals=[],solid=[],rooms=[],timber=0x66371f,ebony=0x301c15,ink=0x1d1715,ivory=0xf2d9a6,brass=0xc69044,skin=0xcb8962,cache=new Map()
function group(p,X=0,Y=0,Z=0){let a=new T.Group();p.add(a);a.position.set(X,Y,Z);return a}
function material(k){if(typeof k!=='number')return k;if(!cache.has(k))cache.set(k,new T.MeshStandardMaterial({color:k,roughness:.84,side:T.DoubleSide}));return cache.get(k)}
const orb=new T.SphereGeometry(1,18,13),cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,20)
function put(p,g,m,X,Y,Z,w=1,h=1,l=1){let o=new T.Mesh(g,material(m));p.add(o);o.position.set(X,Y,Z);o.scale.set(w,h,l);o.receiveShadow=true;return o}
function ell(p,m,...args){return put(p,orb,m,...args)}
function block(p,m,...args){return put(p,cube,m,...args)}
function rod(p,m,start,end,w,v=w){let a=V(...start),b=V(...end),o=put(p,w===v?cyl:new T.CylinderGeometry(v/w,1,1,14),m,...a.clone().lerp(b,.5).toArray(),w,a.distanceTo(b),w);o.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());return o}
function lathe(p,m,X,Y,Z,rings,depth=1,folds=0){
 let n=folds?64:28,g=new T.BufferGeometry(),pts=[],ix=[],uv=[]
 rings.forEach(([y,r,z=0],j)=>{for(let i=0;i<=n;i++){let a=i/n*PI*2,w=r*(1+folds*(sin(11*a+j*.078)+.56*sin(16*a-j*.085)+.4*cos(23*a+.72*j)+.61*sin(4*a+j*.92)+.41*cos(3*j+2*sin(a*3))))
 pts.push(w*sin(a),y,z+w*depth*cos(a));uv.push(i/n,j/(rings.length-1));let k=j*(n+1)+i
 if(j*i)ix.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}})
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return put(p,g,m,X,Y,Z)}
function bake(p){
 let sets=new Map();for(let m of [...p.children]){if(!m.isMesh||m.material.transparent)continue
 m.updateMatrix();let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
 g.applyMatrix4(m.matrix);let key=m.material.isMeshStandardMaterial&&!m.material.map&&m.material.emissive.getHex()===0?'all':m.material
 if(key==='all'){let col=new Float32Array(g.attributes.position.count*3);for(let i=0;i<col.length;i+=3)m.material.color.toArray(col,i);g.setAttribute('color',new T.BufferAttribute(col,3))}
 if(!sets.has(key))sets.set(key,[]);sets.get(key).push(g);p.remove(m)}
 for(let [m,gs]of sets){let o=put(p,mergeGeometries(gs),m==='all'?cloth:m,0,0,0);o.castShadow=false;gs.forEach(g=>g.dispose())}
}
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide})
const contact=texture(96,(c,n)=>{let g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'#100804d9');g.addColorStop(1,'#11080000');c.fillStyle=g;c.fillRect(0,0,n,n)})
const shade=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false})
function foot(p,w,h){let o=put(p,new T.PlaneGeometry(w,h),shade,0,.022,0);o.rotation.x=-PI/2;return o}
cloth.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 fiber;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position; fiber=position;')
 s.uniforms.grain={value:noise}
 s.fragmentShader='varying vec3 fiber;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 st=vec2(fiber.x+.6*fiber.z,fiber.y+.42*fiber.z);
 float fleck=texture2D(grain,st*.81).r;
 float strand=sin(1460.*st.y)*sin(1190.*st.x);
 diffuseColor.rgb*=.38+.84*fleck+.09*strand*(1.-smoothstep(.0004,.002,length(fwidth(st))))+.32*texture2D(grain,st*.17).g;
 float wood=texture2D(grain,vec2(st.x*2.5+.02*sin(st.y*6.),st.y*.145)).r;
 diffuseColor.rgb*=mix(.92+.12*fleck,.32+1.16*wood,smoothstep(.45,1.4,length(fiber)));`)
}

function fitResident(a,onePart=false){
 if(a.avatar)return
 const started=performance.now()
 a.fitting??=tailor(a.root,a.id,a.size,wardrobe.claim(a.id),a.id===0)
 let next=a.fitting.next()
 if(!onePart)while(!next.done)next=a.fitting.next()
 const elapsed=performance.now()-started
 a.timeSpent=(a.timeSpent||0)+elapsed
 a.maxStep=max(a.maxStep||0,elapsed)
 if(next.done){
    a.avatar=next.value
    if(a.id===0)bindHost(a.avatar,elderModel,scripted)
    else a.avatar.detail=measure(a.avatar.rig)
    a.fitting=null
    wardrobe.stats.assembled.push([a.id,+a.timeSpent.toFixed(1),+a.maxStep.toFixed(1)])
 }
}
function person(X,D,color,kind='man',size=1,role='',parent=life){
 const id=actors.length
 let root=group(parent,X,0,-D)
 root.visible=false
 size=[1,.931,1.053,.972,.981,1.067,1.019,1.049,.99,.982,1.012,.654,.581,.959,1.023,.982,.93,1,.936][id]
 let who={root,X,D,id,role,kind,size,phase:R(0,6.28),turn:0,step:-1,wasHidden:true,radius:kind==='kid'?.246:.35}
 actors.push(who)
 return who
}
function poultry(X,D,n){
 let bird=rooster(life,n)
 foot(bird.root,.59,.49)
 animals.push({X,D,n,...bird})
}
function hound(X,D){
 let friend=dog(life,X>0)
 foot(friend.root,1.21,.776).rotation.z=PI/2
 animals.push({X,D,n:X>0?9:8,...friend})
}


const lanternMat=new T.MeshStandardMaterial({color:0xeb6327,emissive:0xa93109,emissiveIntensity:1.1,roughness:.84})
const paper=0xeed9af,tileColor=0x3b3936
function lampion(p,a,y,z){
 rod(p,ebony,[a,y+.29,z],[a,y+.83,z],.013);ell(p,lanternMat,a,y,z,.219,.292,.219)
 for(let k=-4;k<=4;k++){let q=k*.059,l=.223*sqrt(1-(q/.297)**2);rod(p,0x96290b,[a,y+q,z],[a,y+q+.007,z],l)}
 for(let b of [-1,1])rod(p,ebony,[a,y+b*.264,z],[a,y+b*.305,z],.126)
 rod(p,0xa3250f,[a,y-.295,z],[a,y-.516,z],.021,.033)
}
function pot(p,X,Y,Z,m,s=1){
 let v=lathe(p,m,X,Y,Z,[[0,.04],[.016,.096],[.13,.139],[.203,.129],[.248,.063],[.27,.058],[.286,.073],[.297,.063],[.282,.043]])
 v.scale.setScalar(s)
}
const chairs=[],interiors=[],roomLamps=[]
function house(X,D,kind){
 let official=kind===1,banquet=kind===0,Y=.94
 let base=group(life,X,Y,-D),g=group(base),b=(...a)=>block(g,...a),wall=official?0x923521:timber
 base.userData.read=['meal','court','scholar'][kind]
 rooms.push({X,D,Y,base});solid.push([X,D+3.19,4.45,.16],[X-4.12,D,.15,3.3],[X+4.12,D,.15,3.3],[X-2.74,D-3.14,1.41,.13],[X+2.74,D-3.14,1.41,.13])
 b(0x645443,0,-.286,0,9,.54,7.46)
 for(let j=-12;j<=12;j++)b(litWood,j*.349,-.04,0,.344,.08,7.42)
 for(let j=0;j<3;j++)b(litWood,0,-.083*j-.062,3.8+.32*j,3.1,.124,.37)
 for(let a of [-1,1]){
 for(let j=-2;j<=2;j++){
 if(a===1&&j===0)continue
 let xx=j*1.96
 rod(g,wall,[xx,.03,a*3.14],[xx,3.43,a*3.14],.123)
 b(ebony,xx,.126,a*3.14,.34,.24,.35)
 for(let k=0;k<3;k++)b(wall,xx,2.89+k*.12,a*3.14,.43+k*.33,.13,.34+k*.18)}
 b(wall,a*4.08,.39,0,.17,.78,6.34);b(wall,a*4.08,2.69,0,.18,.85,6.32)
 for(let j=-18;j<=18;j++)b(ebony,a*4.08,1.53,j*.172,.071,1.52,.038)
 for(let j=0;j<6;j++)b(ebony,a*4.08,.79+j*.288,0,.07,.035,6.28)
 b(ebony,0,3.18,a*3.18,8.6,.24,.28)
 if(banquet)woodenScreen(b,a)
 else{
 b(wall,a*2.81,1.52,3.12,2.53,3.1,.1)
 for(let j=0;j<11;j++)b(ebony,a*(1.62+j*.23),1.59,3.19,.053,2.97,.064)
 }
 b(tileColor,0,3.97,a*2.05,9.6,.17,4.69).rotation.x=a*.41
 for(let j=-24;j<=24;j++)rod(g,0x4c4843,[j*.197,4.97,0],[j*.197,3.18,4.25*a],.086)
 for(let j=-10;j<=10;j++)rod(g,ebony,[j*.45,4.73,0],[j*.45,2.96,4.16*a],.074)
 for(let z of [-1.92,2.62])lampion(g,a*2.66,2.51,z)
 if(official)for(let j=0;j<3;j++)pot(g,a*(3.27-j*.41),.01,-2.79,j===2?0x476960:0x6e3720,1.41+j*.34)
 }
 b(0xb28a60,0,1.64,-3.23,8.32,3.34,.17)
 for(let j=-4;j<=4;j++)b(wall,j*.975,1.65,-3.11,.11,3.32,.16)
 b(ebony,0,2.9,0,8.6,.2,.24)
 b(ebony,0,4.94,0,9.84,.24,.37)
 for(let j=-8;j<=8;j++)b(woodColor,j*.52,3.1,0,.139,.19,7.28)
 let z=banquet?0:-.82,h=banquet?.59:official?.593:.553
 b(ebony,0,h,z,2.94,.118,1.12);b(brass,0,h-.028,z,2.95,.018,1.13)
 for(let a of [-1,1])for(let m of [-1,1])b(timber,a*1.29,h*.47,z+m*.41,.107,h,.119)
 solid.push([X,D-z,1.6,.79])
 if(banquet)for(let a of [-1,1]){
 b(0x94704e,a*1.09,.016,z+1.02,.87,.03,.72)
 b(ebony,a*1.09,.235,z+1.02,.57,.092,.39)
 for(let s of [-1,1])b(timber,a*1.09+s*.217,.111,z+1.02,.065,.24,.32)
 solid.push([X+a*1.09,D-z-1.02,.39,.31])}
 if(!banquet){
 for(let j=-1;j<=1;j++){
 b(official?0x7e2419:0x466353,j*1.42,1.83,-2.98,.978,2.02,.05)
 b(official?0xba8641:paper,j*1.42,1.86,-2.943,.796,1.74,.014)
 for(let a of [-1,1])b(ebony,j*1.42,1.83+a*1.01,-2.973,1.18,.044,.066)
 }
 if(official){
 let emblem=put(g,new T.TorusGeometry(.43,.039,10,38),brass,0,2.07,-2.881)
 ell(g,0x9b2617,0,2.07,-2.902,.38,.38,.028)
 }else{
 for(let a of [-1,1]){b(ebony,a*3.35,1.04,-2.39,1.26,2.08,.55)
 for(let j=0;j<6;j++){
 let y=.232+j*.31;b(timber,a*3.35,y,-2.11,1.24,.052,.22)
 for(let k=-3;k<=3;k++)rod(g,k%2?paper:0xb59058,[a*3.35+k*.156,y+.116,-2.57],[a*3.35+k*.156,y+.116,-1.98],.071)}}
 }}
 // Raised seats and woven mats
 function seat(u,v){
  chairs.push([X+u,D-v])
  b(0x936530,u,.392,v,.49,.098,.47)
  for(let a of [-1,1])for(let l of [-1,1])b(ebony,u+a*.19,.193,v+l*.18,.062,.39,.062)
  b(0x827052,u,.012,v,.86,.021,.85)
 }
 if(banquet){
 seat(0,-1.281);seat(-2.05,-.04);seat(2.05,-.31)
 for(let j=0;j<16;j++)b(j%2?0x59412b:0x866749,0,.35,-1.92+j*-.08,7.36,.69,.086)
 b(ebony,0,.72,-2.56,7.38,.083,1.32)
 for(let j=0;j<3;j++){
  b(timber,0,1.46+.035*j,-3.025,7.904,.024,.063)
 }
 for(let a of [-1,1]){
  b(timber,a*3.33,1.61,-2.791,1.14,.047,.45)
  for(let j of [-1,1])b(ebony,a*3.33+.364*j,1.521,-2.824,.049,.044,.398).rotation.x=.433
  for(let j=0;j<3;j++)pot(g,a*(3.02+.294*j),1.64,-2.721,j===0?0x476359:0x683b21,.83+.091*j)
 }
 }else{
 seat(0,official?-2.035:-2.233)
 if(official){
 for(let a of [-1,1])for(let j=0;j<8;j++)b(a===1?0x8f2a18:0x792516,a*(3.61-.18*j),1.72,-2.64+.051*sin(j*2.4),.194,3.1,.107)
 for(let j=-5;j<=5;j++)b(0x672719,0,.035,j*.26+1.7,1.78,.041,.267)
 for(let a of [-1,1])b(brass,a*.84,.061,1.72,.031,.009,2.86)
 }else{
 for(let a of [-1,1]){b(ebony,a*1.82,1.85,-2.26,.075,2.1,.075);b(timber,a*1.82,2.62,-2.24,.54,.08,.47)}
 }
 }
 if(banquet)solid.push([X,D+2.56,3.7,.69])
 else for(let a of [-1,1])solid.push([X+3.12*a,D+2.48,.94,official?.6:.57])
 if(kind===2)for(let a of [-1,1])solid.push([X+2.29*a,D+1.91,.427,.42])
 if(banquet){
 for(let a of [-1,1]){
 for(let j=0;j<3;j++)pot(g,a*(2.52+j*.5),.007,3.46,j===2?0x384334:0x693924,1.5+j*.24)
 }
 }
 const outdoor=porch(base,kind,b,noise,earthTone('Timber').map)
 bake(g)
 groundRoom(base,z)
 const floaters=motes(base,kind), set=banquet?banquetRoom(base,h,smokeT):study(base,kind,h,z)
 interiors.push({X,D,tick:(time,dist)=>{floaters(time,dist);set(time,dist);outdoor(time,dist)}})
 g.traverse(o=>{if(o.isMesh)o.castShadow=true})
 let bulb=new T.PointLight(0xffd29e,5.71,6,1.7);bulb.position.set(1.298+X,2.43+Y,.637-D);scene.add(bulb);roomLamps.push(bulb)
}
const woodColor=0x502c1c
house(0,65,0);house(-13,91,1);house(17,78,2)
function floorAt(X,D,soles=false){
 if(onOuterBank(idx))return outerGround(X,D,idx)
 return levelAt(walkingSurface,rooms,X,D,soles)
}
const gathering=meeting()
const laundry=washHouse(life,walkingSurface,foot)
const host=person(0,56.8,0x263c40,'old',1,'host')
person(-1.32,57.64,0x4c8079,'woman',.95,'welcome')
person(1.49,58.14,0x816853,'man',.99,'welcome')

person(-2.05,65.04,0x596d77,'woman',.95,'dinner')
person(2.05,65.31,0x566249,'man',1,'dinner')
person(-13,92.99,0x762e20,'official',1.07,'judge')
for(let a of [-1,1])person(-13+a*2.159,91.783,.0+0x314351,'man',1,'guard')
person(17,80.108,0x516e77,'sage',1,'scholar')
person(-9.284,30.742,0x46566b,'man',1,'search')
person(-7.423,32.148,0x755731,'man',.96,'search')
for(let [X,D,m,k,s] of [[-2.8,53.86,0x4e726b,'kid',.66],[2,54.8,0xac653a,'kid',.58],[-3.8,56.87,0x485567,'woman',.92],[3.6,58.68,0x996d49,'man',.97],[-3.3,30,0x386261,'man',1],[2,33,0x9d5a3c,'woman',.94],[-3,45,0x756344,'man',1],[-.6,85,0xa86948,'old',.94]])person(X,D,m,k,s,D===45?'bridge':'walk')
for(let i=0;i<6;i++)poultry((i%2?1:-1)*(1.31+i*.29),53.51+i*.47,i)
hound(-1.39,54.97);hound(2.16,30.6)
const crossingLost=outside(scene,noise,litWood,lakeMat,wardrobe.shore)
for(let person of actors)if(person.role==='search')crossingLost.root.add(person.root)
const skiff=group(crossingLost.root,-8,.19,-37.32)
const ferry=hull.clone()
ferry.rotation.y=-PI/2;ferry.scale.setScalar(.872);skiff.add(ferry)
skiff.rotation.y=.238
const grassInWind=plantGrass(life,walkingSurface,path,river,patches)
const mooring=group(crossingLost.root,-16.83,.23,-39.14)
const covered=hull.clone()
covered.rotation.y=-PI/2;covered.scale.setScalar(.895);mooring.add(covered)
canopy(covered)
function fogBank(){
 mooring.visible=idx===20
 mooring.rotation.y=.398+.053*sin(t*.413)
 mooring.rotation.x=.024*sin(t*1.637)
 mooring.position.y=.092+.022*sin(t*1.377)
 mooring.position.z=-39.14+.079*sin(.794*t)
 sky.material.uniforms.mist.value=onOuterBank(idx)?1:0
}
const concealed=[]
function drawPassage(){
 const atFord=onOuterBank(idx)
 if(!atFord){
    animateLife();lod();reflectLake();finish()
    return
 }
 // The search party and the final moored boat live downstream. Keep the
 // old world out of BOTH passes, including reflections and shadow depth.
 const townStream=stream
 for(const item of scene.children){
   if(item.visible&&item!==sky&&item!==crossingLost.root&&!item.isLight&&item!==sun.target){
     item.visible=false;concealed.push(item)
   }
 }
 stream=crossingLost.draw(idx,t,covered)
 lakeMat.uniforms.rainAmount.value=idx===18?.637:1.
 try{
    reflectLake();finish()
 }finally{
    lakeMat.uniforms.rainAmount.value=0
    crossingLost.root.visible=false;stream=townStream
    for(const item of concealed)item.visible=true
    concealed.length=0
 }
}

let epoch=0,legStart=0
const storyCams={9:[0,50.895,0,-.277],10:[.009,54.759,.007,-.215],11:[0,62.07,0,-.175],12:[-.604,63.636,-.178,-.139],13:[.03,63.773,.009,-.134],14:[.581,63.648,.192,-.133],15:[0,59.56,0,-.06],17:[-13,88.489,0,-.127],18:[-8.53,27.364,.078,-.133],19:[17,76.67,0,-.169],20:[-17.05,30.123,.0027,-.137]}
const captions={9:'田间 · 鸡犬相闻',10:'村口 · 初见渔人',11:'民居 · 设酒相迎',12:'民居 · 追忆先世',13:'民居 · 问今何世',14:'民居 · 闻者叹惋',15:'门前 · 临别叮嘱',17:'郡署 · 太守遣人',18:'溪畔 · 随行迷路',19:'南阳 · 欣然规往',20:'渡口 · 无人问津'}
function active(a){
 return a.role==='host'&&idx>=10&&idx<=15||a.role==='judge'&&idx===17||a.role==='scholar'&&idx===19||a.role==='search'&&idx===18||a.role==='dinner'&&(idx===14||a.id===3&&idx===12)
}
function placePlayer(i){
 let q=storyCams[i];if(!q)return
 ;[x,d,yaw,pitch]=q
 const narrow=1-S(.61,1.19,cam.aspect)
 if(i===12)yaw-=.052*narrow
 if(i===14)yaw+=.033*narrow
 if(i===9)pitch-=.124*narrow
 if(i===18)yaw+=.223*narrow
 if(i===18){
  outer:for(let r=0;r<4;r+=.15)for(let j=0;j<16;j++){
   let X=q[0]+r*cos(j*PI/8),D=q[1]-.747*narrow+r*sin(j*PI/8)
   if(Array.from({length:9},(_,k)=>!blocked(X+.45*(k%3-1),D+.45*(Math.floor(k/3)-1))).every(Boolean)){
    x=X;d=D;break outer
   }
  }
 }
}
const diffAngle=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
// Two walking lanes, joined by broad turns on flat ground beyond the
// stair noses. The carrier keeps moving alongside the railing, walks to
// the bank, turns in an arc and takes the opposite side on his return.
const bridgePace=.963
function basketPath(clock){
 const lane=.637,half=9.096,bend=PI*lane,total=4*half+2*bend
 let u=((clock+half)%total+total)%total
 let back=u>=total/2,side=back?-1:1
 if(back)u-=total/2
 const drift=.028*sin(u*.92+.667)*sin(PI*u/(2*half))**2
 if(u<=2*half){
   const pace=1-.223*S(7.19,9.096,abs(u-half))
   return [side*(lane+drift),43+side*(half-u),side*.027*cos(u*.92+.667)*sin(PI*u/(2*half))**2,-side,pace]
 }
 const arc=(u-2*half)/lane
 return [side*lane*cos(arc),43-side*(half+lane*sin(arc)),-side*sin(arc),-side*cos(arc),.777]
}
let checking=false,escort=null,bridgeClock=0,stopAtBridge=-99,spokenAt=-99,passedAt=-99
const dispatch=new T.CatmullRomCurve3([[-2.159,91.783],[-2.158,91.17],[-2.06,90.588],[-1.53,90.15],[-.947,89.597],[-.87,88.656],[-.818,87.47],[-.526,86.418],[.376,85.13]].map(([x,d])=>V(x,d,0)),false,'centripetal')
const turnTime=1.812,walkInside=14.41,seatApproach=.367
const hostRoute=new T.CatmullRomCurve3([[0,56.67],[0,60.35],[0,61.99],[-.39,62.56],[-2.31,62.76],[-2.99,63.06],[-3.01,65.77],[-2.61,66.265],[-1.509,66.34],[-.824,66.166],[-.482,65.891],[-.23,65.843],[0,65.843]].map(([x,y])=>V(x,y,0)),false,'centripetal')
function jog(a,X,D,vx,vy,walkRate,dt){
 let {id,root,role,size,kind}=a,Y=floorAt(X,D),dist=Math.hypot(x-X,d-D)
 // The feet wait for the entire exchange. A hand or bow comes to rest
 // between phrases even if the visitor stays there indefinitely.
 const attend=replyGesture(a,t,dist)
 const reply=attend*(id===0?1:1-.895*S(1.42,2.95,t-(a.calledAt??-20)))
 const theta=Math.atan2(x-X,D-d),elapsed=moving?.approach?0:visitMode?.a.id===6?min(3.27,t-epoch):t-epoch
 const fresh=a.wasHidden||a.step<0||a.step!==idx&&Math.hypot(root.position.x-X,D+root.position.z)>1.42
 if(!fresh&&dt>.0005){
  let measured=Math.hypot(root.position.x-X,root.position.z+D)/dt
  if(measured<2.3)walkRate=measured
 }
 let seated=role==='dinner'||role==='host'&&idx>=11&&idx<=14&&!escort||role==='judge'||role==='scholar'&&!(idx===19&&elapsed>2.574)
 let engaged=active(a)&&!moving&&!escort
 let angle=a.turn??0
 if(role==='scholar'&&idx===19&&elapsed<3.47)walkRate=0
 const resting=walkRate<.054
 const washing=id===3&&idx<=10
 if(washing)angle=fordSeat.angle
 else if(role==='dinner')angle=X<0?1.192:-1.218
 else if(role==='judge'||role==='scholar'&&seated)angle=0
 else if(!resting&&role!=='host'&&role!=='welcome'||role==='host'&&escort)angle=Math.atan2(vx,-vy)
 else if(role==='walk'&&a.course!=null)angle=a.course
 else if(role==='host')angle=seated?0:idx===15?-.075:idx<10?-1.01+.163*sin(t*.628):-.86*(1-S(.01,.86,elapsed))
 else if(role==='guard'){
   const sign=Math.sign(-13-X),mark=elapsed-(id===6?0:.57)
   angle=idx===17?sign*(1.12+.62*S(.72,1.79,mark)-(id===6?1.59:1.17)*S(2.04,3.019,mark)):sign*1.47
   if(id===6&&idx===17&&mark>8.6)angle=.71
 }
 else if(role==='scholar')angle=idx===19?-.96*S(3.12,3.811,elapsed)+.64*S(5.52,6.45,elapsed):0
 else if(role==='search'){
   if(id===9){
     angle=-1.29-1.17*S(1.665,2.643,elapsed)+2.97*S(5.76,7.66,elapsed)
   }else angle=-.82-1.14*S(2.37,3.83,elapsed)+1.91*S(4.9,6.68,elapsed)
 }
 else if(role==='welcome'){let face=idx===10?(id===1?S(.206,1.254,elapsed):S(.762,1.976,elapsed)):idx===15?1:0;angle=id===1?1.486-.728*face:-.96+.436*face}
 else if(fresh)angle=theta
 const seek=role==='bridge'&&stopAtBridge>t
 const lookBack=role==='bridge'?S(0,.397,t-passedAt)*(1-S(.836,1.786,t-passedAt)):0
 if(role==='bridge'&&(t-stopAtBridge<.69||lookBack>0)){
   const travel=basketPath(bridgeClock)
   const pathHeading=Math.atan2(travel[2],-travel[3])
   let pause=S(.116,1.142,t-spokenAt)*(1-S(-.421,.681,t-stopAtBridge))
   // On the return trip a visitor can also greet the carrier from behind.
   // The shortest turn is relative to his heading, including the return leg.
   let delta=diffAngle(theta,pathHeading)
   if(t-spokenAt<.22||a.responseSide==null)a.responseSide=Math.sign(delta)||1
   if(abs(delta)>2.68)delta=abs(delta)*a.responseSide
   // Carry the load past the visitor in three-quarter profile. Weight
   // and feet stay on the tread even when the head turns for a second look.
   const side=a.responseSide||-1
   const fold=max(-.683,min(.683,delta*.451))
   angle=pathHeading+(fold+.133*side)*pause+.513*side*lookBack
 }
 // The head turns before the shoulders. Seated people keep their weight on the chair.
 let diff=diffAngle(theta,angle)
 if(!seated&&resting&&dist<4.45&&['host','welcome'].includes(role))angle+=max(-.84,min(.84,diff))*.72*(1-S(2.46,4.45,dist))
 if(attend>0&&!seated&&role!=='bridge'&&!escort){
   let amt=role==='walk'?1:.58
   let delta=diffAngle(theta,angle)
   if(role==='walk'){
     if(abs(delta)>2.82)delta=abs(delta)*(a.callSide||1)
     // Finish turning back to the path just before the next foot leaves.
     amt*=1-S(.97,.17,a.talkUntil-t)
   }
   angle+=attend*amt*max(-2.96,min(2.96,delta))
 }
 if(role==='walk'&&attend<.017&&a.course!=null&&!fresh){
   // Keep looking up the path through the last small correction step.
   const diff=diffAngle(angle,a.course)
   angle=a.course+diff*S(.106,.527,walkRate)
 }
 let delta=diffAngle(angle,a.turn||0)
 if(fresh){a.turn=angle;a.spin=0}
 else if(role==='host'&&escort){
   const desired=max(-2.764,min(2.764,delta*7.581)),a0=a.spin||0
   a.spin=a0+max(-10.236*dt,min(10.236*dt,(desired-a0)*(1-exp(-14*dt))))
   a.turn+=dt*a.spin
 }else if(role==='walk'){
   const rate=id===18?1.676:3.74
   const goal=max(-rate,min(rate,delta*(id===18?7.693:12.72)))
   let spin=a.spin||0
   const limit=dt*(kind==='kid'?24.76:id===18?6.856:17.8)
   spin+=max(-limit,min(limit,(goal-spin)*(1-exp(-21.16*dt))))
   a.turn+=dt*spin;a.spin=spin
 }else{
    const limit=role==='bridge'?2.93:3.95
    a.turn+=Math.sign(delta)*min(abs(delta)*(1-exp(-7.5*dt)),dt*limit)
    a.spin=0
 }
 a.step=idx;a.wasHidden=false
 root.position.set(X,Y,-D);root.rotation.y=a.turn
 if(checking)return
 const sight=diffAngle(theta,a.turn),near=1-S(2.5,5.5,dist),canSee=1-S(.85,1.83,abs(sight))
 const view=diffAngle(theta,yaw)
 const behind=dist>1.53&&abs(view)>Math.atan(cam.aspect*Math.tan(cam.fov*PI/360))+.094+.796/dist
 if(behind){if(a.avatar)a.avatar.rig.visible=false;a.away=true;return}
 if(!a.avatar)fitResident(a)
 let {avatar}=a
 avatar.rig.visible=true
 const reset=fresh||a.away||a.renderTime==null
 const deltaTime=reset?dt:t-a.renderTime
 if(!reset&&deltaTime<=.00001)return
 // A moving pelvis and the plant solver have to share the same clock.
 // Skipping the whole rig at 48/60 Hz left the planted foot moving with
 // the root every other frame. Only throttle stationary or distant people.
 const inStride=walkRate>.027||avatar.walk>.017||Math.abs(a.spin||0)>.064||escort&&id===0
 const reach=inStride?13.61:5.41
 if(a!==closeView?.a&&!reset&&dist/size>reach&&deltaTime<(dist>16?.073:inStride?.028:dist>9?.047:.0322))return
 a.away=false;a.renderTime=t
 let interest=max(engaged?.82:0,near,a===closeView?.a?.917:0)*canSee
 if(!resting)interest*=.61
 interest=max(interest,attend*canSee)
 if(seated&&role==='dinner'&&!engaged)interest*=.56
 let attention=max(-.66,min(.66,sight))*interest
 if(!engaged&&seated&&role==='dinner')attention+=X<0?.21:-.18
 let eye=Y+1.506*size-(seated?.318:0),target=cam.position.y
 let tilt=max(kind==='kid'?-.55:-.307,min(.29,Math.atan2(eye-target,max(.74,dist))))*interest+.046*(1-interest)
 if(kind==='kid')tilt-=.085*max(interest,reply)
 let wave=0,bow=0,voice=0
 const gesture=(at,dur)=>S(at,at+.66,elapsed)*(1-S(at+dur,at+dur+.86,elapsed))
 if(engaged){
  voice=S(.18,1,elapsed)*(1-S(7,10,elapsed))
  if(role==='host'&&[10,15].includes(idx)){
   const start=idx===10?1.18:.46
   bow=S(start-.18,start+.687,elapsed)*(1-S(start+1.13,start+2.137,elapsed))
   wave=0
   voice*=1-.88*bow
   if(idx===10&&answered>=0){
     const u=t-answered
     voice*=1-S(0,.223,u)
     voice+=.583*S(3.461,3.976,u)*(1-S(5.153,6.52,u))
     tilt+=.071*S(.24,.711,u)*(1-S(.81,1.47,u))
   }
  }else if(role==='host'&&seated){
   wave=0
   if(idx===14){tilt+=.17;voice*=.27}
  }else if(role==='judge'){wave=0}
  else if(role==='scholar'){tilt+=.15*(1-S(.34,1.76,elapsed))}
  else if(role==='search'){
    if(id===9){wave=S(.017,1.226,elapsed)*(1-S(1.926,3.084,elapsed));tilt-=.1*wave}
    voice*=.25;attention+=.308*sin(elapsed*1.973+id*2.437)
    tilt+=.121*sin(elapsed*1.98)*S(5.13,7.24,elapsed)
   }
  else if(role==='dinner'){wave=0;voice*=.36}
 }
 if(seek){
  const sec=t-spokenAt-.271
  wave=.879*S(.204,.96,sec)*(1-S(1.24,2.037,sec))
  tilt+=.129*Math.exp(-sq((sec-.78)/.36))
  voice=.43*S(.4,.86,sec)*(1-S(1.32,1.78,sec))
 }
 if(role==='guard'&&idx===17){
   let mark=elapsed-(id===6?0:.57)
   tilt+=.247*S(1.15,1.69,mark)*(1-S(1.96,2.57,mark))
   attention+=Math.sign(-13-X)*.26*(1-S(1.79,2.44,mark))
 }
 if(id===2&&idx===10)voice=.27*gesture(1.8,1.51)
 if(id===0&&idx<10&&resting&&dist>3.45){
   wave=0
   voice=.66*S(-.12,.59,sin(.92*t))
   attention=-.19+.078*sin(t)
 }
 if(id===1&&idx<10&&dist>3.6){
   tilt=.042+.068*S(.39,.97,sin(.92*t+.93))
   voice=.45*S(.22,.81,-sin(.92*t))
 }
 const work=role==='walk'?(a.work||0)*(1-attend):0
 if(work>0){
  // The gaze anticipates a task or rests momentarily on a companion.
  const localTilt=id===16?.183:id===12?.384:id===15?-.048:id===13?.217:id===18?.101:.065
  tilt+=(localTilt-tilt)*work
  const look=id===12?.176:id===11?.31:id===13?-.371:id===16?.115:id===15?.019:id===14?-.122:.237*sin(t*1.21+a.phase)
  attention+=work*(look-attention)
 }
 if(id===3&&idx===12&&engaged){
   tilt+=.051*gesture(1.21,1.23)
   voice=.77*gesture(.37,4.4)
 }
 if(id===1&&reply>0)bow=.433*reply
 const action=reactions(id,idx,elapsed,t,attend,escort,Math.min(1,walkRate/.59),dist,work)
 gathering.respond(id,a,action,t,a.turn,X,D,Math.min(1,walkRate/.59),attend)
 if(a.sceneTask==='gather'&&walkRate<.236||a.sceneTask==='peek'){
   const toward=max(-.61,min(.61,sight))
   interest=max(interest,.861*canSee)
   attention+=.822*(toward-attention)
 }
 if(role==='bridge'){
    // Recognition precedes the raised hand. The expression outlasts
    // the wave, then relaxes as he looks back at the next tread.
    const u=t-spokenAt,remaining=stopAtBridge-t
    const stop=S(-.071,.523,remaining)
    const notice=S(.094,.474,u)*(1-S(.493,1.323,u))*stop
    const welcome=S(.323,1.694,u)*(1-S(3.019,4.565,u))*stop
    const past=S(1.683,2.311,u)*(1-S(2.722,3.588,u))*stop
    action.brows+=.172*notice+.051*past
    action.smile+=.316*welcome+.066*past-.034*notice
    action.roll+=.023*notice-.033*past
    action.down-=.027*notice
    const returnToPath=S(-.693,.24,-remaining)*(1-S(.499,1.499,-remaining))
    action.down+=.048*returnToPath
    const side=a.responseSide||-1
    const balance=S(.036,.795,u)*(1-S(-.176,.644,-remaining))
    const lift=S(.11,.483,u)*(1-S(.92,1.519,u))
    action.drop=max(action.drop,.695*returnToPath)
    action.roll+=.038*balance+.024*lift
    action.turn+=side*(.119*balance+.209*lookBack)
    action.lean+=.052*lift-.041*lookBack
    action.glance+=side*.591*lookBack
    action.brows+=.143*lookBack
    action.down-=.058*lookBack
    action.smile+=.191*lookBack+.106*reply
    action.drop=max(action.drop,lookBack)
    if(reply>.001){wave=max(wave,reply*.678);voice=max(voice,.491*reply)}
 }
 attention=max(-.76,min(.76,attention*(1-action.drop)+action.glance))
 tilt+=action.down
 voice=max(voice,action.talk)
 wave=max(wave,action.wave)

 if((id===11||id===12||id===16)&&!a.sceneTask&&interest>.18){
  let w=sin(t*1.11+a.phase)
  wave=S(.25,.93,w)*S(.15,.45,interest)*(1-work)
 }
 if(reply>0&&role!=='bridge'){
   const sec=t-a.calledAt
   const nod=reply*Math.exp(-sq((sec-1.14)/.419))
   tilt+=.131*nod
   voice=max(voice,.47*reply)
   if(role==='host'&&!seated&&!escort)bow=max(bow,reply)
   else if([2,4,5,9,10,11,12,13,14,15,16].includes(id))wave=max(wave,reply*(kind==='kid'||id===16?.987:.76))
 }
 const phoneme=id!==0&&a===speakingTo&&neighbours.playing?neighbours.sample():null
 const word=phoneme?respondToWords(phoneme,lines[phoneme.name]):null
 // In the fog the two men are trying to recover a trail. Suppress the
 // customary greeting smile and let their eyes search across the water.
 if(role==='search'){
    action.smile-=(id===10?.279:.226)*(.37+.63*interest)+.123*reply
    action.think+=.109*interest
 }
 if(visitMode?.a===a&&a.role==='walk')wave*=1-.98*S(1.56,2.791,t-a.calledAt)
 if(word){
    action.smile+=word.smile;action.brows+=word.brows;action.roll+=word.roll
    action.turn+=word.turn;action.lean+=word.lean;action.think+=word.think
    action.words=word
    wave=max(wave*.397,word.hand*(1-S(.04,.497,walkRate)))
 }
 if(id===11||id===12||id===13||id===16){
   // The prop stays in the gripping palm. Keep the separate reach,
   // measuring and framing envelopes continuous on a skipped line.
   const cue=a.phrase??={prepare:0,stretch:0,room:0}
   const ready=id===16&&visitMode?.a===a&&visitMode.pending&&!scripted.muted
   if(word||ready){cue.endAt=null;cue.seen=t}
   else if(!cue.endAt&&t-cue.seen<.25){
     cue.endAt=t
     cue.endPose=[cue.prepare,cue.stretch,cue.room]
   }
   for(const [j,k] of ['prepare','stretch','room'].entries()){
     const goal=ready&&k==='room'?1:word?.[k]||0
     const rate=k==='room'?(goal>cue[k]?5.89:3.08):goal>cue[k]?13.18:9.61
     const elapsed=t-cue.endAt
     // A finished sentence releases the hands before the face is
     // reframed. No jump in zoom velocity at the end of the audio.
     if(!reset&&cue.endAt&&elapsed<1.65){
       cue[k]=cue.endPose[j]*(1-S(j===2?.32:j===0?.105:.013,j===2?1.616:j===0?.89:.675,elapsed))
     }else if(reset)cue[k]=goal
     else{
       const change=(goal-cue[k])*(1-exp(-rate*deltaTime))
       cue[k]+=k==='room'?max(-1.33*deltaTime,min(1.47*deltaTime,change)):change
     }
   }
   action.show=cue
 }
 // The wave that brings the visitor closer must not snap into the
 // first viseme's hand target when the AudioBuffer starts or stops.
 if(id!==0){
   let prev=a.handCue??0
   const speed=kind==='kid'?1.647:id===9||id===17?1.236:1.418
   const step=speed*deltaTime
   a.handCue=reset?0:prev+max(-step,min(step,(wave-prev)*(1-exp(-7.418*deltaTime))))
   wave=a.handCue
 }
 // Pass the world-space eye target, with gaze released for a bow,
 // conversation across the table or a task in progress.
 const eyeLock=interest*canSee*(1-action.drop)*(1-.966*bow)*(1-.86*work)*(id===8?S(.7,1.99,elapsed):1)
 const rinseStage=washing?rinse(t,attend):null
 if(washing){
    washGesture(action,t,rinseStage,max(-1,min(1,sight)))
    tilt=action.down+attend*max(-.231,min(.19,Math.atan2(eye-target,max(.74,dist))))
    attention=action.glance+attend*max(-.757,min(.757,sight))
    voice=.36*reply
    wave=0
 }
 if(id!==0&&(scripted.playing||neighbours.playing))voice=0
 if(phoneme){
   voice=phoneme.amp*.524
   if(a.turn!=null&&canSee>.31){
     const listen=S(.05,.584,phoneme.sec)*(1-S(.48,1.13,abs(sight)))
     attention+=(cl(sight/.74*.5+.5)*1.48-.74-attention)*.48*listen
   }
 }
 if(word){
   attention+=word.head
   tilt+=word.tilt
 }
 if(id!==0&&visitMode?.a===a&&!phoneme)voice=0
 const thought=role==='search'?.413:role==='judge'?.146:idx===14?.243*interest:role==='scholar'?.181:work*.091
 avatar.detail(a===closeView?.a?0:dist/(size*(closeView?1:min(1.927,zoom))))
 avatar.update({X,D,Y,phoneme,viewer:cam.position,rinse:rinseStage,eyeLock:washing?attend*canSee:eyeLock,closeAge:closeView?.a===a?t-a.focusStart:-1,escort:!!escort,seatApproach,action,thought:action.think+thought,reply,work,workTime:a.restLength-a.pause,age:elapsed,scene:idx,angle:a.turn,floor:floorAt,time:t,dt:deltaTime,dist:a===closeView?.a?min(2.85,dist):dist,velocity:walkRate,attention,tilt,bow,speaks:voice,seated,reset,gesture:wave})
}
function townTime(dt){
 if(!checking&&!onOuterBank(idx)){grassInWind(x,d,t,false);marginBamboo.tick(x,d,t);tendFields(x,d,t);for(let room of interiors)room.tick(t,Math.hypot(x-room.X,d-room.D))}
 let elapsed=moving?.approach?0:visitMode?.a.id===6?min(3.27,t-epoch):t-epoch,atFog=idx===18||idx===20
 scene.fog.color.set(atFog?0xa9bfc5:0x94a5a0);scene.fog.density=atFog?(idx===18?.034:.032):idx===19?.016:.00536
 sky.material.uniforms.mist.value=atFog?.90:0;fx.uniforms.shine.value=0
 if(atFog){sun.intensity=1.123;skyLight.intensity=1.821;fill.intensity=.745}
 for(let room of rooms)room.base.visible=room===rooms[0]||!atFog
 life.visible=!afloat
 gathering.tick(dt,t,idx,x,d,actors,animals)
 if(!checking){
   updateGreeting()
   if(idx>=10&&idx<=15)updateInvitation()
 }
 for(let a of actors){
 let {X,D,root,role,phase}=a,vx=0,vy=-1,speed=0
 let appear=!atFog||role==='search'&&idx===18
 if(role==='search')appear=idx===18
 if(role==='welcome')appear=!atFog&&idx<=15
 if(a.id===3&&idx<=10){X=fordSeat.x;D=fordSeat.d}
 if(role==='host'&&idx===15)D=61.07
 if(role==='host'&&idx>=11&&idx<=14){
  if(escort){
   let pathTime=cl((escort.age-turnTime)/escort.dur)
   const ramp=.076
   let u=(pathTime<ramp?.5*sq(pathTime)/ramp:pathTime>1-ramp?1-ramp-.5*sq(1-pathTime)/ramp:pathTime-.5*ramp)/(1-ramp)
   let p=hostRoute.getPointAt(u),tangent=hostRoute.getTangentAt(min(.999,u+.018))
   // Begin from the actual position at the end of the conversation, including
   // when the player accepts the invitation before the host reaches the road.
   p.x+=escort.dx*(1-S(.0,.183,u))
   p.y+=escort.dd*(1-S(.0,.197,u))
   const safe=Math.hypot(p.x-x,p.y-d)>.738||moving||u===0
   if(safe)escort.age+=dt
   X=p.x;D=p.y;vx=tangent.x;vy=tangent.y
   let towardGuest=S(.97,.9998,u),direction=Math.atan2(vx,-vy)
   // Make eye contact before the first turning step.
   if(escort.age<turnTime+.37)direction=PI*S(.253,1.597,escort.age)
   // Settle toward the table before sitting.
   direction+=diffAngle(0,direction)*towardGuest
   vx=sin(direction);vy=-cos(direction)
   speed=safe&&u>0?hostRoute.getLength()/escort.dur:0
   if(u>=.99999){speed=0;if(escort.age>=turnTime+escort.dur+.179){escort=null;X=0;D=66.21}}
  }else{X=0;D=66.21}
 }
 if(role==='host'&&idx<11){
   let arrive=idx===10?S(.14,1.82,elapsed):0
   X=.122*(1-arrive);D=57.48-.82*arrive;speed=idx===10?.73*Math.sin(PI*cl((elapsed-.14)/1.68)):0
 }
 if(role==='welcome'){
  // One villager has been talking with the elder while another steps down the path.
  let approach=idx===10?(a.id===1?S(.217,1.827,elapsed):S(.93,3.376,elapsed)):idx>10?1:0
  if(a.id===1){X=-1.21-.115*approach;D=57.21+.02*approach;vx=-1;vy=-.34}
  else{X=1.79-.397*approach;D=58.97-1.06*approach;vx=-.32;vy=-1}
 }
 if(role==='walk'||role==='bridge'){
  let kid=a.kind==='kid',u=t*(kid?.868:.43)+phase
  if(role==='bridge'){
   const path=basketPath(bridgeClock)
   if((!moving&&idx===8||idx===9&&moving)&&a.pos&&t-spokenAt>15&&stopAtBridge<t){
    let proximity=Math.hypot(a.pos[0]-x,a.pos[1]-d)
    if(proximity<(moving?4.471:3.324)&&a.pos[1]>d+.75&&path[3]<-.72){
     spokenAt=t+(moving?-.196:0);stopAtBridge=t+(moving?2.574:closeView?.a===a?5.823:2.73);passedAt=-99
    }
   }
   if(passedAt<spokenAt&&t-spokenAt<11&&a.pos&&a.pos[1]<d+.237&&abs(d-a.pos[1])<1.4&&path[3]<-.55){
     passedAt=t
     if(!closeView&&!(a.talkUntil>t))stopAtBridge=min(stopAtBridge,t+.131)
   }
   const sidestep=S(.062,1.316,t-spokenAt)*(1-S(.171,1.836,t-stopAtBridge))
   let proceed=stopAtBridge>t?1-S(.09,1.119,t-spokenAt):S(-.13,.794,t-stopAtBridge)
   const bend=S(7.97,8.81,abs(path[1]-43))
   // At either end, let the walker finish avoiding a crossing before
   // advancing the spline out from under him. On the steps the path
   // remains locked to the tread spacing.
   const lag=a.pos&&!a.wasHidden?Math.hypot(path[0]-a.pos[0],path[1]-a.pos[1]):0
   const delta=bridgePace*proceed*path[4]*(1-.949*bend*S(.117,.463,lag))
   a.onBank=bend>.117
   a.intention=[path[2]*delta,path[3]*delta]
   X=path[0]+Math.sign(path[0])*.258*sidestep*(1-bend);D=path[1]
   vx=path[2]*delta;vy=path[3]*delta;speed=Math.hypot(vx,vy)
   if(abs(D-43)<8.68&&abs(d-D)<3.32&&abs(x-X)<1.113){
    // Start moving to the unused side well before reaching a visitor.
    const gap=abs(x-X)
    const other=cl((1.01-gap)/.547)*S(3.311,1.366,abs(d-D))
    const safe=x>0?min(-.658,x-.966):max(.658,x+.966)
    if(x*X>.01)X+=(max(-.87,min(.87,safe))-X)*other
   }
   bridgeClock+=dt*delta
  }
  else {
   const lane=villagePath(a,dt,t,idx===10&&abs(x)<1.28&&d>50.55&&d<56.184||idx===11&&moving&&d<57.16)
   ;[X,D,vx,vy,speed]=gathering.route(a,lane)
  }
 }
 if(role==='search'){
   if(a.id===9){
    let u=S(2.49,4.93,elapsed)
    X-=.87*u;D+=1.03*u;vx=-.87;vy=1.03
    speed=elapsed>2.51&&elapsed<4.91?.712:0
   }else{
    let u=S(.09,2.44,elapsed)
    X-=.532*u;D-=1.278*u;vx=-.532;vy=-1.278
    speed=elapsed>.12&&elapsed<2.38?.76:0
   }
 }
 if(role==='guard'&&idx===17){
  if(a.id===6){
    const u=visitMode?.a.id===6?0:cl((elapsed-2.687)/6.46),r=.122
    const pace=(u<r?.5*u*u/r:u<1-r?u-.5*r:1-r-.5*sq(1-u)/r)/(1-r)
    const h=dispatch.getPointAt(pace),dir=dispatch.getTangentAt(min(.999,pace+.037))
    X=-13+h.x;D=h.y;vx=dir.x;vy=dir.y;speed=u>0&&u<1?1.06:0
    if(elapsed>=9.18){vx=.12;vy=-1}
  }else{
    let u=S(3.75,5.264,elapsed)
    X-=.122*u;D-=.435*u;vx=-.122;vy=-.435;speed=elapsed>3.76&&elapsed<5.26?.36:0
  }
 }
 if(role==='scholar'&&idx===19){
  let u=S(3.52,5.92,elapsed)
  X-=1.27*u;D-=.173*S(2.36,3.18,elapsed)
  vx=-1;vy=.031;speed=elapsed>3.52&&elapsed<5.92?.734:0
 }
 root.visible=appear&&Math.hypot(x-X,d-D)<28
 if(!root.visible)a.wasHidden=true
 if(root.visible){
 if(!moving&&['host','guard','scholar','welcome'].includes(role)&&Math.hypot(x-X,d-D)<.64&&a.step===idx){
 X=root.position.x;D=-root.position.z;speed=0
 }
 if(['walk','bridge','search'].includes(role)||role==='guard'&&idx===17){
 let q=steer(a,X,D,dt,a.kind==='kid'?.253:role==='bridge'?.382:.353,1.465)
 if(!q){root.visible=false;a.wasHidden=true;continue}
 ;[X,D]=q;if(a.step===idx&&!a.wasHidden&&dt>0){vx=q[2];vy=q[3];speed=Math.hypot(vx,vy)}
 }
 jog(a,X,D,vx,vy,speed,dt)
 }
 }
 if(!checking)laundry.update(actors[3],t,x,d,idx<=10)
 for(let a of animals){
 let dog=!!a.tail
 const call=replyGesture(a,t,Math.hypot(x-a.root.position.x,d+a.root.position.z))
 const hold=a.greeting?S(0,.117,t-a.calledAt)*(1-S(a.talkUntil-.481,a.talkUntil+.724,t)):0
 a.clock=(a.clock??0)+dt*(1-max(hold,call))
 let u=a.clock*(dog?.732:.56)+a.n*1.86,stopTime=u+.873*sin(u)
 let X=a.X+(dog?1.791:.589)*sin(stopTime),D=a.D+(dog?1.24:.711)*cos(stopTime)
 if(dog)[X,D]=gathering.dog(a,X,D)
 if(hold>0){
   X+=(a.greeting[0]-X)*hold
   D+=(a.greeting[1]-D)*hold
 }
 const dist=Math.hypot(x-X,d-D)
 a.root.visible=!atFog&&dist<(dog?24:18)
 if(!a.root.visible){a.wasHidden=true;continue}
 let q=steer(a,X,D,dt,dog?.514:.205,dog?2.16-1.982*hold:.76-.658*hold)
 if(!q){a.root.visible=false;a.wasHidden=true;continue}
 ;[X,D]=q
 let y=floorAt(X,D)
 a.root.position.set(X,y,-D)
 if(checking)continue
 const speed=Math.hypot(q[2],q[3])
 const bearing=Math.atan2(x-X,D-d)
 let direction=speed>.044?Math.atan2(q[2],-q[3]):a.root.rotation.y
 if(call>.1){
    const weight=dog?S(.106,.931,call)*(1-S(.449,1.46,speed)*.57):S(.1,.87,call)
    direction+=diffAngle(bearing,direction)*weight
 }
 const da=diffAngle(direction,a.root.rotation.y)
 const stepTurn=da*(1-exp(-7.1*dt))
 const turn=a.wasHidden?direction:a.root.rotation.y+max(-dt*5.196,min(dt*5.196,stepTurn))
 a.wasHidden=false
 a.root.rotation.y=turn
 const ground=(dx,dz)=>floorAt(X+dx*cos(turn)+dz*sin(turn),D+dx*sin(turn)-dz*cos(turn))-y
 const glance=max(-.846,min(.846,diffAngle(bearing,turn)))
 a.update(t,dt,speed,call,glance,dist,ground,(t-(a.noise??-9))*(a.singing?.tune||1),a.singing?.key,dog?gathering.glanceBack(a):0)
 }
 fogBank();skiff.visible=idx===18;skiff.position.y=.081+.015*sin(t*1.4);skiff.rotation.x=.04*sin(1.62*t)
}
function furniture(X,D){
 if(onOuterBank(idx))return false
 return solid.some(([u,v,w,z])=>(idx!==18&&idx!==20)||abs(u)<6 ? abs(X-u)<w+.215&&abs(D-v)<z+.215:false)
}
function things(X,D){
 if(!onOuterBank(idx)&&(furniture(X,D)||chairs.some(([u,v])=>(idx!==18&&idx!==20||abs(u)<6)&&abs(X-u)<.47&&abs(D-v)<.47)))return true
 return [...actors,...animals].some(a=>a.root.visible&&sq(X-a.root.position.x)+sq(D+a.root.position.z)<sq((a.radius||.37)+.25))
}
// Arrival at a work site and separation from passers-by are both velocity
// problems. Each moving person looks a fraction of a second ahead, chooses
// a side once, then eases sideways before the two contact circles can meet.
function coast(a,X,D,dt,r,cap,present,clear){
 const [u,w]=a.pos
 let warm=a.momentum&&!a.wasHidden
 const kid=a.kind==='kid',bird=!a.role&&!a.tail
 const previous=a.guidance
 let tx=u-X,ty=w-D
 let [ix,iy]=a.intention||(!warm||!previous?[0,0]:[(X-previous[0])/dt,(D-previous[1])/dt])
 a.guidance=[X,D]
 const nominal=Math.hypot(ix,iy)
 const catchup=(a.role?3.626:3.271)*(1-.38*S(.2,.678,Math.hypot(tx,ty)))
 let vx=ix-(tx+ix*dt)*catchup,vy=iy-(ty+iy*dt)*catchup
 if(a.role)cap=min(cap,max(.416,nominal+.36))
 const limits=()=>{
   const norm=min(1,cap/max(.001,Math.hypot(vx,vy)))
   vx*=norm;vy*=norm
 }
 limits()
 const states=warm?a.momentum:[ix,iy]
 const acc=kid?5.46:bird?4.9:a.tail?5.4:3.621
 if(!a.bypass)a.bypass=new Map()
 function avoid(b,bx,bd,radius,motion,penalty=1){
   let nx=bx-u,ny=bd-w
   const length=Math.hypot(nx,ny)
   const memory=a.bypass
   if(length<.00001||length>radius+1.427){memory.delete(b);return}
   nx/=length;ny/=length
   const bxv=motion?motion[0]*.624:0,byv=motion?motion[1]*.624:0
   const forward=(vx-bxv)*nx+(vy-byv)*ny
   const tangent=(vy-byv)*nx-(vx-bxv)*ny
   const gap=length-radius
   if(gap>.779)memory.delete(b)
   const approaching=forward>.031
   if(!approaching&&gap>.058)return
   const margin=radius+(bird?.061:.093)
   const at=min(.738,max(.0,length*forward/(forward**2+tangent**2+.007)))
   const separation=Math.hypot(length-forward*at,tangent*at)
   const weight=1-S(margin-.113,margin+.247,separation)
   if(weight<.001&&gap>.091)return
   let turn=memory.get(b)
   if(!turn||turn*tangent<-.563){
     turn=Math.sign(tangent+.076)||(a.id%2===0?-1:1)
     if(weight>.18)memory.set(b,turn)
   }
   let along=max(.0,forward-max(0,gap-.031)*2.22)
   along+=.14*max(0,forward-along)
   const extra=max(0,.079-gap)*2.76
   const amount=weight*penalty
   const side=amount*turn*max(0,min(cap*.695,nominal*.569+.17)*S(.038,.5,forward)-tangent*turn)
   vx-=nx*(amount*along+extra)+ny*side
   vy-=ny*(amount*along+extra)-nx*side
 }
 avoid(null,x,d,max(.581,r+.336))
 for(let b of present)avoid(b,b.root.position.x,-b.root.position.z,r+(b.radius||.37)+.04,b.momentum,b.tail||b.role||!a.role?1:.816)
 limits()
 // Decelerate into a close turn. A child's stride is much shorter
 // than an adult stride, so a sudden sidestep at full speed carries
 // the pelvis across the inside foot before the other heel can land.
 if((kid||a.id===18)&&warm&&a.turn!=null&&Math.hypot(vx,vy)>.079){
   const corner=abs(diffAngle(Math.atan2(vx,-vy),a.turn))
   const cornerLoad=kid?max(.731*S(.385,1.517,corner),.493*S(1.68,3.545,abs(a.spin||0))):.691*S(.356,1.21,corner)
   const ease=1-cornerLoad
   vx*=ease;vy*=ease
 }
 let u0=states[0],v0=states[1]
 const inertia=1-exp(-dt*(a.role?11.6:9.812))
 const wt=min(inertia,acc*dt/max(.00001,Math.hypot(vx-u0,vy-v0)))
 if(warm){vx=u0+wt*(vx-u0);vy=v0+wt*(vy-v0)}
 // Allow short legs time to brake before the hard boundary. The last
 // sideways correction must not carry the hip across the supporting
 // foot when the path or the player blocks a child's next step.
 if(kid&&warm){
   const speed=Math.hypot(vx,vy)
   const ahead=.134+.088*speed
   if(speed>.353&&!clear(u+vx*ahead,w+vy*ahead)){
     let open=0,wall=ahead
     for(let i=0;i<5;i++){
       const m=(open+wall)*.5
       if(clear(u+vx*m,w+vy*m))open=m
       else wall=m
     }
     const limit=Math.sqrt(.079+2*3.94*speed*max(0,open-.457*dt))
     const trim=min(1,limit/speed)
     vx*=trim;vy*=trim
   }
 }
 if(Math.hypot(vx,vy)<.009)vx=vy=0
 let dx=vx*dt,dy=vy*dt
 if(!clear(u+dx,w+dy)){
  // Clip the last centimetres exactly. A shorter step is preferable to an
  // alternating left/right correction, particularly beside the chickens.
  let cost=1e5,fx=0,fy=0
  for(let s of [1,.581,.32,.091])for(let k of [0,.41,-.41,.85,-.85,1.302,-1.302]){
   let X=s*(dx*cos(k)-dy*sin(k)),Y=s*(dy*cos(k)+dx*sin(k))
   if(!clear(u+X,w+Y))continue
   let d=sq(X-dx)+sq(Y-dy)+.23*(sq(X-u0*dt)+sq(Y-v0*dt))
   if(d<cost){cost=d;fx=X;fy=Y}
  }
  dx=fx;dy=fy
 }
 const ax=dx/dt,ay=dy/dt
 a.pos=[u+dx,w+dy];a.momentum=[ax,ay]
 return [u+dx,w+dy,ax,ay]
}
function steer(a,X,D,dt,r,cap){
 a.radius=r
 if(window.capture&&checking){a.aimX=X;a.aimD=D;a.wall=fixedBlock(X,D)||furniture(X,D)}
 const nearGate=idx===10&&abs(x)<1.1&&d<56.2&&d>50||idx===11&&moving&&d<57.1
 const person=!!a.role
 const keep=nearGate&&D>=51&&D<56.6&&abs(X)<2.782
 if(keep){
   if(!a.aisle||a.wasHidden||a.pos&&abs(a.pos[0])>1.72)a.aisle=Math.sign(a.pos?.[0]||X||(a.n%2?1:-1))
   const side=a.aisle
   const width=(r+(a.tail?.898:person?.983:.854))
   const amount=1-S(.61,1.44,d-D)
   // A child or dog crossing the path sidesteps in advance. Once the
   // visitors have passed, it is free to rejoin the loop behind them.
   let gap=width-side*X
   if(gap>0&&amount>0){
     X+=side*gap*amount
     if(a.pos&&side*a.pos[0]<width){
      D+=(a.pos[1]-D)*amount*.811
      cap=max(cap,person?1.593:a.tail?2.14:1.024)
     }
   }
 }else a.aisle=0
 // A conversation takes a little space. Route passing figures around
 // the actual segment between visitor and speaker. Both endpoints move,
 // so an already encroaching character must be able to step *out*.
 let conversationalGap=null
 const speaker=visitMode?.a||(neighbours.playing?speakingTo:scripted.playing?host:null)
 if(speaker&&speaker!==a&&speaker.root.visible&&a.role==='walk'){
    const sx=speaker.root.position.x-x,sd=-speaker.root.position.z-d
    const L=Math.hypot(sx,sd),ux=sx/L,ud=sd/L
    if(L>.62&&L<6.5){
      const capsule=(u,v)=>{
        const offset=max(.087,min(L+.499,(u-x)*ux+(v-d)*ud))
        return sq(u-x-offset*ux)+sq(v-d-offset*ud)
      }
      const need=r+.241
      const prior=a.pos&&!a.wasHidden?capsule(a.pos[0],a.pos[1]):1e4
      const minimum=min(sq(need),max(0,prior-.000009))
      conversationalGap=(u,v)=>capsule(u,v)>=minimum
      const sidePos=(u,v)=>(u-x)*ud-(v-d)*ux
      const line=(X-x)*ux+(D-d)*ud
      if(line>-.121&&line<L+1.024&&Math.abs(sidePos(X,D))<need+.289){
         const side=Math.sign(a.pos&&!a.wasHidden?sidePos(a.pos[0],a.pos[1]):sidePos(X,D))||1
         const sway=max(0,need+.179-side*sidePos(X,D))*(1-S(L+.478,L+1.024,line))
         X+=ud*side*sway
         D-=ux*side*sway
         if(a.intention&&prior<sq(need+.321)){
           const crossing=min(0,side*(a.intention[0]*ud-a.intention[1]*ux))
           a.intention[0]-=side*crossing*ud
           a.intention[1]+=side*crossing*ux
         }
      }
    }
 }
 const present=[...actors,...animals].filter(b=>b!==a&&b.root.visible)
 let clear=(u,v)=>(!conversationalGap||conversationalGap(u,v))&&!fixedBlock(u,v)&&!furniture(u,v)&&sq(u-x)+sq(v-d)>sq(max(.581,r+.336))&&
 !present.some(b=>sq(u-b.root.position.x)+sq(v+b.root.position.z)<sq(r+(b.radius||.37)+.04))
 if(!a.pos||(a.wasHidden||a.lastScene!==idx)&&!clear(...a.pos)||Math.hypot(X-a.pos[0],D-a.pos[1])>4&&(a.lastScene!==idx||a.wasHidden)){
 a.lastScene=idx;a.pos=null;a.momentum=a.bypass=a.guidance=null
 for(let j=0;j<65;j++){
 let h=Math.ceil(j/16)*.34,u=X+h*cos(j*PI/8),v=D+h*sin(j*PI/8)
 if(clear(u,v)){a.pos=[u,v];break}
 }
 if(!a.pos)return null
 }
 a.lastScene=idx
 if((a.role==='bridge'&&a.onBank||a.role==='walk'||!person)&&(!keep||!moving||a.kind==='kid'&&Math.hypot((a.pos?.[0]||0)-x,d-(a.pos?.[1]||0))>1.37)&&dt>.00001){
    if(keep&&a.intention){
      const projected=1-S(.61,1.44,d-D)
      if(abs(X)<1.43&&X*a.intention[0]<0)a.intention[0]*=1-projected
    }
    return coast(a,X,D,dt,r,cap,present,clear)
 }
 a.momentum=null
 let [u,v]=a.pos,ang=Math.atan2(D-v,X-u),step=min(cap*dt,Math.hypot(D-v,X-u))
 for(let turn of [0,.58,-.58,1.03,-1.03,1.39,-1.39]){
 let dx=step*cos(ang+turn),dy=step*sin(ang+turn)
 if(clear(u+dx,v+dy)){a.pos=[u+dx,v+dy];return [...a.pos,dx/(dt||1),dy/(dt||1)]}
 }
 return [u,v,0,0]
}
if(window.capture)window.checkWalk=(dt=.06)=>{
 let count=0
 checking=true
 let hits=new Set(),sample=()=>{
 if(fixedBlock(x,d)||furniture(x,d))hits.add(idx+" camera "+d.toFixed(2))
 let crowd=[...actors,...animals].filter(a=>a.root.visible)
 for(let [j,a] of crowd.entries()){
 let u=a.root.position.x,v=-a.root.position.z,id=a.role||'pet'
 if(Math.hypot(u-x,v-d)<max(.55,(a.radius||.32)+.25))hits.add(idx+" player "+(a.id??a.n)+" at "+[u,v,x,d].map(n=>n.toFixed(2)))
 if(fixedBlock(u,v)||furniture(u,v))hits.add(idx+' solid '+id+' '+u.toFixed(1)+' '+v.toFixed(1))
 for(let b of crowd.slice(j+1))if(Math.hypot(u-b.root.position.x,v+b.root.position.z)<(a.radius||.32)+(b.radius||.32))hits.add(idx+' '+id+(a.id??a.n)+' '+(b.role||'pet')+(b.id??b.n)+' '+[u,v,b.root.position.x,-b.root.position.z].map(n=>n.toFixed(2)))
 }
 }
 for(let i of [8,9,10,11,12,13,14,15,17,18,19,20]){
 enter(i,true)
 for(let j=0;j<Math.ceil(13.8/dt);j++){t+=dt;updateTravel(dt);townTime(dt);sample();count++}
 }
 checking=false
 return [trunks.length,hits.size,[...hits].slice(0,7),count]
}

const panel=$('panel'),body=$('body'),tabs=$('tabs'),nums='一二三四五'
let idx=0,moving=null,notes=false,marks=0,answers={},selected=0,lastTab=0,artMode=false,inspect=false
marginBamboo=sideGrove(life,walkingSurface,fixedBlock,patches)
const isBoat=i=>i<5||i===16
const cur=()=>rows[idx],button=(el,title,fn,cls='')=>{let b=document.createElement('button');b.textContent=title;b.className=cls;b.onclick=fn;el.append(b);return b}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const hud=$('hud')
let vistaKey=NaN,awaitLight=false,glimpse=-999
const hostQuestion=$('hostQuestion')
let hintStep=-1,answered=-999
const hostButton=$('playHost'),answerButton=$('answerHost')
function sayNow(){
 return idx===10?'ask':idx===11?(escort?(escort.age<4.46?'lead':'threshold'):'drink'):({12:'history',13:'when',14:'sigh',15:'farewell'})[idx]
}
function hearHost(){
 endGreeting()
 const line=sayNow()
 if(!line)return
 clearReply()
 if(!scripted.active)wakeSound()
 if(line==='ask')answered=-999
 if(scripted.active)scripted.begin(line,t)
 hintStep=-1
 updateInvitation()
}
function giveAnswer(){
 endGreeting()
 if(idx!==10)return
 clearReply()
 if(!scripted.active)wakeSound()
 gathering.tell(t)
 answered=t
 scripted.begin('reply',t)
 hintStep=-1
 updateInvitation()
}
answerButton.onclick=giveAnswer
hostButton.onclick=hearHost
function updateInvitation(){
 const distTo=Math.hypot(x-host.root.position.x,d+host.root.position.z)
 scripted.tick(t,distTo)
 const line=sayNow(),age=moving?.approach?0:t-epoch
 const near=host.root.visible&&distTo<(idx===10?4.71:8.28)
 const available=!!line&&(near||!!escort)&&!moving?.approach&&!visitMode&&!speakingTo
 const after=idx===10?1.71:line==='lead'?.083:line==='threshold'?0:idx===15?1.03:.48
 const settled=line!=='drink'||!moving&&!escort
 if(available&&answeredOutside!==idx&&settled&&age>after&&scripted.enabled()&&!scripted.playing&&
       (!scripted.last||line==='threshold'&&scripted.last==='lead'||line==='drink'&&(scripted.last==='lead'||scripted.last==='threshold')))scripted.begin(line,t)
 const playing=scripted.playing
 const ready=scripted.enabled()
 const mode=!available||notes||targetId!=null||!settled&&!playing?0:
         !scripted.active?1:!ready?2:playing?3:scripted.last==='ask'?4:
         scripted.last&&!['lead','threshold'].includes(scripted.last)?5:0
 const text=mode===3?scripted.caption(playing):mode===4?'客从何来呀？':''
 const tag=[mode,text,playing,line].join('|')
 if(hintStep===tag)return
 hintStep=tag
 hostQuestion.hidden=!mode
 if(!mode)return
 hostQuestion.classList.toggle('listen',mode===1)
 hostQuestion.classList.toggle('finished',mode===4)
 hostQuestion.classList.toggle('playing',mode===3)
 answerButton.hidden=mode!==4
 hostButton.hidden=mode===2||mode===3
 hostButton.textContent=mode===1?(idx===10?'听村老说话':'开启对白'):mode===5&&idx===10?'再聊一次':'重听'
 hostQuestion.querySelector('small').textContent=mode===3?(playing==='reply'?'情境对白 · 渔人':'情境对白 · 村老'):mode===4?'村老':(scripted.failed?'情境演绎':'情境对白')
 $('voiceLine').textContent=mode===2?'正在准备对白…':text
}
function endVista(){
 if(!hud.classList.contains("emerging"))return
 vistaKey=NaN
 hud.classList.remove('emerging','river-glimpse')
 for(let key of ['--rim','--letters','--veil'])hud.style.removeProperty(key)
}
function inletCue(z){
 if(!moving?.brook||idx>2||notes||reduceMotion.matches){endVista();return}
 const quiet=S(57.81,49.52,z)*(1-S(35.6,29.66,z))
 const letters=1-S(49.73,45.18,z)*(1-S(37.6,33.45,z))
 if(quiet<.001){endVista();return}
 hud.classList.add('emerging','river-glimpse')
 hud.style.setProperty('--rim',(1-quiet).toFixed(3))
 hud.style.setProperty('--letters',letters.toFixed(3))
 hud.style.setProperty('--veil',(1-.99*quiet).toFixed(3))
}
function vistaCue(){
 const hand=moving?1:1-S(.094,.539,t-glimpse)
 if(hand<=0||idx!==6||notes||reduceMotion.matches){endVista();return}
 const key=Math.round(d*100)+Math.round(hand*100)*1e5
 if(vistaKey===key&&hud.classList.contains("emerging"))return
 vistaKey=key
 hud.classList.add('emerging')
 const hush=hand*S(-8.84,-5.51,d)*(1-S(3.43,5.85,d))
 const text=1-hand*S(-5.552,-2.83,d)*(1-S(1.82,3.72,d))
 hud.style.setProperty('--rim',(1-hush).toFixed(3))
 hud.style.setProperty('--letters',text.toFixed(3))
 hud.style.setProperty('--veil',(1-.87*hush).toFixed(3))
}
function curtain(){
 const active=idx===20&&!notes&&!reduceMotion.matches&&!freeLook&&targetId==null&&zoomGoal<=1
 const inView=hud.classList.contains('at-rest')
 if(!active){
   if(inView){
      hud.classList.remove('at-rest')
      for(let key of ['--rim','--letters','--thought'])hud.style.removeProperty(key)
   }
   return
 }
 const age=t-epoch
 if(inView&&age>6.75&&hud.style.getPropertyValue('--thought')==='1.000')return
 if(!inView)hud.classList.add('at-rest')
 hud.style.setProperty('--rim',(.17+.83*S(2.774,4.46,age)).toFixed(3))
 hud.style.setProperty('--letters',S(.452,2.07,age).toFixed(3))
 hud.style.setProperty('--thought',S(4.692,6.667,age).toFixed(3))
}
function show(){
 let [ch,quote,translation,word,action,,pic]=cur()
 const line=trail.render(moving,notes)
 document.body.classList.toggle('engraving',trail.editing)
 if(line.quote){quote=line.quote;translation=line.translation||translation;word=line.word||word}
 if(idx===6&&awaitLight){
   quote='复行数十步，'
   translation='又向前走了几十步。'
   word='复｜又。数十步｜几十步。'
   if(!moving)line.next='继续出洞'
 }
 if(!(idx===6&&moving))endVista()
 curtain()
 $('pos').textContent='第'+nums[ch]+'章　'+(idx<2?'缘溪行':titles[ch])
 $('track').textContent=String(idx+1).padStart(2,'0')+' / 21'
 const guide=touchUI?(afloat?'摇杆划船 · 滑动环顾':'摇杆行走 · 滑动环顾'):(afloat?'WASD 划船 · 拖动环顾':'WASD 行走 · 拖动环顾')
 $('sub').textContent=line.guide||guide+(!afloat&&idx>=7&&idx<20?' · 轻点人物或景物':' · 点景物读原句')
 $('verse').innerText=quote
 $('story').textContent=line.story||(idx===20?'留下了记号，为什么还是找不到桃花源？':'')
 $('explain').hidden=!notes;$('explain').innerHTML=translation+'<br><strong>'+word+'</strong>'
 $('back').disabled=idx===0&&!moving
 $('next').disabled=false;$('next').textContent=moving?'跳过行进':line.next||action+' →'
 $('note').textContent=notes?'收起注释':'译文注释'
 $('line').style.width=((idx+1)/21*100)+'%'
}
// Crossing a line of text under one's own steam must never reset the
// camera, alter the chosen path, or pull the visitor back to a waypoint.
const triggers=[-bendText,-sight,-8.15,-.726,null,-7.98,18.82,33.874,49.31,54.181]
function readAlong(before,after){
 if((moving&&!moving.brook)||after<=before||idx>9||idx===4)return
 const edge=triggers[idx]
 if(before>=edge||after<edge||idx===9&&abs(x)>1.35)return
 const old=idx
 idx++
 epoch=t
 trail.enter(idx,old)
 gathering.reset(idx,true)
 awaitLight=idx===6
 clearReply();scripted.end();hintStep=-1;answered=-999;hostQuestion.hidden=true
 show()
}
function continueCave(){
 moving={from:d,end:6,age:0,dur:max(2.857,(6-d)*9/17),previous:{x,d,yaw,pitch},resumed:true}
 inspect=false
 clearInput();clearReply();turnZoom(1)
 show()
}
function enter(i,travel=false){
 leaveFaces(true);endGreeting();answeredOutside=-1
 quality.clear()
 glimpse=-999;awaitLight=i===6&&travel&&idx===5
 if(onOuterBank(i)||onOuterBank(idx)){lastLOD.setScalar(9e3);gl.shadowMap.needsUpdate=true;refTime=-1e4}
 if(panel.open)panel.close()
 const previous={x,d,yaw,pitch,drift}
 let prev=idx
 chooseDelta(false)
 const relight=inlet.choose(i<5,t,i===0)
 lakeMat.uniforms.rainAmount.value=0
 trail.enter(i,prev)
 idx=i;epoch=t;scripted.end();gathering.reset(i,travel);answered=-999;hintStep=-1;hostQuestion.hidden=true;escort=null;nearSeat=i===11&&travel&&prev===10?0:1;freeLook=false
 clearReply();clearInput();following=restoreAngle=null;turnZoom(1);lensMove=null;zoom=1
 recheck=-1;updateGazeButton(null)
 for(let a of [...actors,...animals]){
   a.talkUntil=a.calledAt=-99
   if(!travel){
     a.wasHidden=true;a.space=null;a.momentum=null;a.guidance=null;a.bypass=null
     a.pos=null;a.root.visible=false;a.sceneTask=null;a.aisle=0
     if(a.id===11||a.n===8||i===10&&[13,14,18].includes(a.id)){a.pause=a.work=0;a.travel=null;a.departAt=a.stopped=null}
   }
   if(a.role==='guard'||a.role==='search')a.pos=null
 }
 if(i===8||i===9&&prev!==8){
   bridgeClock=-3.407;stopAtBridge=spokenAt=passedAt=-99;actors[17].pos=null;actors[17].wasHidden=true
 }
 inspect=false;moving=null;revealed=0;auto=false;swap(isBoat(i),relight);let goal=rows[i][5]
 marks=trail.count
 moor=glide=0;lastBoat=null;faceStream=false
 if(afloat){
  drift=0;yaw=0;pitch=-.104
  if(travel&&prev<4){
    moving=newVoyage(-dist,-goal,previous.yaw,previous.pitch,previous.drift)
    if(prev===3)moving.dur=max(moving.dur,min(3.8,abs(goal-dist)*.57))
  }
  else dist=goal
 }else{
  d=goal;x=path(d);yaw=i===5?.43:i===6?-.08:i===7?.36:i===8?0:-.4;pitch=i===6?-.18:i===7?-.24:-.064
  if(travel&&prev>=5&&prev<9){
   let start=rows[prev][5]
   let same=i===6&&d<1.8||previous.d>=(i===7?1.8:start-1.32)&&previous.d<goal-.35&&abs(previous.x-path(previous.d))<(prev===8?1.05:.851)
   if(same){;({x,d,yaw,pitch}=previous)}
   else{d=start;x=path(d)}
   let dur=(i===6?9:i===9?10.64:5.49)*min(1,max(.381,(goal-d)/(goal-start)))
   moving={from:d,end:goal,dur,age:0,previous:same?previous:null,resumed:i===6&&d>-9.31}
   if(i===8)bridgeClock-=bridgePace*dur
  }
 }
 if(!afloat&&!moving)placePlayer(i)
 if(i===10&&travel&&prev===9&&previous.d>50.5&&previous.d<54.2&&abs(previous.x)<1){
   ;({x,d,yaw,pitch}=previous)
   moving={approach:true,previous,from:d,end:54.759,age:0,dur:3.18}
 }
 if(i===11&&travel&&prev===10){
   placePlayer(10)
   if(abs(previous.x)<.65&&previous.d>53.81&&previous.d<55.4){x=previous.x;d=previous.d;yaw=previous.yaw;pitch=previous.pitch}
   host.step=11
   escort={age:0,dur:walkInside,dx:host.root.visible?host.root.position.x:.122,dd:host.root.visible?-host.root.position.z-56.67:.81}
   moving={from:d,end:62.07,age:0,dur:turnTime+walkInside+1.257,previous:{x,d,yaw,pitch}}
 }
 show()
}
function step(){
 if(moving){
   if(escort){host.wasHidden=true;scripted.end();hintStep=-1;hostQuestion.hidden=true}
   escort=null;moving.age=moving.dur;updateTravel(0);return
 }
 if(idx===20){openPanel(4);return}
 if(idx===6&&awaitLight){continueCave();return}
 if(idx<2&&dist< -clearing){
   moving=newVoyage(-dist,clearing,yaw,pitch,drift)
   inspect=false;clearInput();clearReply();turnZoom(1);show()
   return
 }
 const order=trail.proceed()
 if(order){trailAct(order,order==='fork'?trail.bank:undefined);return}
 enter(idx+1,true)
}
function updateTravel(dt){
 let m=moving;if(!m)return
 const moment=idx===9&&stopAtBridge>t?S(.536,1.27,t-spokenAt)*(1-S(2.039,3.117,t-spokenAt)):0
 m.age+=dt*(1-.77*moment);let u=cl(m.age/m.dur),v=m.from+(m.end-m.from)*(.6*u+.4*S(0,1,u))
 if(m.approach){d=v;x=.009;yaw=.007;pitch=-.215}
 else if(idx===11){
   // Enter through the same door before he crosses to the left of the screen.
   // The last few metres of the walk are seen from just inside the threshold.
   const q=cl((m.age-1.104)/8.827),r=.126
   const travel=(q<r?.5*q*q/r:q>1-r?1-r-.5*sq(1-q)/r:q-.5*r)/(1-r)
   d=m.from+(m.end-m.from)*travel
   x=.098*sin(PI*q)
   yaw=1.218*S(.352,.577,u)-.489*S(.578,.74,u)-.729*S(.738,.932,u)
   pitch=-.175-.056*sin(PI*u)+.052*S(.179,.31,u)*(1-S(.331,.467,u))
 }
 else if(afloat){
  if(m.brook){
    const before=dist
    dist=u>=1?m.end:-rowTo(m,u)
    const q=1-S(0,min(1.67,m.dur*.53),m.age)
    yaw=diffAngle(m.yaw,0)*q;pitch=-.104+(m.pitch+.104)*q;drift=m.drift*q
    // A skip can cross both of the first two clauses in the same frame.
    while(idx<2&&before<triggers[idx]&&dist>=triggers[idx])readAlong(before,dist)
  }
  else if(!m.tag)dist=v
  else{
    ;({q:dist,drift,yaw,pitch,moor}=trail.tick(m,u))
  }
 }
 else {
  if(idx===6){
   const pause=.611*S(-9.32,-4.28,v)*(1-S(-1.82,6,v))*S(0,.13,u)
   v-=pause*(m.resumed?S(0,.35,u):1)
  }
  d=v;x=path(d)-(idx===9?.32*S(34,39,d)*(1-S(47,51,d)):0)
  yaw=Math.atan((x-path(d+2.8))/2.8)*.8+(idx===6?.27*S(-2,6,d):idx===9?0:0)
  pitch=-.056+.064*S(-7,-2.83,d)-.178*S(-2.212,7,d)+.103*S(24,34,d)
  if(idx===9){
   const passing=actors[17].root
   const dx=passing.position.x-x,dz=-passing.position.z-d
   if(passing.visible&&abs(d-43)<8){
    const look=S(.551,1.931,dz)*(1-S(3.682,6.35,dz))*S(0,.93,m.age)
    yaw+=look*max(-.493,min(.351,Math.atan2(-dx,dz)))*.901
    pitch-=look*.174
   }
   pitch-=.079*S(39.9,44,d)*(1-S(47,51,d))
  }
  if(idx===6){
   const first=S(-5.62,-3.68,d)*(1-S(-2.78,-.21,d))
   pitch-=.081*first+.024*S(-10,-6.8,d)*(1-S(-6,-3,d))
   pitch+=.057*S(-1.66,.316,d)*(1-S(.76,4.62,d))
   yaw+=.046*first
   if(awaitLight&&d>=1.8){awaitLight=false;show()}
   vistaCue()
  }
 }
 if(m.previous){
   let weight=1-S(0,.234,u)
   x+=(m.previous.x-x)*weight
   if(idx===6&&d<2.33){const [left,right]=corridor(d);x=max(left,min(right,x))}
   yaw+=diffAngle(m.previous.yaw,yaw)*weight
   pitch+=(m.previous.pitch-pitch)*weight
 }
 if(idx===9){
  let s=S(.61,1,u)
  pitch+=s*(-.277-pitch)
  d+=s*(50.895-m.end)
 }
 if(u>=1){
  if(m.approach||idx===11)epoch=t
  if(m.tag){marks=trail.count;faceStream=!!m.node}
  moving=null;if(!afloat)placePlayer(idx);show()
 }
}
// Small paths off the narrated route. Each opens on the real person in
// the village, with the same controls, pedestrians and time as the main path.
const rambles=[
 [9,18,.966,-4.09,58.533,-3.074,-.264,'阿婆拄杖'],
 [9,12,.652,4.369,53.153,1.792,-.392,'垂髫拾花'],
 [7,15,.469,-7.862,30.26,-.879,-.219,'田间歇脚'],
 [7,16,.443,6.201,33.827,2.658,-.221,'提篮采花'],
 [9,14,.926,3.882,56.684,.311,-.214,'樵夫归家'],
 [9,13,.774,-5.375,55.797,-.185,-.23,'采桑归来'],
 [8,3,0,-3.612,47.53,1.784,-.397,'溪畔浣衣'],
 [9,11,0,-.908,49.994,.226,-.39,'童子追犬']
]
function doorstep(i){
 const [scene,id,phase,X,D,turn,tilt]=rambles[i]
 enter(scene)
 let a=actors[id]
 a.pos=null;a.travel=phase;a.pause=0;a.work=0;a.stopped=null;a.departAt=null
 x=X;d=D;yaw=turn;pitch=tilt
 if(cam.aspect<.88)pitch-=.049
}
// Each stop is a real position in the story. All camera moves use the
// same occlusion-aware lens, animated eyes and contact solver as free play.
const stops=[
 [1,10,'村口','纺妇',-.42,55.69,.486,-.176],
 [2,10,'村口','村中青年',.57,56.09,-.442,-.098],
 [17,8,'木桥','过桥的菜农',-.033,41.38,-.284,-.096],
 [11,9,'溪边','垂髫男童',7],[12,9,'桃树下','垂髫女童',1],
 [18,9,'村道','白发阿婆',0],[16,7,'桃林','摘花人',3],
 [15,7,'田埂','田间农人',2],[13,9,'桑树下','采桑人',5],
 [14,9,'村道','樵夫',4],
 [3,8,'溪边','浣衣人',6],
 [0,10,'村口','村老',.012,54.759,.009,-.216],
 [3,11,'家宴','女主人',-.261,63.49,.864,-.155],
 [4,13,'家宴','邻翁',.262,63.43,-.759,-.15],
 [5,17,'郡署','太守',-12.73,90.04,.075,-.165],
 [6,17,'郡署','东卫',-14.01,90.08,.59,-.079],
 [7,17,'郡署','西卫',-12.036,90.09,-.585,-.108],
 [9,18,'溪畔','寻路人',-9.93,28.22,-.085,-.169],
 [10,18,'溪畔','随从',-8.28,27.91,-.134,-.071],
 [8,19,'南阳','刘子骥',16.56,77.36,-.116,-.16]
]
const voiceKey=id=>'v'+(id===3&&idx<=10?23:id)
function endGreeting(){
 neighbours.end()
 speakingTo=null
}
function greet(a,sound,repeat=false){
 const key=voiceKey(a.id)
 if(!repeat&&a===speakingTo&&neighbours.playing===key)return
 if(sound&&!neighbours.active)wakeSound()
 scripted.end()
 answeredOutside=idx
 speakingTo=a
 neighbours.end()
 if(sound&&neighbours.active)neighbours.begin(key,t)
 hold(a,lines[key].duration+.68)
}
function hold(a,length){
 if(a.talkUntil<t+.27||a.calledAt==null){
   a.calledAt=t
   a.sourceAngle=a.turn
   a.callSide=Math.sign(diffAngle(Math.atan2(x-a.root.position.x,-a.root.position.z-d),a.turn))||1
 }
 a.talkUntil=max(t+length,a.talkUntil||0)
 if(a.id===17){
    if(stopAtBridge<t){spokenAt=t;passedAt=-99}
    stopAtBridge=max(stopAtBridge,a.talkUntil)
 }
}
function updateGreeting(){
 if(speakingTo){
    const a=speakingTo
    const dist=Math.hypot(x-a.root.position.x,d+a.root.position.z)
    if(dist>8.86&&a.root.visible){endGreeting();return}
    neighbours.tick(t,dist)
    if(neighbours.playing)hold(a,.94)
    if(!neighbours.playing&&a.talkUntil<t&&!visitMode)speakingTo=null
 }
 const mode=visitMode
 if(!mode)return
 const {a,start}=mode
 const age=t-start
 // In a wide visit they can finish the phrase, return to work and walk a
 // few metres. Resume the same route, with its existing footfall solver.
 let wait=true
 if(mode.wide&&!mode.pending&&!neighbours.playing&&!mode.watched&&(a.role==='walk'||a.role==='bridge'||a.id===3&&idx<=10)){
   if(mode.resumed==null){
     mode.resumed=t
     a.talkUntil=min(a.talkUntil??-1,t+.79)
     if(a.id===17)stopAtBridge=min(stopAtBridge,t+.691)
   }
   const X=x-a.root.position.x,D=-a.root.position.z-d
   const radius=Math.hypot(X,D), u=t-mode.resumed
   const angle=Math.abs(diffAngle(Math.atan2(X,D),mode.axis))
   const tooFar=radius>5.59||radius<1.336||angle>.906
   if(u>(a.id===17?1.41:a.role==='walk'?3.681:4.83)||tooFar&&u>.901)mode.watched=true
   else wait=false
 }
 if(wait){
   if(a.id===17)stopAtBridge=max(stopAtBridge,t+1.76)
   if(a.role==='walk'||a.role==='bridge'||a.id===3&&idx<=10)hold(a,1.39)
 }
 if(!mode.focus&&age>.079&&a.avatar?.rig.visible&&a.root.visible){
   mode.focus=true
   if(!closeView)examine(a)
 }
 if(mode.retry&&t>mode.retry&&!closeView&&a.root.visible&&a.avatar?.rig.visible){
    if(clearPortrait(cam,a,rooms,actors)){
      mode.retry=0
      examine(a)
    }else mode.retry=t+.187
 }
 if(mode.pending&&age>1.14){
   mode.pending=false
   if(!scripted.muted)speakHere()
 }
 const name=a.id===0?scripted.playing:neighbours.playing
 const playing=!!name
 const active=a.id===0?scripted:neighbours
 const title=playing?'说话中':!mode.heard?'听对白':a.id===0&&scripted.last==='ask'?'说明来意':'再听一次'
 if(mode.label!==title){
   mode.label=title
   $('sayHere').querySelector('span').textContent=title
   $('sayHere').classList.toggle('talking',playing)
   $('sayHere').setAttribute('aria-label',playing?'停止对白':title)
 }
 const subtitle=playing?active.caption(name):''
 if(subtitle!==mode.sub){
   mode.sub=subtitle
   $('captionHere').textContent=subtitle
   $('captionHere').hidden=!subtitle
   $('sceneHere').hidden=!!subtitle
 }
}
function speakHere(explicit=false){
 const mode=visitMode
 if(!mode)return
 mode.pending=false
 const a=mode.a
 const live=a.id===0?scripted:neighbours
 if(explicit&&live.playing){live.end(false);return}
 if(!live.active)wakeSound()
 if(a.id===0){
   if(scripted.last==='ask')giveAnswer()
   else hearHost()
 }else greet(a,true,true)
 mode.heard=true
}
function leaveFaces(immediate=false){
 const old=visitMode
 if(!old)return
 visitMode=null
 endGreeting();scripted.end()
 // Leaving a portrait must not trigger a different voice behind the player.
 answeredOutside=idx
 const a=old.a
 a.talkUntil=min(a.talkUntil??-1,t+.56)
 if(a.id===17)stopAtBridge=min(stopAtBridge,t+.67)
 if(a.id===6&&!immediate)epoch=t-min(2.523,t-epoch)
 $('visit').hidden=true;hud.classList.remove('visiting')
 if(!immediate){turnZoom(1);show()}
}
function chooseFace(slot,hear=false){
 const n=(slot+stops.length)%stops.length
 const [id,sceneId,place,name,X,D,turn,tilt]=stops[n]
 if(quiet)visibility(false)
 if(D==null)doorstep(X)
 else{
   enter(sceneId)
   x=X;d=D;yaw=turn;pitch=tilt
 }
 if(id===17)bridgeClock=-.785
 if([6,7].includes(id))epoch=t-(id===6?1.428:5.76)
 if(id===9||id===10)epoch=t-7.62
 if(id===8)epoch=t-6.29
 freeLook=true
 const a=actors[id]
 const mode=visitMode={n,a,axis:yaw,wide:false,start:t,focus:false,pending:hear,heard:false,sub:null}
 if(hear&&!scripted.muted&&!scripted.active)wakeSound()
 if(a.role==='walk'||a.role==='bridge'||a.id===3&&idx<=10)hold(a,2.5)
 if(a.role==='walk'){a.calledAt=t-.319}
 const phrase=id===3&&sceneId===8?'其中往来种作':annotation(id,idx,null)[1]
 $('visit').hidden=false
 hud.classList.add('visiting')
 $('placeHere').textContent=place
 $('nameHere').textContent=name
 $('numberHere').textContent=String(n+1).padStart(2,'0')+' / '+stops.length
 $('sceneHere').textContent=phrase
 $('captionHere').hidden=true
 $('captionHere').textContent=''
 $('sceneHere').hidden=false
 $('moveBack').title='上一处 · '+stops[(n+stops.length-1)%stops.length][3]
 $('moveOn').title='下一处 · '+stops[(n+1)%stops.length][3]
 $('choir').title='选择人物'
}
$('streetVoice').onclick=()=>{
 const who=actors[targetId]
 if(who?.id>0){greet(who,true,true);replyTime=t;$('streetVoice').textContent='再听一次'}
}
$('people').onclick=$('choir').onclick=()=>openPanel(5)
$('sayHere').onclick=()=>speakHere(true)
$('moveBack').onclick=()=>chooseFace(visitMode.n-1,true)
$('moveOn').onclick=()=>chooseFace(visitMode.n+1,true)
$('releaseFace').onclick=()=>leaveFaces()
$('sceneHere').onclick=()=>{
 const {a}=visitMode
 openPanel(2,a.id===3&&idx===8?9:annotation(a.id,idx,null)[0])
}

function openPanel(tab,at=idx){
 clearInput();if(quiet)visibility(false);lastTab=tab;tabs.replaceChildren();body.replaceChildren()
 ;['章节','全文','精读','自测','回顾','人物'].forEach((title,i)=>button(tabs,title,()=>openPanel(i),i===tab?'active':''))
 button(tabs,'关闭',()=>panel.close()).style.marginLeft='auto'
 if(!panel.open){
   panel.showModal()
   if(ac?.state==='running')ac.suspend().catch(()=>{})
 }
 if(tab===5){
   body.innerHTML='<h3>桃源人物</h3><section>十九人，二十次相遇。选一处听情境对白，点原句读课文。</section>'
   const grid=document.createElement('div')
   grid.className='visitors'
   if(window.payload.cameos)grid.style.setProperty('--portraits','url("data:image/jpeg;base64,'+window.payload.cameos+'")')
   stops.forEach(([id,scene,place,name],i)=>{
     const b=button(grid,'',()=>chooseFace(i,true),visitMode?.n===i?'active':'')
     const h=document.createElement('small')
     h.textContent=place
     const label=document.createElement('span')
     label.append(h,document.createTextNode(name))
     if(window.payload.cameos){
       const preview=document.createElement('i')
       preview.className='cameo'
       preview.ariaHidden='true'
       preview.style.backgroundImage='var(--portraits)'
       preview.style.backgroundPosition=(i%4)*100/3+'% '+Math.floor(i/4)*25+'%'
       b.append(preview)
     }
     b.append(label)
     if(visitMode?.n===i)b.setAttribute('aria-current','location')
   })
   body.append(grid)
 }
 if(tab===0){
 body.innerHTML='<h3>跟着渔人读完全篇</h3><section>陶渊明 · 东晋　／　五章，二十一处停读<br>点击章节跳转。文字依照原文，场景和人物为艺术想象。</section>'
 titles.forEach((title,j)=>button(body,nums[j]+'　'+title+'　·　'+rows.find(r=>r[0]===j)[1].slice(0,10)+'…',()=>enter(rows.findIndex(r=>r[0]===j)),cur()[0]===j?'opt active':'opt'))
 const walkTitle=document.createElement('h4')
 walkTitle.innerText='村中漫游'
 body.append(walkTitle)
 const options=document.createElement('div')
 options.className='rambles'
 rambles.forEach((r,i)=>button(options,r[7],()=>doorstep(i)))
 body.append(options)
 const stepTitle=document.createElement('h4')
 stepTitle.innerText='故事片段'
 body.append(stepTitle)
 button(body,'忽逢桃林',discover);button(body,'开篇回望',upstream);button(body,'村民与鸡犬',()=>enter(9));button(body,'赴宴',()=>enter(11));button(body,'沿溪留记',()=>enter(16));button(body,'拜见太守',()=>enter(17));button(body,'随行寻路',()=>enter(18));button(body,'刘子骥',()=>enter(19));button(body,'无人问津',()=>enter(20));button(body,'重走出洞一段',emerge)
 quality.controls(body,button)
 const help=document.createElement('section')
 help.innerText=touchUI?'左侧摇杆移动，滑动屏幕环顾。轻点村民或鸡犬打招呼。点「近看神情」观察人物，移动或拖动会退出近景。右上角可拉近视野、开关声音或隐藏文字。':'按 WASD 行走或划船，拖动鼠标环顾。靠近后点人物，或对准人物按 E 打招呼。按 C 近看神情，再按一次还原，移动或拖动也可退出近景。Z 或滚轮拉近视野，H 隐藏文字，R 回到本句。'
 help.innerText+='\n第五章可选岸留记。在树上画出自己的记号，或选山、水、木。回程留意船头朝向的变化。岔路只作情境演绎，原文没有交代为何走失。重新留记请在第 17 句按 R。'
 help.innerText+='\n轻点桃枝、溪水、石壁、村舍或渡口，读一读相关词句。点「读原句」可以看译文和注释。'
 body.append(help)
 const head=document.createElement('details'),notice=document.createElement('pre')
 notice.textContent=$('credits').content.textContent.trim()
 head.innerHTML='<summary>制作与素材</summary>'
 head.append(notice);body.append(head)

 }
 if(tab===1){
 body.innerHTML='<h3>桃花源记</h3><section>〔东晋〕陶渊明　·　点击原句，回到对应场景</section>'
 let hide=false,plist=[]
 let mask=button(body,'背诵练习 · 遮住后半句',()=>{hide=!hide;mask.innerText=hide?'退出背诵练习':'背诵练习 · 遮住后半句';plist.forEach(([a,i])=>{a.textContent=hide?rows[i][1].slice(0,4)+'……　':rows[i][1]});body.querySelector('section').innerText=hide?'先试着背下来，再点提示核对。再点一次可以重新遮住。':'〔东晋〕陶渊明　·　点击原句，回到对应场景'})
 for(let ids of [[0,3],[4,9],[10,15],[16,18],[19,20]]){
 let p=document.createElement('p');for(let i=ids[0];i<=ids[1];i++){let a=document.createElement(i===idx?'mark':'span');a.innerText=rows[i][1];plist.push([a,i]);a.onclick=()=>{if(hide){a.textContent=a.textContent===rows[i][1]?rows[i][1].slice(0,4)+'……　':rows[i][1]}else enter(i)};a.style.cursor='pointer';p.append(a)}body.append(p)}
 }
 if(tab===2){
 rows.forEach(([ch,original,tr,word],i)=>{let a=document.createElement('article');a.id='read'+i;if(i===at)a.className='selected';a.innerHTML='<b style="letter-spacing:0">'+original+'</b><section>'+tr+'</section><section style="color:#a14e31">'+word+'</section>';button(a,'进入场景',()=>enter(i));body.append(a)})
 }
 if(tab===3){
 let [q,opts,correct,why]=tests[selected];body.innerHTML='<section>第 '+(selected+1)+' / 5 题　·　'+titles[selected]+'</section><h3>'+q+'</h3>'
 opts.forEach((o,i)=>button(body,o,()=>{answers[selected]=i;openPanel(3)},answers[selected]===i?'opt active':'opt'))
 if(selected in answers){
 let a=document.createElement('article');a.textContent=(answers[selected]===correct?'答对了。':'再想想。')+why;body.append(a)}
 button(body,'回看原文',()=>enter([3,6,8,13,18][selected]))
 if(selected>0)button(body,'上一题',()=>{selected--;openPanel(3)})
 button(body,selected===4?'查看回顾':'下一题',()=>{if(selected===4)openPanel(4);else{selected++;openPanel(3)}},'active')
 }
 if(tab===4){
 let score=tests.filter((v,j)=>v[2]===answers[j]).length
 body.innerHTML='<h3>后遂无问津者。</h3><section>遇林 → 入洞 → 见村 → 问世 → 迷路</section><article>渔人“处处志之”，后来却“不复得路”。文章写得越具体，最后越让人觉得桃源可遇而不可求。<br><br>想一想，村民为什么叮嘱“不足为外人道也”？如果你是渔人，会把这件事告诉太守吗？</article><h3>自测答对 '+score+' / 5</h3>'
 trail.recap(body)
 tests.forEach(([q,,correct],j)=>button(body,(j in answers?answers[j]===correct?'✓　':'再练　':'待答　')+q,()=>{selected=j;openPanel(3)},'opt'))
 button(body,'重读全文',()=>openPanel(1));button(body,'从头探索',()=>enter(0))
 }
 panel.scrollTop=tab===2?$('read'+at).offsetTop-68:0
}

panel.addEventListener('close',()=>{if(!panel.open&&!document.hidden&&ac?.state==='suspended')ac.resume().catch(()=>{})})
$('back').onclick=()=>enter(max(0,idx-1));$('next').onclick=step;$('note').onclick=()=>{clearReply();notes=!notes;show()}
$('book').onclick=()=>openPanel(1);$('chap').onclick=()=>openPanel(0);$('quiz').onclick=()=>{selected=cur()[0];openPanel(3)}
$('returnScene').onclick=()=>enter(idx)
function stop(){if(moving){if(moving.approach)epoch=t;if(moving.tag)trail.command('cancelMove');moving=null;inspect=true;show()}}
onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||panel.open)return
 if(!e.repeat){
  if(e.code==='KeyH'||e.code==='Escape'&&quiet){visibility(!quiet);return}
  if(e.code==='Escape'){if(visitMode){leaveFaces();return}clearReply();if(trail.editing)trailAct('cancel');turnZoom(1);return}
  if(e.code==='KeyE'&&visitMode){speakHere(true);return}
  if(e.code==='KeyE')hail(innerWidth*.5,innerHeight*.5,true)
  if(e.code==='KeyC'){examine(nearFace);return}
  if(e.code==='KeyZ')turnZoom(zoomGoal>1.08?1:1.57,true)
  if(e.code==='KeyR')enter(idx)
  if(e.code==='Space'&&!e.target.matches?.('button:focus-visible')){
    e.preventDefault()
    if(idx===20&&quiet)visibility(false)
    if(visitMode)chooseFace(visitMode.n+1,true)
    else step()
  }
 }
 if(e.code.startsWith('Arrow')||['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
   e.preventDefault();leaveFaces();stop()
 }
 keys[e.code]=true
}
// Place the bend just off centre on a wide screen and keep the
// misty passage inside the much narrower portrait field of view.
function upstream(){enter(0);yaw=PI+.112*S(.61,1.7,cam.aspect);pitch=-.108}
function discover(){enter(0);step();if(moving?.brook)moving.age=-1.72}
function emerge(){enter(5);step()}
function seeElder(){enter(10);x=.012;d=54.759;yaw=.009;pitch=-.216}
$('outcrop').onclick=()=>{emerge();$('outcrop').blur()}
$('meet').onclick=()=>{if(!scripted.muted&&!scripted.active)wakeSound();seeElder();$('meet').blur()}
function crossBridge(){
 enter(8);x=-.111;d=40.71;yaw=-.318;pitch=-.266
 bridgeClock=-2.771;stopAtBridge=spokenAt=passedAt=-99;actors[17].pos=null
}
$('cross').onclick=()=>{crossBridge();$('cross').blur()}
const readyVillage=['#people','#elder','#bridge','#village','#wash','#chase'].includes(location.hash)
if(window.capture||readyVillage||location.hash==='#ford'||location.hash==='#seek')await wardrobe.all
let lighting=null,litFord=false
window.frameReport=()=>({quality:quality.record,pixels:[rt.width,rt.height,rt.samples],cast:wardrobe.stats,gl:gl.info.programs.length,litFord,light:lighting?.stats,remaining:lighting?.pending()})
if((!window.capture||window.testPrelight)&&!window.noPrelight){
 $('loading').textContent='正在准备光影与人物'
 await new Promise(resolve=>setTimeout(resolve,0))
 lighting=prepareLight(gl,scene,rt.texture.type)
 const begin=performance.now()
 lighting.submit([...mainSet,life])
 // A direct jump to the bridge can show eleven people on the first frame.
 // Fit their delivered meshes while the workers finish the far bank, within
 // the existing startup deadline. Keep late deliveries in the idle queue.
 const plaza=[17,0,1,2,18,12,11,14,13,3,4,16,15]
 const rush=readyVillage
 const studio=touchUI&&!rush?plaza.slice(0,4):plaza
 const until=performance.now()+(touchUI?463:961)
 const layOut=()=>{
   for(const id of studio){
     if(performance.now()>=until||!wardrobe.ready(id))continue
     const person=actors[id]
     fitResident(person)
     // Build a neutral, zero-duration pose before uploading the sleeves.
     // The normal entrance still resets the pose, feet, and gaze.
     const {X,D}=person
     person.avatar.update({X,D,Y:floorAt(X,D),viewer:cam.position,eyeLock:0,closeAge:-1,escort:false,thought:0,reply:0,work:0,workTime:0,age:0,scene:0,angle:0,floor:floorAt,time:0,dt:0,dist:13,velocity:0,attention:0,tilt:0,bow:0,speaks:0,seated:false,reset:true,gesture:0})
     if(id===17||id===0)continue
     const detail=person.avatar.detail
     detail(18)
     lighting.submit([person.root],true)
     if(id===1||id===2||id===11||id===12||id===18){
        detail(6.8)
        lighting.submit([person.root],true)
        if(id===1||id===2){
           detail(2.8)
           lighting.submit([person.root])
        }
     }
     detail.reset()
   }
 }
 layOut()
 if(!wardrobe.hasShore()&&!wardrobe.stats.reason&&performance.now()<until){
   await Promise.race([wardrobe.all,new Promise(resolve=>setTimeout(resolve,until-performance.now()))])
   layOut()
 }
 lighting.stats.studio=wardrobe.stats.assembled.length
 if(wardrobe.hasShore()){
    crossingLost.setup();litFord=true
    lighting.submit([crossingLost.root])
 }
 // These two people cover the most common cloth, skin, hand and hair
 // programs. An offline shortcut and a slow device can arrive out of order.
 for(const index of [17,0]){
   const who=actors[index]
   if(!who.avatar&&!wardrobe.ready(index))continue
   fitResident(who)
   lighting.submit([who.root])
   who.avatar.detail(6.9)
   lighting.submit([who.root])
   who.avatar.detail(2.8)
   lighting.submit([who.root])
   who.avatar.detail.reset()
 }
 while(lighting.pending())lighting.one()
 lighting.relink(surfaceReady)
 // Populate both short-range depth targets and the two shadow variants
 // before the first walk up to another person. No pose is advanced here.
 const subject=actors[0]
 if(subject.avatar){
    const root=subject.root,origin=root.position.clone(),shown=root.visible
    root.position.copy(cam.position).addScaledVector(cam.getWorldDirection(V()),2.54)
    root.position.y-=1.44
    root.visible=true
    updateVisible(scene)
    movingShadow([subject],[],false,false,0,true,2.54)
    root.position.copy(origin)
    root.visible=shown
    movingShadow([],[],false,false,0,false)
 }
 lighting.stats.initial=+(performance.now()-begin).toFixed(1)
}
enter(0)
document.body.classList.add("ready")
function frame(dt){
 if(panel.open)return
 if(t-replyTime>6.2&&targetId!=null&&!neighbours.playing)clearReply()
 if(!closeView){
   if(lensMove){
    const m=lensMove
    m.age+=dt
    const q=S(0,m.duration*(m.restore?.916:1),m.age)
    zoom=Math.exp(m.initial+(Math.log(zoomGoal)-m.initial)*q)
    if(m.age>m.duration+.107)lensMove=null
   }else zoom+=(zoomGoal-zoom)*(1-exp(-8*dt))
 }
 const last=d
 let cruising=!!moving
 updateTravel(dt)
 life.visible=!afloat
 if(afloat){sail(dt);walkSound();return}

t+=dt;let speed=(keys.ShiftLeft||keys.ShiftRight?5.46:2.48)*dt,dx=joyX+(keys.KeyD?1:0)-(keys.KeyA?1:0),dy=joyY+(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)
speed/=max(1,Math.hypot(dx,dy))
yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*1.7
if(cruising){}else if(auto){d+=dt*(1.78+.29*S(-6,-1,d));x=d<0?cx(-d):path(d);yaw=Math.atan((x-(d<-3?cx(-d-3):path(d+3)))/3)*.79+.275*S(-2,6,d);pitch=-.032-.148*S(-3,4,d);if(d>=6)stop()}
else{
let xx=x+speed*(dx*cos(yaw)-dy*sin(yaw)),dd=d+speed*(dy*cos(yaw)+dx*sin(yaw))
dd=max(-19,min(108,dd));xx=min(34,max(-34,xx))
if(dd<2.33){
 let [a,b]=corridor(dd)
 if(xx<a-.168||xx>b+.168)dd=d
 else xx=max(a,min(b,xx))
}
let n=Math.ceil(max(abs(xx-x),abs(dd-d))/.115)
for(let j=n;j>0;j--){
 let nx=x+(xx-x)/j,nd=d+(dd-d)/j
 const clear=(u,v)=>!blocked(u,v)&&(!host.root.visible||sq(u-host.root.position.x)+sq(v+host.root.position.z)>.41);if(clear(nx,nd)){x=nx;d=nd}
 else if(clear(x,nd))d=nd
 else if(clear(nx,d))x=nx
}}
if(!cruising&&(dx||dy)&&idx>=5&&idx<=9){
 readAlong(last,d)
 if(idx===6&&awaitLight&&d>=1.8){awaitLight=false;show()}
 if(idx===6&&d>last+.001&&dy>.05&&d<5.85&&(awaitLight||d>=1.8))glimpse=t
}
if(!cruising&&idx===6&&(t-glimpse<.58||Number.isFinite(vistaKey)))vistaCue()
let e=S(-1.81,.921,d)
walk+=dt*(auto?6:9.315)
let y=floorAt(x,d)

const dining=idx>=11&&idx<=14,nightRoom=idx===17||idx===19
if((dx||dy||keys.ArrowRight||keys.ArrowLeft)&&!moving)freeLook=true
if(dining||nightRoom){
 if(dx||dy)nearSeat*=exp(-dt*3.89)
 if(moving&&idx===11)nearSeat=S(.833,.999,moving.age/moving.dur)
 else if(idx===11&&!freeLook)nearSeat+=(1-nearSeat)*(1-exp(-4.71*dt))
 if(idx===19&&!freeLook&&!following&&zoomGoal<1.03)yaw=.292*S(3.321,6.288,t-epoch)
}
const sitView=(dining?idx===11?.272:.359:nightRoom?.147:0)*nearSeat
cam.position.set(x,y+1.565-sitView+(auto||dx||dy?.022*sin(walk):0),-d);tracking(dt,dx||dy||keys.ArrowRight||keys.ArrowLeft);cam.rotation.set(pitch,yaw,0,'YXZ')
cam.fov=(53-6*S(-9,-3.3,d)+21*S(-.985,2.817,d)-9*S(5.6,13.4,d)-9*S(51,55,d)*(1-S(58,63,d))+11*(1-S(.52,1.14,cam.aspect))+nearSeat*(idx===11?4:idx===13?-16:idx===12||idx===14?-12:idx===19?-7:0))/zoom;cam.updateProjectionMatrix()
fill.intensity=1.031*e*(1-.65*S(60,63,d));lamp.position.copy(cam.position);lamp.intensity=(1-e)*2.49;skyLight.intensity=.129+1.55*e;sun.intensity=4.11
lakeMat.uniforms.stern.value.w=0
fx.uniforms.cave.value=(1-S(-.924,1.281,d))
spill.intensity=(3.16+2.39*S(-3.31,-.239,d))*(1-S(-.92,1.64,d))+.932*(1-S(1.94,6,d))
spill.position.set(-.461-1.13*S(-9,-5.1,d),14.78,7.098-4.066*S(-9,-4.7,d));spill.color.setHex(0xffdfad)
if(d<1){
 lamp.position.z-=.313
 lamp.position.x-=.233
 skyLight.intensity+=.066*(1-e)
}
let home=rooms.find(q=>q.base.visible&&abs(x-q.X)<5.4&&abs(d-q.D)<5.8)
let light=home?(1-S(3.29,5.41,abs(x-home.X)))*(1-S(3.22,5.66,abs(d-home.D))):0
if(light>.001){
 lamp.position.set(home.X-3.71,home.Y+2.36,-home.D+.73)
 lamp.intensity=11.43*light
 lamp.color.setHex(0xffdfbf)
 skyLight.intensity-=.52*light
 fill.intensity+=.39*light
}else lamp.color.setHex(0xffdaa7)
flare.position.copy(cam.position).add(V(-24,37,-84));flare.material.opacity=S(-5,1,d)*(.56-.28*S(6,30,d));sky.position.copy(cam.position);
if(last<-.984&&d>=-.984)revealed=t-dt*(d+.984)/max(.001,d-last)
$('flash').style.opacity=0
cavern.wind(t);driftFlowers(t,cam.position,false,revealed&&!reduceMotion.matches?t-revealed:-99)
townTime(dt);faceCamera(dt);if(idx===20)curtain();drawPassage();walkSound();gl.shadowMap.autoUpdate=false}
if(window.capture) {
 window.channelAtlas=()=>({onInlet,crossSection,advance,distance,inlet,treeSpots,border,navigation,shallow,transforms:lists.transforms,hull,pool,sourceBank,shoreline})
 window.wayfinding=()=>({...trail.state(),dist,moor,drift,motion:moving?.kind,duration:moving?.dur,
    trees:notch.set.map(o=>({side:o.side,index:o.index,z:o.z,center:notch.projected(cam,o),visible:o.snag.visible,lines:o.lines,cut:o.scar?.geometry.index.count}))})
 window.surfacePoint=(i,side,uv)=>notch.projected(cam,notch.get(i,side),uv)
 window.sailLook=(a,p)=>{if(afloat){yaw=a;pitch=p}}
 window.flap=f=>liftBirds(t,f)
 window.placeMap=(w,h)=>readPlace.check(w,h,idx,!afloat&&onOuterBank(idx)?crossingLost.root:null)
 window.replyState=()=>[targetId,replyLine,idx]
 window.doorstep=doorstep
 window.earshot=earshot;window.fieldTrack=fieldTrack;window.audioCheck=()=>[ac?.state,!!soundBed,animals.map(a=>[a.noise,a.singing?.key])]
 window.petPoint=n=>{const a=animals[n],q=a.root.position.clone();q.y+=a.tail?.46:.236;q.project(cam);return [(q.x+1)*innerWidth*.5,(1-q.y)*innerHeight*.5]}
 window.hailPet=n=>{hail(...window.petPoint(n),true);return targetId}
 window.hailActor=(id,off=.27)=>{const q=window.pixel(id,off);if(q)hail(q[0],q[1],true);return targetId}
 window.testLanes=(dt=1/60,seconds=30)=>{
   checking=true
   let rows=[]
   for(let i=0;i<seconds/dt;i++){
    t+=dt;updateTravel(dt);townTime(dt)
    const list=[...actors,...animals].filter(a=>a.root.visible)
    rows.push(list.map(a=>[a.id??100+a.n,a.root.position.x,-a.root.position.z,a.role?a.turn:a.root.rotation.y,a.radius??.36,a.work||0,a.travel||0,a.aimX||0,a.aimD||0,a.wall??false,a.pause||0]))
   }
   checking=false
   return rows
 }
 window.encounterState=()=>({gathering:gathering.phase(),actions:actors.map(a=>a.sceneTask),spokenAt,passedAt,stopAtBridge,t,bridgeClock})
 window.workers=()=>actors.map(a=>[a.id,a.work,a.pause,a.travel,a.course,a.turn,a.avatar?.walk])
 window.portraitInfo=()=>[closeView?.a.id,nearFace?.id,zoom,yaw,pitch]
 window.stage=()=>[targetId,quiet,zoom,marks,escort?.age,idx,t]
 window.inspectPlace=(u,v)=>[floorAt(u,v,true),fixedBlock(u,v),furniture(u,v)]
 window.pets=()=>animals.map(a=>[a.root.visible,...a.root.position.toArray(),a.root.rotation.y])
 window.pixel=(id=17,offset=.24)=>{
  const a=actors[id];if(!a.avatar)return null
  let pt=a.root.position.clone()
  pt.y+=(a.avatar.hip.y+offset)*a.size
  pt.project(cam)
  return [(pt.x+1)*innerWidth*.5,(1-pt.y)*innerHeight*.5,pt.z]
 }
 window.companyVoice=()=>({state:neighbours.sample(),speaker:speakingTo?.id,visit:visitMode?.a.id,last:neighbours.last,playing:neighbours.playing,journal:neighbours.journal,enabled:neighbours.enabled(),active:neighbours.active})
 window.portraitVisit=chooseFace
 window.hostVoice=()=>({state:scripted.sample(),last:scripted.last,playing:scripted.playing,journal:scripted.journal,enabled:scripted.enabled(),active:scripted.active})
 window.checkPose=dt=>{t+=dt;updateTravel(dt);townTime(dt)}
 window.hemData=id=>{
   let a=actors[id],b=a.avatar
   if(!a.root.visible||!b?.rig.visible||b.seated>.025)return null
   let g=b.rig.children.find(o=>o.isMesh&&o.geometry.attributes.position?.count===80*33)?.geometry
   const parts=b.legs.flatMap(({upper,calf},j)=>[upper,calf].map((o,r)=>{
     if(!o.children.length)return null
     o.updateMatrix()
     return {j,r,M:o.matrix.clone().invert().elements}
   }).filter(Boolean))
   if(!g)return null
   return [g.attributes.position.array,parts,b.phase]
 }
 window.drawView=drawPassage
 window.inspectRenderer=()=>({T,corridor,path,laundry,gl,scene,cam,mirror,rt,post,eye,actors,animals,fx,movingShadow,baseStream,creek,groups,mainSet,life,rooms,beyond})
 window.lapCloth=id=>{
   let a=actors[id]?.avatar
   let g=a?.rig.children.find(o=>o.isMesh&&o.geometry.attributes.position?.count===80*33)?.geometry
   if(!g)return null
   return [Array.from(g.attributes.position.array),Array.from(g.index.array)]
 }
 window.metrics=(id=17)=>{
  let a=actors[id],b=a.avatar
  if(!b||!a.root.visible)return null
  a.root.updateMatrixWorld(true)
  let A=o=>o.getWorldPosition(V()).toArray()
  return {id,x:a.root.position.x,y:a.root.position.y,d:-a.root.position.z,turn:a.turn,phase:b.phase,
   head:b.head.head.matrix.clone().multiply(b.head.skull.matrix).toArray(),up:b.head.up,
   chest:b.chest.matrix.toArray(),hip:b.hip.toArray(),walk:b.walk,span:b.span,seated:b.seated,
   feet:b.legs.map(({foot,anchor,ankle,knee})=>[A(foot),foot.rotation.x,anchor,knee.toArray(),foot.rotation.y,foot.matrixWorld.toArray()]),
   hands:b.arms.map(({pivot,hand})=>[hand.morphTargetInfluences.slice(),pivot.quaternion.toArray(),hand.scale.toArray()]),
   prop:[b.cane,b.carry,b.book,b.bowl,b.sprig].filter(Boolean).map(o=>o.matrixWorld.toArray()),
   arms:b.arms.map(({pivot,elbow,wrist,upper})=>[A(pivot),elbow.toArray(),wrist.toArray(),upper.toArray(),V(0,-1,0).applyQuaternion(pivot.quaternion).toArray(),V(1,0,0).applyQuaternion(pivot.quaternion).toArray()])}
 }
 window.cast=()=>actors.map(a=>[a.id,a.avatar?.spec.name,a.root.visible,a.root.position.x,-a.root.position.z,a.turn,a.avatar?.rig.visible,a.avatar?.hip.y])
 window.renderStats=()=>gl.info.render
 window.eye=()=>[...cam.position.toArray(),yaw,pitch,cam.fov]
 window.bridge=()=>actors.find(a=>a.role==="bridge").root.position.toArray();window.info=()=>[idx,dist,d,marks,!!moving];window.gotoLesson=enter;window.visit=(a,b,c=0,p=-.12)=>{x=a;d=b;yaw=c;pitch=p;auto=false;frame(0)}
window.take=(dt=1/24)=>frame(dt);window.testFence=blocked;window.state=()=>[x,d,yaw,auto];}
// Only bind one part at a time. A partially fitted resident stays off
// stage until its joints, face and materials have all been connected.
function warmVillage(){
 if(window.noPrelight)return
 const schedule=window.requestIdleCallback||((fn)=>setTimeout(()=>fn(null),21))
 let resident,bank=litFord,step=0
 const queue=lighting
 const first=[17,0,15,16,14,12,11,1,2,13,18,3,4,9]
 const planned=new Set()
 let prep
 function ahead(){
    if(!prep){
       const n=first.find(i=>actors[i].avatar&&!planned.has(i))
       if(n==null)return false
       planned.add(n)
       const who=actors[n]
       prep={who,steps:who.avatar.detail.prepare()}
    }
    if(prep.steps.next().done){
       const {who}=prep
       if(who.renderTime==null){
         const detail=who.avatar.detail
         for(const distance of [6,18,2.5]){
            if(distance===2.5&&(touchUI||![0,17,1,2].includes(who.id)))continue
            if(distance===6&&(who.id===17||who.id===0))continue
            detail(distance)
            queue.submit([who.root],distance!==2.5)
         }
         detail.reset()
       }
       prep=null
    }
    return true
 }
 function run(){
    if((step++%2===0||!queue.pending())&&(afloat||d<28||panel.open)){
       if((step%5===0||wardrobe.id()==null)&&ahead())return true
       if(resident?.avatar)resident=null
       if(!resident)resident=actors[wardrobe.id()]
       if(resident){fitResident(resident,true);return true}
    }
    if(!bank&&wardrobe.hasShore()){
       bank=true
       crossingLost.setup()
       queue.submit(crossingLost.root.children.filter(o=>!actors.some(a=>a.root===o)))
       return true
    }
    if(queue.pending()){queue.one();return true}
    return !!resident&&!resident.avatar||wardrobe.id()!=null||wardrobe.stats.packed<wardrobe.stats.expected&&!wardrobe.stats.reason||!bank&&!wardrobe.stats.reason&&!wardrobe.stats.bank
 }
 function next(deadline){
    if(!afloat&&d>28&&!panel.open&&!queue.pending()&&wardrobe.id()!=null&&!wardrobe.hasShore()){
       setTimeout(()=>schedule(next),562)
       return
    }
    let progress=true
    if(!deadline||deadline.timeRemaining()>4.65)progress=run()
    if(!progress){queue.finish();return}
    setTimeout(()=>schedule(next),9)
 }
 setTimeout(()=>schedule(next),118)
}
let prev=0
function loop(ms){
 const elapsed=prev>0?ms-prev:0
 if(!document.hidden&&!panel.open){
    if(elapsed>0)quality.tick(elapsed)
    frame(min(.093,elapsed/1000))
    prev=ms
 }else prev=0
 requestAnimationFrame(loop)
}
if(window.capture&&window.testPrelight)warmVillage()
if(!window.capture){
   if(location.hash==='#mist')discover()
   if(location.hash==='#upstream')upstream()
   if(location.hash==='#bridge')crossBridge()
   if(location.hash==='#elder')seeElder()
   if(location.hash==='#people')chooseFace(0)
   if(location.hash==='#cave')emerge()
   if(location.hash==='#ford')enter(20)
   if(location.hash==='#wash')doorstep(6)
   if(location.hash==='#chase')doorstep(7)
   if(location.hash==='#marks')enter(16)
   if(location.hash==='#seek')enter(18)
   if(location.hash==='#village')enter(9)
   loop(0);warmVillage()
 }
})().catch(e=>{console.error(e.stack||e);document.body.classList.remove('ready');document.getElementById('loading').textContent='山境未能载入。请下载完整文件，用支持 WebGL 2 的浏览器打开。'})

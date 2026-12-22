import {neckline} from './nape.js'
import {portraitSculpt} from './relief.js'
import {T,field,skinGeo,attr,posAttr,catalog,maps,mesh,style,sat,K,v,PI,sin,cos,G,S,max,min,group,yarn} from './kit.js'
import {lookAtGuest} from './fixation.js'
import {expressionRig,mouthDetail,joinNormals} from './expression.js'
import {hair,scanHairRoots} from './hair.js'
import {scanned} from './kit.js'
import {mapSkin,crown,livingSkin,livingRelief,portraitEntry} from './portrait.js'
import {gazePair} from './cornea.js'
import {layer,foundation} from './tissue.js'
import {pigment,dermis,cuticle} from './epidermis.js'
import {browParams,shapeBrows} from './brows.js'
import {palmShade,handUniforms} from './palmar.js'
import {lashes} from './eyelid.js'
const {abs,exp}=Math
function faceMaterial(spec){
 let {id,female,kid,age,grey,beard,brow}=spec
 let c=new T.Color().setRGB(.762,.795,.813).multiplyScalar((kid?1.024:female?.946:id===17||id===15?.974:id===14?.937:id===8?1.046:1.041)+.059*sin(id*2.475))
 if(id===18)c.multiply(new T.Color().setRGB(.987,.978,1.082))
 if(female)c.multiply(new T.Color().setRGB(1.013,.969,.951))
 if(kid)c.multiply(new T.Color().setRGB(1.071,1.085,1.048))
 if(id===4||id===8)c.multiply(new T.Color().setRGB(.961,1.006,1.083))
 let shared={faceCue:{value:spec.faceCue},feature:{value:new T.Vector4(female?1:kid?.84:0,kid?1:0,spec.nose,kid?20.95:female?21.26:24.18)},lipAnchor:{value:spec.lipAnchor},profileSeed:{value:id*2.336},eyeLine:{value:new T.Vector2(...catalog.roles[id][1].slice(0,2)).multiplyScalar(1000)},stillNeck:{value:spec.still},creases:{value:female?maps.autumn:maps.old},grain:{value:yarn},weather:{value:age},ruddy:{value:.77+age},whiskers:{value:beard?[.87,0,.92,0,.79,.69,0,.47,.81,.68,.51,0,0,0,.89,.72,0,.815][id]:female||kid?0:.33},...browParams(spec),beardline:{value:spec.lip}}
 const resident=portraitEntry(id)
 if(resident){
   c.setRGB(.919,.918,.925)
   const tone=resident.info.tone||[197,143,115]
   shared.napeTone={value:new T.Color().setRGB(...tone.map(x=>x/255),T.SRGBColorSpace)}
   shared.creases.value=resident.skin
 }
 const mat=style(resident?'tripo-skin':'skin',{map:resident?.skin||(spec.female?maps.spring:maps.young),vertexColors:true,color:c,roughness:.569},shared,'',resident?livingSkin:pigment,resident?'uniform vec3 napeTone;'+dermis:dermis)
 const prepare=mat.onBeforeCompile
 mat.onBeforeCompile=sh=>{
  prepare(sh)
  layer(sh,resident?livingRelief:cuticle)
  sh.vertexShader='uniform mat3 stillNeck;\n'+sh.vertexShader.replace('#include <defaultnormal_vertex>',`
   float collar=(1.-smoothstep(-.111,-.061,position.y))*(1.-smoothstep(.043,.064,position.z));
   objectNormal=mix(objectNormal,stillNeck*objectNormal,collar);
   #include <defaultnormal_vertex>
  `).replace('#include <project_vertex>',`
   vec3 axis=vec3(0.,-.074,-.012);
   transformed=mix(transformed,axis+stillNeck*(transformed-axis),collar);
   #include <project_vertex>
  `)
 }
 return mat
}
let palmMesh=null
export function palmSurface(){
 if(!palmMesh){
  let g=skinGeo('hand','palm','palmAO')
  const wrist=g.attributes.position
  for(let i=0;i<wrist.count;i++){
    // Retain the radius and ulna behind the narrower palm, including
    // when the cloth opens out as an arm reaches away from the body.
    const x=wrist.getX(i),y=wrist.getY(i),z=wrist.getZ(i)
    const shaft=S(-.055,.019,y)
    const bone=G(y+.002,.014)*S(.014,.03,abs(z))
    wrist.setXYZ(i,x*(1+.151*shaft+.033*bone),y,z*(1+.116*shaft+.063*bone))
  }
  g.computeVertexNormals()
  foundation(g,'Palm');joinNormals(g,'hand')
  g.morphAttributes.position=['curl','grip','hand_salute','hand_listen','hand_cup','hand_tool','hand_pinch'].map(k=>posAttr(field(k)))
  const n=g.getAttribute('normal').array,a=g.getAttribute('position').array
  g.morphAttributes.normal=g.morphAttributes.position.map(m=>{
   let temp=new T.BufferGeometry()
   temp.setAttribute('position',attr(a.map((p,i)=>p+m.array[i])))
   temp.setIndex(g.getIndex());temp.computeVertexNormals();joinNormals(temp,'hand')
   return attr(temp.getAttribute('normal').array.map((p,i)=>p-n[i]))
  })
  g.userData.cage='hand';g.morphTargetsRelative=true;palmMesh=g
 }
 return palmMesh
}
export function palm(parent,spec,side){
 palmSurface()
 let m=new T.MeshStandardMaterial({map:spec.female?maps.spring:maps.young,vertexColors:true,color:new T.Color().setRGB(.711,.727,.723).multiplyScalar(spec.kid?1.091:spec.female?.994:[17,15,14].includes(spec.id)?.856:spec.id===0?.943:1.003),roughness:.664})
 if(spec.female)m.color.multiply(new T.Color().setRGB(1.046,.931,.856))
 // Keep the palm's own creases and capillaries, but borrow the same
 // undertone as the back of this person's neck, under the shirt cuff.
 const tone=portraitEntry(spec.id)?.info.tone
 if(tone){
   const [r,g,b]=tone,ref=spec.female||spec.kid?[206,153,125]:[197,142,110]
   const medium=[17,15,14].includes(spec.id)?.918:spec.kid?1.047:.99
   const tint=[r,g,b].map((a,i)=>.32+.68*Math.pow(a/ref[i]/medium,1.78))
   m.color.multiply(new T.Color().setRGB(...tint))
 }
 const swivel=new T.Matrix3()
 m.onBeforeCompile=sh=>{
   layer(sh,palmShade)
   sh.uniforms.forearm={value:swivel}
   sh.uniforms.sunSpots={value:spec.female?maps.autumn:maps.old}
   sh.uniforms.ageAndWork={value:new T.Vector4(spec.age,([2,9,10,13,14,15,17].includes(spec.id)?1:.21),spec.kid?1:spec.female?.8:0,(spec.id*1.633)*side)}
   sh.fragmentShader=handUniforms+sh.fragmentShader
   sh.vertexShader='varying float wristOcclusion; varying vec4 vDigit;\n'+sh.vertexShader
   sh.vertexShader='uniform mat3 forearm;\n'+sh.vertexShader
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
     float bend=smoothstep(-.036,.037,position.y);
     objectNormal=normalize(mix(objectNormal,forearm*objectNormal,bend));
    `)
    .replace('#include <project_vertex>',`
     vDigit=vec4(position,normal.x);wristOcclusion=1.-.67*smoothstep(-.012,.073,position.y);
     transformed=mix(transformed,forearm*transformed,bend);
     #include <project_vertex>
    `)
 }
 m.customProgramCacheKey=()=> 'palm'
 m.userData.roll=swivel
 let hand=mesh(parent,palmMesh,m),s=spec.kid?.82:spec.female?.88:.965
 hand.scale.set(s*side,s,s);hand.morphTargetInfluences[0]=.32
 return hand
}
export function facePattern(role){
 const id=role.id, spec={...role}
 const skull=new T.Group()
 let g=skinGeo('face','P'+id,'A'+id)
 let [ex,ey,ez,gap]=catalog.roles[id][1]
 let fieldData=field('field'+id)
 function depthField(x,y){
  let X=max(0,min(163,x*1000+82)),Y=max(0,min(178,y*1000+129)),i=X|0,j=Y|0,a=X-i,b=Y-j,k=i+165*j+104*49
  return ((1-b)*((1-a)*fieldData[k]+a*fieldData[k+1])+b*((1-a)*fieldData[k+165]+a*fieldData[k+166]))/200000
 }
 let tip=0,high=0
 for(let i=22;i<=49;i++){let z=depthField(0,-i/1000);if(z>high){tip=i;high=z}}
 spec.nose=tip
 const individual=scanned(id)
 const front=individual?depthField:portraitSculpt(g,spec,depthField,ex,ey)
 if(individual){spec.articulate=true;mapSkin(g)}
 spec.faceCue=new T.Vector4()
 spec.still=new T.Matrix3()
 foundation(g,id)
 spec.lipAnchor=new T.Vector2(g.attributes.position.getY(550)*1000,g.attributes.position.getZ(550)*1000)
 spec.lip=-spec.lipAnchor.x-(id===17||id===9?13.65:14.58)
 let base=g.attributes.position.array,AO=g.attributes.color.array
 // Preserve an unbroken neck line when turning.
 let up=0
 for(let j=0;j<base.length;j+=3){
  let h=base[j+1];up=max(up,h)
  if(h<-.056){
   const cut=role.kid?id===12?-.06:-.061:role.female?-.076:-.087
   const width=individual?(role.kid?.03725:role.female?.04317:.0499):(role.kid?.031:role.female?.0409:.0487)
   let z=base[j+2],x=base[j]
   // The jaw ends at a different height on each target. Blend the
   // sternomastoid into the collar before the shoulder vertices start
   // to widen, leaving the mandible free all the way back to the ear.
   const ease=S(cut,cut-(individual?(role.kid?.048:.043):role.kid?.042:.037),h)*(1-S(.021,.061,z))
   // The child target can bring the shoulders up into the neck opening.
   // Fit successive cross-sections independently to an elliptical neck.
   let round=Math.hypot(x,(z+.012)*.938)
   const factor=1-ease*(1-Math.min(1,width/Math.max(round,.001)))
   base[j]=x*factor
   base[j+2]=(z+.012)*factor-.012-.006*ease
   base[j+1]-=(role.kid?.049:.061)*S((role.kid?-.083:role.female?-.096:-.105)-.027,(role.kid?-.083:role.female?-.096:-.105)-.067,h)
   neckline(base,j,role)
  }
 }
 g.computeVertexNormals()
 expressionRig(g,spec,ex);g.userData.cage='face'
 if(individual)return {g,skull,spec,groom:scanHairRoots(skull,spec,front,up),up}
 const groom=hair(skull,spec,fieldData,front,up)
 // The contact shadow is baked into the scalp, not the forehead texture.
 for(let i=0;i<base.length;i+=3){
   let x=base[i],y=base[i+1]-.016,z=base[i+2]+.018
   if(y<-.121)continue
   const theta=Math.atan2(x,z),elevation=Math.atan2(y,Math.hypot(x,z))
   let h=groom.hairline(theta)-elevation
   const back=S(1.26,1.777,abs(theta))
   const strength=(role.grey?.52:.66)*(1-S(1.18,1.56,abs(theta)))+back*(role.grey?.34:.605)
   let a=1-strength*(1-S(-.014,.131+.035*back,h))*(.91+.09*sin(theta*56))
   if(hatTest()) a*=1-.28*S(.088,.19,elevation)
   AO[i]*=a;AO[i+1]*=a;AO[i+2]*=a
 }
 function hatTest(){return spec.hat==='indigo'||spec.hat==='wrap'}
 return {g,skull,spec,groom,up}
}
export function makeHead(parent,role,template){
 const {g,skull,spec,groom,up}=template||facePattern(role)
 const id=role.id,head=group(parent)
 head.add(skull)
 const [ex,ey,ez]=catalog.roles[id][1]
 const talkLips=mouthDetail(skull,g.attributes.position,spec)
 const face=mesh(skull,g,faceMaterial(spec))
 const {eyes,origin:bridgeOfNose}=gazePair(skull,face,spec,ex,ey,ez)
 if(scanned(id))crown(skull,spec)
 else shapeBrows(groom.detail,face,spec)
 const fringe=lashes(groom.detail,face,spec)
 const steer=lookAtGuest(spec,bridgeOfNose,ex)
 let restFrown=0,dilation=2.92
 function pose(time,dt,turn,tilt,roll,attention,smile,talk,curious,dist,work=0,smell=0,watch=null,interest=0,thought=0,indoor=0,stage={}){
  skull.rotation.set(tilt,turn,roll,'YXZ')
  skull.position.set(0,.074,.012).applyQuaternion(skull.quaternion).add(v(0,-.074,-.012))
  skull.updateMatrix()
  spec.still.setFromMatrix4(skull.matrix).transpose()
  groom.detail.visible=dist<5.8;fringe.visible=dist<3.46
  stage.still=spec.still;stage.offset=skull.position
  const view=steer(time,dt,tilt,attention,dist,work,smell,watch,interest,talk,thought,smile,stage)
  const {fix:direct,vertical:lookV,near:vergence,shut:b,lid:shut,apart}=view
  const snap=stage.reset||dt>.251
  const listen=interest*(1-apart)
  let shape=face.morphTargetInfluences
  const quiet=role.kid?.07:.029
  const browCue=.173*S(.41,.988,sin(3.628*time+id))*curious+.082*(1-apart)*interest
  restFrown+=(thought-restFrown)*(snap?1:1-exp(-7*dt))
  const ageOfLook=stage.closeAge??-1
  const greeting=listen*(1-S(.28,1.2,ageOfLook))*S(-.02,.25,ageOfLook)
  const lift=(role.kid?.023:role.female?.086:.101)-.017*role.age+.013*cos(1.804*id)
  // The upper lid follows a catch of attention before the brow relaxes.
  // Full closure still lands on the pre-fitted, animated lower lid.
  const relax=spec.articulate?(id===11?.103:id===12?.068:id===18?-.119:id===17?-.038:id===5?.018:id===3?-.064:role.female?-.027:-.026)+.009*sin(time*2.319+id): -lift
  shape[0]=shut+(relax-.027*listen-.028*curious-.029*greeting+.052*smile)*(1-b)
  shape[1]=.228*curious+.048*sin(time*1.73+id)+browCue+quiet+.163*greeting
  shape[2]=Math.min(.831,smile*(1+.057*sin(time*2.09+id))+.04*interest)*(role.kid?.598:role.female?.78:.97)
  shape[3]=talk
  shape[4]=stage.cues?.round??0
  shape[5]=restFrown+.052*apart
  shape[6]=view.motion*(1-.947*b)
  if(shape.length>7){
    const line=stage.cues?.phoneme
    shape[7]=line?line.wide*.92-.239*line.press:0
    shape[8]=line?line.lift*(1-line.press):0
    shape[9]=line?line.tuck:0
    if(line){
      shape[2]*=1-.47*line.round-.25*line.press
      shape[4]*=1-.83*line.press
    }
  }
  const goalSize=(role.kid?3.16:role.female?2.993:2.832)-.234*role.age+.437*indoor+.162*curious+.036*listen+.066*greeting
  dilation+=(goalSize-dilation)*(snap?1:1-exp(-2.91*dt))
  spec.faceCue.set(max(0,shape[2]),max(0,shape[1]),shape[5],b)
  for(let {eye,pivot,side,update} of eyes){
   const align=vergence
   pivot.rotation.set(lookV+.021*b,direct-side*align,0,'YXZ')
   update(b,dilation,indoor)
  }
  talkLips(talk,shape[2],stage.cues?.phoneme)
  groom.nod(time,shape[2],talk,turn,shape[1],shape[5])
 }
 return {head,pose,face,groom,eyes,skull,up,faceCue:spec.faceCue}
}

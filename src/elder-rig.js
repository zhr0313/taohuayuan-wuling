// Deform the TripoSG elder in the same coordinate system as the speed,
// ground contact and path solvers in actor.js. Bind pose is +Y up, +Z ahead.
import {T,v,group,S,clamp,lerp,sat,PI,sin,cos,exp,min,max,abs,G} from './kit.js'
import {receiveLight} from './keylight.js'

const q=()=>new T.Quaternion(),ease=(a,b,t)=>S(a,b,t),bell=(u,c,w)=>G(u-c,w)
const eyeCenters=[[-.034956,1.53394,.1108],[.033644,1.53474,.1112]]
const baseY=.875
const delta=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
function adaptMaterials(model){
 const painted=new Set(),fine=[],layers=[],channels=[]
 let surface
 model.traverse(o=>{
   if(!o.isSkinnedMesh)return
   layers.push(o)
   // The river pass updates just the visible hierarchy via updateWorldMatrix.
   // Attached SkinnedMesh ordinarily refreshes the inverse in updateMatrixWorld.
   o.updateWorldMatrix=function(p,c){
     T.Object3D.prototype.updateWorldMatrix.call(this,p,c)
     this.bindMatrixInverse.copy(this.matrixWorld).invert()
   }
   o.frustumCulled=false;o.receiveShadow=true;o.castShadow=false
   const strand=['Whiskers','Brows','Beard'].includes(o.name)
   if(strand||o.name.startsWith('Eye')||o.name==='Oral')fine.push(o)
   if(!strand&&!o.name.startsWith('Eye')&&o.name!=='Oral')o.layers.enable(2)
   if(o.name==='Visage'){o.material=o.material.clone();surface=o}
   if(o.morphTargetDictionary){
     for(const [key,i] of Object.entries(o.morphTargetDictionary))channels.push({key,i,w:o.morphTargetInfluences})
   }
   if(painted.has(o.material))return
   const mat=o.material
   painted.add(mat)
   const isHead=o.name==='Visage',eye=o.name.startsWith('Eye'),oral=o.name==='Oral'
   if(mat.map){
     mat.map.anisotropy=4
     mat.normalMap.anisotropy=2
     mat.normalScale.setScalar(isHead?.65:.69)
   }
   if(eye)mat.roughness=.31
   if(strand){mat.roughness=.9;mat.side=T.DoubleSide}
   mat.customProgramCacheKey=()=>isHead?'shan-weng/skin':eye?'shan-weng/eyes':oral?'shan-weng/lips':strand?'shan-weng/strand':'shan-weng/linen'
   mat.onBeforeCompile=shader=>{
     if(isHead){
       shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','vec3 baseSkinNormal=normal;\n#include <normal_fragment_maps>')
     }
     receiveLight(shader,isHead,false)
     const extra=isHead?`
      float nlPortrait = max(0.,dot(normal,normalize(mat3(viewMatrix)*lightBeam)));
      float elderBounce = 1. - max(0., dot(normal,normalize(vViewPosition)));
      float elderFront = .54 + .46*max(0.,dot(normal,normalize(vec3(-.19,.02,1.))));
      outgoingLight += diffuseColor.rgb * vec3(.319,.245,.189) * elderFront * (.79 + .18*elderBounce+.18*nlPortrait);
     `:eye?'outgoingLight=outgoingLight*1.13+diffuseColor.rgb*.459;':oral?'outgoingLight*=.84;':strand?`
      // Clamp extrapolated vertex colours on subpixel fibres in MSAA.
      vec3 pigment=clamp(diffuseColor.rgb,vec3(.041,.034,.027),vec3(.46,.42,.36));
      vec3 softHair=pigment*vec3(.65,.66,.68)+vec3(.009);
      outgoingLight=mix(softHair,clamp(outgoingLight,softHair*.68,softHair*1.51),.49);
     `:'outgoingLight+=diffuseColor.rgb*.074;'
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',extra+`
        if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=diffuseColor.rgb*.76;
        outgoingLight=clamp(outgoingLight,vec3(0.),vec3(9.));
        #include <opaque_fragment>`)
       .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a='+(eye?'.223':isHead||oral?'.386':strand?'.505':'.57')+';')
   }
 })
 let current=-1
 const detail=dist=>{
    const next=dist<3.85+(current===0?.43:0)?0:dist<7.45+(current===1?.53:0)?1:2
    if(next===current)return
    current=next
    for(const o of fine)o.visible=next===0||next===1&&(o.name==='Oral'||o.name.startsWith('Eye'))
 }
 detail.reset=()=>{current=-1;detail(0)}
 detail.prepare=function*(){detail(0);yield;detail(5.3);yield;detail.reset()}
 return {detail,layers,surface,apply:values=>{for(const {key,i,w} of channels)w[i]=values[key]||0}}
}
function direction(a,b,s,pole,thigh,shin){
 // Solve a two-segment chain against a planted ankle. Bias the knee
 // forwards even at almost full extension to avoid a reversed bend.
 const line=v().subVectors(b,a),l=max(.001,line.length())
 line.divideScalar(l)
 const u=(thigh*thigh-shin*shin+l*l)/(2*l)
 const h=Math.sqrt(max(.000025,thigh*thigh-u*u))
 const perp=v(.142*s+pole,0,1)
 perp.addScaledVector(line,-perp.dot(line)).normalize()
 return a.clone().addScaledVector(line,u).addScaledVector(perp,h)
}
function perform(line,frame){
 const {time:t,scene,age,escort}=frame
 const {name,sec:u,amp,rest}=line
 const at=(n,a,b,c,d)=>n===name?S(a,b,u)*(1-S(c,d,u)):0
 const pulse=(n,a,b)=>name===n?bell(u,a,b):0
 const ask=at('ask',-.14,.33,2.64,3.34),listen=at('reply',0,.32,3,3.47)
 const smile=at('invite',.42,1.31,6.84,7.55),guide=at('lead',0,.24,1.04,1.56)+at('threshold',0,.31,2.69,3.29)
 const take=at('drink',0,.48,2.78,3.75),past=at('history',.02,.86,7.78,8.86)
 const when=at('when',0,.4,3.11,3.7),sigh=at('sigh',0,.44,3.3,4.15),bye=at('farewell',0,.6,7.41,8.13)
 const invite=at('invite',3.91,4.97,6.19,7.48)
 const slow=at('lead',-.12,.431,.867,1.546)
 const back=escort?S(1.2,2.43,age)*(1-S(3.29,4.28,age)):0
 const gazeBack=escort?S(1.28,2.11,age)*(1-S(2.89,3.98,age)):0
 const notice=scene===10?S(.02,.481,age)*(1-S(1.072,1.881,age)):0
 const nod=.062*pulse('ask',2.38,.31)-.055*pulse('ask',.54,.29)
  +.077*pulse('reply',1.66,.32)+.045*pulse('reply',2.67,.27)
  +.103*pulse('invite',.84,.38)+.048*pulse('invite',2.46,.404)-.054*pulse('invite',4.59,.287)
  +.055*pulse('threshold',.946,.398)+.085*pulse('drink',.85,.327)
  +.061*pulse('history',3.96,.474)+.042*pulse('history',6.92,.371)
  -.063*pulse('when',2.13,.56)+.116*pulse('sigh',.92,.612)
  +.063*pulse('farewell',1.8,.38)+.049*pulse('farewell',7.1,.55)
 const chin=nod+.041*past+.054*sigh-.022*when+.021*listen-.034*ask
 const arm=invite+.65*take+.41*slow
 const stop=at('farewell',.76,1.56,2.16,3.22)
 const brow=.62*notice+.38*ask+.36*pulse('ask',.5,.244)+.517*when+.44*pulse('invite',.65,.49)+.23*smile+.28*guide+.28*bye
 const knit=.36*past+.52*sigh+.23*bye+.19*when
 const warmth=(scene===10?.166:scene===11?.211:.058)+.24*ask+.54*smile+.29*guide+.44*take+.154*listen+.183*when+.084*bye
 const glance=.114*smile-.145*past-.155*take+.07*when
 const tilt=.048*ask-.022*listen+.041*invite+.036*sigh-.052*when+.029*past
 return {ask,listen,invite,slow,take,past,when,sigh,bye,chin,arm,stop,brow,knit,warmth,glance,tilt,back,gazeBack,notice,guide,smile}
}
function eyelids(t,line,g){
 const n=line.name,u=line.sec
 const close=(x,c,d=1)=>S(c-.073*d,c-.004*d,x)*(1-S(c+.018*d,c+.159*d,x))
 // Blinks belong to a pause, a glance or a change of thought. The small
 // natural stagger between lids is retained on both scripted and idle blinks.
 let cue=0
 for(const c of ({ask:[1.03],reply:[.47,2.83],invite:[1.28,4.02,7.21],lead:[1.37],threshold:[1.797],drink:[1.09],history:[1.83,4.57,7.32],when:[1.13],sigh:[.85,3.89],farewell:[2.79,5.11,7.9]})[n]||[]){
   cue=max(cue,close(u,c,n==='sigh'?1.79:1))
 }
 const period=t%13.91
 const idle=max(close(period,1.19),close(period,6.12,1.1),close(period,9.37),close(period,12.22))
 return max(cue,idle*(n?0:1))
}
export function bindHost(state,model,voice){
 const {rig,hip,chest,legs}=state
 const skeleton={},R={}
 rig.add(model)
 model.traverse(o=>{if(o.isBone){skeleton[o.name]=o;R[o.name]=o.position.clone()}})
 const b=skeleton
 const mat=adaptMaterials(model)
 state.detail=mat.detail
 const eyes=eyeCenters.map(pt=>({pivot:group(b.Head,pt[0]+.002,pt[1]-1.478,pt[2]-.012)}))
 state.head={head:b.Head,eyes,skull:group(b.Head),up:0}
 const limbs=[-1,1].map((s,i)=>{
    const suf=s>0?'L':'R',node=k=>b[k+suf],offset=k=>R[k+suf]
    const arm={side:s,elbow:v(),wrist:v(),upper:v(),pivot:node('Hand'),hand:node('Finger')}
    arm.hand.morphTargetInfluences=[0,0]
    state.arms.push(arm)
    return {s,suf,node,offset,arm,leg:legs[i],swing:0}
 })
 const drive=state.update,values={},knuckle=v()
 let pan=0,elevation=0,lookX=0,lookY=0,lastBlink=0,first=true,lastStep=-1
 state.bound={bones:b,meshes:mat.layers,values}
 state.update=frame=>{
   const t=frame.time
   const line=voice.sample()
   const g=perform(line,frame)
   const {reset,scene,age,dt,action,angle}=frame
   const start=reset||first
   first=false
   if(start){state.footfall=null;lastStep=t-.1}
   const tend=(old,target,rate)=>start?target:lerp(old,target,1-exp(-rate*max(0,dt)))
   const gesture=frame.gesture||0
   // Blend in physical listening and shoulder responses, leaving speech
   // articulation entirely on the audio clock, including mid-line replays.
   frame.speaks=line.amp*.29
   frame.bow=frame.bow*(scene===10?.56:.48)
   drive(frame)
   const {motion:m,walk,seated:sit,phase}=state
   const {roll,yaw}=m.hips, breath=m.breath
   const a=chest.rotation
   const pelvicY=hip.y-(.024+.017*walk)*(1-sit)
   b.Pelvis.position.set(hip.x*.87,pelvicY,hip.z-.018*(1-sit)-.005)
   b.Pelvis.rotation.set(.013+sit*.052,yaw*.84,roll*.84,'YXZ')
   const pelvic=b.Pelvis.quaternion
   let maxDrop=0
   for(const limb of limbs){
      const {s,leg,offset}=limb
      const joint=offset('Thigh').clone().applyQuaternion(pelvic)
      const ankle=leg.ankle.clone()
      ankle.y+=.01045+.006*abs(sin(leg.foot.rotation.x))
      // Carry the true sole position through a change of support. The
      // nominal pivot may be several centimetres ahead of a planted heel.
      const cs=cos(angle),sn=sin(angle)
      let x=frame.X+cs*ankle.x+sn*ankle.z,z=-frame.D-sn*ankle.x+cs*ankle.z
      const pivot=leg.adjust
      if(pivot&&limb.prior&&!start&&!sit&&walk<.33){
        if(pivot!==limb.step){
          limb.step=pivot
          limb.dx=clamp(-.094,.094,limb.prior.x-x)
          limb.dz=clamp(-.094,.094,limb.prior.z-z)
        }
        const hold=1-S(0,pivot.length*.81,t-pivot.clock)
        x+=hold*limb.dx;z+=hold*limb.dz
        ankle.x=(x-frame.X)*cs-(z+frame.D)*sn
        ankle.z=(x-frame.X)*sn+(z+frame.D)*cs
      }
      // Cross the support threshold only after a real swing. A planted
      // foot sliding a few millimetres on a slope cannot make a second sound.
      if(start)limb.air=0
      limb.air=max(limb.air||0,leg.clearance)
      if(leg.clearance<.009){
         if(limb.air>.023&&t-lastStep>.208&&sit<.92){
            state.footfall={t,x,z,side:limb.s,force:S(.021,.075,limb.air)}
            lastStep=t
         }
         limb.air=0
      }
      limb.prior={x,z}
      limb.joint=joint;limb.target=ankle
      const A=b.Pelvis.position.clone().add(joint)
      const len=offset('Shin').length()+offset('Foot').length()
      const margin=len-.011-A.distanceTo(ankle)
      maxDrop=max(maxDrop,.5*(Math.sqrt(margin*margin+.000227)-margin))
   }
   b.Pelvis.position.y-=min(maxDrop,.057)
   for(const {s,node,offset,joint,target,leg} of limbs){
      const A=b.Pelvis.position.clone().add(joint)
      const upper=offset('Shin'),lower=offset('Foot')
      const stretch=max(1,A.distanceTo(target)/(upper.length()+lower.length()-.00032))
      const B=direction(A,target,s,.21*sin(leg.foot.rotation.y),upper.length()*stretch,lower.length()*stretch)
      const orientation=(dir,from,to)=>q().setFromUnitVectors(dir.clone().normalize(),v().subVectors(to,from).normalize())
      const thigh=orientation(upper,A,B),shin=orientation(lower,B,target)
      node('Thigh').quaternion.copy(pelvic).invert().multiply(thigh)
      node('Shin').quaternion.copy(thigh).invert().multiply(shin)
      node('Shin').position.copy(upper).multiplyScalar(stretch)
      node('Foot').position.copy(lower).multiplyScalar(stretch)
      node('Foot').quaternion.copy(shin).invert().multiply(leg.foot.quaternion)
      node('Toe').rotation.x=-min(.246,max(0,leg.foot.rotation.x)*.735)
   }
   const ribTurn=a.y-yaw*.84+.15*g.invite+.258*g.back-.051*g.take+.035*g.ask
   const ribPitch=a.x*.825-.013+.041*g.listen+.024*g.past+.057*g.sigh+.024*g.bye
   const ribRoll=a.z-roll*.84+.021*g.tilt-.031*g.invite
   b.Spine.rotation.set(ribPitch*.468,ribTurn*.452,ribRoll*.46,'YXZ')
   b.Thorax.rotation.set(ribPitch*.532,ribTurn*.548,ribRoll*.54,'YXZ')
   // Arc of the upper arm follows the foot on the opposite side. Forearm
   // and palm settle a fraction later as the supporting side changes.
   for(const limb of limbs){
      const {s,node,leg,arm}=limb
      const left=s>0
      const invite=left?g.invite:0,take=left?0:g.take*(.78+.22*bell(line.sec,.73,.47)+.129*bell(line.sec,2.24,.72)),stop=left?0:g.stop,slow=left?g.slow:0
      // Let each hand settle between phrases. The left opens towards
      // the household on the last clause, after the right has come down.
      const sec=line.sec
      const story=left?.11+.47*bell(sec,5.52,1.33)+.21*bell(sec,7.48,.63)
                      :.18+.41*bell(sec,.97,.74)+.64*bell(sec,3.22,1.09)+.28*bell(sec,6.95,.813)
      const speaking=story*g.past+(left?.31+.46*bell(sec,2.38,.73):.113)*g.when
      const opening=(left?.69:.21)*g.ask+.18*g.listen
      const reach=invite+.68*stop+.37*slow+.31*opening
      const stride=clamp(-.39,.39,leg.ankle.z*1.081)*walk
      limb.swing=tend(limb.swing,stride,16.81)
      const turn=limb.swing
      const idle=.011*sin(1.48*t+s)+.007*sin(2.13*t)+.017*breath
      const hush=(.5+ .5*s)*.39+(.5-.5*s)*.93
      const fold=(1-walk)*(1-sit)*hush*(1-.9*max(reach,g.stop))*(.17+(.79+.09*breath)*g.listen+.55*g.ask+.44*g.smile+.47*g.bye+.28*(1+sin(.68*t+1.22*s)))
      const shoulderUp=.041*fold+.072*reach+.044*speaking+.016*take+.043*gesture+.0063*breath
      node('Clavicle').rotation.set(-.05*reach,-s*(.029*reach+.21*turn),s*shoulderUp,'YXZ')
      let upper=-.032-.17*fold+turn*.886-.332*reach-.083*slow-.283*take-.061*opening-.162*speaking+.026*gesture+idle
      let low=-.172-.383*fold-.404*max(0,-turn)-.065*walk-.805*reach-.193*slow-.698*take-.17*opening-.501*speaking-.72*gesture+idle*1.6
      const float=.008*cos(t*1.113+s)+.007*breath
      let side=.003-.025*fold+.062*abs(turn)+float+.189*invite+.052*stop+.033*opening+.079*slow+.124*gesture
      const settle=.047*sin(PI*sit)
      const sitting=-.423-.135*take-.096*speaking+.039*breath
      upper=lerp(upper,sitting,sit)-settle
      low=lerp(low,-.617-.54*take-.35*speaking-.026*breath,sit)-settle
      side=lerp(side,.106+.044*take,sit)
      // Place relaxed hands on the draped knees. Pronate the palms as the
      // elbows settle, leaving the offering hand free to gesture.
      const support=S(.165,.773,sit)
      const offered=sat(take+.648*speaking)
      const rest=support*(1-offered)
      low-=.45*rest
      upper-=.023*rest
      const upperTurn=s*(.064+.253*invite-.114*speaking+.065*walk)
      const foreTurn=s*(-.142-.148*fold-.143*opening-.515*sit-.079*stop+.111*invite)
      node('UpperArm').rotation.set(upper,upperTurn,s*side,'YXZ')
      node('Forearm').rotation.set(low,foreTurn,s*(.003+.024*speaking+.02*slow),'YXZ')
      const supinate=.155+.83*invite+.48*opening-.946*stop-.61*slow+.792*take+.434*speaking+.19*gesture-.27*sit
      const relax=sat(.36+.48*walk-.61*reach-.14*speaking-.37*take)
      node('Hand').rotation.set(.076+.111*turn+.071*breath-.075*invite-.046*take-.035*rest,s*(supinate-.82*rest),s*(-.042+.056*invite+.037*speaking),'YXZ')
      if(support>0){
         // Forward kinematics in model space. The sleeves stay clear when he
         // leans down to speak or sighs. The palms still follow the breath.
         knuckle.copy(node('Finger').position)
         for(let n=node('Hand');n&&n!==model;n=n.parent)
             knuckle.applyQuaternion(n.quaternion).add(n.position)
         const high=(left?.706:.697)+.126*(1-sit)+.092*offered
         node('Forearm').rotation.x-=clamp(-.14,.47,(high-knuckle.y)*support/.278)
      }
      node('Finger').rotation.set(.043*relax,-.015*s,s*(-.078*relax+.124*reach+.079*take+.039*speaking),'YXZ')
      node('Thumb').rotation.set(-.016*relax,.066*s*reach,-s*(.045*relax-.079*reach),'YXZ')
      arm.hand.morphTargetInfluences[0]=relax;arm.hand.morphTargetInfluences[1]=supinate
   }
   const eyeLock=frame.eyeLock||0
   const nearby=1-S(3.65,6.52,frame.dist)
   const care=sat(nearby*(scene>=10&&scene<=15&&!frame.escort?.71:.21)+eyeLock*.65)
   const vx=frame.viewer.x-frame.X,vz=frame.viewer.z+frame.D
   const targetYaw=delta(Math.atan2(vx,vz),angle)
   const targetPitch=clamp(-.41,.41,Math.atan2(frame.Y+1.511-.33*sit-frame.viewer.y,max(.43,Math.hypot(vx,vz))))
   const lock=care*(1-S(.9,1.66,abs(targetYaw)))
   const realYaw=ribTurn+yaw*.84
   const yawGoal=lerp(m.headPan,targetYaw-realYaw,lock*.85)+.813*g.gazeBack+g.glance+.057*g.notice
   const thinking=.083*g.past+.051*g.sigh+.013*g.listen
   const pitchGoal=lerp(m.pitch,targetPitch-ribPitch,lock*.751)+g.chin+.028*thinking+.04*walk+.028*g.back+.014*breath
   pan=tend(pan,clamp(-.862,.862,yawGoal),9.08)
   elevation=tend(elevation,clamp(-.44,.49,pitchGoal),11.16)
   const rollHead=-.597*a.z+.018*sin(.703*t)+.712*g.tilt-.021*m.listen+.031*(action?.roll||0)
   b.Neck.rotation.set(elevation*.371,pan*.397,rollHead*.396,'YXZ')
   b.Head.rotation.set(elevation*.629,pan*.603,rollHead*.604,'YXZ')
   const scan=.128*(S(.1,.203,(t+.63)%4.68)-S(1.24,1.371,(t+.63)%4.68))
   lookX=tend(lookX,clamp(-.96,.96,lock*(targetYaw-realYaw-pan)*3.1+.98*m.gaze+.31*g.gazeBack-.36*g.past+.181*scan+.043*sin(t*2.3)),27.4)
   lookY=tend(lookY,clamp(-.92,.92,lock*(targetPitch-ribPitch-elevation)*2.45+.13*g.sigh+.26*g.take+.18*walk+.06*sin(t*1.89)),22.39)
   const blink=eyelids(t,line,g)
   const squint=sat(.39*g.warmth+.175*g.sigh+.046*sin(1.59*t))*(1-blink)
   Object.assign(values,{BlinkL:blink,BlinkR:blink*.916+lastBlink*.084,LookX:lookX,LookY:lookY,
     Smile:sat(g.warmth+.039*breath+.026*line.amp+.074*gesture)*(1-.43*line.round),
     BrowUp:sat(.064+.049*breath+g.brow+line.amp*.129),BrowL:.119*g.ask+.246*g.when+.073*g.past,
     Knit:sat(g.knit+.049*walk),Squint:squint,Frown:.296*g.sigh+.23*g.past+.14*g.bye,
     Part:line.part,Wide:line.wide,Press:line.press,Round:line.round,Lift:line.lift,Tuck:line.tuck})
   lastBlink=blink
   b.Jaw.rotation.x=line.jaw
   state.head.up=values.BrowUp
   mat.apply(values)
 }
 return state
}

import {S,lerp,clamp,rand,max,min,sin,cos,exp,abs} from './kit.js'
// Saccades, holds and glances are separate from the neck and jaw animation.
// The endpoints are offsets around the visitor's eyes and mouth, in metres.
export function lookAtGuest(spec,origin,ex){
 const {id,kid,age}=spec
 const R=rand((id+41)*19133)
 let clock=0
 const beats=[]
 for(let j=0;j<31;j++){
   let aside=(j===6||j===13||j===22||j===29)
   let length=R(.403,1.238)*(kid?.758:1)
   let side=j%2===1?1:-1
   if(aside)length=R(.304,.693)
   beats.push({dt:clock,x:side*R(.011,.039),y:j%7===3?R(.042,.084):R(-.008,.009),
      extra:aside?side*R(.073,.134):0,pick:aside?R(.027,.07):0,duration:R(.046,.091)})
   clock+=length
 }
 const span=clock,offset=R(.361,11.933)
 let pan=0,nod=0,converge=.014,tilt0=0
 // Incommensurate blink times keep nearby speakers out of sync.
 const blinkPeriod=(kid?3.873:4.38)+.861*sin(5.371*id)
 const pulse=u=>{
    if(u<0)return 0
    if(u<.079)return S(0,.079,u)
    // Opening has a fast release and a much slower last millimetre.
    return 1-.886*S(.099,.207,u)-.114*S(.167,.285,u)
 }
 let previous=-100
 const result={}
 return function gaze(time,dt,tilt,attention,dist,work,smell,watch,weight,speech,thought,smile,stage) {
   const snap=abs(time-previous)>.25||time<previous||stage.reset
   const t=(time+offset)%span
   let pos=0
   for(let k=1;k<beats.length;k++)if(t>=beats[k].dt)pos=k
   let a=beats[(pos-1+beats.length)%beats.length],b=beats[pos],q=S(.0,b.duration,t-b.dt)
   const mood=stage.reply||0
   const down=stage.bow||0
   const moving=stage.walk||0
   const gazeWidth=1-S(.41,.913,work+down)
   const x=lerp(a.x,b.x,q),y=lerp(a.y,b.y,q)
   const focus=(stage.closeAge??-1)<0?0:S(0,.23,stage.closeAge)*(1-S(1.79,2.96,stage.closeAge))
   const diverted=(1-S(.0,.83,mood))*gazeWidth*(1-.75*speech)*(1-.94*focus)
   const across=lerp(a.extra,b.extra,q)*diverted
   const lower=lerp(a.pick,b.pick,q)*diverted
   const closeWork=work*(id===12||id===16?1:0)
   let target=attention
   let high=.097*tilt+.134*down+.061*moving
   let inward=ex/max(.78,dist)
   if(watch&&weight>.001){
     const point=watch.sub(stage.offset).applyMatrix3(stage.still).sub(origin)
     const toEye=Math.atan2(point.x,point.z)
     const toHeight=-Math.atan2(point.y,Math.hypot(point.x,point.z))
     const keep=min(1,weight*1.137)*(1-S(.429,.776,abs(toEye)))*(1-S(.349,.69,abs(toHeight)))
     target=lerp(target,toEye,keep)
     high=lerp(high,toHeight,keep)
     // Horizontal movement of each eye converges to the same point.
     inward=lerp(inward,ex*point.z/max(.123,point.x*point.x+point.z*point.z),keep)
   }
   const f=(.352+.648*weight)/clamp(.915,2.21,dist)
   target+=x*f*(1-.47*focus)+across+.0027*sin(time*3.17+id)
   high+=y*f*(1-.57*focus)+lower+.0026*cos(time*2.82+1.13*id)
   high+=.047*thought-.014*weight-.016*focus
   target=lerp(target,id===12?.116:.028,closeWork)
   high+=closeWork*(id===16?.184:.214)
   let sec=stage.age||0
   if(id===8)high+=.12*(1-S(.67,1.87,sec))
   if(id===3&&stage.scene===12)high+=.096*S(0,.39,sec)*(1-S(.789,1.37,sec))
   if(id===17)high+=.069*moving*(1-S(.15,.752,weight))
   if(id===0&&stage.scene===11&&stage.escort)target+=.087*stage.action.glance
   const words=stage.action?.words
   if(words){
     // Once the head catches up the iris is nearly centred in its socket.
     target+=.792*words.eyeX
     high+=.782*words.eyeY
   }
   let goal=clamp(-.372,.372,target),pitch=clamp(-.304,.322,high)
   const dtOK=clamp(.0,.124,dt)
   let deltaTilt=dt>0&&!snap?(tilt-tilt0)/max(.009,dt):0
   tilt0=tilt
   // Vestibulo-ocular compensation prevents a bobbing torso from shaking
   // the pupil off its target. Gaze moves ahead of a normal head turn.
   pan=snap?goal:lerp(pan,goal,1-exp(-42*dtOK))
   nod=snap?pitch:lerp(nod,pitch-clamp(-.027,.027,deltaTilt*.017)*weight,1-exp(-31*dtOK))
   converge=lerp(converge,clamp(.003,.063,inward),snap?1:1-exp(-13.26*dtOK))
   let stamp=(time+.57*id+blinkPeriod*.327)% (3*blinkPeriod)
   let shut=max(pulse(stamp),pulse((stamp-blinkPeriod*.858)/1.062),pulse((stamp-blinkPeriod*2.057)/.91))
   if(id%4===1)shut=max(shut,.829*pulse((stamp-blinkPeriod*.858-.339)/.873))
   if(id===0&&stage.scene===10)shut=max(shut,.957*pulse((sec-1.381)/1.19))
   if(id===1&&stage.scene===10)shut=max(shut,.81*pulse(sec-2.94))
   if(id===17&&stage.reply>.05)shut=max(shut,.77*pulse(sec-3.18))
   // A new face briefly holds attention. Shift spontaneous blinks out
   // of the first beat of a greeting. The flower-smelling pose is voluntary.
   const ce=stage.closeAge
   if(ce>=0){
     let reserve=S(.153,.37,ce)*(1-S(2.04,2.51,ce))
     shut*=1-reserve
   }
   shut=max(shut,min(1,smell*1.04))
   const gentle=clamp(-.028,.11,.059*nod+.023*smile+.044*thought+work*(id===14?.119:0))
   previous=time
   result.motion=clamp(-1.031,1.09,nod/.285)
   result.fix=pan;result.vertical=nod;result.near=converge+closeWork*(id===16?.062:.034)
   result.lid=shut+(1.-shut)*gentle;result.shut=shut
   result.apart=S(.017,.093,abs(across))
   return result
 }
}

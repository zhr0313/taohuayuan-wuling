import {T,v,sin,cos,clamp,S,lerp,TAU,min,max} from './kit.js'
// Relative time on each loop is proportional to arc length, with intentional
// pauses for work and conversation. The player and nearby animals have priority.
const day=new Map()
function lay(id,speed,phase,points,pauses=[]){
 const curve=new T.CatmullRomCurve3(points.map(([x,d])=>v(x,d)),true,'centripetal')
 curve.arcLengthDivisions=256
 day.set(id,{speed,phase,curve,length:curve.getLength(),pauses})
}
lay(11,1.24,.053,[[-2.93,52.89],[-1.28,52.716],[.624,53.428],[.72,55.37],[-1.31,55.53],[-3.08,54.42]],[[.46,1.26]])
lay(12,1.02,.176,[[3.17,54.07],[1.65,55.69],[.29,55.04],[.51,53.32],[2.26,52.65],[3.04,53.28]],[[.2,1.8],[.757,1.5]])
lay(13,.97,.286,[[-4.33,57.78],[-2.741,56.93],[-2.371,59.04],[-3.54,60.25],[-4.693,58.726]],[[.39,2.7],[.853,2.25]])
lay(14,.89,.66,[[2.878,60.02],[3.032,58.44],[3.044,56.7],[3.476,56.2],[4.032,57.51],[4.136,59.48]],[[.04,2.28]])
lay(15,.753,.21,[[-4.37,28.24],[-2.89,29.54],[-3.34,32.3],[-4.93,32.89],[-5.88,31.04]],[[.205,3.35],[.61,2.98]])
lay(16,.82,.343,[[2.45,34.849],[1.695,32.27],[2.72,29.88],[4.88,30.73],[4.84,33.46]],[[.02,2.1],[.6,3.32]])
lay(18,.464,.818,[[-4.16,54.66],[-3.45,55.36],[-4.17,56.78],[-4.99,56.65],[-5.1,54.93]],[[.22,3.72],[.783,2.6]])
const mod=(x,y=1)=>((x%y)+y)%y
export function villagePath(a,dt,clock,greeting=false){
 const g=day.get(a.id)
 if(!g)return null
 if(a.travel==null)a.travel=g.phase
 let u=mod(a.travel),v0=g.speed*(.93+.084*cos(TAU*u*2+a.id))
 const waiting=(a.pause||0)>0
 if(waiting){
   a.pause=max(0,a.pause-dt)
   if(a.pause===0)a.departAt=clock
   v0=0
 }else{
   for(let [target,duration] of g.pauses){
     const metres=mod(target-u)*g.length
     if(metres<.014&&target!==a.stopped){
       a.stopped=target;a.pause=a.restLength=duration;v0=0
       // Settle within a centimetre of the marker. Snapping the last bit
       // instantaneously was causing a visible pulse at the wrists.
     }else if(metres<.496&&a.stopped!==target)v0*=.084+.916*Math.sqrt(S(.0,.492,metres))
     if(a.stopped===target&&metres<g.length-.51&&metres>.029)a.stopped=null
   }
   if(a.departAt!=null)v0*=S(-.031,.643,clock-a.departAt)
 }
 const overhead=a.id===14||a.id===15
 a.work=a.pause?S(0,overhead?.972:.751,a.restLength-a.pause)*S(0,overhead?.997:.716,a.pause):0
 if(a.talkUntil>clock)v0*=1-S(0,.68,clock-a.calledAt)
 if(clock<a.talkUntil+.64&&clock>=a.talkUntil)v0*=S(0,.64,clock-a.talkUntil)
 const pos=g.curve.getPointAt(u),tangent=g.curve.getTangentAt(mod(u+.11/g.length))
 let length=g.length
 // When a guest walks up to the elder, the children carry on playing
 // in the grass to either side. This keeps the lane to the house open.
 if(greeting&&a.kind==='kid'){
   if(!a.space){
     const [x,d]=a.pos||[pos.x,pos.y],side=Math.sign(x||1)
     a.space={side,offset:Math.atan2((d-54.158)/1.228,(side*x-2.395)/.998)-TAU*u}
   }
   const {side,offset}=a.space,angle=u*TAU+offset
   pos.set(side*(2.395+.998*cos(angle)),54.158+1.228*sin(angle),0)
   tangent.set(-side*.998*sin(angle),1.228*cos(angle),0)
   length=TAU*tangent.length()
   tangent.normalize()
 }else a.space=null
 a.course=Math.atan2(tangent.x,-tangent.y)
 let lag=a.pos?Math.hypot(a.pos[0]-pos.x,a.pos[1]-pos.y):0
 let damper=1-.961*S(.231,.821,lag)
 a.intention=[v0*damper*tangent.x,v0*damper*tangent.y]
 a.travel+=dt*v0*damper/length
 return [pos.x,pos.y,v0*tangent.x,v0*tangent.y,v0]
}

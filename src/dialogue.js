import dialogue from './conversation.json'
import {max,min,v,lerp,S,sin,cos,clamp} from './kit.js'

// Captured shoulder and forearm directions, relative to the rib cage.
// Only select the relevant exchange from the two-person conversation.
function moment(index,frame,weight,lean,mirror){
 let stream=dialogue[index],p=clamp(0,stream.x.length-1.01,frame/5),k=Math.floor(p),f=p-k
 const fetch=name=>lerp(stream[name][k],stream[name][k+1],f)
 const vector=key=>v(fetch(key+'x')*mirror,fetch(key+'y'),fetch(key+'z')).normalize()
 const arm=side=>{
  let q=side*mirror>0?'l':'r'
  return [vector(q+'Up'),vector(q+'Low'),vector(q+'Palm')]
 }
 return {weight,arm,
   shift:clamp(-.032,.032,fetch('x')*.21)*lean*mirror,
   turn:clamp(-.266,.266,fetch('twist')*.61)*lean*mirror,
   roll:clamp(-.103,.103,fetch('roll')*.47)*lean*mirror,
   pitch:clamp(-.066,.08,fetch('tilt')*.53)*lean,
   eye:clamp(-.227,.227,fetch('gaze')*.37)*lean*mirror,
   nod:clamp(-.159,.155,fetch('nod')*.63)*lean
 }
}
export function dialoguePose(id,frame,walking,sitting){
 const {time:t,age,scene,dist}=frame
 if(walking>.995||dist>8.2)return
 const amt=(1-walking)*(1-S(6,8.2,dist))
 if(amt<.001)return
 let acting=null,mix=0
 function speak(index,start,end,at,speed,strength,mirror=1,emphasis=.9){
  const length=(end-start)/speed,sec=age-at
  if(sec<0||sec>length+.64)return
  const weight=S(0,.62,sec)*(1-S(length,length+.64,sec))
  mix=weight
  acting=moment(index,min(end,start+speed*sec),strength*amt,emphasis*amt,mirror)
 }
 if(id===0){
  if(scene===10||scene===15)speak(1,46,286,scene===10?3.04:2.15,69,.821,scene===10?1:-1,.84)
  if(sitting>.7){
   if(scene===12)speak(1,1572,1732,.38,59,.824,1,.68)
   if(scene===13)speak(1,113,264,.17,70,.874,-1,.91)
   if(scene===11)speak(1,387,577,.15,67,.67,1,.85)
  }else if(scene<10){
   let tick=(t+.626)%8.62,b=S(0,1.13,tick)*(1-S(3.23,4.26,tick))
   mix=b*S(2.6,3.2,dist)
   acting=moment(1,1560+min(194,tick*56),.822*amt,.75*amt,-1)
  }
 }else if(id===2&&scene===10)speak(0,1415,1676,.67,84,.318,1,.65)
 else if(id===4&&scene===14)speak(1,430,542,.31,56,.736,-1,.64)
 else if(id===5&&scene===17)speak(1,369,556,1.07,62,.902,1,.94)
 else if(id===9&&scene===18)speak(1,1601,1706,.32,56,.72)
 if(mix>=1)return acting
 // Different phases of breathing, shifting weight and listening. Keep the
 // direction of travel dominant while a character is on the move.
 let orientation=id%3===0?1:-1
 const strength=id===0?.308:[2,7,9,10].includes(id)?.236:.0
 const idle=moment(0,692+376*sin(.275*t+id*2.17),strength*amt*(1-sitting),amt*(.482+.16*cos(id)),orientation)
 if(!acting||mix<=.0001)return idle
 const blend={weight:lerp(idle.weight,acting.weight,mix)}
 for(const key of ['shift','turn','roll','pitch','eye','nod'])blend[key]=lerp(idle[key],acting[key],mix)
 blend.arm=side=>{
   const a=idle.arm(side),b=acting.arm(side)
   const ratio=acting.weight*mix/max(.0001,blend.weight)
   return a.map((x,i)=>x.lerp(b[i],ratio).normalize())
 }
 return blend
}

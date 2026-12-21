import {sin,cos,S,PI,max,min,exp} from './kit.js'

// Small actions between characters. The guest can interrupt any of them
// and get the actor's attention. The terms are offsets in the actor's own
// frame so they still work while the player is standing off the main path.
export function reactions(id,chapter,age,t,reply,escort,walking,dist,work){
 let glance=0,down=0,drop=0,turn=0,smile=0,brows=0,lean=0,wave=0,think=0,carry=0,roll=0,nod=0,talk=0
 const arc=(a,b,c,d,z=age)=>S(a,b,z)*(1-S(c,d,z))
 if(id===0){
   if(chapter===10){
     const notice=arc(.02,.403,.581,1.386)
     drop=.31*notice
     brows=.341*notice
     down=-.057*notice
     lean=-.057*notice
     smile=.056*arc(1.056,1.68,2.27,2.967)-.194*notice
     roll=-.042*notice
     const ask=arc(3.081,3.88,4.971,6.22)
     lean+=.038*ask;brows+=.142*ask
     nod=.063*arc(5.487,5.87,6.13,6.551)
   }else if(chapter===11&&escort){
     const leading=arc(.16,.56,1.124,1.738),back=arc(1.96,2.41,2.98,3.774)
     turn=.123*leading;glance=.152*leading+.294*back
     drop=.98*leading+.76*back
     down=.071*back
   }else if(chapter===13){
     const wonder=arc(.15,.828,1.468,2.186)
     lean=.081*wonder;brows=.187*wonder;roll=.049*wonder
   }else if(chapter===14){
     const sigh=arc(.607,1.633,3.805,5.107)
     lean=.078*sigh;down=.142*sigh;drop=.873*sigh
     smile=-.376*sigh;think=.241*sigh
   }else if(chapter===15){
     const warn=arc(1.941,2.887,4.998,6.173)
     lean=.082*warn;smile=-.307*warn;think=.306*warn
     roll=.037*warn
   }
 }else if(id===1){
   if(chapter===10){
     // She notices the guest, looks at her companion and then acknowledges
     // the answer. Both hands lift together without losing the clasp.
     const surprise=arc(.243,.797,1.121,1.971)
     const elder=arc(1.093,1.812,3.347,4.083)+arc(5.771,6.268,7.897,9.128)
     glance=.555*elder;drop=.997*elder;turn=.103*elder
     brows=.394*surprise;lean=-.032*surprise
     down=-.029*surprise-.048*elder
     nod=.104*arc(2.11,2.47,2.591,3.106)
     smile=.121*elder-.233*surprise
     carry=surprise+.653*arc(4.048,4.837,5.006,6.213)
     roll=.051*arc(3.788,4.474,5.589,6.115)
   }else if(chapter===11&&escort){
     const goodbye=arc(.411,1.314,1.593,2.579)
     lean=.065*goodbye;nod=.07*goodbye;carry=.524*goodbye;smile=.106*goodbye
   }else if(chapter<=9){
     const chat=S(.01,.868,sin(t*.91+.69))
     smile=.127*chat;carry=.532*chat;roll=.035*chat
   }
 }else if(id===2){
   if(chapter===10){
     const guest=arc(.441,1.195,1.509,2.351)
     const elder=arc(2.649,3.531,4.137,4.793)
     const welcome=arc(4.531,5.552,6.032,7.344)
     brows=.332*guest;glance=-.423*elder;drop=.983*elder
     down=.07*elder;roll=-.034*elder
     turn=-.094*elder-.089*welcome
     nod=.125*arc(3.572,3.903,4.047,4.615)
     smile=-.096*guest+.158*welcome
     wave=.911*welcome;talk=.377*welcome
   }else if(chapter===11&&escort){
     const point=arc(.514,1.427,2.822,3.844)
     nod=.099*arc(.783,1.321,1.521,2.311)
     smile=.143*point;wave=.929*point;turn=-.192*point
   }
 }else if(id===3&&chapter===12){
    const cup=arc(.16,.608,1.018,1.766)
    down=.289*cup;drop=cup;lean=.071*cup;smile=.121*arc(.973,1.754,3.081,4.2)
 }else if(id===4&&chapter===14){
   const sigh=arc(1.645,2.687,3.626,5.118)
   const look=arc(.117,.971,1.304,1.863)
   glance=.229*look;down=.191*sigh;drop=max(.576*look,.972*sigh)
   smile=-.228*sigh;think=.218*sigh
   lean=.09*sigh-.047*look;roll=-.039*sigh
 }else if(id===5&&chapter===17){
   const guard=arc(1.26,1.994,3.822,5.198)
   glance=-.525*guard;turn=-.123*guard;drop=.994*guard
   think=.113*guard;down=-.076*guard;roll=-.028*guard
   lean=.043*guard;nod=.113*arc(1.914,2.181,2.278,2.693)
 }else if((id===6||id===7)&&chapter===17){
   const salute=arc(1.137,1.797,2.051,2.756,age-(id===7?.57:0))
   lean=.112*salute;drop=salute
 }else if(id===8&&chapter===19){
   const heard=arc(.479,1.351,2.714,4.21)
   smile=.236*heard;brows=.256*heard
   glance=-.426*arc(2.412,3.284,3.439,4.541)
   drop=max(1-S(.91,1.813,age),-glance*1.858)
   down=.147*(1-S(.517,1.552,age))-.034*heard
   nod=.075*arc(1.642,1.867,2.062,2.441)
 }else if(id===17){
   const burden=1-walking
   lean=.029*burden;roll=-.021*burden
   smile=.114*burden
 }else if(id===18){
   const inspect=.5+.49*sin(1.66*t+.131)
   down=.039*walking;roll=.032*work
   smile=.102*inspect*work
 }else if(id===11||id===12){
   roll=(id===11?1:-1)*.058*work
   smile=.128*work+.071*cos(1.64*t+id)
 }
 const quiet=1-reply
 if(id===1)carry+=reply*.488
 return {glance:glance*quiet,down:(down+nod)*quiet,drop:drop*quiet,
         turn:turn*quiet,smile:smile*quiet,brows:brows*quiet,lean:lean*quiet,
         roll:roll*quiet,wave:wave*quiet,think:think*quiet,carry,talk:talk*quiet}
}

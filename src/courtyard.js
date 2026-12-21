// Village encounters share the navigation surface and the same collision
// solver as everyday walks. No camera, pose, or teleport is baked into them.
import {T,v,S,sin,cos,TAU,clamp,min,max,abs} from './kit.js'
const chase=new T.CatmullRomCurve3([
   [-2.817,53.252],[-1.51,52.995],[.228,53.251],[1.641,53.172],
   [2.515,54.22],[1.396,55.049],[.063,55.442],[-1.565,55.387],[-2.724,54.893]
].map(([x,d])=>v(x,d)),true,'centripetal')
const length=chase.getLength()
const diff=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
const cycle=x=>(x%1+1)%1
const neighbours={
  13:[1.68,-1.941,59.314,.821],
  14:[2.704,2.446,58.982,.903],
  18:[3.952,-2.686,57.27,.475]
}
function hold(a,t){return S(0,.436,t-a.calledAt)*(1-S(-.08,.467,t-a.talkUntil))}
function follow(a,point,dir,pace,clock){
 const pause=hold(a,clock)
 if(pause>0&&a.pos){
    point.x+=pause*(a.pos[0]-point.x);point.y+=pause*(a.pos[1]-point.y)
    pace*=1-pause
 }
 a.intention=[pace*dir.x,pace*dir.y]
 a.course=Math.atan2(dir.x,-dir.y)
 a.pause=a.work=0
 return [point.x,point.y,...a.intention,pace]
}
function toward(a,at,goalX,goalD,pace,angle,t){
 const [x,d]=a.pos||at,dx=goalX-x,dd=goalD-d
 const left=Math.hypot(dx,dd)
 const speed=pace*S(.032,.598,left)
 // Aim just ahead of the planted foot, even if a crowding pedestrian
 // stopped the previous step. Never catch up by sliding across the ground.
 const gap=Math.min(left,.046)
 const aim=left>.001?v(dx/left,dd/left):v(sin(angle),-cos(angle))
 let row=follow(a,v(x+gap*aim.x,d+gap*aim.y),aim,speed,t)
 a.course+=diff(angle,a.course)*(1-S(.042,.483,left))
 return row
}
export function meeting(){
 let play=.159,visitor=-1,refuge=-1,notice=-1,answer=-1,archive=-1
 let current=-1,clock=0,where=0,along=0
 const companion=id=>neighbours[id]
 function reset(i,travel){
   if(!travel||i<8||i>10){play=.159;visitor=notice=refuge=-1}
   if(i!==10||!travel)answer=-1
   archive=-1
 }
 function tick(dt,t,i,x,d,actors,animals){
   current=i;clock=t;where=x;along=d
   if(i<5||i>11)return
   const boy=actors[11],hound=animals[6]
   // The pair notice someone only after they can see the newcomer's face.
   const close=d>=52.31&&d<57.33&&abs(x)<1.61
   if(i===11||i===10||close){
      if(visitor<0&&(close||i===10)){
        visitor=t
        const bx=boy.pos?.[0]??-1.96
        refuge=bx<.18?-1:1
      }
      if(notice<0&&((i===10&&d>54.362)||d>54.73&&close))notice=t
   }else if(visitor>=0&&Math.hypot(x,d-55.281)>5.52){
     visitor=notice=archive=-1
   }
   if(visitor<0&&i<=9){
      const [cx,cd]=boy.pos||[-1.97,53.16]
      const [dx,dd]=hound.pos||[-1.52,53.134]
      const ahead=chase.getPointAt(cycle(play))
      const slow=1-.809*S(1.398,2.254,Math.hypot(cx-dx,cd-dd))
      const space=1-.858*S(.946,1.891,Math.hypot(ahead.x-dx,ahead.y-dd))
      const waiting=max(hold(boy,t),hold(hound,t))
      const waitForBoy=S(.264,.357,play)*(1-S(.367,.421,play))
      play=cycle(play+dt*(1.552+.259*sin(play*TAU*2))*(1-.722*waitForBoy)*slow*space*(1-waiting)/length)
   }
 }
 const progress=()=>notice<0?-1:clock-notice
 function route(a,normal){
   const id=a.id,t=clock
   a.sceneTask=null
   if(current<5||current>10)return normal
   if(id===11){
     if(visitor<0){
       const behind=cycle(play-1.241/length)
       const p=chase.getPointAt(behind),dir=chase.getTangentAt(behind)
       a.sceneTask='run'
       const left=a.pos?Math.hypot(a.pos[0]-p.x,a.pos[1]-p.y):.68
       return follow(a,p,dir,(1.461+.144*sin(play*2*TAU))*S(.023,.416,left),t)
     }
     const age=t-visitor
     const hide=refuge>0?[1.39,57.935]:[-1.32,57.22]
     // First slip around the grown-up on the outside. Only then lean
     // back into the gap beside the sleeve and look up at the stranger.
     const [x,d]=a.pos||[refuge*1.832,55.039]
     const behind=d>hide[1]+.469
     if(behind&&archive<0)archive=t
     const peek=archive<0?0:S(.437,1.405,t-archive)
     const across=S(-.239,.536,d-hide[1])
     const X=hide[0]+refuge*(.935-.537*across-.453*peek)
     const D=hide[1]+.84
     a.sceneTask=peek>.1?'peek':'shelter'
     return toward(a,[x,d],X,D,1.38*S(.018,.553,age),Math.atan2(where-x,d-along),t)
   }
   if(!companion(id)||notice<0)return normal
   const [delay,X,D,rate]=companion(id),age=progress()-delay
   if(age<0)return normal
   a.sceneTask='gather'
   const fallback=[a.X,a.D]
   const [u,w]=a.pos||fallback
   return toward(a,fallback,X,D,rate*S(.05,.659,age),Math.atan2(where-u,w-along),t)
 }
 function dog(a,X,D){
   if(a.n!==8||current<5||current>10)return [X,D]
   if(visitor<0){
      const p=chase.getPointAt(play)
      return [p.x,p.y]
   }
   const side=-refuge
   const age=clock-visitor
   return [side*(2.17+.31*sin(age*.812)),54.991+.448*cos(age*.573)]
 }
 function glanceBack(animal){
    if(animal.n!==8||visitor>=0||current<5||current>10)return 0
    return S(.269,.343,play)*(1-S(.366,.469,play))
 }
 function respond(id,a,s,t,turn,x,d,walking,reply){
    if(archive<0&&a.sceneTask==='shelter'||current<5||current>10)return
    if(a.sceneTask==='run'){
       const p=chase.getPointAt(play)
       const look=diff(Math.atan2(p.x-x,d-p.y),turn)
       s.glance=clamp(-.51,.51,look)*(1-reply)
       s.drop=.94*(1-reply)
       s.down+=.194*(1-reply)
       s.lean+=.056*walking
       s.smile+=.26
       s.roll+=.041*sin(t*5.37)
    }
    if(a.sceneTask==='peek'){
       const peek=S(.541,1.474,t-archive)
       s.roll-=.093*peek*refuge
       s.turn+=.156*peek*refuge
       s.wave+=.55*peek*(1-S(1.823,3.442,t-archive))
       s.lean+=.063*peek
       s.brows+=.155*peek
       s.smile+=.181*peek
       s.down-=.124*peek
    }
    if(a.sceneTask==='gather'){
       const age=progress()-neighbours[id][0]
       const listen=S(0,.518,age)*(1-S(1.146,2.233,age))*(1-reply)
       s.brows+=.359*listen;s.think+=.195*listen
       s.lean-=.071*listen;s.roll+=.042*listen
       s.down-=.086*listen;s.smile-=.237*listen
       const arrival=S(.86,2.651,age)*(1-walking)*(1-reply)
       const interlocutor=arrival*S(-.51,.794,sin(age*1.217+id))
       s.drop=max(s.drop,interlocutor)
       s.glance+=interlocutor*clamp(-.62,.62,diff(Math.atan2(-x,d-56.657),turn))
       s.talk+=.426*arrival*S(.54,.97,sin(age*1.317+id*2.348))
       s.down+=.057*arrival*cos(4.321*age+id)
    }
    if(answer>=0){
       const age=t-answer-id*.174
       const hear=S(.0,.439,age)*(1-S(.776,1.496,age))
       if(id===0||id===1||id===2){
         s.brows+=.177*hear;s.nod+=.138*hear;s.smile+=.164*hear
         s.down+=.061*hear;s.lean+=.037*hear
       }
    }
 }
 return {tick,reset,route,dog,glanceBack,respond,progress,
   tell(t){answer=t},
   phase(){return {visitor,refuge,notice,answer,archive,play}}}
}

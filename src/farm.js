import {crown,sickles} from './plumage.js'
import {features} from './muzzle.js'
import {shortCoat as coat,dogLeg,brushTail,featherCoat} from './companions.js'
import {T,v,K,Shapes,TAU,PI,sin,cos,max,min,sqrt,clamp,lerp,G,S,rand,abs,style,paint,organic,group,yarn,exp} from './kit.js'

const down=v(0,-1,0)
const gloss=new T.MeshStandardMaterial({vertexColors:true,roughness:.32})
const downFur=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const lerp4=(a,b,c,d,u)=>b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
function sample(rows,t){
 let h=t*(rows.length-1),i=min(h|0,rows.length-2)
 return rows[i].map((b,k)=>lerp4(rows[max(0,i-1)][k],b,rows[i+1][k],rows[min(i+2,rows.length-1)][k],h-i))
}
// Rings along a spine, each defined by depth, elevation and two half-widths.
function loft(batch,rows,fn,n=36,m=30){
 const point=(a,t)=>{
  const [z,y,rx,ry]=sample(rows,t)
  return v(rx*cos(a),y+ry*sin(a),z)
 }
 batch.grid(n,m,(u,t)=>{
  let a=u*TAU,b=sin(a)
  return [point(a,t),fn(a,t,b),.73+.27*S(-1,.38,b)]
 },0)
 return point
}
const join=(parent,c,r,n)=>{let b=new Shapes();b.ball(v(),r,c,n||20,n?max(5,n>>1):11);return b.bake(parent,paint)}
function plume(batch,spine,width,color,axis,n=8,seed=0){
 const path=new T.CatmullRomCurve3(spine)
 let points=Array.from({length:n+1},(_,i)=>path.getPoint(i/n))
 batch.grid(5,n,(u,t,i,j)=>{
  let x=u*2-1
  let breadth=width*Math.pow(Math.max(0,sin(.075+3.063*t)),.553)*(1+.032*cos(seed+t*35))
  let p=points[j].clone().addScaledVector(axis,breadth*x)
  p.y+=.007*(1-x*x)*sin(PI*t)
  return [p,color,(t<.27?.63+.92*t:1)*(.93+.09*cos(x*4.12)+.04*cos(41*t+seed))]
 },color)
}
function decorateFur(batch,count,R,skin,dye,flow){
 for(let j=0;j<count;j++){
  let a=R(0,TAU),t=R(.08,.936),p=skin(a,t),base=dye(a,t,sin(a))
  let front=v(cos(a),sin(a),0)
  const w=R(.00039,.00127)
  const len=R(.011,.035)
  const dir=flow.clone().addScaledVector(front,R(-.12,.28)).normalize()
  p.addScaledVector(front,.00067)
  let side=front.clone().cross(dir).normalize()
  batch.grid(1,2,(x,u)=>{
   let q=p.clone().addScaledVector(dir,len*u).addScaledVector(front,.0031*sin(u*2.6))
   q.addScaledVector(side,w*(x*2-1)*(1-.93*u))
   return [q,base,.69+.423*u+.074*cos(j*413.12)]
  },base)
 }
}
function aim(piece,start,end){
 const axis=end.clone().sub(start)
 piece.position.copy(start)
 piece.scale.y=axis.length()
 piece.quaternion.setFromUnitVectors(down,axis.normalize())
}
function joint(start,end,bend,a,b){
 const dir=end.clone().sub(start)
 let d=min(a+b-.0001,max(.018,dir.length())),k=(d*d+a*a-b*b)/(2*d)
 dir.normalize()
 const front=v(0,dir.z,-dir.y).normalize().multiplyScalar(bend)
 return start.clone().addScaledVector(dir,k).addScaledVector(front,sqrt(max(0,a*a-k*k)))
}
function pipe(p,profile,color,alt=0){
 const b=new Shapes()
 b.grid(14,12,(u,t)=>{
  let a=u*TAU,[w,d,offset=0]=sample(profile,t)
  return [v(w*sin(a),-t,d*cos(a)+offset),alt&&t>.63?alt:color,.924+.067*cos(a)+.067*cos(t*44.)]
 },color,true)
 return b.bake(p,coat)
}
export function dog(parent,dark=false){
 const root=group(parent),torso=group(root,0,.4,0),neck=group(torso,0,.025,.201),skull=group(neck,0,.157,.094)
 let tail=group(torso,0,.067,-.229),eyes=group(skull),jaw=group(skull,0,-.043,.068)
 const red=K(dark?0x775034:0x995323),earth=K(dark?0x392d27:0x703b1c),cream=K(dark?0xc1a177:0xe4cda4),sable=K(dark?0x1d1c1b:0x603622)
 const R=rand(dark?796:569)
 let body=new Shapes(),bodyHairs=new Shapes()
 const back=(a,t,b)=>red.clone().lerp(cream,clamp(0,1,(1-S(-.81,-.47,b))+.2*t)).lerp(dark?sable:earth,S(-.52,.52,b)*(dark?1:.61))
 let spine=loft(body,[[-.291,-.019,.003,.027],[-.277,-.003,.069,.096],[-.237,.012,.11,.117],[-.167,.008,.118,.118],[-.097,.008,.113,.113],[-.03,-.012,.116,.117],[.064,-.025,.124,.141],[.149,-.012,.134,.164],[.206,.018,.117,.15],[.251,.017,.093,.122],[.282,.032,.062,.082],[.296,.044,.01,.042]],back)
 decorateFur(bodyHairs,4282,R,spine,back,v(0,-.31,-1))
 body.bake(torso,coat).layers.enable(2)
 let hackles=new Shapes(),ruff=new Shapes()
 const throat=(a,t,b)=>red.clone().lerp(cream,1-S(-.44,.08,b)).lerp(earth,S(-.19,.34,b))
 const section=loft(hackles,[[-.078,.014,.038,.058],[-.046,.051,.104,.117],[.015,.078,.117,.149],[.064,.092,.109,.132],[.101,.094,.088,.108],[.146,.099,.067,.071],[.17,.096,.025,.054]],throat,32,22)
 decorateFur(ruff,1664,R,section,throat,v(0,-1,-.726))
 hackles.bake(neck,coat).layers.enable(2)
 const head=new Shapes(),headRays=new Shapes()
 const profile=[[-.12,-.025,.009,.024],[-.099,-.009,.062,.071],[-.056,.004,.098,.098],[-.016,.007,.103,.101],[.015,.002,.094,.094],[.05,-.003,.081,.069],[.074,-.016,.064,.05],[.092,-.021,.053,.042],[.127,-.022,.048,.035],[.153,-.027,.038,.026],[.17,-.029,.012,.01]]
 const mask=(a,t,b)=>{
   const [z,h,w,r]=sample(profile,t),y=h+r*b,x=abs(w*cos(a))
   const cheek=1-S(-.7,-.24,b+.059*sin(5*a)+.136*cos(6*t)+.071*cos(7*a))
   let pale=max(cheek,S(.55,.8,t)*(1-S(.16,.94,b)))
   let c=red.clone().lerp(dark?sable:earth,S(-.36,.917,b)*(dark?.991:.447)).lerp(cream,pale*.911)
   const warm=G(x-.049,.029)*G(y-.029,.021)*S(.036,.061,z)
   c.lerp(sable,.71*warm)
   const blaze=G(x-.055,.021)*G(y-.047-.13*(x-.056),.012)*S(.023,.061,z)
   c.lerp(cream,(dark?.419:.344)*blaze)
   c.lerp(earth,G(t-.846,.14)*S(.18,.64,b)*.32)
   return c
 }
 const skullSurface=loft(head,profile,mask,72,62)
 decorateFur(headRays,2539,R,skullSurface,mask,v(0,-.48,-1))
 head.bake(skull,coat).layers.enable(2)
 const ears=features(skull,jaw,eyes,gloss,red,earth,cream,sable,R,dark)
 const highlights=[headRays.bake(skull,downFur),bodyHairs.bake(torso,downFur),ruff.bake(neck,downFur),brushTail(tail,red,earth,cream,dark)]
 let legs=[]
 for(let side of [-1,1])for(let front of [false,true])legs.push(dogLeg(root,side,front,red,cream,earth,dark))
 let beat=.117,amount=0,scent=0
 const size=dark?.867:1
 root.scale.setScalar(size)
 function update(t,dt,speed,alert,glance,dist,ground,age=8,tone='',curious=0){
  let s=min(2.25,speed/size)
  beat=(beat+s*dt/.759)%1
  amount=lerp(amount,S(.045,.685,s),1-exp(-11*dt))
  let amp=amount,phase=TAU*beat,fatigue=G(sin(t*1.03+.21),.395)
  torso.position.y=.399+amp*.017*sin(phase*2-.39)+.003*cos(4.59*t)
  torso.rotation.set(.03*amp*sin(phase+.67)+.03*fatigue,.048*amp*cos(phase),.016*sin(phase))
  let sn=(1-S(.08,.64,s))*(.271+.58*fatigue)*(1-alert)
  scent=lerp(scent,sn,1-exp(-4.69*dt))
  neck.rotation.set(.036+.044*amp*sin(phase*2)+1.105*scent-.317*alert,.17*sin(t*1.6)+.513*glance*alert,.035*sin(3.1*t))
  skull.rotation.set(.01+.17*scent+.033*cos(t*4.82),.192*sin(t*1.71)+glance*alert*.39,-.162*alert+.026*sin(t*2.8))
  tail.rotation.set(.019+.111*cos(t*6.2),(.426+.453*alert)*sin(t*(dark?6.53:7.07)),.11*sin(t*4))
  const pause=curious*(1-alert)
  if(pause>0){
     neck.rotation.y-=.623*pause;neck.rotation.x-=.116*pause
     skull.rotation.y-=.492*pause;skull.rotation.z+=.128*pause
     tail.rotation.y+=.223*pause*sin(t*9.285)
  }
  const bark=G(age-.138,.094)+(tone==='bark2'?G(age-1.19,.099):0)
  neck.rotation.x-=.146*bark
  skull.rotation.x-=.09*bark
  jaw.rotation.x=.277*bark+(.182+.049*sin(7.9*t))*(1-scent)+.046*alert*G(sin(t*6.63),.56)
  for(let {ear,side} of ears)ear.rotation.set(-.262+.079*sin(phase*2+side*1.73)+.194*alert,side*.19,-side*(.117+.083*fatigue))
  eyes.scale.y=1-.833*G((t+.27)%4.1-.26,.052)
  for(const q of highlights)q.visible=dist<4.25
  for(let l of legs){
    let {front:F,side:sg,pad}=l
    const start=v(sg*(F?.071:.069),.006,F?.177:-.19).applyQuaternion(torso.quaternion).add(torso.position)
    const f=(beat+(F?.02:.446)+(sg>0?.5:0)+(1-amp)*(F?.079:0))%1
    const travel=(.249-f+S(.479,.993,f))*.704
    const x=sg*(F?.087:.093)+.009*sin(phase)*amp,z=(F?.181:-.213)+travel*amp+(1-amp)*sg*(F?.023:-.029)
    const up=amp*.083*max(0,sin((f-.496)*TAU))
    const y=ground(x*size,z*size)/size+.022+up
    const end=v(x,y,z),mid=end.clone().add(v(0,F?.064:.094,F?-.012:-.042-.049*up))
    const al=F?.171:.175,bl=F?.156:.165,span=max(1,mid.distanceTo(start)/(al+bl-.001))
    const elbow=joint(start,mid,F?-1:1,al*span,bl*span)
    l.move(start,elbow,mid,end)
    pad.position.copy(end);pad.rotation.x=up*3.16
  }
 }
 return {root,torso,neck,tail,legs,update}
}
export function rooster(parent,n){
 const root=group(parent),torso=group(root,0,.226,0),neck=group(torso,0,.013,.103)
 const head=group(neck,0,.158,.06),legs=[],wings=[]
 const male=n===0||n===3
 const color=K([0x803217,0x99441e,0xebcc96,0x64291c,0xc88c4b,0x482f23][n])
 const under=color.clone().multiplyScalar(.59)
 const blue=K(male?0x133739:n===2?0xad8151:0x412c1e)
 const cap=K(male?0xb75b22:n===5?0x71401e:n===2?0xe3cc9c:0xc88339)
 const cream=K(n===2?0xf6dcac:0xc5915f),R=rand(n*412+55)
 let body=new Shapes(),plumage=new Shapes(),hackles=new Shapes()
 const flank=loft(body,[[-.184,.078,.015,.013],[-.147,.04,.05,.064],[-.084,-.001,.092,.104],[0,0,.11,.127],[.065,-.006,.094,.122],[.106,.003,.078,.099],[.142,.031,.055,.065],[.176,.032,.015,.024]],(a,t,b)=>under.clone().lerp(color,S(-.72,.42,b)).lerp(cap,S(.72,.98,t)),26,22)
 for(let side of [-1,1]){
  let wing=group(torso,.067*side,.016,.051);wings.push({wing,side})
  let fan=new Shapes()
  fan.ball(v(.018*side,0,-.069),[.036,.072,.113],under,16,10,new T.Euler(-.25,0,0))
  for(let j=0;j<12;j++){
    let y=-.058+.01*j
    let x=.035+.016*sin(PI*j/12),bg=j>5?under:blue.clone().lerp(under,.32)
    plume(fan,[v(side*(x-.025),y+.014,-.032),v(side*x,y,-.089),v(side*(x-.01),y+.011,-.14),v(side*(x-.029),y+.013,-.214+j*.0065)],.017,bg.clone().multiplyScalar(R(.78,1.44)),v(0,1,0),8,j)
  }
  for(let layer=0;layer<3;layer++)for(let i=0;i<8;i++){
   const y=-.046+.0146*i+.004*sin(2.42*layer+i*.74)
   const x=.062-.024*(y/.069)**2-.0013*layer
   const z=.042-layer*.043-.0126*cos(2.23*i+.49*layer)
   const c=color.clone().lerp(cream,R(.027,.159)).multiplyScalar(R(.58,1.097))
   const p=(a,off,curve)=>v(side*(x+a),y+off,z+curve)
   plume(fan,[p(-.037,.017,.013),p(-.012,.008,-.038),p(.006,-.002,-.069),p(-.0012,-.007,-.103)],.0173,c,v(-.19*side*Math.sign(y),1,-.122),10,i+layer)
  }
  fan.bake(wing,featherCoat)
  sickles(plumage,side,R,male,blue,cap,plume)
 }
 for(let j=0;j<92;j++){
   let a=R(0,TAU),t=R(.23,.89)
   if(abs(cos(a))>.653&&t<.704)continue
   const p=flank(a,t),q=flank(a,max(0,t-.1)),b=v(cos(a),sin(a),0)
   const c=color.clone().multiplyScalar(R(.64,1.41))
   plume(plumage,[p,q.addScaledVector(b,.009),flank(a,max(.1,t-.16)).addScaledVector(b,.005)],.014,c,v(-sin(a),cos(a),0),5,j)
 }
 body.bake(torso,coat).layers.enable(2);plumage.bake(torso,featherCoat)
 // Move a tapered column from breast to ear so the feathers overlap the chest.
 const collar=new Shapes()
 const cy=(t,a,b=0)=>v((.078-.045*t+.003*sin(t*TAU)+b)*sin(a),-.016+.194*t,.069*t+(.071-.037*t+b)*cos(a))
 collar.grid(22,11,(u,t)=>[cy(t,TAU*u),cap,.63+.38*t+.146*cos(u*37)],cap)
 for(let j=0;j<109;j++){
  const a=j*2.399,t=R(.573,.973),h=R(.001,.009),end=R(-.161,.503)
  const dir=sin(a),c=cap.clone().lerp(cream,R(.029,.616)).lerp(under,R(.018,.283)).multiplyScalar(R(.667,1.233))
  plume(hackles,[cy(t,a,.003),cy(.74*t,a+.038,.008+h*.36),cy(.77*end+.137*t,a+.061,.014+h),cy(end,a+.06,.017+h)],.0081,c,v(cos(a),0,-dir),9,j)
 }
 collar.bake(neck,coat).layers.enable(2);hackles.bake(neck,featherCoat)
 const beak=crown(head,n,male,cap,cream,loft,gloss,plume)
 for(let side of [-1,1]){
  const pad=group(root),toe=new Shapes(),gold=0xbe802d
  for(let j of [-1,0,1,2]){
    let k=j===2
    toe.tube(t=>v(k?0:.03*t*j,-.008*sin(PI*t),k?-.025*t:.059*t-.01*j*j),t=>.0049-.003*t,gold,5,5)
  }
  toe.bake(pad,organic)
  let thigh=pipe(root,[[.026,.025],[.031,.022],[.02,.018],[.01,.012]],under)
  let shin=pipe(root,[[.008,.008],[.006,.006],[.005,.005],[.006,.006]],gold)
  legs.push({side,thigh,shin,pad})
 }
 const size=male?1.1:n===4?.746:.851
 root.scale.setScalar(size)
 let phase=R(0,1),weight=0
 function update(t,dt,speed,alert,glance,dist,ground,age=8,tone=''){
  let s=min(1,speed/size)
  phase=(phase+s*dt/.317)%1
  weight=lerp(weight,S(.024,.34,s),1-exp(-9*dt))
  const crow=tone==='crow'?S(-.083,.16,age)*(1-S(2.017,2.279,age)):0
  const chuck=tone==='hen'?S(-.05,.19,age)*(1-S(1.296,1.549,age)):0
  const call=max(crow,chuck)
  const peck=(1-alert)*(1-call)*(1-.79*weight)*S(.035,.83,sin(2.47*t+n*.81))
  const dip=peck*(.85+.15*sin(t*10.21))
  torso.position.y=.229+.007*weight*sin(2*TAU*phase)-.027*dip
  torso.rotation.x=.014+.327*dip-.157*alert
  torso.rotation.z=.058*weight*cos(TAU*phase)
  neck.rotation.x=.035+1.142*dip+.097*weight*sin(phase*TAU*2)-.114*alert
  neck.rotation.y=.296*sin(t*2.14+n+.197*sin(t*9.21))*(1-alert)+glance*alert
  neck.rotation.x-=.276*crow+.086*chuck
  head.rotation.x=.126+.585*dip-.318*crow-.101*chuck*(1+cos(age*22.16))
  beak.rotation.x=.037+.301*crow*(.91+.067*sin(age*16))+.237*chuck*(.536+.464*sin(age*23.5))
  head.rotation.z=.067*sin(t*3.1+n)+.31*alert
  for(let {wing,side} of wings)wing.rotation.set(-.023+alert*.121,-side*(.039+alert*(.094+.076*sin(t*16.17))),0)
  for(let {side,thigh,shin,pad} of legs){
   const p=(phase+(side>0?.5:0))%1
   const z=.002+weight*.298*(.25-p+S(.485,.996,p))
   const air=max(0,sin(TAU*(p-.5)))*.043*weight
   const x=side*.038,y=.009+air+ground(x*size,z*size)/size
   const ankle=v(x,y,z),knee=v(x,.091+.011*dip+air*.53,z*.36-.027)
   aim(thigh,v(x,.185,0),knee);aim(shin,knee,ankle)
   pad.position.copy(ankle);pad.rotation.x=air*7.07
  }
 }
 return {root,torso,neck,legs,update}
}

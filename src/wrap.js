import {spring} from "./drape.js"
import {T,v,textile,clamp,abs,Shapes,G,S,sin,cos,PI,TAU,lerp,K,rand} from './kit.js'

// A single width of linen, tucked in at the nape. Compression fans out
// from the knot. Second and third turns cross each other above the brow.
export function headscarf(geometry,bits,scalp,s,skull){
 const {hat,id}=s,navy=hat==='indigo'
 const R=rand(733*id)
 const dye=K(navy?0x3b5052:id===9?0x473d35:0x75563f)
 const trim=K(navy?0x6d7774:id===9?0x857761:0xb38a62)
 const key=navy?1:id===9?-.88:.616
 function fold(a,u){
   const back=S(-.44,-1,cos(a))
   const diag=sin(a+.29*key)
   const mid=.351+.016*sin(2*a+id)+.064*cos(a-.61*key)+.043*key*sin(a)
   const size=(id===2?.214:id===9?.209:.197)*(1-.418*back)
   const low=mid-size+.026*cos(2*a+id)*key+.061*diag
   const high=mid+size+.032*sin(a-.7)+.068*cos(a+key)+.111*back
   const y=lerp(low,high,u)
   const f=G(u-.136-.062*cos(2*a+key),.054)
   const g=G(u-.491-.167*diag,.093)
   const h=G(u-.694+.17*diag,.06)
   const wave=.00093*sin(3*a+25*u+.894*sin(2*a-id))+.00072*sin(11*a+25*u+.68*sin(a+id))
   const r=.00443+wave*.69+.00413*sin(u*PI)-.00113*f-.00169*g-.00161*h
   return {y,r,f,g,h,back}
 }
 function twist(a,u,front){
   const e=front?1:-1
   const start=front?.293+.226*sin(a+key)+.052*cos(2*a+id):.148-.127*sin(a+.3)
   const along=start+(front?.451:.494)*u
   const {y,r,back}=fold(a,along)
   const pleat=G(u-.31-.163*cos(a+e*key),.124)
   const pinch=G(u-.851-.07*sin(a+id),.041)
   const roll=.00111*cos(12.8*u+1.13*sin(2*a+id))-.00094*pleat-.00039*pinch+.00027*sin(23*a+u*18.21+1.47*cos(5.*a))
   const depth=(front?.00491:.00269)+.00137*sin(u*PI)+roll*.527
   const p=scalp(a,y,r+depth*(1-.47*back)-.0017*G(u-1,.135))
   const factor=(.964+.133*e*sin(u*9.17+a)-.273*pleat-.169*pinch)*(.821+.18*S(.016,.29,u))
   return [p,dye,factor]
 }
 geometry.grid(116,24,(u,w)=>{
   const a=TAU*u,{y,r,f,g,h}=fold(a,w)
   return [scalp(a,y,r-.00421*(G(w,.076)+G(w-1,.065))),dye,.812-.19*f-.235*g-.179*h]
 },dye)
 for(const front of [false,true]){
   geometry.grid(126,17,(u,w)=>twist(u*TAU,w,front),dye)
   const cord=(a,u)=>twist(a,u,front)[0]
   geometry.tube(u=>cord(u*TAU,.012),.000944,dye.clone().multiplyScalar(.951),6,122)
   geometry.tube(u=>cord(u*TAU,.972),.00087,dye.clone().multiplyScalar(1.091),6,122)
   if(!front||id===9)continue
   // Staggered selvedge threads, in the colour of the warp.
   const edge=trim.clone().lerp(dye,.85)
   for(const y of [.057,.109]){
    geometry.tube(u=>cord(u*TAU,y),y<.06?.000242:.000169,edge,5,144)
   }
 }
 const center=scalp(PI,.194,.014)
 center.x+=.0051*key
 center.y+=.0018
 return ties(skull,geometry,center,dye,s)
}
// Several folds pulled into a square knot, with two unequal tails. A single
// secondary pivot keeps the ends attached while the neck turns under them.
export function ties(skull,band,center,dye,s){
 const silk=s.female
 const w=silk?.532:1
 const pos=(x,y,z)=>v(x*w,y*w,z*w).add(center)
 const thread=K(silk?s.id===13?0xc38963:0xb79459:0x9c9884).lerp(dye,silk?.76:.923)
 for(const side of [-1,1]){
   band.tube(t=>{
    const a=TAU*t
    return pos(side*(.0112+.016*cos(a)),.013*sin(a)-.0093*side*cos(a),-.009*sin(a+.846)+.001)
   },t=>w*(.0083+.00197*cos(5*TAU*t)+.0021*cos(11*t)),dye.clone().multiplyScalar(.912+side*.116),9,33)
 }
 band.grid(22,32,(u,v)=>{
   const a=TAU*v+.44*u,r=.01491+.00321*sin(PI*u)+.00105*cos(12.7*u+1.32*sin(2*a))+.00119*sin(4*a+u)
   const along=.0211*(u-.5)
   return [pos(along+.011*cos(a),-.62*along+.0165*cos(a),-.006+r*sin(a)),dye,.821+.121*sin(PI*u)+.059*cos(6*a+u)]
 },dye)
 const strip=new Shapes()
 for(const sign of [-1,1]){
   const first=sign*(s.id%2?1:-1)>0
   const length=silk?(first?.097:.085):(first?.1178:.0947)
   const flare=silk?.018:.031
   const bias=s.id*.483+2.14*sign
   const colour=first?dye:dye.clone().multiplyScalar(.872)
   strip.grid(18,31,(u,t)=>{
     const edge=u-.5
     const twist=.308*sin(t*5.021+sign)+.426*sign*G(t-.24,.23)
     const width=flare*(.42+.64*S(0,.34,t)+.089*cos(7*t+bias))
     const valley=cos(10*u+t*2.483+.521*sin(7*t+bias))+.44*sin(18*u-2.7*t)
     const fold=valley*(.00122+.00092*cos(t*5.1+bias))*w+.00064*cos(8*t+sign)
     const swing=(.002+.0036*sin(5*t+bias))*(.5+.5*t)
     const x=sign*(.007*w+(.0158+.0044*sign)*S(.05,.876,t))+.0051*sin(5.43*t+bias)+width*edge*cos(twist)
     let z=-.008*w+width*edge*sin(twist)+swing+fold
     if(silk){
       z-=.0112*S(.03,.257,t)
       z-=S(.029,.72,t)*Math.max(0,.117+center.z)
     }else z+=.0251*t*t+.00431*sin(PI*t+sign)
     const y=-length*t-.0038*w+.006*t*edge*sign+.0041*sin(u*PI+t)*t*t
     const stitch=(u===1/18||u===17/18||t===30/31)
     return [v(x,y,z),stitch?thread:colour,(.879+.11*sin(PI*u)+.115*valley)*(.55+.45*S(.03,.217,t))]
   },dye)
 }
 const tail=strip.bake(skull,textile)
 tail.position.copy(center)
 tail.userData.tie=true
 return endSwing(skull,s,tail)
}
export function endSwing(skull,s,tail){
 const silk=s.female
 const across=spring(silk?11.12:9.88,6.091),behind=spring(11.39,6.718)
 let then=-1,last=0
 return (time,turn)=>{
   const dt=time-then,snap=dt>.278||dt<0
   if(dt<.001&&!snap)return
   const rate=snap?0:clamp(-2.78,2.78,(turn-last)/dt)
   const speed=silk?.071:.044
   const tx=across(-.62*skull.rotation.z+speed*rate+.0193*sin(2.1*time+s.id),dt,snap)
   const tz=behind((silk?-.36:-.717)*skull.rotation.x+.034*abs(rate)+.021*cos(1.95*time+s.id),dt,snap)
   tail.rotation.set(clamp(silk?-.029:-.133,.321,tz),.037*rate,clamp(-.278,.278,tx),'YXZ')
   then=time;last=turn
 }
}

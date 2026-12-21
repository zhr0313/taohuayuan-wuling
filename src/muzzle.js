import {T,Shapes,v,group,paint,organic,K,cos,sin,PI,TAU,S,abs,min,max,G,style,yarn} from './kit.js'
import {shortCoat} from './companions.js'
const muzzleSkin=style('snout',{vertexColors:true,roughness:.394,side:T.DoubleSide},
 {seedT:{value:yarn}},'',`
 vec2 cell=vec2(vRest.x+vRest.z*.31,vRest.y-vRest.z*.428);
 float seed=texture2D(seedT,cell*2.1).g;
 diffuseColor.rgb*=.568+.912*seed;
`,'uniform sampler2D seedT;',`
 float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
 outgoingLight+=vec3(.022,.027,.033)*edge;
`)
const silk=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
export function features(skull,jaw,eyes,gloss,red,earth,cream,sable,R,dark){
 const collar=new Shapes(),wet=new Shapes(),iris=new Shapes(),whiskers=new Shapes(),lip=new Shapes(),mouth=new Shapes()
 const ears=[]
 const black=K(0x211a16)
 const mask=cream.clone().lerp(earth,.209)
 eyes.position.y=.0227
 for(let sign of [-1,1]){
   // A cupped triangular pinna. The front folds inward, with a dark
   // concha beneath the fringe and a soft rim along the outside.
   const ear=group(skull,sign*.059,.056,-.034),shell=new Shapes(),down=new Shapes()
   ears.push({ear,side:sign})
   const site=(u,t)=>{
     const q=abs(u)
     const w=.047*(1-t**1.73)**.71
     let x=.009+.027*t+.004*sin(PI*t)+.006*t**4
     return v(sign*(x+u*w),.126*t-.014*u-.018*u*u-.018*t**6,
       .008-.036*t+.016*t**6+.022*(q**1.42)*sin(PI*(.162+.81*t))+.006*u-.019*G(u-.167,.56)*G(t-.32,.346))
   }
   shell.grid(21,18,(x,t)=>{
      let u=x*2-1
      const inner=K(dark?0x512e28:0x643c31).lerp(K(0xc48a71),.447*S(.19,.768,t))
      const c=inner.lerp(red,S(.65,.96,abs(u)+.264*t*t))
      return [site(u,t),c,.687+.306*t+.38*abs(u)**4]
   },sable)
   shell.grid(14,13,(x,t)=>{
      let u=x*2-1,q=site(u,t)
      q.z-=.038*(1-u*u)*(1.-t**1.7)**.667
      return [q,earth.clone().lerp(red,.48+.39*sin(t*PI)),.794+.258*t]
   },earth)
   for(let i=0;i<287;i++){
      const s=i%3===0?-1:1,t=R(.094,.91),u=s*R(.657,1.)
      const p=site(u,t)
      const r=R(.00053,.00107)
      const reach=R(.004,.018)
      const c=mask.clone().lerp(earth,R(.087,.91))
      down.grid(1,2,(k,l)=>{
        return p.clone().add(v(-s*sign*l*reach+(2*k-1)*r*(1-l),l*.013,.004+.0007*k-.0011*l*l))
      },c)
   }
   shell.bake(ear,shortCoat);down.bake(ear,silk)
   // Iris and moist black margin lie on the sloping eye socket.
   const q=v(sign*.0471,.0011,.0693)
   iris.ball(q,[.0146,.0123,.0128],black,22,14)
   iris.ball(q.clone().add(v(.0011*sign,0,.0043)),[.0118,.0109,.0112],dark?0x7d4a23:0x855a30,18,11)
   iris.ball(q.clone().add(v(.0011*sign,.0009,.0094)),[.0085,.009,.0079],0x0d0b0a,14,11)
   iris.ball(q.clone().add(v(-.0027,.0049,.0167)),[.00199,.00171,.00098],0xfff9ea,8,5)
   iris.ball(q.clone().add(v(.004,.0034,.0146)),[.0008,.0007,.0008],0xa29575,8,5)
   for(let h of [-1,1]){
     const lid=t=>v(sign*(.0325+.0317*t),.00027+.0058*(t-.5)+h*(.0081+.0028*(h>0))*sin(PI*t),.0752-.0153*t+.0111*sin(PI*t))
     iris.tube(lid,t=>.00072+.00106*sin(PI*t),0x3d291e,7,20)
   }
   // Natural variations and pits in the two pads under the nose.
   const tone=cream.clone().lerp(red,.227)
   collar.ball(v(.024*sign,-.039,.124),[.027,.024,.04],tone,22,14)
   lip.tube(t=>v(sign*(.023+.019*t),-.058+.01*t,.149-.066*t+.006*sin(t*PI)),t=>.0023+.002*sin(t*PI),0x42261e,6,13)
   for(let k=0;k<13;k++){
     const a=(k%4)*.25,x=Math.floor(k/4)
     const z=.145-.0119*x-.006*a,h=-.032-.022*a+.0004*x
     const gap=Math.sqrt(max(0,1-((z-.124)/.04)**2-((h+.039)/.024)**2))
     const p=v(sign*(.024+.0267*gap),h,z)
     collar.ball(p,[.00129,.00117,.00148],0x79503b,7,5)
     const len=R(.022,.063)
     whiskers.tube(t=>p.clone().add(v(sign*t*len,.009*(.54-a)*t-.008*t*t,-.024*t*t+.011*t*(x-1))),t=>.000291*(1-.83*t),k%2?0x746454:0x342c23,3,5)
   }
 }
 const nose=new Shapes()
 nose.grid(44,23,(q,f)=>{
    const a=TAU*q,t=PI*(f-.5),w=cos(t),l=sin(t)
    const x=.0319*sin(a)*w*(.874+.296*l)
    const y=.0183*l-.00197*cos(2*a)*w
    const pit=G(abs(x)-.0149,.00631)*G(y-.002,.0043)*S(.1,.64,cos(a))
    const z=.164+.0187*cos(a)*w-.0066*pit-.00113*G(x,.0013)
    return [v(x,-.013+y,z),K(0x241f1c).lerp(K(0x070504),pit),1.+.127*sin(17*a+t)]
 },black)
 nose.bake(skull,muzzleSkin)
 for(let side of [-1,1]){
   lip.ball(v(side*.0143,-.012,.178),[.0065,.0036,.0016],0x0b0706,14,7,new T.Euler(-.216,side*.52,side*.49))
 }
 lip.tube(t=>v(0,-.021-.029*t,.177-.0141*t),t=>.00081-.00026*t,0x493429,6,7)
 lip.ball(v(0,-.055,.117),[.043,.011,.053],0x381d14,22,9)
 mouth.ball(v(0,-.017,.042),[.04,.0178,.052],toneJaw(cream,earth),22,10)
 mouth.ball(v(0,-.003,.047),[.037,.012,.051],0x432621,16,8)
 mouth.grid(18,17,(x,t)=>{
   const u=x*2-1
   const breadth=.0212*(1-S(.771,1.03,t))**.52
   const c=K(0xab5550).lerp(K(0xdb7878),S(.331,1,t))
   return [v(breadth*u,.009+.0037*sin(PI*t)-.010*t**4-.0021*G(u,.161)-.0051*u*u,.047+.064*t),c,.837+.133*t+.064*abs(u)]
 },black)
 iris.bake(eyes,gloss)
 collar.bake(skull,shortCoat);whiskers.bake(skull,silk);lip.bake(skull,paint);mouth.bake(jaw,organic)
 return ears
}
function toneJaw(cream,earth){return cream.clone().lerp(earth,.274)}

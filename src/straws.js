// Loose stalks on a bound core. A second, inverted sheaf protects the
// bundle from rain. The tiny straws split into separate tips along the edge.
import {T,Shapes,v,K,rand,style,G,cos,sin,PI,TAU,abs,max,min,S,lerp} from './kit.js'
export function sheaf(){
 const s=new Shapes(),R=rand(84011),reed=K(0x956834),core=K(0x76512c),cap=K(0xb58343)
 const hue=[0xb3874d,0xc49952,0x926637,0x886135,0xc5a469,0xae8846,0xc19554,0x9c763e].map(K)
 function bundle(a,t,sweep=0){
   const w=.384-.041*t+.024*cos(8*a+1.127*t)+.014*sin(13*a+.21*t)+.012*sin(21*a+.64*t)+.028*sin(PI*t)
   const d=(w+sweep)*(1-.129*G(t-.388,.093)-.054*G(t-.673,.083))
   return v(d*sin(a)+.029*t,-.085+t*(1.176+.028*cos(5*a)),d*cos(a)+.011*sin(4.4*t))
 }
 function straw(a,t,fray=0,x=0){
   const wave=.078*sin(3*a)+.033*sin(17*a+1.27*t)+.025*cos(6*a+1.223*t)
   const h=(.75+.074*cos(4*a)+.044*sin(11*a)-fray)*(1.-t)**1.6
   const w=.477*(.061+.939*cos(1.57*t)**.856)*(.976+wave+.038*sin(23*a+.78*t))+x
   return v(w*sin(a)+.021+.103*t*t,.732+.659*sin(1.469*t)+.137*t+(.132+wave)*t*(1-t)+.064*sin(a*3+1.9*t)-h*.089+fray*(1.-t),w*cos(a)+.034*sin(3*t))
 }
 s.grid(54,20,(u,t)=>[bundle(TAU*u,t),core,(.516+.338*t)*(1.-.342*G(t-.388,.08))],core)
 s.grid(69,14,(u,t)=>[straw(u*TAU,t,.086,-.012),reed,.549+.227*t+.16*sin(32*u*TAU)],reed)
 for(let k=0;k<225;k++){
   const a=k*2.399963,slant=R(-.111,.117),front=R(-.011,.031),height=R(.74,1.08)
   const size=R(.024,.066),col=hue[R(0,hue.length)|0]
   let c=R(.674,1.13)
   s.grid(1,7,(u,t)=>{
     let f=t*height
     return [bundle(a+(u-.5)*size+slant*t,f,front+sin(PI*f)*.009),col,c*(.46+.614*f)*(1.-.45*G(f-.388,.088)-.236*G(f-.67,.091))]
   },reed)
 }
 for(let level=0;level<3;level++){
   const count=[173,129,83][level]
   const cuts=[.062,.248,.54]
   for(let i=0;i<count;i++){
     let a=i*2.399963+level,b=R(-.121,.077),bend=R(-.079,.047)
     let width=R(.031,.069),h=cuts[level]+R(-.124,.107)
     const col=hue[R(0,hue.length)|0],grade=R(.681,1.273)
     const offset=level*.018+R(.006,.025)
     function blade(u,t){
       let amount=h+(1-h)*t
       let dir=a+b*amount+(u-.5)*width*(.486+.514*sin(PI*t)**.49)+bend*(1.-t)
       let delta=offset*(1.-t)+.013*sin(t*5.36+a*.46)*(1.-amount)
       const result=straw(dir,amount,-.046,delta)
       result.y+=.031*level+.016*cos(8*t+a*2.3)
       return result
     }
     s.grid(1,6,(u,t)=>[blade(u,t),col,grade*(.48+.251*t+.101*level)],cap)
     if(i%3===0)for(let j=0;j<2;j++){
       const p=blade(R(.302,.816),.049),dir=a+R(-.531,.412),len=R(.056,.193)
       let x=R(-.042,.071),sag=R(-.028,.022),c=R(.0029,.0063)
       s.grid(1,3,(u,t)=>{
          const dr=t*x+.02*sin(PI*t),off=(u-.5)*c*(1.-.837*t)
          return [v(p.x+dr*sin(dir)+off*cos(dir),p.y-t*len+sag*sin(t*PI),p.z+dr*cos(dir)-off*sin(dir)),col,.766*grade]
       },cap)
     }
   }
 }
 const wrap=K(0x8c6439)
 for(let i=0;i<4;i++){
   s.tube(t=>bundle(t*TAU,.369+.015*i+.014*sin(3*t*TAU+.79),.0412),.0094,i%2?wrap:0x624123,5,96)
 }
 for(let i=0;i<56;i++){
    const a=i*2.39,h=R(.036,.137),tilt=R(.043,.115)
    s.grid(1,4,(u,t)=>[v(.123+tilt*t*cos(a)+.007*(u-.5),1.45+h*t,.009+tilt*t*sin(a)+.006*(u-.5)),hue[i%8],.587+t*.38],core)
 }
 const mat=style('riceStraws',{vertexColors:true,roughness:.966,side:T.DoubleSide},{},'',`
    float a=atan(vRest.x+.000002,vRest.z)+.031*sin(4.2*vRest.y-6.21*vRest.x);
    float aa=clamp(fwidth(a),.0001,.123);
    float fibres=(.147*sin(173.*a)+.236*sin(278.*a+.91*sin(vRest.y*7.219))+.161*cos(491.*a+.28*sin(vRest.y*11.389)))*(1.-smoothstep(.004,.036,aa));
    diffuseColor.rgb*=vec3(1.13,1.11,1.06)*(.967+fibres)*(.743+.257*smoothstep(.016,.281,vRest.y));
 `)
 return {geometry:s.geometry(),mat}
}

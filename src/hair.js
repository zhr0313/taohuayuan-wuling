import {margins} from './wisp.js'
import {T,v,mesh,group,Shapes,K,cos,sin,PI,TAU,clamp,G,S,max,min,rand,lerp,paint,organic,style,textile,attr,yarn} from './kit.js'
import {silk,filaments} from './filament.js'
import {comb} from './combing.js'
import {looseHair,sprig} from './fringe.js'
import {headscarf,ties} from './wrap.js'
import {tipsSwing} from './fringe.js'
import {whiskers} from './beard.js'
const {abs}=Math
// The surface coordinate runs from temple to crown following scalp flow.
export const tresses=style('hair',{roughness:.759,vertexColors:true,side:T.DoubleSide},{threadMap:{value:yarn}},'',`
 float u=hUV.x+sin(hUV.y*9.+hUV.x*10.)*.0027+.00052*cos(29.*hUV.x+15.*hUV.y);
 float farThread=1.-smoothstep(.0019,.012,fwidth(u));
 float w=texture2D(threadMap,vec2(u*4.5,hUV.y*.016)).r;
 float g=texture2D(threadMap,vec2(u*.42,hUV.y*.013)).g;
 float clumps=.5+.5*sin(u*882.+.23*sin(u*697.+hUV.y*6.));
 float m=texture2D(threadMap,vec2(u*2.61,hUV.y*.015)).g;
 float comb=texture2D(threadMap,vec2(u*.249+cos(hUV.y*5.2+u*16.13)*.0014,hUV.y*.016)).g;
 clumps=.5+(clumps-.5)*farThread;
 diffuseColor.rgb*=.058+.871*w+.269*g+.253*clumps+.376*m+.239*comb;
 `,'uniform sampler2D threadMap;varying vec2 hUV;',`
 vec3 V=normalize(vViewPosition);
 float a0=clamp(dot(normal,V),0.,1.);
 vec3 H=normalize(V+vec3(-.429,.894,.42));
 vec3 axis=dFdx(vViewPosition)*dFdy(u)-dFdy(vViewPosition)*dFdx(u);
 axis=axis*inversesqrt(max(dot(axis,axis),1.e-21));
 float speed=abs(dot(axis,H))-.029;
 float luster=exp(-speed*speed*12.4)+.58*exp(-speed*speed*67.);
 float falloff=(.162+.694*comb+.531*m+.45*clumps);
 outgoingLight+=vec3(.0147,.0128,.0118)*luster*falloff*(.12+.85*a0);
 float sheenUpper=pow(max(.00001,dot(normal,normalize(vec3(.719,.614,.213)))),3.);
 float tangentRim=exp(-18.*pow(abs(dot(axis,vec3(.51,.613,.459))),2.));
 outgoingLight*=.628+.549*w+.193*clumps;
 outgoingLight+=vec3(.047,.039,.032)*tangentRim*sheenUpper*falloff;
 outgoingLight+=vec3(.027,.025,.024)*pow(1.-a0,2.)*(g+.41)*(.724+.622*comb);
 `)
const compile=tresses.onBeforeCompile
tresses.onBeforeCompile=sh=>{compile(sh);sh.vertexShader='varying vec2 hUV;\n'+sh.vertexShader.replace('vRest=position;','vRest=position;hUV=uv;')}
export const glints=silk()
for(const src of [tresses,glints])src.fiberShader={compile:src.onBeforeCompile,key:src.customProgramCacheKey()}
class Fibers{
 constructor(){this.w=[];this.p=[];this.idx=[];this.rgb=[]}
 add(count,width,c,fn,face=false){
  let a=this.p.length/3
  for(let i=0;i<=count;i++){
   let u=i/count,p=fn(u)
   const w=width*(.55+.45*S(0,.18,u))*(1-.945*u*u),ix=a+i*2
   let x=face?w:(p.z+.018)*w*10,z=face?0:-p.x*w*10
   this.w.push(i?w:-w)
   this.p.push(p.x-x,p.y,p.z-z,p.x+x,p.y,p.z+z)
   this.rgb.push(c.r,c.g,c.b,c.r,c.g,c.b)
   if(i)this.idx.push(ix-2,ix-1,ix,ix,ix-1,ix+1)
  }
 }
 make(parent){
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));geo.setIndex(this.idx);geo.computeVertexNormals()
  return filaments(mesh(parent,geo,glints),this.p,this.w)
 }
}
// Slant twill over the crown, over-under binding on the rim. The fine
// weave fades by its screen frequency so it will not strobe at ground level.
export const rushes=style('split-reed',{vertexColors:true,side:T.DoubleSide,roughness:.833},
 {reedNoise:{value:yarn}},'wrapUV=uv;',`
 float course=wrapUV.y,phi=wrapUV.x*6.2831853;
 float arc=wrapUV.x*112.0+.066*sin(phi*7.0+course*8.);
 float stepY=course*48.+.115*sin(phi*13.+course);
 vec2 reeds=vec2(arc+stepY*.727,arc-stepY*.727);
 vec2 cutoff=1.-smoothstep(vec2(.19),vec2(.98),fwidth(reeds));
 float pattern=smoothstep(-.42,.42,sin(reeds.x*3.14159)*sin(reeds.y*3.14159));
 vec2 folds=1.-abs(fract(reeds)*2.-1.);
 vec2 ridges=(smoothstep(vec2(0.),vec2(.24),folds)*.75+folds*.37-.81)*cutoff;
 float weave=mix(ridges.x,ridges.y,mix(.5,pattern,min(cutoff.x,cutoff.y)));
 float patina=texture2D(reedNoise,vec2(wrapUV.x*3.,course*.032)).g;
 float spokes=abs(sin(phi*11.+.11*sin(phi*5.)));
 float rib=(1.-smoothstep(.0,.23+fwidth(spokes),spokes))*(1.-smoothstep(.19,.96,fwidth(spokes)));
 diffuseColor.rgb*=vec3(.94,.91,.89)+.76*weave+.14*patina+vec3(.207,.156,.133)*rib;
 diffuseColor.rgb*=1.-.27*smoothstep(.968,1.,course);
 `,'uniform sampler2D reedNoise; varying vec2 wrapUV;')
const reedCompile=rushes.onBeforeCompile
rushes.onBeforeCompile=sh=>{reedCompile(sh);sh.vertexShader='varying vec2 wrapUV;\n'+sh.vertexShader}
function brim(bits,band,height){
  // Two sun-faded cords hug the cheeks, knotted underneath the chin.
  const profile=(a,w,h=0)=>{
    const loose=(.0027*sin(5*a+.24)+.0017*sin(9*a+.51)+.001*sin(16*a))*w*w
    const r=.235*w+loose
    return v(r*sin(a),height+.104-.164*w+.017*cos(a)*w+.004*sin(3*a)*w+
        loose+.0062*sin(w*PI)+.00094*sin(22*a+w)*w+h,-.02+r*cos(a))
  }
  for(let q of [-1,1]){
    const A=q*(PI*.5-.285)
    const start=profile(A,.549,-.0014)
    const path=new T.CatmullRomCurve3([start,v(q*.105,.078,.025),
      v(q*.089,-.005,.038),v(q*.073,-.066,.05),
      v(q*.055,-.099,.056),v(q*.032,-.119,.059),v(0,-.131,.062)])
    bits.tube(t=>path.getPoint(t),.00172,0x644930,6,31)
    bits.tube(t=>v(q*(.002+.008*t+.003*sin(t*PI)),-.132-(.017+.005*q)*t,.062+.005*t),.00147,0x735336,5,9)
    bits.ball(start,[.004,.004,.004],0x51371e,9,7)
  }
  bits.ball(v(0,-.13,.062),[.005,.005,.005],0x4b3821,10,8)
  const straw=K(0xb18a56),aged=K(0x8f6636),sun=K(0xc59b61),noise=rand(514)
  band.grid(132,21,(u,w)=>{
   let a=u*TAU
   const dye=straw.clone().lerp(aged,.17+.138*cos(13*a+2.68*w)+.19*S(.88,.988,w))
       .lerp(sun,.225+.14*cos(9*a))
   return [profile(a,w),dye,.893+.072*sin(43*a)+.072*cos(22*a+w)+noise(-.081,.097)]
  },straw,true)
  // A bound rolled edge instead of a stack of crossing hoops.
  for(let [w,h,r,c] of [[1,0,.0031,0x7a4f28],[.986,.00175,.0012,0xc39859],[.817,.001,.00115,0x9e743e],[.47,.0007,.00125,0x866436]]){
    bits.tube(t=>profile(TAU*t,w,h),r,c,5,144)
  }
  for(let i=0;i<22;i++){
    const a=TAU*i/22
    bits.tube(t=>profile(a+.003*cos(5*t+a),.08+t*.92,-.00125),.00162,i%2?0x947044:0x9f7f4b,4,8)
    for(let z=0;z<3;z++){
      const knot=a+(z-1)*.015
      bits.tube(t=>profile(knot+.004*sin(PI*t),.989-.024*cos(PI*t),.00417*sin(PI*t)),.00097,z===1?0x90683b:0x563924,4,7)
    }
  }
  bits.ball(v(0,height+.0995,-.02),[.013,.008,.013],0x875d33,18,6)
}
export function scanHairRoots(skull,s,front,height){
 const detail=group(skull),fall=group(detail)
 detail.userData.strands=fall.userData.tuft=true
 const root=K(s.grey?0x534b40:s.age>.55?0x30251a:0x241b17)
 const settle=whiskers(skull,s,front,Fibers,tresses,root)
 comb(s,detail,fall,Fibers,height)
 let charm=null
 if(s.hat==='straw'){
   const bits=new Shapes(),band=new Shapes()
   brim(bits,band,height);bits.bake(skull,paint);band.bake(skull,rushes)
 }
 if(s.hat==='flower'||s.hat==='pearl'||s.hat==='red'&&s.id===13){
   const side=s.id===16?1:-1
   charm=sprig(skull,s.id,v(side*.0648,height-(s.id===16?.033:.026),.044))
   charm.userData.drop=true
 }
 const sway=tipsSwing(s,fall,charm)
 return {detail,nod(t,smile,talk,turn){settle(t,smile,talk,turn);sway(t,turn)}}
}
export function hair(skull,s,values,front,height){
 const {id,kid,female,grey,hat,age}=s
 const R=rand(id*6317+107),detail=group(skull)
 detail.userData.strands=true
 let cap=new Shapes(),knot=new Shapes(),bits=new Shapes(),band=new Shapes(),tufts=new Fibers()
 let root=K(s.hair==='silver'?0x615953:grey?id===0?0x51483f:id===4?0x31251f:0x403835:age>.55?0x342921:female?id===16?0x281815:id===3?0x30211a:0x201714:0x241b17)
 let ink=K(0x16100d),silver=K(0xd6d1bf)
 const tied=['cap','official','scholar','indigo','wrap','straw'].includes(hat)
 const sidePart=id===1?.345:id===3?-.37:id===13?-.246:id===16?-.394:id===12?-.183:id===11?.126:.097*sin(id)
 const fringe=({1:.168,3:.171,11:.151,12:.109,13:.101,16:.162,18:.0})[id]||0
 function born(a){
  let t=Math.atan2(sin(a),cos(a)),q=abs(t)
  let cr=.412+(kid?.037:female?.026:.008)+age*.125
  if(tied)cr=(hat==="straw"?.358:id===2||id===9?.314:id===17?.255:.34)+.048*G(q-.571,.207)-.034*G(q,.264)
  const sideburn=-.225*G(q-1.068,.148)+.078*G(q-.735,.214)
  let flow=.065*G(t-sidePart,.141)-fringe*.437*G(t-sidePart+(id===16?-.389:.35),.43)
  if(kid)flow+=.016*G(q,.74)-.014*cos(7*t+id)
  if(grey){
    flow+=.097*G(q-.491,.243)-.041*G(q,.267)+.017*sin(5.561*t+id)
    if(id===0)flow+=.016*sin(5.13*t-.88)+.023*cos(10.11*t-.37)-.039*G(t-.431,.234)
    if(id===18)flow-=.061*G(t-.316,.671)
  }
  if(!tied&&!kid)flow+=.028*cos(6.61*t+3.15*id)+.011*sin(18.2*t+3.71*id)
  const fine=S(1.28,1.92,q)*(.0101*sin(11*t+id)+.0094*cos(t*28+id*.367)+.0085*sin(t*53-id)+.016*sin(5*t+.319*id))
  return fine+cr-(1-cos(t))*(.59+.031*age)+sideburn+flow*G(q,.889)
   +.011*sin(7*t+id)+.006*cos(t*19+id)+.005*sin(t*35+id)*G(q,.85)
 }
 function scalp(a,h,r){
  const cols=104,w=((a/TAU+.5)%1+1)%1*cols,n=clamp(0,47.999,(h+.95)/2.52079633*48),i=w|0,j=n|0,fx=w-i,fy=n-j
  let k=i+cols*j,l=(i+1)%cols+cols*j
  let d=lerp(lerp(values[k],values[l],fx),lerp(values[k+cols],values[l+cols],fx),fy)/200000+r
  return v(sin(a)*cos(h)*d,.016+sin(h)*d,-.018+cos(a)*cos(h)*d)
 }
 // Map the shadow cast by the low edge of each lock back to the skin.
 const edge=new Float32Array(256)
 const index=a=>(Math.round(a/TAU*256)+512)%256
 for(let i=0;i<256;i++)edge[i]=born(i*TAU/256)
 const mark=(a,h)=>{
   const k=index(a)
   edge[k]=min(edge[k],h)
 }
 const sweep=female?-sidePart*.89:(id%3-1)*.162+.021
 function wave(a,u,depth,offset=0){
  const h=lerp(born(a)+offset,PI/2,u)
  let along=(female?.63:.29)*sin(a-sidePart)*sin(PI*u)**.84+sweep*u+.016*sin(9*a+u*5)*sin(u*PI)
  let volume=(female&&!kid?.0085:kid?.0036:.0021)*G(u-.39,.28)
  if(female&&id!==18)volume+=.007*G(cos(a)-.345,.61)*sin(u*PI)
  let radius=volume+depth+.00082+(.0062+.00159*sin(12*a)+.00094*sin(a*41-5*u)+.0015*sin(a*4+u*3.58+id))*sin(PI*u)
  if(!tied){
    radius-=.00169*(1-S(.0,.044,u))
    if(grey)radius+=.00157*sin(a*11+u*2.791)*G(u-.182,.124)
  }
  if(tied)radius*=.45+.55*S(.31,.68,u)
  // Bury the low edge just under the occipital contour, allowing
  // the finer fibres to carry the transition into the hairline.
  radius-=S(1.36,1.983,abs(Math.atan2(sin(a),cos(a))))*(.00174+.00039*sin(61*a))*(1-S(0,.107,u))
  let p=scalp(a+along,h,radius)
  p.z-=.014*u**6
  if(kid)p.y-=.0047*u**6
  return p
 }
 cap.grid(176,38,(u,t)=>{let a=TAU*u
  return [wave(a,t,.0006),root,(.75+.27*sin(a*21)*sin(7*a)+.21*t)]
 },root)
 cap.bake(skull,tresses)
 // A dry comb gathers naturally overlapping locks up and back from the part.
 // Each lock rides that head's measured scalp and tapers at the hairline.
 if(fringe){
  let locks=new Shapes()
  const count=kid?11:id===18?5:9
  for(let side of [-1,1]){
   for(let j=0;j<count;j++){
    let a=sidePart+side*(.052+j*(1.07/count)),w=R(.083,.171)
    let fore=G(a,.871)
    let curl=fringe*(kid?R(.48,.71):(.19+.396*G(a+.247,.49)))*(.63+.37*fore)
    if(id===16||id===13)curl*=side>0?1.27:.68
    if(id===1)curl*=side<0?1.26:.47
    let offset=R(.013,kid?.049:.067),rise=R(.135,.285)
    let c=root.clone().multiplyScalar(R(.73,1.18))
    function lock(shift,t,air){
     let k=a+w*shift*(1-.42*t),plane=born(k)
     let drift=(kid?.242:.616)*side*S(.04,.92,t)
     let az=k+drift-(kid?.072:.162)*side*G(t-.227,.19)+.024*sin(4*t+a*3.2)
     let wispy=.019*cos(2.2*shift+j)*G(t,.141)
     let el=lerp(plane+offset-curl+.024*shift*shift+wispy*.668+.016*cos(a*3.69+id),1.42-rise,t)
     if(t<.118)mark(az,el)
     el+=.08*sin(5.47*t+side)*t*(1-t)
     let edge=1-shift*shift
     let rad=(.0102+.0077*edge)*(kid?.805:id===3?.767:1)*sin(PI*t)**.64
     rad+=.0013*(1-t)*edge+.00045*cos(shift*17+j)*sin(PI*t)
     return scalp(az,el,air+rad+.00065)
    }
    locks.grid(10,23,(u,t)=>[lock(u*2-1,t,0),c,.85+.18*cos(TAU*5*u+.5*t)+.19*sin(PI*u)],c)
    for(let i=0;i<32;i++){
     let r=R(-1,1),high=R(.00013,.00111),start=R(-.076,.042)
     let col=id===18&&R()<.36?silver.clone().multiplyScalar(.48):c.clone().multiplyScalar(R(.64,2.48))
     tufts.add(15,R(.00012,.00026),col,t=>{
      let p=lock(r,t,high+.0014*sin(t*6+r))
      p.y+=start*.069*G(t,.18)
      p.z+=.003*G(t,.1)*fore
      return p
     })
    }
   }
  }
  locks.bake(skull,tresses)
 }
 if(female&&!kid){
  let rolls=new Shapes()
  for(let q of [-1,1]){
   let shift=q*R(.0,.006),long=id===16||id===1?.096:.059
   const coil=(t,j)=>{
    let k=j/3*TAU+t*26
    let meridian=.817+1.721*t+.043*sin(k)
    let el=.543-.103*t+.028*cos(k)+.078*sin(PI*t)
    let depth=.014+.0032*cos(k)-.021*G(t-.01,.141)-.016*G(t-1,.16)
    return scalp(q*meridian,el,depth)
   }
   if(id!==18)for(let j=0;j<3;j++)rolls.tube(t=>coil(t,j),t=>.004+.003*sin(t*PI),root.clone().multiplyScalar(.95+.22*j),7,37)
   for(let j=0;j<42;j++){
    let length=long*R(.48,.793),a=R(.899,1.161)
    let h=R(.18,.33),depth=R(.002,.009),rad=R(-.005,.006)
    let start=scalp(q*a,h,depth)
    let end=v(q*.071+shift+rad,start.y-length,.022+rad+.004*R())
    let curve=new T.CubicBezierCurve3(start,v(.077*q,.024,.038),v(.071*q,.005,.032+rad),end)
    tufts.add(14,R(.00009,.000265),root.clone().multiplyScalar(R(.77,1.78)),t=>curve.getPoint(t))
   }
  }
  if(rolls.idx.length)rolls.bake(skull,tresses)
 }
 for(let j=0;j<576;j++){
  let a=R(0,TAU),w=R(.000079,.000297),depth=R(.00039,.00276),offset=R(-.019,.112),c=R()<((grey?.27+.38*G(cos(a)-.28,.35):.04)*age)?silver.clone().multiplyScalar(R(.18,.65)):root.clone().multiplyScalar(R(.32,2.66))
  const back=S(1.26,2.09,abs(Math.atan2(sin(a),cos(a))))
  tufts.add(15,w*(1-.226*back),c,t=>wave(a+.006*sin(12*t+j),t,depth+.00056*sin(21*t+j),offset+back*.026))
 }
 for(let side of [-1,1]){
  for(let j=0;j<116;j++){
   let a=side*R(.11,1.47),L=R(.17,.62),offset=R(-.072,.039),dep=R(.0007,.0051),c=root.clone().multiplyScalar(R(.7,2.6))
   tufts.add(9,.00011,c,t=>wave(a+side*t*.23,t*L,dep+.003*sin(t*PI),offset))
  }
  // Separate taper at the temple
  for(let j=0;j<65;j++){
   let a=side*R(.97,1.152),p0=wave(a,.12,.001),p1=wave(a,.03,.002),L=R(.014,female?.056:.041)
   tufts.add(8,.00019,grey&&R()<.53?silver.clone().multiplyScalar(R(.34,.69)):root.clone().multiplyScalar(R(.58,1.75)),t=>{
    let p=p0.clone().lerp(p1,S(0,.38,t));p.x+=side*.003*sin(PI*t);p.z+=.003*sin(6*t)+.003*t;p.y-=L*t*t;return p
   })
  }
 }
 const bun=(center,Rx,Ry,Rz,twist)=>{
  knot.grid(64,23,(u,w)=>{
   let a=TAU*u+twist*w,b=PI*(w-.5),d=1+.019*sin(32*a+18*w)+.046*cos(7*a-w*2-.67*id)+.037*sin(3*a+w*6.18+id)
   return [v(Rx*cos(b)*sin(a)*d+.0026*cos(a+b)*cos(b)+.0088*sin(b)*sin(id+1),Ry*sin(b)+.0028*cos(2*a+id)*cos(b),Rz*cos(b)*cos(a)*d).add(center),root,.84+.25*sin(29*a-24*w)]
  },root)
 }
 const bunY=height+(id===13?.035:id===1?.022:id===16?-.014:s.hair==='low'||s.hair==='silver'?-.068:.011)
 const bunZ=s.hair==='low'||s.hair==='silver'?-.099:id===16?-.079:-.043+.008*sin(4*id)
 let flutter=null
 const tie=K(kid||hat==='red'?0x8f3023:hat==='flower'?0x9b5d51:0x343235)
 if(s.kid){
  if(hat==='two')for(let q of [-1,1]){
   bun(v(.058*q,height-.014,-.017),.028,.025,.027,1.08)
   bits.tube(t=>v(q*(.053+.018*t),height-.011-.055*t,-.001+sin(t*5)*.012),t=>.004-.002*t,tie)
   bits.ball(v(q*.061,height-.018,.003),[.011,.006,.008],tie)
  }
  else {bun(v(0,bunY-.014,-.034),.025,.027,.023,.6);band.ball(v(0,height+.002,-.034),[.027,.005,.026],tie)}
 }else if(hat==='official'||hat==='cap'||hat==='scholar'){
  let tall=hat==='official'?.116:hat==='scholar'?.098:.084,dye=K(hat==='scholar'?0x3c4444:0x211e20)
  band.grid(64,17,(u,w)=>{
   let a=u*TAU,d=1.098-.058*sin(PI*w)-.148*w*w+.021*sin(a*9+2*w)*w
   d*=1-S(.731,1,w)
   return [v(.086*d*sin(a),.043+.008*cos(a)+w*tall-.017*w*cos(a)-.278*tall*S(.764,1,w),-.014+.104*d*cos(a)),dye,.7+.22*sin(PI*w)]
  },dye)
  for(let q of [0,.006])bits.tube(t=>v(.094*sin(TAU*t),.046+q+.008*cos(t*TAU),-.014+.115*cos(t*TAU)),.0028,hat==='official'?0x604535:0x332f29,6,64)
  if(hat==='official'){
   bits.ball(v(0,.079,.094),[.014,.02,.007],0x916132)
   bits.ball(v(0,.079,.1),[.009,.014,.005],0x9caa8a)
   bits.tube(t=>v(lerp(-.134,.134,t),height+.015,-.038),.0037,0x987241)
  }
 }else{
  let b=s.bun
  bun(v(0,bunY,bunZ),b*(id===1?1.55:id===3?1.48:1.09),b*(hat==='red'?1.26:id===16?1.18:.83),b,1.38)
  if(id===1||id===13||id===16){
    // A coiled ribbon around the chignon, finished in two short fabric ends.
    for(let i=0;i<3;i++)bits.tube(t=>{
     let a=t*TAU,r=b*(id===1?1.41:1.06)+.0023*cos(a*9+i*TAU/3)
     return v(r*sin(a),bunY-.007+.0025*sin(a*9+i*TAU/3),bunZ+(b+.003)*cos(a))
    },.00284,i===1?0xa86a40:tie,5,58)
    const anchor=v(.003,bunY-.006,bunZ-b-.005)
    flutter=ties(skull,band,anchor,tie,s)
  }
  for(let i=0;i<3;i++)bits.tube(t=>v((b+.002)*sin(t*TAU),bunY-.016+i*.003+.0015*sin(t*TAU),(b+.001)*cos(t*TAU)+bunZ),.0022,tie,5,42)
  if(female){
   for(let side of [-1,1]){
    let low=s.hair==='low'||s.hair==='silver'
    const loaded=side*(id%2?1:-1)
    bun(v((low?.0237:.024)*side,height-(low?.083:.052)+.006*loaded,low?-.085:-.069),.0413,.043,.042-.004*loaded,-.91*side)
    if(side===1)bun(v(.003,height-(low?.077:.052),low?-.098:-.083),.045,.043,.036,1.18)
    for(let j=0;j<26;j++){
     let a=side*R(.56,1.01),p0=wave(a,.09,.0012),p1=v(side*R(.056,.086),height-R(.028,.054),.022),p2=v(.074*side,height-.02,-.082),p3=v(.025*side,height-.044,-.089)
     let path=new T.CubicBezierCurve3(p0,p1,p2,p3)
     tufts.add(16,.00018,root.clone().multiplyScalar(R(.87,2)),t=>path.getPoint(t))
    }
   }
  }
  if(hat==='pin'||female||hat==='twine'){
   let shade=K(female?0xba9253:0x734125)
   bits.tube(t=>v(-.083+.155*t,bunY-.002-.011*t,bunZ+.004),t=>.0033*(1-.8*t**6),shade)
   bits.ball(v(-.077,bunY-.002,bunZ+.004),[.009,.005,.005],shade)
   if(hat==='comb'){
    for(let i=0;i<7;i++){
      const theta=1.04+.054*i
      bits.tube(f=>scalp(-theta,.369+.408*f,.012+.006*f),.0018,0x966235,5,12)
    }
    bits.tube(f=>scalp(-1.025-.364*f,.747+.023*sin(PI*f),.019),.0053,0xa96031,8,19)
    for(let f of [.18,.5,.82])bits.ball(scalp(-1.025-.364*f,.747+.023*sin(PI*f),.023),[.003,.003,.003],0xd3b173)
   }
  }
 }
 if(hat==='wrap'||hat==='indigo')flutter=headscarf(band,bits,scalp,s,skull)
 if(hat==="straw")brim(bits,band,height)
 if(knot.idx.length)knot.bake(skull,tresses)
 if(bits.idx.length)bits.bake(skull,paint)
 if(band.idx.length)band.bake(skull,textile)
 // Keep the later tuft pattern stable as the groom moves to the facial mesh.
 for(let j=0;j<1120;j++)R()
 const hairline=a=>{
   const u=a/TAU*256,f=u-Math.floor(u),k=Math.floor(u+512)
   const at=i=>(.5*edge[i%256]+.25*edge[(i+1)%256]+.25*edge[(i-1)%256])
   return lerp(at(k),at(k+1),f)
 }
 // Short return hairs at the nape follow the pull of the knot.
 // Their fine ends break up the contour. Coarser hairs start further
 // in, so that the hairline stays readable against backlight.
 {
   const rnd=rand(321007+id*5881)
   for(let i=0;i<121;i++){
     const side=i%2?1:-1
     const a=side*rnd(1.284,3.142),near=S(1.3,1.84,abs(a))
     const flick=rnd(-.084,.039)*side-.032*sin(5*a+id)
     const lift=rnd(.008,.082)+.046*near
     const tilt=rnd(-.028,.037)
     for(let j=0;j<5;j++){
       const b=a+rnd(-.024,.024),start=born(b)
       const along=flick+rnd(-.021,.019),h=lift*rnd(.61,1.17),depth=rnd(.00042,.00169),wave0=rnd(.001,.0024)
       const col=grey&&rnd()<.151?silver.clone().multiplyScalar(rnd(.056,.293)):root.clone().multiplyScalar(rnd(.57,2.37))
       tufts.add(6,rnd(.000092,.000228),col,t=>{
         let slip=along*t+tilt*sin(PI*t)
         let el=start+.16*(1-t)**1.71-h*t
         return scalp(b+slip,el,depth+wave0*sin(PI*t)-.00051*t**4)
       })
     }
   }
 }
 if(!tied||hat!=="indigo"){
   // Downy transitional hairs in irregular groups. Start with a tapered end,
   // flowing forward and then to one side rather than a solid fringe.
   let scatter=rand(16091+id*1209)
   for(let n=0;n<129;n++){
     const a=scatter(-1.24,1.24),base=hairline(a)
     const slant=(a>sidePart?1:-1)*scatter(.023,.122)
     const lock=G(a-sidePart,.544),length=scatter(.023,.107)*(kid?1.24:.857)
     for(let j=0;j<5;j++){
       let k=a+scatter(-.024,.022),el=base+scatter(-.021,.028)
       let h=length*scatter(.36,1.04),depth=scatter(.0011,.0034)
       let c=(grey&&scatter()<.241?silver.clone().multiplyScalar(scatter(.21,.54)):root.clone().multiplyScalar(scatter(.78,3.39)))
       let q=slant*scatter(.86,1.1)
       tufts.add(8,scatter(.000081,.000174),c,t=>{
         let theta=k+q*(.994-t)+.014*sin(PI*t)
         let elevation=el-h*t+.09*(1-t)**2
         let b=scalp(theta,elevation,depth+.0016*sin(PI*t)-.002*t**4)
         return b
       })
     }
   }
   // Individual fine strands at the temple follow its profile down towards
   // the cheek. Longer on the two young women who have just come in from the fields.
   for(let side of [-1,1])for(let j=0;j<31;j++){
     if(grey&&j>7)continue
     let q=side*scatter(.788,1.018),p=wave(q,.281,.0011)
     let rise=hairline(q)-scatter(.043,.124)
     let d=scalp(q,rise,.0045),s=scatter(.005,.025)+(id===16||id===13?.018:0)
     let end=scalp(q+.048*side,rise-.126,.004)
     end.y-=s
     let mid=scalp(q-side*.076,rise+.187,.012)
     let B=new T.CubicBezierCurve3(p,mid,d,end)
     tufts.add(14,scatter(.000082,.000186),root.clone().multiplyScalar(scatter(.7,1.99)),t=>B.getPoint(t))
   }
 }
 // The short locks directly above the ear follow the jaw instead of
 // ending at the hairline. Length, side and parting are specific to each cut.
 if(female||kid){
   const fine=rand(8975+id)
   for(let s of [-1,1]){
     const count=kid?1:id===18?2:3
     for(let k=0;k<count;k++){
       let a=s*(.684+.085*k+fine(-.012,.025))
       const base=wave(a*.963,.213,.0022)
       const height=(id===18?.069:kid?.059:k===0?.083:.105)*fine(.87,1.246)
       const tip=wave(a,.0,.0041)
       let l=(s===Math.sign(sidePart)?1.112:.763)
       tip.y-=l*height*.781
       tip.x=s*(id===18?.072:kid?.064:.067)+fine(-.002,.003)
       tip.z=.036+fine(-.013,.007)
       const c=wave(a,.066,.011),p=tip.clone().add(v(s*.012,.019,.011))
       const baseCol=id===18?silver.clone().multiplyScalar(.53):root
       const curve=new T.CubicBezierCurve3(base,c,p,tip)
       for(let j=0;j<(id===18?8:18);j++){
         const q=fine(-.0022,.0024),r=fine(-.003,.003)
         const k=fine(.812,1.0)
         tufts.add(18,fine(.000072,.000176),baseCol.clone().multiplyScalar(fine(.6,2.48)),t=>{
           let f=t*k,p=curve.getPoint(f)
           p.x+=q+.0023*s*sin(9*t+k)
           p.z+=r+.0019*cos(t*7+r*542)
           return p
         },true)
       }
     }
   }
 }
 margins(tufts,s,hairline,scalp,wave,root)
 tufts.make(detail)
 const settle=whiskers(skull,s,front,Fibers,tresses,root)
 const swing=looseHair(skull,detail,s,scalp,wave,hairline,height,tresses,Fibers,root)
 return {detail,hairline,nod(time,smile,talk,turn){
    settle(time,smile,talk,turn)
    swing(time,turn)
    flutter?.(time,turn)
 }}
}

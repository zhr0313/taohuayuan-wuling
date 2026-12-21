import {stand} from './grove.js'
import {T,v,K,Shapes,style,paint,mesh,group,rand,sin,cos,abs,exp,TAU,PI,max,min,lerp,S,G,clamp} from './kit.js'
import {mountains,voile} from './farbank.js'
import {shower} from './drizzle.js'
import {willows} from './willow.js'
import {landing} from './jetty.js'

const reach=(x)=>33.419+.89*sin(.399*x)+.613*cos(.702*x+.65)+.213*sin(x*1.11)
const trees=[[-20.99,30.83,1.12,1,true],[-4.01,31.84,1.0,-1,true],[-12.58,32.21,.775,-1,false],[-25.58,31,.767,-1,false],[-6.8,20,1.16,1,false],[-18.4,22.11,.96,-1,false],[1.17,26.1,.79,1,false],[-25.1,23,.99,-1,false]]
const boulders=[[-20.4,31,1.21],[-14.17,31.71,.71],[-21.6,30.72,1.4],[-4.57,31.97,.66],[-11.53,32.41,.52],[-18.89,28.81,.49],[-14.371,27.53,.537],[-5.961,28.136,.59]]
export function onOuterBank(n){return n===18||n===20}
const promenade=(x,d)=>min(abs(x+17+.63*(1.-S(22,30,d))),abs(x+8.64+.447*cos(d*.61)))
function grade(x,d){
 let shore=d-reach(x),foot=promenade(x,d)
 let surface=.727+.0076*(30-d)+.061*sin(.74*x+1.36*d)*cos(.58*x-.321*d)+.024*sin(2*x+2.347*d)
 surface+=.116*S(.581,3.914,foot)*sin(.937*d+.741*x)*cos(.64*d)
 surface+=S(24,13,d)*(4.78+1.91*cos(.321*x+.632*d))
 surface+=S(13.71,24.31,abs(x+12))*(3.827+1.641*sin(.448*d))*(1.-S(25.4,34.5,d))
 surface-=.133*(1.-S(.78,1.793,abs(x+17)))*S(29.,30.92,d)
 return surface-(1.17+max(.51,surface))*S(-1.056,1.134,shore)
}
export function outerGround(x,d,n){
 if(n===20&&abs(x+17)<.914&&d>31.026&&d<37.612)return .713
 return grade(x,d)
}
export function bankBlock(x,d,n){
 if(n===18&&(x+11.16)**2+(d-31.414)**2<.594**2)return true
 if(x< -26.71||x>2.413||d<18.17)return true
 if(n===20&&d>30.98&&abs(x+17)<1.322){
   if(abs(x+17)<.625&&d<37.194)return false
   return true
 }
 if(d>reach(x)-.764)return true
 for(let [u,h,k] of trees)if((x-u)**2+(d-h)**2<(.292*k+.271)**2)return true
 for(let [u,h,k] of boulders)if((x-u)**2+(d-h)**2<(.872*k+.176)**2)return true
 return false
}
function shingle(root,noise,cached){
 const R=rand(52036627)
 let beach=new Shapes()
 const surface=style('wet earth',{vertexColors:true,side:T.DoubleSide,roughness:.867},{clay:{value:noise}},'',
   `vec2 q=vRest.xz;
    float v=texture2D(clay,q*.311).r;
    float p=texture2D(clay,q*2.81+vec2(v*.053)).r;
    float rock=texture2D(clay,q*7.11).r;
    diffuseColor.rgb*=.316+.761*v+.617*p+.613*(rock-.51);
    float moist=1.-smoothstep(.241,.72,vRest.y);
    diffuseColor.rgb*=1.-.437*moist;
    float gloss=smoothstep(.51,.64,v+.082*(p-.29));
    float puddle=smoothstep(.528,.614,texture2D(clay,q*.139).r+.196*(p-.39));
    `,'uniform sampler2D clay;',`
    vec3 V=normalize(vViewPosition);
    float lit=clamp(1.-abs(dot(V,normal)),.0,1.);
    outgoingLight+=vec3(.296,.359,.411)*lit*lit*(.342*gloss+.382*moist+.367*puddle)*p;
   `)
 // Coordinates are regular at both footpaths, then spread over a distant embankment.
 if(!cached){
  beach.grid(260,165,(u,t)=>{
    let x=-46+70*u,d=lerp(6.,36.4,t),y=grade(x,d)
    const worn=(1.-S(.489,1.426,promenade(x,d)+.31*sin(d*2.814+.41*x)))+.87*(1.-S(.877,1.631,abs(d-27.1-.71*cos(x*.71))))
    let col=K(0x63632e).lerp(K(0x9b7c54),min(1,worn+.591*S(-1.41,-.43,d-reach(x))))
    let f=R(.891,1.07)*(.857+.116*sin(1.413*x+2*d)+.113*cos(.873*x-1.614*d))
    for(let [u,h,k] of boulders)f*=1.-.721*G(Math.hypot(x-u,d-h),1.11*k)
    return [v(x,y,-d),col,f]
  },0x7b704f)
 }
 const bed=cached?.bed||beach.geometry()
 mesh(root,bed,surface)
 const standInRain=stand(root,48511,true)
 const rng=rand(51290)
 if(!cached){
  for(let j=0;j<493;j++){
     let x=rng(-40,19),d=rng(8.31,32)
     if(x> -27.2&&x<3.11&&d>17.86)continue
     let y=grade(x,d),h=rng(1.621,7.881)
     standInRain.tree(x,y-.156,d,h,h*rng(.23,.434),rng()<.73?0x35431f:0x5b5528,1.02)
  }
  // Lower willow scrub runs along the high water line and feathers the
  // turning at the head of each path.
  for(let j=0;j<266;j++){
     const x=rng(-29,3.5),d=rng(18.21,32.4)
     if(promenade(x,d)<2||abs(d-27.1-.71*cos(x*.71))<1.697)continue
     const y=grade(x,d),h=rng(.214,.812)
     standInRain.tree(x,y,d,h,h*rng(.439,.813),rng()<.5?0x556131:0x545d29,.779)
  }
 }
 const forest=standInRain.finish(cached)
 const material=style('river shale',{vertexColors:true,side:T.DoubleSide,roughness:.714},{silt:{value:noise}},'',
  `vec3 p=vRest;
   vec2 q=vec2(.338*p.x+.31*p.z,p.y+.11*p.x);
   float grain=texture2D(silt,q*1.84).r;
   float vein=texture2D(silt,q*6.318).r;
   float strata=smoothstep(.017,.106,abs(fract(q.y*7.42+grain*.63)-.5));
   diffuseColor.rgb*=.272+.618*grain+.867*vein+.128*(1.-strata);
   float salt=smoothstep(.561,.794,grain+.178*vein);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.114,.126,.027),.529*salt);
   diffuseColor.rgb*=.361+.651*smoothstep(.171,.488,p.y);
  `,'uniform sampler2D silt;')
 const stones=new Shapes()
 function stone(x,d,y,r,detailed){
    let a0=R(0,TAU),roll=R(-.286,.17),h=R(.32,.68),w=R(.493,.933),z=R(.61,.988)
    const c=K([0x524538,0x3e402d,0x46514a,0x645543,0x4c4d46][R(0,5)|0]).multiplyScalar(R(.873,1.26))
    const power=(a,b)=>Math.sign(a)*Math.abs(a)**b
    stones.grid(detailed?21:7,detailed?11:4,(u,t)=>{
       let a=TAU*u,b=PI*(t-.5)
       let n=cos(a*5-3.471*t+a0)*.079+.064*sin(7*a+3.617*t+2*a0)+.037*cos(11*a-5.672*t)
       let X=power(cos(a),.824)*cos(b)**.767*(w+n)
       let D=power(sin(a),.78)*cos(b)**.767*(z+n)
       let Y=power(sin(b),.749)*(h+n*cos(b))+.116*sin(3*a+t+a0)*cos(b)+roll*X
       return [v(x+r*(X*cos(a0)+D*sin(a0)),y+r*Y,-d+r*(D*cos(a0)-X*sin(a0))),c,.59+.446*S(.371,.817,t)]
    },c)
 }
 if(!cached){
  for(let [x,d,k] of boulders)stone(x,d,grade(x,d)-.09,k,true)
  for(let j=0;j<491;j++){
    let x=R(-33,9),d=reach(x)+R(-.367,1.972),r=R(.069,.758)
    if(abs(x+17)<1.314+r)continue
    stone(x,d,.146-.25*r,r,j<101)
  }
  for(let i=0;i<1856;i++){
     let x=R(-23,-4.22),d=R(22.8,33.22)
     if(abs(x+17)<1.24&&d>30.7)continue
     let r=R(.013,.063)
     stone(x,d,grade(x,d)-.39*r,r,false)
  }
 }
 const shale=cached?.shale||stones.geometry()
 mesh(root,shale,material).castShadow=true
 return {bed,shale,...forest}
}
function shivering(root,noise,clock,cached){
 const R=rand(8821649)
 const mat=style('reed beds',{vertexColors:true,roughness:.86,side:T.DoubleSide},
  {clock,detail:{value:noise}},
  `float wind=sin(clock*1.214+.947*position.x+.598*position.z)+.334*sin(clock*2.37+position.x+position.z*1.443);
   transformed.x+=.053*waving*wind;transformed.z+=.018*waving*wind;
  `,
  `float grit=texture2D(detail,vec2(vRest.x*.609+vRest.z*.69,vRest.y*.748)).r;
   diffuseColor.rgb*=.39+1.093*grit;
  `,'uniform sampler2D detail;uniform float clock;',`
    outgoingLight+=diffuseColor.rgb*(.069+.28*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.));
  `)
 const old=mat.onBeforeCompile
 mat.onBeforeCompile=sh=>{old(sh);sh.vertexShader='uniform float clock;attribute float waving;\n'+sh.vertexShader}
 if(cached){mesh(root,cached.rushes,mat);return cached}
 let kites=new Shapes(),motion=[]
 const bake=(y,h)=>{
    for(let k=motion.length;k<kites.xyz.length/3;k++){
       let d=kites.xyz[k*3+1]-y
       motion.push(clamp(.0,1,(d/max(.211,h))**2)*min(1.317,h))
    }
 }
 // Curled tips on marsh grass; the filaments of the reed catch the sky.
 function rush(x,y,z,h,a,c,detail){
    let lean=R(.088,.794)*h,r=R(.0071,.0176)
    if(!detail)r=R(.0033,.0111)
    let bx=cos(a),bz=sin(a),shine=R(.52,1.0)
    let raise=R(.19,.41)*lean
    kites.grid(detail?2:1,detail?6:3,(q,t)=>{
       let k=lean*t**1.5,w=r*(2*q-1)*(.073+.927*(1.-t*t))
       return [v(x+bx*k-w*bz,y+t*h-raise*t**3-.369*abs(w),z+bz*k+w*bx),c,shine*(.32+.83*t+.147*sin(PI*q))]
    },c)
 }
 function ear(x,y,z,h,a){
   let lean=R(.086,.34),bend=R(-.046,.061),offset=R(-.089,.223)
   let top=R(.183,.387)
   let dir=v(sin(a),-.11,cos(a))
   let axis=t=>v(x+bend*t,y+h*t,z+.063*t).addScaledVector(dir,lean*t*t)
   kites.tube(axis,t=>(.0062-.0034*t),0x82753c,4,8)
   const p=axis(1)
   for(let j=0;j<35;j++){
     let u=j/35,ang=j*2.398
     let q=R(.011,.033)*(.277+.723*(1-u))
     let c=K(j%3?0xc9b682:0xf6dfad).multiplyScalar(R(.784,1.19))
     kites.grid(1,3,(s,t)=>{
        let l=top*(.689*u+t*(.251+.06*sin(j*6.9)))
        const dx=l*(.33+.287*lean+offset),d=q*t,r=(s-.5)*(.011-.01*t)
        return [v(d*cos(ang)+r,l,d*sin(ang)-r).add(p).addScaledVector(dir,dx),c,.62+.39*t]
     },c)
   }
 }
 for(let n=0;n<483;n++){
   let x=R(-30,3.1),d=reach(x)+R(-.911,.826)
   if(abs(x+17)<1.498||abs(x+8)<2.06)continue
   let y=max(.087,grade(x,d)-.056)
   let h=R(.502,1.091)+.28*sin(.71*x)
   for(let j=0;j<10;j++)rush(x+R(-.09,.09),y,-d+R(-.07,.07),h*R(.686,1.139),j*2.398+n*.731,j%3?0x818233:0x97823f,true)
   if(R()<.817)ear(x,y,-d,h*1.217,n*2.31)
   bake(y,h*1.2)
 }
 for(let n=0;n<7199;n++){
   let x=R(-30,5),d=R(19.31,reach(x)-.51)
   if(promenade(x,d)<R(.426,1.162)||abs(d-27.1-.71*cos(x*.71))<R(.515,1.124))continue
   let y=grade(x,d)-.037,h=R(.137,.501)*(.83+.32*sin(1.567*x+1.721*d))
   let color=R()<.59?0x5a691e:R()<.76?0x78802a:0x9f8d47
   for(let j=0;j<9;j++)rush(x+R(-.083,.083),y,-d+R(-.089,.089),h*R(.68,1.121),j*2.398+n*.318,color,false)
   bake(y,h)
 }
 const g=kites.geometry()
 g.setAttribute('waving',new T.Float32BufferAttribute(motion,1))
 mesh(root,g,mat)
 return {rushes:g}
}
// The final riverbank uses over a million triangles. Prepare just the
// immutable geometry in the same offline worker, keeping the real timbers,
// skiff, spray, lighting and wind controllers local to the active view.
export function fordGeometry(){
 const root=new T.Group(),clock={value:0}
 return [shingle(root,null),mountains(root,null,clock),shivering(root,null,clock),willows(root,null,clock,grade,trees)]
}
export function outside(scene,noise,timber,lake,request){
 const root=group(scene),clock={value:0}
 root.name='山外 · 武陵旧渡';root.visible=false
 let made=false,jetty,water,rain
 // A mooring post on the lower ford. Actual carvings live upstream,
 // on the same two banks visited on the outward trip.
 const marker=group(root,-11.16,grade(-11.16,31.414)-.075,-31.414)
 marker.userData.read='bank'
 const post=new Shapes()
 const top=v(.023,1.312,-.033)
 post.tube([v(0,-.364,0),top],t=>.145-.021*t,0x53372a,17)
 post.tube([top,top.clone().add(v(0,.028,0))],.128,0x9f744a,17)
 for(let j=0;j<7;j++){
    post.tube(t=>v(.017+.14*cos(t*TAU),.764+.03*j+.029*t-.034*cos(t*TAU),-.021+.143*sin(t*TAU)),.018,j%2?0x937349:0x785d3a,6,27)
 }
 post.tube(t=>v(.011+.62*t,.97-1.22*t+.368*t*t,-.17-.852*t),.017,0x8c6f44,6,14)
 post.bake(marker).castShadow=true
 function setup(){
   if(made)return
   const batch=request?.()||[]
   shingle(root,noise,batch[0])
   mountains(root,noise,clock,batch[1]);voile(root,noise,clock)
   jetty=landing(root,timber,noise)
   water=new T.InstancedMesh(new T.PlaneGeometry(250,188).rotateX(-PI/2),lake,1)
   water.setMatrixAt(0,new T.Matrix4().makeTranslation(-11,.17,-47));root.add(water);water.userData.read='ford'
   shivering(root,noise,clock,batch[2])
   willows(root,noise,clock,grade,trees,batch[3])
   rain=shower(root,clock)
   made=true
 }
 return {root,setup,
   draw(n,t,boat){
     setup()
     root.visible=true
     clock.value=t
     marker.visible=n===18
     jetty.root.visible=n===20
     if(n===20)jetty.tie(boat)
     return water
   }}
}

import {T,v,Shapes,rand,K,cos,sin,TAU,PI,min,max,abs,S,lerp,organic,paint,group,mesh,G} from './kit.js'

// A shallow fishing punt. The same sheer defines the bottom, ribs, side
// strakes, benches, nail heads and gunwales. Its origin rides .105 m below
// the surface. All three appearances share the same meshes.
export function fishingBoat(timber){
 const root=new T.Group(),boards=new Shapes(),hardware=new Shapes(),rope=new Shapes()
 const R=rand(31772)
 const L=3.146
 const width=z=>.843-(z<0?.743:.514)*Math.pow(min(1,abs(z)/L),2.304)
 const rise=z=>Math.pow(abs(z)/L,2.91)*(z<0?.332:.176)
 const gun=z=>.491+rise(z)
 const deck=z=>.209+.48*rise(z)
 const chine=(s,z,t,k=0)=>v(s*(width(z)*(.763+.237*t)+k),lerp(-.117+.728*rise(z),gun(z),t),z)
 // Pick a single stave in the wood atlas, with the grain along its length.
 function board(n,m,fn,col,girth=.084,length=1.33){
   const first=boards.uv.length,off=(.5+Math.floor(R(0,9)))/9,d=R()
   boards.grid(n,m,fn,col)
   for(let k=first;k<boards.uv.length;k+=2){
    const a=boards.uv[k],b=boards.uv[k+1]
    boards.uv[k]=off+(b-.5)*girth
    boards.uv[k+1]=d+a*length
   }
 }
 const tar=0x38271e,iron=0x453a31,cord=0xae8454,cordShade=0x744727
 const stain=(x,l=1)=>K(x).multiplyScalar(l)
 const brass=0x997854
 for(let s of [-1,1]){
   for(let j=0;j<4;j++){
     let c=stain(0xffd4a5,R(1.37,1.93)),t0=j/4
     for(let k of [-1,1]){
       board(52,5,(u,w)=>{let z=(u*2-1)*L,t=t0+w*.25
         let p=chine(s,z,t,k*.017)
         p.x+=s*k*(.004*sin(PI*w)+.002*sin(z*6+j))
         return [p,c,(.481+.523*S(.33,.89,t))*(.666+.334*S(0,.18,1-abs(2*w-1)))]
       },c,.087,2.16)
     }
     hardware.tube(t=>chine(s,(t*2-1)*L,t0,.019),.0058,tar,6,45)
   }
   for(let k of [-1,1]){
     board(58,2,(q,f)=>{let z=L*(2*q-1);return v(s*(width(z)+k*.046),gun(z)-.044+.081*f,z)},0xb88560,.056,2.1)
   }
   board(58,6,(u,w)=>{let z=L*(2*u-1);return v(s*(width(z)+.046*(2*w-1)),gun(z)+.037+.006*sin(w*PI),z)},0xf5c58e,.051,2.1)
   hardware.tube(t=>{let z=(t*2-1)*L;return v(s*(width(z)+.007),gun(z)-.055,z)},.028,tar,9,56)
   for(let j=-6;j<=6;j++){
     const z=j*.494
     hardware.tube(t=>chine(s,z,.31+.684*t,-.038),.039,0x69452e,8,6)
     for(let h of [-1,1])hardware.ball(v(s*width(z),gun(z)+.043,z+h*.032),[.011,.004,.011],iron,8,4)
     hardware.ball(chine(s,z,.859,.02),[.008,.012,.012],iron,8,4)
   }
   // Transoms close both ends, including the squared-off stern.
   let z=L*s
   for(let j=0;j<4;j++)board(6,3,(u,w)=>{
     let b=chine(1,z,.25*(j+w))
     return v((2*u-1)*(b.x+.029),b.y,z)
   },stain(0xf4c693,1.3),.071,width(z)*.72)
   hardware.tube(t=>v((2*t-1)*(width(z)+.04),gun(z)+.008,z),.042,0x582e1d,9,4)
 }
 for(let j=-6;j<=6;j++){
   let c=stain(0xe3be98,R(1.06,1.72))
   board(47,6,(u,w)=>{
     let z=(u*2-1)*L,x=(j+w-.5)/6.5*width(z)*.974
     let shade=.877+.128*sin(PI*w)-.331*S(.62,1,abs(x/width(z)))
     return [v(x,deck(z)+.006*sin(w*PI),z),c,shade*(1-.33*G(z+2.25,.58)-.31*G(z-1.15,.29))]
   },c,.083,2.98)
 }
 function bench(z,y,depth,c,gr=.081){
   const span=width(z+Math.sign(z)*depth*.5)-.023
   board(16,8,(u,w)=>v((u*2-1)*span,y+.008*sin(PI*w),z+depth*(w-.5)),c,gr,.635*span)
   for(let s of [-1,1]){
     board(12,2,(u,w)=>v((2*u-1)*span,y-.053*w,z+s*depth*.5),stain(c,.754),.018,.641*span)
     for(let k of [-1,1])hardware.ball(v(s*(span-.046),y+.007,z+.29*depth*k),[.012,.005,.012],iron,7,4)
     hardware.tube(t=>v(s*(span-.088),lerp(deck(z),y-.021,t),z),.047,0x4f3728,7,2)
   }
 }
 bench(-.868,.481,.287,stain(0xf0cf91,1.882))
 bench(1.245,.493,.319,stain(0xf4c198,1.671))
 // Foredeck, cleat and lashings
 for(let j=0;j<5;j++){
   const z=-3.127+.205*j
   board(12,6,(u,w)=>{
    let q=z+.205*w
    return [v((u*2-1)*(width(q)-.037),gun(q)-.086+sin(w*PI)*.004,q),0xffda9d,1.536-.477*abs(2*u-1)]
   },0xffe5bb,.077,.424)
 }
 board(14,4,(u,w)=>v((u*2-1)*(width(-2.103)-.031),lerp(deck(-2.103),gun(-2.103)-.082,w),-2.102),0xc39361,.089,.5)
 const peg=-2.82
 hardware.tube(t=>v(0,gun(peg)-.083+t*.228,peg),t=>.037+.011*S(.86,1,t),0x683f22,10,9)
 hardware.tube(t=>v(.112*(t*2-1),gun(peg)+.082,peg),.025,0x684123,11,5)
 hardware.ball(v(0,gun(peg)+.145,peg),[.048,.007,.048],0xad7140,10,4)
 function line(curve,r,n){
   rope.tube(curve,r*.927,cordShade,6,n)
   // Visible twist is geometry, so the overlapping coils shade each other.
   let path=Array.from({length:n+1},(_,i)=>curve(i/n)),arcs=new T.CatmullRomCurve3(path)
   const len=arcs.getLength(),samples=Math.ceil(len/(r*.76))
   let base=arcs.computeFrenetFrames(samples,false)
   for(let j=0;j<3;j++){
    let a=TAU*j/3
    const p=Array.from({length:samples+1},(_,i)=>{
      let q=i/samples,b=a+q*len*1.071/r
      return arcs.getPointAt(q).addScaledVector(base.normals[i],r*.544*cos(b)).addScaledVector(base.binormals[i],r*.544*sin(b))
    })
    rope.tube(p,r*.518,[0xbd9562,0x946339,0xb78552][j],5,1)
   }
 }
 line(t=>v(.048*cos(TAU*3.9*t),gun(peg)+.038-.092*t,peg+.048*sin(TAU*3.9*t)),.011,78)
 line(t=>{
    const a=TAU*4.72*t,r=.19-.109*t
    let z=-2.386+(.951*r)*sin(a)
    return v(-.139+1.12*r*cos(a),gun(z)-.064+.005*sin(3*a)+.009*t,z)
 },.0125,114)
 line(t=>{let z=lerp(peg+.043,-2.32,t);return v(.058*sin(PI*t)+.016,gun(z)-.064+.017*sin(3*PI*t),z)},.011,14)
 // Woven fish creel with a narrowing neck and in-turned lip.
 const cx=.261,cz=-1.58
 function creel(a,t,p=0){
  let r=.151+.066*sin((.07+t)*PI)-.023*S(.73,.945,t)+p
  return v(cx+r*sin(a),deck(cz)+.004+t*.419,cz+r*cos(a))
 }
 for(let i=0;i<36;i++){
   let a=TAU*i/36
   hardware.tube(t=>creel(a,t),.0075,i%2?0xb78542:0x926137,5,14)
 }
 hardware.grid(44,16,(a,t)=>creel(TAU*a,t,-.005),0x573820)
 hardware.ball(v(cx,deck(cz)+.354,cz),[.136,.005,.136],0x1a110e,18,4)
 for(let k=0;k<29;k++){
   const t0=k/30
   hardware.grid(90,2,(u,w)=>{
     const t=t0+w*.028,a=u*TAU
     let z=sin(18*a+PI*(k+.5))
     return [creel(a,t,.005+z*.007),k%3?0xab7640:0xb9854b,1+.19*z]
   },0xbd8244)
 }
 for(let h of [.0,.174,.819,.965,1])hardware.tube(t=>creel(t*TAU,h,.005),.011,0x6f4727,6,36)
 hardware.tube(t=>v(cx+.011*cos(PI*t),deck(cz)+.386+.221*sin(t*PI),cz+.169*cos(t*PI)),.0094,0xa67643,7,31)
 // Oar racked along the port side, clear of both baskets and cleat.
 const point=t=>{
   let z=lerp(-2.529,1.829,t)
   return v(-.482+.017*sin(t*PI),.557-.031*t,z)
 }
 hardware.tube(point,t=>.026+.009*S(.93,.994,t),0x985a29,10,39)
 hardware.ball(point(1),[.04,.04,.053],0x8f5928,12,6)
 for(let j=0;j<9;j++)hardware.tube(u=>v(.029*sin(TAU*u),.029*cos(TAU*u),.009*j).add(point(.911)),.0055,j%2?0xdbad75:0x926235,6,13)
 board(24,6,(u,w)=>{
   const p=point(u*.252),r=(w*2-1)*(.022+.071*sin(PI*Math.pow(u,.61)))
   p.x+=.765*r;p.y+=.653*r-.007*sin(PI*w)+.056*(1-u)
   return [p,0xffca84,1.52]
 },0xe2c197,.069,.462)
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.868,map:timber.map,normalMap:timber.normalMap,normalScale:new T.Vector2(.69,.69)})
 boards.bake(root,mat)
 hardware.bake(root,organic)
 rope.bake(root,organic)
 return root
}
export function canopy(boat){
 const cover=new Shapes(),R=rand(626)
 const beam=(t,z)=>v(.79*cos(t*PI),.502+.826*sin(t*PI),z)
 for(let j=0;j<68;j++){
   let col=K(j%4?0x926439:0x80522c).multiplyScalar(R(.85,1.24))
   cover.grid(9,4,(u,w)=>{
     let t=(j+w)/68
     let pt=beam(t,.123+1.852*u)
     pt.y+=.012*sin(PI*w)
     return [pt,col,.729+.267*sin(PI*w)]
   },col)
 }
 for(let z of [.126,.163,.748,1.345,1.936,1.982]){
  cover.tube(u=>beam(u,z),.024,z===.126?0x533523:0x653c24,6,38)
 }
 cover.bake(boat,organic)
}

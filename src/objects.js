import {T,v,mesh,group,Shapes,K,TAU,PI,cos,sin,clamp,G,S,lerp,sat,max,min,sqrt,abs,rand,organic,paint,textile,attr} from './kit.js'
export function basket(root,s){
 let b=group(root),basket=new Shapes(),cane=new Shapes(),greens=new Shapes(),R=rand(1408+s.id),straw=K(0xbe8f50)
 let coord=(u,w,bias)=>{
  let a=TAU*u,r=.76+.23*w+.049*sin(PI*w)+bias
  return v(r*.144*sin(a),-.209-.172*(1-w),r*.196*cos(a))
 }
 basket.grid(68,24,(u,w,i,j)=>[coord(u,w,.02*sin(17*u*TAU)*sin(12*PI*w)),straw,.82+.107*sin(31*u*TAU)*cos(17*PI*w)+.075*cos(22*PI*w)],straw)
 basket.grid(48,2,(u,w)=>coord(u,.006,0).multiply(v(w,1,w)),0x886033)
 for(let j=0;j<18;j++){
  let y=j/17
  cane.tube(t=>coord(t,y,.022+.018*sin(t*TAU*17+j*PI)),j===0||j===17?.006:.0026,j%3?0xb68c58:0x8d6639,5,68)
 }
 for(let i=0;i<34;i++)cane.tube(t=>coord(i/34,t,.026+.018*sin(t*17*PI+i*PI)),.0027,0x956036,5,9)
 let handle=(t,dx)=>v(dx,-.19*(1-sin(PI*t))*S(.051,.114,abs(.197*cos(PI*t)))-.011,.197*cos(PI*t))
 for(let q of [-1,1])cane.tube(t=>handle(t,q*.005),.0064,0x976338,8,34)
 for(let i=0;i<19;i++)cane.tube(t=>v(.012*cos(t*TAU),-.013+.008*sin(t*TAU),.0046*(i-9)),.0023,0x6e4c30,5,12)
 for(let j=0;j<6;j++){
  let cx=R(-.075,.058),cz=R(-.11,.104),h=R(.092,.16),angle=R(0,TAU)
  if(s.id===13){
   // Broad, heart-based serrated mulberry leaves. The lighter, newly
   // picked tips lie crosswise on top, distinct from the market produce.
   for(let leaf=0;leaf<7;leaf++){
     const ang=angle+leaf*2.4,c=cos(ang),d=sin(ang),length=R(.069,.118)
     const top=leaf/6,h=R(.032,.098),origin=v(cx,-.217+top*.043,cz)
     const tint=K([0x92b440,0x709a34,0x466c2c,0x729a36][(leaf+j)%4])
     const form=(t,u)=>{
       const edge=sin(PI*(.102+.898*t))**.816
       const spread=u*length*.416*edge*(1-.179*t+.048*sin(TAU*t*8.))
       const along=length*(t-.158*G(t,.256)*u*u)
       return origin.clone().add(v(along*c-spread*d,
        h*t+.023*sin(PI*t)+.008*abs(u)*edge+.011*u*sin(ang),along*d+spread*c))
     }
     greens.grid(4,17,(u,t)=>[form(t,2*u-1),tint,.62+.316*top+.234*t-.18*abs(2*u-1)],tint)
     if(leaf>2)greens.tube(t=>form(t*.91,0).add(v(0,.00088,0)),t=>.00131-.00095*t,0xb8c569,3,6)
   }
   continue
  }
  greens.ball(v(cx,-.226,cz),[.048,.062,.061],j%3===1?0xe9cd93:0x82923d,12,9)
  for(let i=0;i<7;i++){
   let a=angle+i*TAU/7,col=K([0x8ca649,0x618038,0x415c25,0x375926][(j+i)%4]),l=R(.4,1.1)
   greens.grid(4,8,(u,t)=>{
    let rad=.013+t*l*.089,w=(u-.5)*.058*sqrt(sin(PI*t)),vertical=-.238+h*t*(1-.28*l*t)+.012*abs(2*u-1)*sin(t*13)
    return [v(cx+rad*cos(a)+w*sin(a),vertical,cz+rad*sin(a)-w*cos(a)),col,.55+.5*t]
   },col)
  }
 }
 if(s.id===16){
  for(let j=0;j<23;j++){
   let x=R(-.106,.087),z=R(-.126,.125),y=R(-.199,-.106)
   let a=R(0,TAU)
   let flower=K([0xdb9474,0xeeb48d,0xd5838e,0xffe0c1,0xdb7762][j%5])
   for(let l=0;l<5;l++){
    let q=a+l*TAU/5
    greens.ball(v(x+.011*sin(q),y,z+.011*cos(q)),[.012,.006,.01],flower,6,4)
   }
   greens.ball(v(x,y+.006,z),[.006,.004,.006],0xffbd55,6,4)
  }
 }
 basket.bake(b,textile);cane.bake(b,paint);greens.bake(b,organic)
 return b
}
export function bundle(chest,s,knot){
 if(s.kid)return null
 let p=group(chest,...knot.toArray()),pieces=new Shapes(),cord=new Shapes()
 let size=s.female?.091:.114
 for(let side of [-1,1]){
  pieces.grid(6,12,(u,t)=>v((u-.5)*.021+side*.028*t,-size*t*(1-.18*side)-u*.012,.009+.031*t+.006*sin(t*5+u*4)),K(s.belt).multiplyScalar(.88+.16*side))
 }
 if(s.id%3===0||s.uniform){
  for(let side of [-1,1])cord.tube(t=>v(.009*t+side*.013*sin(PI*t),-.107*t,.02+.029*t),.0013,0x97663a,4,8)
  cord.ball(v(.009,-.11,.05),[.013,.017,.006],s.uniform?0xaec4ae:0x804129,12,8)
  for(let i=0;i<7;i++)cord.tube(t=>v(.009+.006*sin(i*7)*t,-.121-.037*t,.05+.003*cos(i*4)*t),.0018,0x8f412a,4,5)
 }
 pieces.bake(p,textile);if(cord.idx.length)cord.bake(p,paint)
 return p
}
// A tea bowl fretted with a translucent celadon glaze, sized to sit between two palms.
const glaze=new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.038,side:T.DoubleSide})
export function tea(parent){
 let cup=group(parent),b=new Shapes(),c=new Shapes()
 let profile=[[-.046,.032],[-.041,.035],[-.04,.048],[-.034,.054],[-.021,.063],[-.008,.069],[.007,.074],[.021,.077],[.024,.0775],[.024,.074],[.020,.073],[.003,.069],[-.018,.06],[-.033,.041],[-.034,0]]
 b.grid(48,profile.length-1,(u,w,i,j)=>{
  let a=u*TAU,[y,r]=profile[j]
  return [v(r*sin(a),y,r*cos(a)),K(j<2?0x58462b:j===8?0xa48553:0x719383),.77+.1*cos(a*9-y*13)+.18*sin(PI*w)]
 },0x628279)
 for(let j=0;j<2;j++)b.tube(t=>v((.0755-j*.001)*sin(TAU*t),.013-.005*j,(.0755-j*.001)*cos(TAU*t)),.0011,0x3f6966,4,48)
 c.grid(38,3,(u,w)=>v(.073*w*sin(TAU*u),.012,.073*w*cos(TAU*u)),0x6c3916)
 b.bake(cup,glaze);c.bake(cup,glaze)
 return cup
}
export function scroll(parent){
 const scroll=group(parent),paper=new Shapes(),cord=new Shapes()
 paper.tube(t=>v(.308*(t-.5),0,0),.026,0xc3a477,28,6)
 for(let side of [-1,1]){
  paper.tube(t=>v(side*(.152+.026*t),0,0),t=>.011+.002*cos(t*9),0x553020,10,6)
  for(let j=0;j<4;j++)paper.tube(t=>v(side*.154,.026*(1-j*.2)*sin(t*TAU),.026*(1-j*.2)*cos(t*TAU)),.0037,j%2?0x80613a:0xa68859,5,22)
 }
 for(let j=0;j<3;j++)cord.tube(t=>v(.004*j-.006,.026*sin(TAU*t),.026*cos(TAU*t)),.003,0x853a29,6,24)
 cord.tube(t=>v(.015*sin(PI*t*1.23),-.12*t,.028-.002*t),.0028,0x753626,6,21)
 cord.ball(v(-.01,-.124,.027),[.006,.012,.006],0x8f7049)
 paper.bake(scroll,textile);cord.bake(scroll,paint)
 return scroll
}

// The various loads share a hand origin but have different mass and inertia.
export function timber(root,s){
 const o=group(root),wood=new Shapes(),twine=new Shapes(),R=rand(771)
 for(let j=0;j<13;j++){
   let a=j*2.4,r=.029*sqrt(j),x=r*cos(a),y=r*sin(a)-.16
   let radius=R(.024,.038),d=R(-.33,-.252),f=R(.244,.36)
   let dark=K([0x5d3b24,0x663e2a,0x493327,0x805139][j%4])
   const stick=t=>v(x+.009*cos(t*5+j),y+.008*sin(t*4+j),lerp(d,f,t))
   wood.tube(stick,t=>radius*(1+.08*sin(t*11+j)),dark,10,11)
   for(let end of [0,1]){
    let off=stick(end)
    wood.grid(10,4,(u,w)=>[off.clone().add(v(radius*w*cos(u*TAU),radius*w*sin(u*TAU),(.001-.002*Number(!end)))),K(w>.82?0x764f34:0xb2895e),.74+.22*sin(18*w)],dark)
   }
   if(j%3===1)wood.tube(t=>stick(.58+.13*t).add(v(t*x*.4,t*y*.13,0)),t=>.012-.008*t,dark,7,5)
 }
 for(let z of [-.176,.176])for(let j=0;j<4;j++)twine.tube(t=>v(.127*sin(TAU*t),-.16+.128*cos(TAU*t),z+.008*j+.005*sin(t*5)),.005,0xa48151,6,36)
 for(let q of [-1,1])twine.tube(t=>v(q*.004,-.011-.02*Math.pow(abs(t*2-1),2),.38*(t-.5)),.006,0x9c7341,5,20)
 wood.bake(o,organic);twine.bake(o,textile)
 return o
}
export function mattock(root){
 const o=group(root),b=new Shapes()
 b.tube(t=>v(0,-.011-.022*sin(t*PI),-.64+1.21*t),t=>.0116+.0064*S(.036,.129,abs(-.64+1.21*t)),0x996637,11,23)
 b.ball(v(0,-.032,-.562),[.032,.039,.055],0x554633)
 b.grid(20,8,(u,w)=>v(.111*(.22+.78*w)*sin(TAU*u),-.028-.202*w+.023*w*cos(TAU*u),-.57-.04*w+.018*sin(w*3)+.015*cos(TAU*u)),0x433d36)
 b.grid(20,1,(u,w)=>v(.111*w*sin(TAU*u),-.23+.023*w*cos(TAU*u),-.607+.015*w*cos(TAU*u)),0x857363)
 for(let j=0;j<4;j++)b.tube(t=>v(.019*cos(TAU*t),-.019+.019*sin(TAU*t),-.54+j*.007),.004,0x594126,5,17)
 b.bake(o,organic)
 return o
}
export function walkingStick(root){
 let cane=group(root),wood=new Shapes(),cap=new Shapes()
 cane.grip=group(cane);cane.stem=group(cane)
 wood.tube(t=>v(.009*sin(t*6.1),-t,.022*sin(t*3.5)-.013*t),t=>.013+.004*(1-t)+.002*sin(t*19),0x664124,12,33)
 wood.ball(v(0,0,0),[.017,.018,.017],0x704628)
 wood.ball(v(.0,-.991,-.024),[.018,.021,.024],0x4c2f1b)
 cap.tube(t=>v(.015*S(.817,.992,t),.004*sin(PI*t)*t*t,-.072+.157*t),t=>.0105+.0049*(1-S(.019,.21,t))+.004*S(.76,.96,t),0x7c5132,11,18)
 for(let j=0;j<3;j++)cap.tube(t=>v(.014*cos(TAU*t),.014*sin(TAU*t),-.05-j*.006),.0026,j===1?0x906b45:0x402417,5,19)
 cap.ball(v(.016,0,.082),[.023,.021,.021],0x754c2c)
 cap.bake(cane.grip,paint);wood.bake(cane.stem,organic)
 return cane
}
export function branch(parent){
 const sprig=group(parent),twig=new Shapes(),petals=new Shapes(),r=rand(177)
 const line=t=>v(.012*sin(t*5.4)*S(.32,.57,t),.012*t*S(.32,.66,t),.37*t-.067)
 twig.tube(line,t=>.0094-.0073*t,0x533019,6,19)
 for(let i=0;i<16;i++){
  let a=TAU*r(),b=r(.51,.96),len=r(.038,.092)
  let p=t=>line(b).add(v(len*t*sin(a),len*t*cos(a),t*len*.45))
  twig.tube(p,t=>.0027-.0014*t,0x654025,5,4)
  let c=p(1),col=K([0xd57883,0xffc7af,0xf29a93,0xd75d6d][i%4])
  for(let j=0;j<5;j++){
    const orient=new T.Quaternion().setFromUnitVectors(v(0,0,1),
      v(.71*sin(a),-.64+.35*cos(a),.365+.416*cos(2.67*i)).normalize())
    const point=(x,y,z)=>v(x,y,z).applyQuaternion(orient).add(c)
    const az=a+j*TAU/5+.065*sin(j+2*i),len=.0138+.0046*sin(i*.84)+.0021*cos(az)
    // Cup the five lobes independently and turn them towards the player
    // as the stem rolls. Stagger the colours from calyx to rim.
    petals.grid(6,5,(u,w)=>{
       const half=u-.5,theta=az+half*(1.69-.491*w)
       const R=.0029+len*sin(1.667*w)*(1-.99*half*half-.078*G(half,.109)*w)
       const tint=K(0x962338).lerp(col,S(.03,.637,w)).lerp(K(0xffefdf),.41*w*w)
       return [point(R*sin(theta),R*cos(theta),.0068*w*w+.012*half*half*w+.0017*sin(az)*w),tint,.86+.21*sin(PI*u)]
    },col)
    const end=point(.0033*sin(az),.0033*cos(az),.0069+.0022*cos(i+j))
    petals.tube([c,end],.00035,0xf3d5b6,3)
    petals.ball(end,[.00093,.00093,.00079],0xe8a434,4,3)
  }
  petals.ball(c,[.003,.003,.003],0xe89a45,6,4)
  const ink=K(i%2?0x738039:0x56653a)
  twig.grid(4,8,(u,w)=>{
    const side=.018*(u-.5)*Math.pow(sin(PI*w),.73),away=.024*w
    return [p(.38).add(v(away*sin(a)+side*cos(a),away*cos(a)-side*sin(a),.043*w+.005*sin(PI*u))),ink,.756+.21*w+.187*sin(PI*u)]
  },ink)
 }
 twig.bake(sprig,organic);petals.bake(sprig,paint)
 return sprig
}

// A single cut spray held between thumb and index. Coordinates below are
// local to the hand, so even at the extremes of the lift the stem stays put.
export function peachSpray(pivot,scale){
 const blossom=new Shapes(),twig=new Shapes(),r=rand(711)
 const base=t=>v(-.0548+.0048*t*t,-.10517+.003*sin(t*7.7)*S(.21,.75,t),-.027+.204*t)
 twig.tube(base,t=>.00296-.0017*S(.39,1,t),0x704128,8,19)
 function bloom(c,size,turn,count=5){
   const tilt=new T.Quaternion().setFromUnitVectors(v(0,0,1),turn.clone().normalize())
   const p=(x,y,z)=>v(x,y,z).multiplyScalar(size).applyQuaternion(tilt).add(c)
   for(let j=0;j<count;j++){
    let a=j*TAU/count+.102*r(),tone=K(j%2?0xf8d2bf:0xedb5a8)
    blossom.grid(9,11,(u,w)=>{
       let b=a+(u-.5)*(1.511-.54*w)
       let rho=.007*w+.0136*sin(w*PI*.56)*(1-.191*Math.abs(u*2-1))
       let z=.0083*w+.0029*(u-.5)**2-.0017*sin(w*3.1)+.0013*sin(j)
       return [p(rho*sin(b),rho*cos(b),z),K(0x9c2f48).lerp(tone,S(.0,.703,w)),.86+.26*Math.abs(cos(u*9.7))]
    },tone)
   }
   blossom.ball(c,[.0048*size,.0045*size,.0041*size],0xdda052,8,5)
   for(let j=0;j<13;j++){
     let a=TAU*j/13
     let tip=p(.0054*sin(a),.0054*cos(a),r(.008,.012))
     blossom.tube([c,tip],.00041*size,0xe9c573,4)
     blossom.ball(tip,[.00083*size,.00083*size,.00083*size],0xffc340,4,3)
   }
 }
 bloom(base(1),1.26,v(-.42,.2,.81))
 for(let i=0;i<2;i++){
   let s=i?1:-1,w=base(.648+.126*i),end=w.clone().add(v(s*.02,-.022,.027))
   twig.tube([w,end],t=>.00167-.0008*t,0x854629,5)
   bloom(end,i?.91:.721,v(i?.62:-.37,-.73,i?-.27:.29))
 }
 for(let i=0;i<6;i++){
    let t=.484+i*.071,a=2.4*i,b=base(t),l=r(.029,.055),p=v(sin(a),cos(a),0)
    twig.grid(5,12,(u,w)=>{
      let side=(u-.5)*.019*sin(w*PI)**.813
      let d=l*(.62*w+.24*sin(PI*w))
      return [b.clone().addScaledVector(p,d).add(v(side*p.y,-side*p.x,w*l*.83-.005*sin(u*PI))),K(i%2?0x4c662f:0x728548),1+.17*w]
    },0x4a6627)
 }
 const o=group(pivot)
 twig.bake(o,organic);blossom.bake(o,paint)
 o.scale.setScalar(scale)
 return o
}

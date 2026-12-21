import {T,Shapes,v,K,PI,TAU,sin,cos,S,abs,max,min,sqrt,lerp,rand,organic} from './kit.js'

// Heights shared by the timber mesh, the camera path and the soles.
export const arch=d=>.93+1.58*cos((d-43)*PI/16)
export const treadIndex=d=>Math.round((d-35)*2.5)
export const treadCenter=d=>35+.4*treadIndex(d)
export function crossing(scene,plank){
 const R=rand(4199),upright=v(0,1,0)
 const stock=new Shapes(),details=new Shapes(),ground=new Shapes()
 const light=K(0xeee5d5),cedar=K(0xd8be9a),umber=K(0xb39376)
 const peg=K(0x493a2a),groove=K(0x291e17),rope=K(0x957349)
 // Rounded timber cross section. Origin at its middle. The four broad
 // faces stay planar. Every rail and plank has its own long grain.
 function beam(a,b,width,tall,bevel,tone,opts={}){
  const L=b.distanceTo(a),n=opts.n||max(3,Math.ceil(L/.414)),axis=b.clone().sub(a).normalize()
  let across=v().crossVectors(axis,upright)
  if(across.lengthSq()<.01)across.set(0,0,1)
  across.normalize()
  const normal=v().crossVectors(across,axis).normalize()
  const around=[],r=bevel,W=width*.5,H=tall*.5
  for(const [k,x,y] of [[0,1,1],[1,1,-1],[2,-1,-1],[3,-1,1]]){
    for(let i=0;i<=4;i++){
     let angle=(k+i*.25)*.5*PI,wr=sin(angle),hr=cos(angle)
     around.push([x*(W-r)+wr*r,y*(H-r)+hr*r,wr,hr])
    }
  }
  const outline=around.length,offset=R(-.417,.4),u0=.113*(1+Math.floor(R(0,8)))-.0018
  const textureWidth=min(.09,width*.39),lengthScale=opts.plank?.331:.429
  const fill=tone.clone().multiplyScalar(R(.863,1.104))
  const surface=(w,h,f)=>{
    let p=a.clone().lerp(b,f).addScaledVector(normal,h).addScaledVector(across,w)
    if(opts.arc)p.y+=arch(-p.z)-arch(-a.z)
    return p
  }
  function color(f,w,h,hw){
   let bias=1
   if(opts.plank){
      let near=1-S(.051,.467,1.45-abs(3.325*(f-.5)))
      bias*=.696+.288*S(-H,H,h)+.057*hw
      bias*=1-.32*near
      bias*=1-.117*(1-S(.0,.071,W-abs(w)))
   }
   if(opts.arc)bias*=.87+.226*S(-H,H,h)
   if(opts.post)bias*=.671+.32*S(.0,.86,f)
   return bias
  }
  const start=stock.uv.length
  stock.grid(outline,n,(u,f,i,j)=>{
    const [w,h,ww,hw]=around[i%outline]
    const p=surface(w,h,f)
    return [p,fill,color(f,w,h,hw)]
  },fill)
  for(let j=0;j<=n;j++)for(let i=0;i<=outline;i++){
    const [w,h]=around[i%outline],k=start+2*(j*(outline+1)+i)
    stock.uv[k]=u0+.5*textureWidth*w/W+.0051*h/H
    stock.uv[k+1]=offset+lengthScale*L*j/n
  }
  for(let f of [0,1]){
    let start=stock.uv.length
    stock.grid(outline,1,(u,t,i)=>{
      const [w,h]=around[i%outline]
      return [surface(w*t,h*t,f),fill,.73+.123*t]
    },fill,f===1)
    for(let j=0;j<2;j++)for(let i=0;i<=outline;i++){
      const [w,h]=around[i%outline],k=start+2*(j*(outline+1)+i)
      stock.uv[k]=u0+.043*w/W*j
      stock.uv[k+1]=offset+.049*h/H*j
    }
  }
 }
 for(let i=-1;i<=41;i++){
   const d=35+.4*i,y=arch(d),end=(i<0||i>39)?.176:.201
   beam(v(-1.648+R(-.014,.014),y-end*.5,-d),v(1.648+R(-.013,.013),y-end*.5,-d),.3938,end,.0075,light,{plank:true,n:11})
   for(let s of [-1,1]){
     let x=s*(1.028+R(-.019,.021)),z=-d+R(-.031,.031)
     details.ball(v(x,y+.00036,z),[.0229,.0012,.021],groove,8,4)
     details.ball(v(x,y+.0011,z),[.0152,.0023,.0158],peg.clone().multiplyScalar(R(.72,1.6)),8,4)
   }
 }
 for(let s of [-1,1]){
   let x=1.49*s
   const rail=(e,w,h,c)=>beam(v(x,arch(34.67)+e,-34.67),v(x,arch(34.67)+e,-51.33),w,h,.009,c,{arc:true,n:85})
   rail(.921,.168,.121,cedar)
   rail(.456,.119,.097,cedar)
   rail(-.274,.252,.328,umber)
   // An additional longitudinal bearer is visible in reflections below the deck.
   beam(v(s*.887,arch(34.71)-.211,-34.71),v(s*.887,arch(34.71)-.211,-51.29),.172,.275,.009,umber,{arc:true,n:79})
   for(let i=0;i<=10;i++){
     let d=35+1.6*i,h=arch(d),cap=h+1.092
     beam(v(x,-1.01,-d),v(x,cap,-d),.194,.194,.017,umber,{post:true,n:14})
     beam(v(x,cap-.099,-d),v(x,cap-.051,-d),.216,.216,.008,cedar)
     beam(v(x,cap-.045,-d),v(x,cap+.044,-d),.258,.258,.014,cedar)
     beam(v(x,cap+.039,-d),v(x,cap+.071,-d),.221,.221,.012,cedar)
     for(let y of [.456,.921]){
       let center=v(x-s*.097,h+y,-d)
       details.ball(center,[.003,.021,.021],groove,10,6)
       center.x-=s*.003
       details.ball(center,[.005,.014,.014],K(0x826445),9,4)
     }
     if(i===0||i===10||i===5){
       // Three close turns of woven hemp on the end and centre posts.
       const wraps=t=>{
         let a=t*3.46*TAU+.271
         let u=sin(a),w=cos(a),radius=.102/max(abs(u),abs(w))
         return v(x+radius*u,h+.788+.046*t,-d+radius*w)
       }
       details.tube(wraps,.00782,rope,6,140)
       details.tube(t=>wraps(t).add(v(0,.003*sin(774*t),.004*cos(774*t))),.0045,K(0x755536),4,205)
     }
   }
 }
 for(let i=0;i<96;i++){
   let side=R()>.5?1:-1,x=side*(.12+1.23*Math.sqrt(R())),dir=R(0,TAU)
   let d=35+.4*Math.floor((R()>.5?1:-1)*R(9,20)+20)+R(-.153,.151)
   let c=K(R()>.5?0xe59c97:0xf8c9b6)
   const s=R(.009,.021),h=arch(treadCenter(d))+.0016
   ground.grid(7,2,(u,t)=>{
     let a=u*TAU+dir,l=s*sqrt(t)
     return [v(x+l*cos(a),h+.0041*t*(.5+.5*sin(2*a+dir)),-d+.728*l*sin(a)),c,.78+.22*t]
   },c)
 }
 const timber=plank.clone()
 timber.side=T.DoubleSide;timber.vertexColors=true
 timber.map.anisotropy=4
 let base=stock.bake(scene,timber)
 base.castShadow=true
 base.name='溪桥 · 木构'
 details.bake(scene,organic).name='榫钉与绳结'
 ground.bake(scene,organic).name='桥上落英'
}

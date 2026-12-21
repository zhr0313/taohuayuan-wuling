import {T,v,K,Shapes,style,paint,mesh,group,rand,sin,cos,abs,exp,TAU,PI,max,min,lerp,S,G,clamp} from './kit.js'

export function willows(root,noise,clock,soil,trees,cached){
 const bark=new Shapes(),buds=new Shapes(),net=new Shapes()
 const oak=style('weathered grey willow',{vertexColors:true,roughness:.878,side:T.DoubleSide},{cracks:{value:noise}},'',
 `
  vec3 p=vRest;
  vec2 cc=vec2(.376*p.x+.238*p.z,.114*p.y+.029*sin(1.49*p.z));
  float a=texture2D(cracks,cc).r,b=texture2D(cracks,cc*vec2(5.76,2.63)+.23*a).r;
  float c=texture2D(cracks,cc*vec2(2.91,1.991)+.19*b).r;
  float grain=smoothstep(.347,.592,.47*a+.61*b+.151*c+.091*sin(244.*cc.x+6.45*c));
  diffuseColor.rgb*=.39+.811*grain;
  float moss=smoothstep(.541,.714,c+.169*(a-.479));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.126,.164,.027),moss*.678);
 `,'uniform sampler2D cracks;')
 const twig=style('willow twig',{vertexColors:true,side:T.DoubleSide,roughness:.863},{clock},
  `float free=uv.y;
   float wind=.076*sin(.641*clock+vRest.x*.728+vRest.z*.39)+.037*cos(.376*clock+vRest.x*.82-vRest.y*.491);
   transformed.x+=wind*free*free;transformed.z+=.31*wind*free*free;`,'','uniform float clock;')
 const blade=style('willow leaf',{vertexColors:true,side:T.DoubleSide,roughness:.873},{clock},
 `float free=color.r;
  float wind=.076*sin(.641*clock+vRest.x*.728+vRest.z*.39)+.037*cos(.376*clock+vRest.x*.82-vRest.y*.491);
  transformed.x+=wind*free*free;transformed.z+=.31*wind*free*free;
  transformed.y+=.0073*uv.y*sin(clock*3.22+vRest.x*3.1+vRest.z*7.97);
 `,
 `vec3 green=mix(vec3(.032,.071,.021),vec3(.183,.227,.056),vColor.g);
  diffuseColor.rgb=green*(.527+vColor.b)*(.763+.428*abs(uvA.x-.5)+.12*uvA.y);
  diffuseColor.rgb*=1.+.21*(1.-smoothstep(.026,.116,abs(uvA.x-.5)));
 `,'uniform float clock;varying vec2 uvA;',
 `outgoingLight+=diffuseColor.rgb*(.165+.436*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.));`)
 const tw=twig.onBeforeCompile
 twig.onBeforeCompile=sh=>{tw(sh);sh.vertexShader='uniform float clock;\n'+sh.vertexShader}
 const compile=blade.onBeforeCompile
 blade.onBeforeCompile=sh=>{
   compile(sh);sh.vertexShader='uniform float clock;varying vec2 uvA;\n'+sh.vertexShader.replace('vRest=position;','vRest=position;uvA=uv;')
 }
 let R=rand(795901)
 function spray(start,k,a,close){
    let length=min(start.y-.624,R(.72,close?2.741:2.17)*k)
    if(length<.331)return
    let swing=R(.123,.421),side=R(-.116,.093),drift=R(.077,.364),seed=R(-2.14,2.34)
    const axis=t=>{
      let dx=swing*(1.-(1.-t)**4)+.029*sin(4.97*t+seed)+t*t*side
      return v(dx*sin(a)+t*drift,-length*t**1.41,dx*cos(a)+.047*cos(4.298*t+seed)).add(start)
    }
    net.tube(axis,t=>k*(.00912-.00612*t),0x483e22,3,9)
    const count=close?min(33,Math.ceil(length*15)):10
    for(let j=0;j<count;j++){
      let b=(j+R(.24,.812))/count
      let r=a+2.397*j+seed,n=axis(b)
      let w=k*R(.0067,.0141)*(close?1:1.83),l=k*R(.091,.163)*(close?1:1.36)
      let h=R(.063,.417),x=cos(r),y=sin(r),tint=R(),glow=R(.28,.724)
      const c=new T.Color(b,tint,glow)
      buds.grid(close?2:1,close?4:2,(f,t)=>{
        let u=(f*2-1)*w*(.021+.979*sin(PI*t)**.736)
        let d=(.294*sin(t*2.37)+h*t)*l
        let z=-l*t**1.34+.093*l*sin(PI*t)-.52*abs(u)
        return v(d*x-u*y,z,d*y+u*x).add(n)
      },c)
    }
 }
 function willow(x,d,k,b,close){
    const f=soil(x,d)
    let base=v(x,f,-d)
    const stem=t=>{
      const u=t**1.31
      return v((-t*.34+u*u*1.724)*b+.122*sin(t*7.19),4.09*t-.37,.66*u-.147*sin(5.33*t)).multiplyScalar(k).add(base)
    }
    let barkCol=K(0x554e3c).multiplyScalar(R(.763,1.076))
    for(let j=0;j<9;j++){
       let a=j*TAU/9+.123,d=R(.627,1.364)*k
       bark.tube(t=>v(d*sin(a+.138*sin(t*4.2))*t,.43*(1.-t)**2-.13*t,d*cos(a)*t).add(base),t=>.146*k*(1-.747*t),barkCol,6,12)
    }
    bark.tube(stem,t=>k*(.131+.239*(1-t)**1.81+.042*G(t-.58,.116)),barkCol,16,39)
    for(let j=0;j<9;j++){
       let a=j*2.399+R(-.293,.292)
       let start=stem(.497+.486*(j/9)**.816)
       let run=R(1.07,2.389)*k,lift=R(.697,1.341)*k,r=R(-.286,.282)
       const pt=t=>{
         let len=run*(t**1.311+.079*sin(4.7*t))
         let h=lift*(1-(1.-t)**3)+.069*sin(t*7.199)
         return v(len*sin(a)+b*.47*t*k,h,len*cos(a)+t*r).add(start)
       }
       bark.tube(pt,t=>k*(.023+(.113-.0031*j)*(1-t)**2),barkCol,7,16)
       for(let l=0;l<(close?6:4);l++){
          const t=(l+.66)/(close?6:4),base=pt(t),angle=a+R(-1.71,1.61),r=R(.44,1.71)*k
          const point=y=>{
            let dist=y*r,dy=(.316*sin(PI*y)+r*.111*y)
            return v(sin(angle)*dist,dy,cos(angle)*dist).add(base)
          }
          bark.tube(point,y=>k*(.0331-.026*y),0x514631,5,9)
          for(let j=0;j<(close?4:2);j++)spray(point(R(.391,.998)),k,angle+R(-.546,.618),close)
       }
    }
 }
 if(!cached)for(let args of trees)willow(...args)
 const shapes=cached||{trunk:bark.geometry(),crowns:buds.geometry(),shoots:net.geometry()}
 mesh(root,shapes.trunk,oak).castShadow=true
 mesh(root,shapes.crowns,blade)
 mesh(root,shapes.shoots,twig)
 return shapes
}

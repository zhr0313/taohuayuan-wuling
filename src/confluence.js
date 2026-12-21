import {T,v,K,S,G,Shapes,rand,style,group,mesh,abs,min,max,lerp,sin,cos,sqrt,TAU,PI} from './kit.js'
import {stand} from './grove.js'
import {channel,bankEdge} from './headwaters.js'
import {shower} from './drizzle.js'

// Beyond the last carving the rain obscures the upper reach. The bend at
// the mouth is replaced, not superimposed on the old cliff. The two channels
// share an island. Both can be travelled in either direction.
const seam=196,join=(seam-72)*96/152-73
export const split=2.173
const delta=q=>S(split,18.91,q)*(6.963+.55*sin(.286*q+2)+.518*cos(.22*q+.237))
const spine=q=>channel(-q)+S(join,29,q)*(.55*sin(.226*q+.238)-.467)
export function course(q,side){return spine(q)+side*delta(q)}
export const shallow=side=>side<0?31.72:34.87
export const bearing=(q,side)=>{
  const h=.271+1.16*S(1,9,q)
  return -Math.atan((course(q+h,side)-course(q-h,side))/(2*h))
}
const radius=(q,side)=>lerp(bankEdge(-q,side),3.891+.37*sin(.682*q+side*2.774)+.152*cos(q*.931),S(join,join+5.6,q))
const endWall=(q,side)=>S(shallow(side)+3.669,shallow(side)+6.48,q)
export function branchCountry(creek,shores,source,noise,clock,rock,lichen){
  const world=group(creek)
  world.name='迷津 · 双汊'
  const rng=rand(64123),land=new Shapes(),rush=new Shapes(),shale=new Shapes()
  const coppice=stand(world,9746,true)
  const rockPalette=[0x637168,0x616862,0x546261,0x394846,0x45524c,0x574e41].map(K)
  const tones=[0x38524a,0x4b6148,0x344740,0x506047,0x68806a,0x475849]
  const clay=style('rain bank',{side:T.DoubleSide,vertexColors:true,roughness:.886},{earth:{value:noise}},'',`
    vec3 p=vRest;
    vec2 st=vec2(p.x+.432*p.y,p.z+.511*p.y);
    float clod=texture2D(earth,st*.129).r;
    float lichen=texture2D(earth,st*.53+.149).r;
    float grain=texture2D(earth,st*3.62).r;
    float speck=clod*.56+lichen*.29+grain*.16;
    diffuseColor.rgb*=.218+.113*grain+.82*smoothstep(.18,.813,speck);
    diffuseColor.rgb+=vec3(.021,.039,.008)*smoothstep(.59,.841,speck);
    diffuseColor.rgb*=.419+.911*smoothstep(.0,1.01,p.y);
  `,'uniform sampler2D earth;')
  const mineral=style('rain crag',{side:T.DoubleSide,vertexColors:true,roughness:.78},{earth:{value:noise},stone:{value:rock},moss:{value:lichen}},'',`
    vec3 p=vRest;
    vec2 st=vec2(.63*p.x+.57*p.z,p.y+.161*p.x-.21*p.z);
    float n=texture2D(earth,st*.67).x;
    float g=texture2D(earth,st*1.69+.18*n).y;
    float rim=smoothstep(.0,.11,abs(sin(11.*st.y+3.*n-2.3*g)));
    vec3 face=abs(normalize(cross(dFdx(p),dFdy(p))));
    vec3 f=face*face*face;
    f/=max(.0001,f.x+f.y+f.z);
    vec3 a=p*.316+.04*n;
    vec3 shade=texture2D(stone,a.yz).rgb*f.x+texture2D(stone,a.xz).rgb*f.y+texture2D(stone,a.xy).rgb*f.z;
    vec3 green=texture2D(moss,(p.xz+.48*p.yy)*.514).rgb;
    float fern=texture2D(earth,p.xz*.231+p.y*.253).r;
    float fleck=texture2D(earth,st*8.51).r;
    float bloom=smoothstep(.509,.712,.52*fern+.244*g+.232*fleck+.14*f.y);
    vec3 mottled=mix(shade*vec3(.902,1.005,1.043),green*vec3(.783,.832,.613),bloom);
    float wet=.331+.712*smoothstep(.167,.573,p.y);
    float relief=dot(mottled,vec3(1.4))+g*.24+fleck*.09;
    diffuseColor.rgb=(.014+.96*mottled)*(.749+.627*g+.079*rim)*wet*(.46+3.817*diffuseColor.rgb);
  `,'uniform sampler2D earth,stone,moss;')
  const tune=mineral.onBeforeCompile
  mineral.onBeforeCompile=sh=>{
     tune(sh)
     sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',
        'normal=normalize(normal+vec3(-dFdx(relief),-dFdy(relief),0.)*1.81);roughnessFactor*=.52+.48*wet;')
  }
  const cone=(x,q,y,rx,h,rz)=>{
     // Every lump remains rounded. Move the stone as a whole so that a
     // low shelf never projects into the space swept by the side plank.
     if(q>8.221&&q<shallow(1)+2.84){
        for(const bank of [-1,1]){
           const axis=course(q,bank)
           const minimum=2.598+1.076*max(rx,rz)+.442*abs(sin(bearing(q,bank)))
           if(abs(x-axis)<minimum)x=axis+Math.sign(x-axis)*minimum
        }
     }
     const col=rockPalette[rng(0,6)|0].clone().multiplyScalar(rng(.669,1.233))
     const a=rng(0,TAU),lean=rng(-.24,.24)
     shale.grid(h>2?23:10,h>2?16:7,(u,t)=>{
        const ang=u*TAU,e=(t-.5)*PI
        const l=cos(e)**.671*(.989+.16*cos(ang*3+t*2.396+a)+.075*sin(ang*7+3.973*t+a)+.059*sin(19*t+.371*ang))
        const dx=l*rx*cos(ang),dz=l*rz*sin(ang)
        const top=sin(e)*(.939+.143*cos(ang*4+a)*l)+l*(.107*cos(ang+2*a)+.051*cos(7*ang+9*t))
        const faceX=x+dx*cos(a)-dz*sin(a)+rx*lean*t
        const depth=q-dx*sin(a)-dz*cos(a)
        const rise=y+h*top-.471*h*(1-S(.073,.419,t))
        return [v(faceX,rise,-depth),col,.593+.56*t+.105*cos(3*ang+3*t)]
     },col)
  }
  function reeds(x,q,size){
    const hue=K(tones[rng(0,6)|0]).lerp(K(0x918a47),rng(.182,.916))
    for(let j=0;j<9;j++){
      let a=rng(0,TAU),h=size*rng(.431,1.21),r=rng(.117,.377)*size,w=rng(.009,.029)
      rush.grid(1,3,(u,t)=>{
         const l=r*(.15+.877*t**1.676),b=(2*u-1)*w*(1-t**1.79)
         return [v(x+l*cos(a)+b*sin(a),.042+h*(1.291*t-.461*t**3),-q+l*sin(a)-b*cos(a)),hue,.39+.744*t]
      },hue)
    }
    if(rng()<.431){
      const tip=v(x+.147,.062+size*1.173,-q-.093)
      rush.tube([v(x,.011,-q),tip],.006,0x817a45,4)
      rush.tube([tip.clone().add(v(-.018,-.169,.011)),tip],.017,0x7f5636,6)
    }
  }
  function edge(q,side){return course(q,side)+side*radius(q,side)}
  function shelf(q,l,side){
     const toe=S(.116,1.932,l),distant=S(2.551,15.38,l)
     return -.31+.79*min(l,1.34)+toe*(.113*sin(1.941*l+.77*q)+.198*cos(.436*q-l)+.44*S(1.161,3.121,l))+
       distant*(6.621+3.14*sin(.226*q+side+.151*l)+1.883*sin(.496*q+.77*l))+
       endWall(q,side)*.8
  }
  for(const side of [-1,1]){
    const source=shores[side>0?1:0].geometry.attributes.position
    land.grid(44,138,(u,w,i,j)=>{
       const l=i*.5,q=join+w*(59-join),p=v().fromBufferAttribute(source,seam*45+i)
       if(j>0){
          const weight=S(join,join+4.08,q)
          p.x=edge(q,side)+side*l;p.z=-q
          p.y=lerp(p.y,shelf(q,l,side)+.099*sin(2*l+q*.938),weight)
       }
       return [p,K(0x52603a).lerp(K(0x374749),S(1.22,6.83,l)),.878+.157*cos(l+q*1.228)]
    },0x64704e)
    for(let j=0;j<117;j++){
       const q=rng(join+.236,56),l=rng(1.51,13.794),x=edge(q,side)+side*l
       const h=rng(2.251,8.182)+S(3.151,11,l)*5.756
       coppice.tree(x,shelf(q,l,side)-.409,q,h,h*rng(.184,.364),tones[rng(0,6)|0],.919)
    }
    for(let j=0;j<103;j++){
       const q=rng(join+.381,44),l=rng(.621,3.391),x=edge(q,side)+side*l
       const r=rng(.34,1.348)
       cone(x,q,min(.426,shelf(q,l,side)-.243),r,rng(.57,1.1)*r,r*.79)
    }
    for(let j=0;j<260;j++){
       const q=rng(join+.141,43),x=edge(q,side)+side*rng(-.331,1.165)
       reeds(x,q,rng(.428,1.042))
    }
  }
  // A single irregular nose, narrowing and widening in the mist.
  const neck=q=>max(.0,delta(q)-3.29+.228*sin(.827*q-.114))
  const crest=(q,u)=>-.274+min((1-u*u)*neck(q)*.98,1.84)*(.856+.156*sin(.627*q-3.49*u))
  land.grid(30,144,(u,w)=>{
    const q=8.66+46.87*w,r=u*2-1
    return [v(spine(q)+r*neck(q),crest(q,r),-q),0x556946,.82+.29*sin(.429*q+u*4.65)]
  },0x50614b)
  for(let j=0;j<91;j++){
    const q=rng(12.423,46.539),u=rng(-.683,.683)
    const h=rng(1.7,8.21)
    coppice.tree(spine(q)+u*neck(q),crest(q,u)-.34,q,h,h*.287,tones[j%6],.87)
  }
  for(let j=0;j<93;j++){
    const q=rng(12.416,46),u=rng(-1,1),x=spine(q)+u*neck(q)
    const h=min(rng(.321,1.493),max(.163,delta(q)-3.16)*.753)
    cone(x,q,min(.32,crest(q,u)-.179),h,h*rng(.731,1.236),h*.786)
  }
  for(let j=0;j<208;j++){
    const q=rng(10.612,41),x=spine(q)+(j%2?1:-1)*(neck(q)+rng(-.263,.213))
    reeds(x,q,rng(.528,1.363))
  }
  // To the west a fall of weathered stone blocks the stream. The eastern
  // channel runs into a low, flooded reed flat with a fallen alder.
  for(let side of [-1,1]){
    const at=shallow(side)
    land.grid(37,24,(u,w)=>{
       const q=at+3.36+w*22.81,x=course(q,side)+15.8*(u-.5)
       const h=-.47+S(0,.147,w)*(1.169+.228*sin(x*2.36)+S(.201,.924,w)*(8.317+3.854*sin(.641*x+w*2.19)))
       return [v(x,h,-q),side<0?0x494e43:0x766c42,.837+.167*cos(w*37)]
    },0x647650)
    for(let j=0;j<42;j++){
      const q=at+rng(6.83,15.307)
      const h=rng(3.14,9.761)
      coppice.tree(course(q,side)+rng(-6.31,6.31),.39,q,h,h*.329,tones[j%6],.916)
    }
  }
  for(let k=0;k<35;k++){
    const q=shallow(-1)+rng(7.773,14.713),x=course(q,-1)+rng(-8.169,5.327)
    const r=rng(1.21,2.83)
    cone(x,q,.24,r,rng(1.76,7.46),r*.782)
  }
  for(let j=0;j<224;j++){
    const q=shallow(1)+rng(3.386,6.744)
    reeds(course(q,1)+rng(-4.728,4.732),q,rng(.51,1.913))
  }
  // Angular scree at the foot of the wet wall and under the slumped banks.
  // Lichen and seams use the same stone atlas as the mountain at the source.
  for(let j=0;j<75;j++){
    const q=shallow(-1)+rng(4.34,8.443),x=course(q,-1)+rng(-5.48,3.998)
    const h=rng(.109,.904)
    cone(x,q,.142,h*1.253,h*rng(.383,.96),h*.637)
  }
  const snag=new Shapes(),anchor=course(shallow(1)+4.31,1)
  const alder=t=>v(anchor+3.84-7.451*t,.103+.23*sin(7.18*t)+.65*t,-shallow(1)-4.631+.258*sin(4.21*t))
  snag.tube(alder,t=>.307-.216*t,0x493729,14,38)
  for(let j=0;j<17;j++){
     const root=alder(rng(.151,.954)),r=rng(.568,1.821)
     const tilt=rng(-.624,.228)
     snag.tube(t=>root.clone().add(v(-r*t,.146*sin(3.742*t)+r*t*.611,tilt*t)),t=>.059-.054*t,0x534333,6,7)
  }
  const alderMesh=snag.bake(world)
  alderMesh.castShadow=true;alderMesh.userData.read='driftwood'
  const bank=land.bake(world,clay),bed=shale.bake(world,mineral)
  bank.userData.read='silt';bed.userData.read='rainStone';bed.castShadow=true
  const reedMat=style('winter reeds',{side:T.DoubleSide,vertexColors:true,roughness:.97},{tick:clock},`
     transformed.x+=.093*max(0.,position.y)*sin(.948*tick+.612*position.z+.13*position.x);
  `)
  const stamp=reedMat.onBeforeCompile
  reedMat.onBeforeCompile=sh=>{stamp(sh);sh.vertexShader='uniform float tick;\n'+sh.vertexShader}
  rush.bake(world,reedMat)
  const stems=coppice.finish().stems
  world.children.find(child=>child.geometry===stems).userData.read='willow'
  const rain=group(world);shower(rain,clock)
  let wet=false
  world.visible=false
  return function choose(show){
    if(wet===show)return
    wet=show
    world.visible=wet;source.visible=!wet
    for(let bank of shores)bank.geometry.setDrawRange(0,wet?seam*44*6:Infinity)
  }
}

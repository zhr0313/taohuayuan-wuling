import {T,v,K,Shapes,rand,sin,cos,TAU,PI,S,abs} from './kit.js'

// The yard is walked nearly bare in the middle. Plant the low flowering
// edges in uneven groups. Every petal and stone sits on the actual
// triangles used for foot contact, including the boundary of the path.
export function meadowVerge(root,height,occlusion){
 const random=rand(831736)
 const spring=new Shapes(),drifts=new Shapes()
 const slope=(x,d,dx,dz)=>v(x+dx,height(x+dx,d-dz),-d+dz)
 function petal(x,d,large){
    const angle=random(0,TAU),c=cos(angle),s=sin(angle)
    const shade=K(0xc16d66).lerp(K(0xffd5c8),random(.16,1)).multiplyScalar(random(.68,1.04))
    const h=random(.009,.024)*(large?1.24:1.),w=h*random(.512,.783)
    drifts.grid(2,3,(u,t)=>{
       const du=2*u-1,lat=du*w*(.116+.895*sin(t*PI*.983)),fwd=h*(t*2-1)
       const p=slope(x,d,s*lat+c*fwd,c*lat-s*fwd)
       p.y+=.0028+h*(.015+.222*du*du+.26*t*t-.071*sin(PI*t))
       return [p,shade,.78+.214*t]
    },shade)
    occlusion.shadow(x,d,h*2.42,.277)
 }
 function rosette(x,d,scale,species){
    const point=v(x,height(x,d)-.009,-d),angle=random(0,TAU)
    const green=K([0x779a4a,0x658045,0x677340,0x888944][species])
    const reach=scale*random(.071,.197)
    const dir=v(cos(angle),0,sin(angle))
    const tip=point.clone().addScaledVector(dir,reach*.427);tip.y+=reach
    for(let j=0;j<5;j++){
       const angle0=angle+2.399*j,h=scale*random(.038,.103),w=scale*random(.0036,.0141)
       const axis=v(cos(angle0),0,sin(angle0)),side=v(sin(angle0),0,-cos(angle0))
       spring.grid(2,3,(u,t)=>{
          const dz=(u*2-1),b=dz*w*(.113+.938*sin(t*PI))
          const p=point.clone().addScaledVector(axis,h*(t*.29+.714*t*t)).addScaledVector(side,b)
          p.y+=h*(1.381*t-.871*t*t)+w*dz*dz*.35
          return [p,green,.25+.841*t+u*.148]
       },green)
    }
    occlusion.shadow(x,d,scale*.097,.51)
    if(species===3||random()<.37)return
    const stem=v().lerpVectors(point,tip,.59);stem.x+=.014;stem.z+=.007
    spring.tube([point,stem,tip],.00137*scale,0x79853f,3)
    const hue=K([0xf5ecd5,0xe9b249,0xbfa8de][species]).multiplyScalar(random(.786,1.161))
    const gold=K(0xe8ad41)
    const radius=random(.0128,.0214)*scale,pitch=random(.071,.889)
    const tilt=(p)=>p.applyAxisAngle(dir,pitch).add(tip)
    for(let j=0;j<5;j++){
       let a=angle+TAU*j/5,r=radius*random(.87,1.08)
       spring.grid(1,3,(u,t)=>{
          const l=t*r,w=(2*u-1)*(.164+.423*sin(t*2.72))*r
          const p=tilt(v(cos(a)*l+sin(a)*w,(.58*t-.291*t*t)*r,sin(a)*l-cos(a)*w))
          return [p,hue,.622+.471*t]
       },hue)
    }
    spring.ball(v(0,.0031,0).add(tip),[.0059,.0034,.0059],gold,5,2)
 }
 for(let side of [-1,1]){
    for(let k=0;k<40;k++){
       const d=random(50.71,60.36),bank=random(1.51,5.41)
       const x=side*bank,choices=[0,1,0,2,3,3,3,3],species=choices[Math.floor(random(0,8))]
       const count=random(5,15)
       for(let n=0;n<count;n++){
          const a=random(0,TAU),r=random(.0,.551)
          let X=x+cos(a)*r,D=d+sin(a)*r
          if(abs(X)<1.14||D>60.6||D<50.76)continue
          rosette(X,D,random(.512,1.27)*(.61+.39*S(1.14,1.821,abs(X))),species)
       }
    }
    for(let j=0;j<86;j++){
       const d=random(50.89,60.69)
       const r=.931+.127*sin(1.64*d)+.19*sin(.65*d)+random(-.222,.199)
       const edge=side*r
       for(let n=0;n<6;n++){
          let X=edge+random(-.135,.135),D=d+random(-.154,.167)
          if(random()<.42)rosette(X,D,random(.229,.532),3)
          const drift=.503+.276*sin(.946*D+side*1.754)+.27*cos(3.19*D-.826*side)
          if(random()<.397*drift)petal(X,D,true)
       }
    }
 }
 for(let i=0;i<179;i++){
    const d=random(50.37,60.912),x=random(-2.03,2.03)
    if(abs(x)>.78||random()<.253)petal(x,d,false)
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'yard verge'
 mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.924,.882,.799),.241);
      #include <opaque_fragment>`)
 }
 const plants=spring.bake(root,mat),litter=drifts.bake(root,mat)
 for(const o of [plants,litter]){
    o.receiveShadow=true
    o.userData.read='path'
 }
 return active=>{plants.visible=litter.visible=active}
}

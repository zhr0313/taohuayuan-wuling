import {sheaf} from './straws.js'
import {T,Shapes,v,K,rand,style,cos,sin,PI,TAU,abs,max,min,S,mesh,group} from './kit.js'

// Keep the original field boundaries and plant real clumps, keeping a beaten
// strip of soil by the pier. The nearer LOD carries the individual curved ears.
const fields=[[-21,17],[-19,23],[-18,29],[10,15],[11,21],[10,27],[-25,54],[15,49],[-19,67],[5,68]]
const breeze={value:0}
const grainMaterial=style('fieldGrain',{vertexColors:true,roughness:.92,side:T.DoubleSide},{breeze},`
  vec2 bed=instanceMatrix[3].xz;
  float curl=sin(4.16*bed.y+.23*bed.x-2.13*breeze);
  float gust=sin(.876*bed.x+.512*bed.y-1.72*breeze)+.41*sin(.337*bed.x+.735*bed.y-breeze);
  float bend=max(0.,position.y);
  float w=bend*bend*(.078*gust+.024*curl);
  mat3 mat=mat3(instanceMatrix);
  transformed+=vec3(w,0.,-.42*w)*(mat);
`,'','','float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);outgoingLight+=diffuseColor.rgb*(.12+.23*fresnel);')
const mark=grainMaterial.onBeforeCompile
grainMaterial.onBeforeCompile=sh=>{mark(sh);sh.vertexShader='uniform float breeze;\n'+sh.vertexShader}
function clump(level){
 let b=new Shapes(),R=rand(91)
 const yellow=K(0xd19c38),leaf=K(0x747327),edge=K(0xa39a39),stalk=K(0xa39339)
 for(let i=0;i<(level?3:7);i++){
   const a=i*2.4,side=v(cos(a),0,-sin(a)),forward=v(sin(a),0,cos(a))
   const r=R(.18,.43),s=R(.41,.77),w=R(.008,.016)*(level?1.41:1)
   b.grid(1,level?2:4,(p,t)=>{
     let width=w*(1.21-t*t)
     let o=v(0,t*s*(1.5-.79*t),0)
     o.addScaledVector(side,(p*2-1)*width).addScaledVector(forward,.026+r*t*t)
     return [o,leaf.clone().lerp(edge,t*t),.45+.68*t]
   },leaf)
 }
 for(let i=0;i<(level?2:3);i++){
  let a=1.19+R(-1.6,1.68),rot=v(cos(a),0,-sin(a)),d=v(sin(a),0,cos(a))
  let start=v(.064*sin(i*2.4),0,.064*cos(i*2.4)),s=R(.59,.724),lean=R(.055,.186)
  const line=t=>start.clone().addScaledVector(d,lean*t*t).add(v(0,s*t,0))
  b.grid(1,2,(u,t)=>[line(t).addScaledVector(rot,(u-.5)*.011),stalk,.45+.68*t],stalk)
  const root=line(1)
  let seed=t=>root.clone().addScaledVector(d,.184*t).add(v(0,.141*t-.202*t*t,0))
  if(level){
   b.grid(1,3,(u,t)=>seed(t).addScaledVector(rot,(u-.5)*(.023+.02*sin(PI*t))),yellow)
  }else{
   b.grid(1,4,(u,t)=>seed(t).addScaledVector(rot,(u-.5)*.013),0xe1ba5b)
   for(let j=0;j<7;j++){
     let x=(j+.27)/7,q=seed(x),side=j%2?1:-1
     b.grid(1,3,(u,t)=>{
       let point=q.clone().addScaledVector(rot,side*(.007+.009*t)+(.012*sin(PI*t)+.002)*(u*2-1))
       point.y-=.041*t
       point.addScaledVector(d,t*(.023+.004*side))
       return [point,yellow.clone().lerp(K(0xf2cf77),.28+.236*sin(j*.85)),.74+.25*sin(PI*t)]
     },yellow)
   }
  }
 }
 return b.geometry()
}
export function fieldsAt(root,height){
 const lo=clump(true),hi=clump(false),all=[]
 const R=rand(55147),obj=new T.Object3D()
 for(let [X,D] of fields){
   const mats=[],colors=[]
   let stride=R(.214,.226)
   for(let j=0;j<14;j++)for(let i=0;i<38;i++){
    let x=X+i*stride+R(-.078,.077)+.061*sin(j*.32),d=D+j*.305+R(-.067,.062)+.092*sin(.24*i)
    if(X===-18&&(x<-15.92||d>32.22-.46*sin(x*.91)))continue
    if(X===-18&&x>-11.52&&d>29)continue
    if(X===15&&d>48.85&&d<54)continue
    if(X===-19&&D===67&&x<-15.65)continue
    if(X===5&&D===68&&x>9.26)continue
    let h=R(.84,1.1)+.089*cos(.86*i+.38*j)+.082*sin(.27*i+.66*j)
    obj.position.set(x,height(x,d)-.054,-d)
    obj.rotation.set(0,R(-1.56,1.42)+.27*sin(.54*i+.93*j),0)
    obj.scale.set(R(.77,1.18),h,R(.78,1.11));obj.updateMatrix()
    mats.push(obj.matrix.clone())
    colors.push(K(0xfffef3).lerp(K(0xa4b46e),.21+.17*cos(i*.4+j*.73)).multiplyScalar(R(.78,1.22)))
   }
   if(!mats.length)continue
   const p=new T.InstancedMesh(lo,grainMaterial,mats.length)
   p.userData.read='field'
   mats.forEach((m,i)=>{p.setMatrixAt(i,m);p.setColorAt(i,colors[i])})
   p.receiveShadow=true
   root.add(p);all.push([X+4,D+2,p])
 }
 return (x,d,t)=>{
   breeze.value=t
   for(let [X,D,o]of all){
    const dist=Math.hypot(x-X,d-D)
    o.geometry=dist<(o.geometry===hi?11.5:10)?hi:lo
    o.visible=dist<80
   }
 }
}

// Replace floating square florets with rooted sprays. Reuse the exact original
// sowing positions from the Blender mesh, once for each authored quad.
export function flowersAt(root,geo,tone,height){
 const b=new Shapes(),gold=K(0xd09932),warm=K(tone),stem=K(0x57612b)
 b.grid(1,3,(u,t)=>[v(.056*t*t+.007*(u-.5),t-.018,.017*t),stem,.64+.39*t],stem)
 for(let q of [-1,1]){
  b.grid(1,4,(u,t)=>[v(.012+q*.139*t,.41+(q+1)*.109+.241*t-.061*t*t,.063*(u-.5)*sin(PI*t)),stem,.71+.32*t],stem)
 }
 for(let i=0;i<6;i++){
  let a=i*PI/3,x=sin(a),z=cos(a)
  b.grid(1,3,(u,t)=>{
    let l=t*.095+.013,w=(.042*sin(2.83*t)+.013)*(u-.5)
    return [v(.052+x*l-z*w,1+.031*t*t+.034*z*t,.016+z*l+x*w),warm,.75+.22*t]
  },warm)
 }
 b.ball(v(.052,1,.016),[.034,.021,.034],gold,5,3)
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const R=rand(3201+tone),mat=new T.Object3D(),p=geo.attributes.position
 const spray=new T.InstancedMesh(b.geometry(),material,Math.floor(p.count/4))
 let used=0
 for(let i=0;i<p.count;i+=4){
   let x=p.getX(i),d=-p.getZ(i),y=height(x,d)
   let h=p.getY(i)-y
   if(h<.128||h>.61||x< -7.5&&x>-10.42&&d>29.48&&d<32.71)continue
   mat.position.set(x,y-.013,-d)
   let r=R(.193,.358)
   mat.scale.set(r,h+.018,r)
   mat.rotation.set(.101*R(-1,1),R(0,TAU),R(-.15,.15))
   mat.updateMatrix();spray.setMatrixAt(used++,mat.matrix)
 }
 spray.count=used;spray.receiveShadow=true;root.add(spray)
}
export function reap(root,lots,height){
 const {geometry,mat}=sheaf()
 const pile=new T.InstancedMesh(geometry,mat,lots.length*4),o=new T.Object3D()
 pile.userData.read='field'
 const R=rand(30486)
 for(let i=0;i<138*2;i++)R()
 let m=0,offsets=[]
 for(const [x,d,i,a]of lots){
   if(x===-22||d===79||d===92)continue
   if(i===2)continue
   for(let j=0;j<4;j++){
     let u=4.57+R(-.17,.107),w=.226+j*.814
     let X=x+u*cos(a)-w*sin(a),D=d+u*sin(a)+w*cos(a)
     o.position.set(X,height(X,D),-D)
     o.rotation.set(0,R(0,6),R(-.057,.058))
     o.scale.set(.928,R(.79,1.042),1.013)
     o.updateMatrix();pile.setMatrixAt(m++,o.matrix)
     offsets.push([X,D])
   }
 }
 pile.count=m;pile.receiveShadow=pile.castShadow=true
 root.add(pile)
 return offsets
}

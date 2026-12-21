import {T,v,K,group,rand,Shapes,cos,sin,PI,TAU,G,S,max,min,lerp,abs} from './kit.js'
import {current,bed,bankX,heading,distance,station,embark} from './dawn-path.js'
import {rocks} from './dawn-land.js'
import {crown} from './dawn-bloom.js'
import {forest,ranges} from './dawn-wood.js'

// The return journey has its own lower reach and its own markings. Share
// the upper reach, without stretching its foliage, or changing random seeds
// used by the later chapters.
function banks(shoreline,border,lists){
 const surfaces=[]
 for(let j=0;j<2;j++){
    const side=j*2-1,o=shoreline[j],g=o.geometry.clone(),p=g.attributes.position
    for(let k=0;k<p.count;k++){
       const z=p.getZ(k)
       const l=(k%45)*.5
       if(z<=32.42&&l<8.51)continue
       const shiver=.057+.035*sin(6.24*l+z)+.029*sin(l*4.17-5.03*z)
       let h=lerp(p.getY(k),bed(z,l,side)+shiver,S(32.42,35.74,z))
       // The far edges of the original meadows can be seen in silhouette
       // from the new downstream reach. Round their crests back into land.
       const rolling=1.74+.353*l+.553*sin(z*.527+l*.419)+.646*cos(z*.353-l*.277)
       h=lerp(h,min(h,rolling),S(8.51,15.1,l)*S(55.,38.4,z))
       h-=S(16.3,22,l)*(2.96+.19*l)*S(51.,34.37,z)
       p.setXYZ(k,bankX(z,l,side),h,z)
    }
    g.computeVertexNormals();g.computeBoundingSphere()
    surfaces.push({o,base:o.geometry,g})
 }
 for(let o of border.children){
    const base=o.geometry,p=base.attributes.position,index=base.index.array
    const g=new T.BufferGeometry(),kept=[]
    for(let key in base.attributes)g.setAttribute(key,base.getAttribute(key))
    const roots=o.userData.read==='peach'
    for(let j=0;j<index.length;j+=3){
       let a=index[j],b=index[j+1],c=index[j+2]
       const stop=roots?(p.getX(a)<-4?30.74:36.32):34.94
       if(max(p.getZ(a),p.getZ(b),p.getZ(c))<stop)kept.push(a,b,c)
    }
    g.setIndex(kept);lists.reach(g,true);surfaces.push({o,base,g})
 }
 return flag=>{for(let {o,base,g} of surfaces)o.geometry=flag?g:base}
}

function blossoms(root){
 const shape=new Shapes(),R=rand(545977)
 const pale=K(0xffe6df),tint=K(0xff748c),deep=K(0xc22851)
 shape.grid(8,9,(u,w)=>{
    const a=u*2-1
    const x=a*(.061+max(0,sin(PI*w**1.38))**.437)
    const y=.298*a*a+.082*sin(PI*w)+.117*x*w+.185*(1-w)**4+.078*sin(6.43*u+2.07*w)*w
    const z=2*w-1-.25*G(a,.316)*S(.681,1,w)
    const col=deep.clone().lerp(tint,S(-.19,.359,w)).lerp(pale,.847*S(.197,1.,w)+.151*a*a)
    return [v(x,y,z),col,.937+.156*w+.052*sin(u*30)]
 },pale)
 const petals=new T.InstancedMesh(shape.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),242)
 const ripple=new T.InstancedMesh(new T.PlaneGeometry(2.,2.).rotateX(-PI/2),new T.ShaderMaterial({
   transparent:true,depthWrite:false,vertexShader:`varying vec2 f;
   void main(){f=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 f;
   void main(){
     float r=length(f);
     float contact=1.-smoothstep(.07,.364,r);
     float knee=1.-smoothstep(.009,.056,abs(r-.392));
     float rim=(1.-smoothstep(.004,.041,abs(r-.675)))*smoothstep(-.311,.517,f.x);
     gl_FragColor=vec4(mix(vec3(.018,.043,.04),vec3(.922,.814,.763),knee+rim),contact*.581+knee*.241+rim*.163);
   }`
 }),12)
 root.add(petals,ripple)
 for(let item of [petals,ripple]){
   item.frustumCulled=false;item.instanceMatrix.setUsage(T.DynamicDrawUsage)
 }
 petals.userData.read='token';petals.name='溪上落花'
 const dummy=new T.Object3D(),leaves=Array.from({length:151},()=>({
   start:R(),spin:R(0,TAU),z:R(24.83,34.736),rise:R(2.34,5.74),rate:R(.121,.254),size:R(.016,.041)
 }))
 // A single breeze catches the near blooms. Its age follows elapsed
 // time after passing the headland, independent of automatic navigation.
 const gust=Array.from({length:63},(_,k)=>({
    when:R(-.257,1.04),z:R(30.43,36.88),a:R(0,TAU),lift:R(1.63,4.37),
    speed:R(1.974,3.86),r:R(.023,.054),offset:R(2.81,4.73)
 }))
 const s0=distance(embark)-5.25
 return function flowers(z,t,hull,breeze){
   let n=0,count=0
   const s=distance(z)
   function drop(x,y,z,rx,ry,rz,r,wet){
      dummy.position.set(x,y,z)
      dummy.rotation.set(rx,ry,rz,'YXZ')
      dummy.scale.set(.693*r,r*.877,r)
      dummy.updateMatrix();petals.setMatrixAt(n++,dummy.matrix)
      if(wet){
         dummy.position.y=.172;dummy.rotation.set(0,ry,0)
         dummy.scale.set(2.68*r,1.,3.67*r)
         dummy.updateMatrix();ripple.setMatrixAt(count++,dummy.matrix)
      }
   }
   // Petals originate upstream. Their speed does not change when rowing,
   // stopping, or turning to watch them float past.
   const stride=8.566,phase=s0+t*.413,group=Math.floor((phase-s)/stride)
   for(let i=group-1;i<=group+1;i++){
      const count=i%3===0?2:1
      for(let j=0;j<count;j++){
         const d=phase-stride*i-j*.797
         if(d<distance(36.6)||abs(s-d)>8.45)continue
         const Z=station(d),a=heading(Z),angle=1.364*i-1.71*j+t*.735
         const side=(i%2===0?1:-1)
         const offset=side*(1.294+j*.281+.148*sin(angle*.526)+.136*cos(Z*.78)-.39*G(Z-69.21,3.703))
         let X=current(Z)+offset*cos(a),Q=Z-offset*sin(a)
         const A=hull.rotation.y,dx=X-hull.position.x,dz=Q-hull.position.z
         const across=dx*cos(A)-dz*sin(A),along=dx*sin(A)+dz*cos(A)
         const push=S(4.003,2.32,abs(along))*max(0,1.016-abs(across))*(across<0?-1:1)
         X+=push*cos(A);Q-=push*sin(A)
         const size=(j===0?.067:.051)*S(8.45,5.91,abs(d-s))*S(36.6,40.1,Z)
         if(size<.0007)continue
         drop(X,.18+.003*cos(angle*2.37),Q,.079*sin(angle),.359*angle+.736*sin(angle),.068*cos(angle+.421),size,true)
      }
   }
   if(z<48.46&&z>16.41){
      const strength=S(48.46,43.29,z)*S(16.41,22.,z)
      for(let {start,spin,z:Z,rise,rate,size} of leaves){
         const u=(start+t*rate)%1,angle=spin+1.43*t
         const X=current(Z)+4.183-9.24*u+.751*sin(angle)+.52*cos(spin)
         const Y=.214+rise*(1.-u)+.399*sin(PI*2.*u)+.34*sin(1.68*angle)*(1.-u)
         const Q=Z+.721*sin(spin+4.11*u)+1.016*(u-.5)
         const d2=(X-hull.position.x)**2+(Q-hull.position.z)**2+(Y-1.45)**2
         const r=strength*size*S(0,.103,u)*S(1.,.861,u)*S(.223,1.343,d2)
         if(r>.001)drop(X,Y,Q,angle+1.31*cos(angle),angle*1.68,.763*sin(angle*2.19),r,false)
      }
   }
   if(breeze>-.8&&breeze<4.78)for(let p of gust){
      const e=breeze-p.when
      if(e<0||e>3.79)continue
      const a=p.a+e*p.speed
      const Z=p.z+1.417*e+.387*sin(a)
      const X=current(p.z)+p.offset-p.speed*e+.39*cos(1.732*a)
      const Y=.19+p.lift+e*(.113-.465*e)+.278*cos(1.927*a)
      if(Y<.167)continue
      const dx=X-hull.position.x,dz=Z-z,c=cos(hull.rotation.y),s=sin(hull.rotation.y)
      const near=max(abs(dx*c-dz*s),abs(dx*s+dz*c)*.297)
      const room=S(.494,1.084,Math.hypot(dx,dz,Y-1.45))*(1-S(1.26,.83,near)*S(1.32,.754,Y))
      let r=p.r*S(.0,.457,e)*S(3.72,2.72,e)*room*S(.173,.439,Y)
      if(r>.0007)drop(X,Y,Z,1.426*a,1.813*a,1.07*sin(a*1.82),r,false)
   }
   petals.count=n;ripple.count=count
   for(let item of [petals,ripple]){
      item.visible=item.count>0
      if(item.visible)item.instanceMatrix.needsUpdate=true
   }
 }
}

export function makeInlet({creek,beyond,shoreline,border,noise,stone,lichen,wood,clock,firstLight,lists}){
 const root=group(creek)
 root.name='晨溪'
 const grade=banks(shoreline,border,lists)
 const valley=group(root)
 ranges(root,noise)
 const ledges=rocks(valley,stone,lichen,noise)
 forest(valley,ledges,noise,wood,clock)
 for(const item of valley.children)if(item.isMesh&&item.geometry.index.count>8400)lists.reach(item.geometry)
 const branch=crown(root,creek,lists)
 const float=blossoms(root)
 let active=false,zero=0,last=null,wind=-100
 root.visible=false
 function choose(flag,t,restart=false){
   if(restart)zero=t
   last=null;wind=-100
   if(active===flag)return false
   active=flag;beyond.visible=!active;root.visible=active
   grade(active);lists.opening(active)
   firstLight.value.set(0,0,active?1:0)
   return true
 }
 function update(z,t,hull,reduced){
    const morning=S(35.38,44.76,z)
    const bloom=G(z-33.514,5.658)
    firstLight.value.set(morning,bloom,1)
    if(last!==null&&last>42.24&&z<=42.24&&last-z<5.71&&t-wind>5.6)wind=t
    last=z
    float(z,t-zero,hull,reduced?-100:t-wind)
    return morning
 }
 return {choose,update,root,valley,branch}
}

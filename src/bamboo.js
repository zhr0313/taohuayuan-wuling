import {T,Shapes,group,style,K,v,cos,sin,TAU,PI,S,sqrt,abs,rand,max,min,yarn,lerp} from './kit.js'
import {stand} from './grove.js'

// The culm, node sheath, secondary branch, leaf petiole and curled blade
// share one coordinate system. Every leaf is attached to a flexing branch.
function bamboo(index,near){
 const R=rand(18793+index*49),g=new Shapes()
 const h=R(5.68,7.24),r=R(.034,.046)
 const top=v(R(-.874,.754),h,R(-.779,.977))
 const arc=t=>v(t**2*top.x+.212*sin(PI*t),-.146+t*h,t**2*top.z-.104*sin(PI*t))
 const radius=t=>r*(1.-.69*t-.259*t**3)
 const stalk=K([0x526a31,0x718047,0x778348,0x576736][index%4])
 const lengths=[],n=18
 for(let j=0;j<=n;j++)lengths.push(j/n-.037*sin(j*TAU/n))
 if(near){
   const rings=[[0,0,0]]
   for(let j=1;j<n;j++){
     const at=lengths[j]
     rings.push([at-.007,.0007,0],[at-.003,-.0003,1],[at-.001,.0046,2],[at,.0033,3],[at+.002,.0047,2],[at+.003,.002,1],[at+.007,0,0])
   }
   rings.push([1,0,0])
   const shades=[stalk,K(0x2f4023),K(0xb2ae75),K(0x858246)]
   g.grid(11,rings.length-1,(u,w,i,j)=>{
      const [t,rel,c]=rings[j],p=arc(t),a=u*TAU,rad=radius(t)+rel
      return [p.add(v(rad*cos(a),0,-rad*sin(a))),shades[c],(.88+.14*cos(a*3+7))*(.48+.68*S(0,.37,t))]
   },stalk)
 }else g.tube(arc,radius,stalk,5,6)
 const count=R(.89,1.26),spray=R(0,TAU)
 for(let j=4;j<n+2;j++){
   const f=min(lengths[min(j,n)],.985),a=spray+j*2.393+R(-.337,.245)
   const q=arc(f),span=(.42+.868*sin(PI*f))*R(.681,1.09)*count
   const lead=R(.56,.921),dv=R(-.21,.27),green=R(.84,1.19)
   const branch=t=>q.clone().add(v(span*t*cos(a+dv*t),t*(lead-.63*t)*span+.042*t,span*t*sin(a+dv*t)))
   g.tube(branch,t=>(.0097-.0081*t)*(.97-.42*f),stalk,near?5:3,near?5:2)
   const side=sin(j*53+index)>.0?-1:1
   for(let b=near?0:1;b<4;b++){
      const w=(b*2+3)*.1,p=branch(w),turn=side*(b%2===0?1:-1)
      const a2=a+turn*R(.365,1.193),k=R(.222,.457),dy=R(.045,.216)
      const twig=t=>p.clone().add(v(t*k*cos(a2),t*(dy+.088-.133*t),t*k*sin(a2)))
      if(near)g.tube(twig,t=>.0039*(1-.847*t),stalk,3,3)
      for(let i=0;i<7;i++){
         const tone=K([0x6b8a37,0x416429,0x496829,0x7b963c,0x8a9c42,0x4f6f36][R(0,6)|0]).multiplyScalar(green*R(.78,1.283)*(.681+.459*f))
         const root=twig(.26+.12*i),L=R(.165,.353),width=L*R(.086,.166)
         const A=a2+(i===6?0:((i%2===1?1:-1)*R(.36,1.293)))
         const lift=R(-.28,.79),bend=R(.35,1.063),tilt=R(-1.19,1.19)
         const blade=(t,s)=>{
            const l=t*L,off=s*width*sqrt(max(0,sin(PI*t)))*(.55-.19*t)
            const sc=off*cos(tilt)+.013*sin(PI*t)
            return root.clone().add(v(l*cos(A)-sc*sin(A),l*(lift-bend*t)+off*sin(tilt)-abs(off)*.38,l*sin(A)+sc*cos(A)))
         }
         if(near)g.grid(2,4,(s,t)=>[blade(t,2*s-1),tone,(.551+.505*t)*(s===.5?1.128:.941)],tone)
         else{
           const off=g.xyz.length/3
           for(let p of [root,blade(.424,-1.61),blade(1,0),blade(.424,1.61)]){
              g.xyz.push(p.x,p.y,p.z);g.rgb.push(tone.r,tone.g,tone.b);g.uv.push(0,0)
           }
           g.idx.push(off,off+1,off+2,off,off+2,off+3)
         }
      }
   }
 }
 return g.geometry()
}

function thicket(near){
 const R=rand(763),g=new Shapes()
 for(let i=0;i<12;i++){
    const angle=i*2.394+R(-.2,.28),h=R(.39,.72),r=R(.385,.723)
    const stalk=t=>v(cos(angle)*r*t*t**.272,h*(1.34-.863*t)*t,sin(angle)*r*t*t**.272)
    const color=K([0x4f6d25,0x718e29,0x7b842e,0x728438][i%4]).multiplyScalar(R(.61,1.274))
    if(near)g.tube(stalk,t=>.006-.0048*t,0x788039,3,5)
    const n=near?10:4
    for(let j=1;j<n+1;j++){
       const f=j/n,k=.031+.131*sin(f*PI),width=near?.031:.063
       for(let sign of [-1,1]){
         let l=stalk(f*.94),a=angle+.986*sign,drop=.044*sign
         g.grid(1,2,(s,t)=>{
           let dx=(s-.5)*(.13+sin(t*PI))*width,y=-.063*t*t+.014*t
           return [l.clone().add(v(t*k*cos(a)+dx*sin(a),y+dx*sign*.451,t*k*sin(a)-dx*cos(a))),color,.523+.496*t+.187*f]
         },color)
       }
    }
 }
 return g.geometry()
}

export function sideGrove(parent,sample,avoid,soil){
 const root=group(parent),spots=new Map(),R=rand(2913),clock={value:0}
 root.name='桑竹之属'
 const mix=style('bambooLeaf',{side:T.DoubleSide,vertexColors:true,roughness:.827},{grainMap:{value:yarn}},`
   vec2 position0=instanceMatrix[3].xz;
   float k=max(.0,position.y*.164);
   float wave=.69*sin(stormT*1.23+position0.x*.712+position0.y*.387)+.31*cos(stormT*1.69+position0.y*1.74);
   float fleck=sin(position.x*4.78+position.z*5.3+stormT*3.36);
   transformed.xz+=k*k*vec2(.163,.084)*wave;
   transformed.y+=.028*fleck*min(1.,k)*length(position.xz);
 `,`
   vec2 p=vec2(vRest.x+.363*vRest.z,vRest.y);
   float col=texture2D(grainMap,p*vec2(1.37,.157)).g;
   diffuseColor.rgb*=.866+.316*col;
 `,'uniform sampler2D grainMap;',`
   float translucency=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
   outgoingLight+=diffuseColor.rgb*(.133+.28*translucency*translucency)*vec3(1.,.946,.503);
 `)
 const compile=mix.onBeforeCompile
 mix.onBeforeCompile=sh=>{compile(sh);sh.uniforms.stormT=clock;sh.vertexShader='uniform float stormT;\n'+sh.vertexShader}
 const stem=Array.from({length:3},(_,i)=>[bamboo(i,false),bamboo(i,true)])
 const ground=[thicket(false),thicket(true)]
 const groups=[],M=new T.Object3D()
 function collect(X,D,geometry,list,limit=44){
    if(!list.length)return
    const m=new T.InstancedMesh(geometry[0],mix,list.length)
    for(let j=0;j<list.length;j++){m.setMatrixAt(j,list[j][0]);m.setColorAt(j,list[j][1])}
    m.receiveShadow=true;m.castShadow=geometry!==ground
    if(geometry!==ground)m.userData.read='bamboo'
    m.computeBoundingSphere();m.boundingSphere.radius+=1.46
    groups.push({X,D,m,geometry,limit})
    root.add(m)
 }
 function index(x,d){return (Math.floor(x*2)+128)*512+Math.floor(d*2)}
 function add(x,d){
    // Pre-index each cell touched by a stalk and the visitor's shoulder.
    for(let u=-1;u<2;u++)for(let w=-1;w<2;w++){
       let key=index(x+u*.5,d+w*.5),list=spots.get(key)
       if(!list){list=[];spots.set(key,list)}
       list.push([x,d])
    }
 }
 function obstruct(x,d){
    const list=spots.get(index(x,d))
    if(list)for(let [u,w] of list)if((x-u)**2+(d-w)**2<.344**2)return true
    return false
 }
 function pose(x,y,d,h,r,a,c){
   M.scale.set(r,h,r);M.position.set(x,y,-d)
   M.rotation.set(0,a,0)
   M.updateMatrix()
   return [M.matrix.clone(),c]
 }
 const tint=()=>K(0xf1fed6).lerp(K(0xc7e1df),R(.1,.89)).multiplyScalar(R(.635,1.294))
 // The individual clumps are separated by open paths. None are planted
 // near the centre line, on a house lot or on an NPC route.
 for(let [X,D,count,W,Z,H] of [
     [-11.41,5.43,37,6.12,3.11,1.03],[12.4,6.31,49,6.8,3.77,1.11],
     [-21.6,12.42,36,6.12,5.76,1.14],[24.96,15.78,51,5.11,8.75,1.07],
     [12.84,34.09,17,2.86,3.14,.706],[-13.61,32.051,15,2.11,2.09,.683],
     [-25.1,49.47,21,3.86,3.71,.826],[28.5,56.73,23,3.27,3.04,1.12],
     [4.21,72.41,16,2.39,2.65,.917],[26.91,80.69,13,3.83,3.32,.791],
     [-28.92,73.11,23,4.39,3.86,1.16]]){
    let list=Array.from({length:3},()=>[]),leaves=[]
    for(let i=0;i<count;i++){
       let a=R(0,TAU),r=sqrt(R()),x=X+W*r*cos(a),d=D+Z*r*sin(a)
       if(d<2.73||obstruct(x,d)||avoid(x,d)||avoid(x-.54,d)||avoid(x+.54,d))continue
       const y=sample(x,d),angle=R(0,TAU),s=R(.662,1.31)
       list[i%3].push(pose(x,y,d,s*H,R(.722,1.327)*(.63+.381*H),angle,tint()))
       add(x,d)
       soil.shadow(x,d,1.08,.716)
       if(R()>.57)continue
       leaves.push(pose(x,y-.018,d,R(.462,1.24),R(.79,1.3),angle,tint()))
    }
    list.forEach((l,k)=>collect(X,D,stem[k],l,56))
    collect(X,D,ground,leaves,28)
 }
 // Understory by the rock. Individual fern fronds leave the
 // actual exit, the trough and the path up the ridge clear.
 const copse=stand(root,1382)
 for(let s of [-1,1]){
   const leaves=[]
   for(let i=0;i<113;i++){
      // The crossed sprays can reach nearly nine metres. Reserve a clear
      // corridor above both bends, including the first-person camera.
      const x=s*(11.46+R(0,23.17)),d=R(-15.3,2.12)
      const y=sample(x,d)-.21,h=R(1.86,7.39)
      copse.tree(x,y,d,h,h*R(.314,.481),[0x34492b,0x596834,0x374f37,0x748345,0x394f32][i%5],1.14)
   }
   for(let i=0;i<67;i++){
      const x=s*R(1.56,14.63),d=2.616+R(0,1.27+abs(x)*.12),y=sample(x,d)
      let k=R(.691,1.35)
      leaves.push(pose(x,y-.026,d,k,k*.9,R(0,TAU),tint()))
      soil.shadow(x,d,.835,.632)
   }
   // Keep the ferns by the footpath detailed without tessellating the
   // opposite ridge whenever the player passes the cave.
   const close=l=>abs(l[0].elements[12])<6.54
   collect(s*3.78,3.6,ground,leaves.filter(close),25)
   collect(s*10.47,3.6,ground,leaves.filter(l=>!close(l)),25)
 }
 copse.finish()
 soil.page.needsUpdate=true
 return {obstruct,tick(x,d,t){
    clock.value=t
    for(let {X,D,geometry,m,limit} of groups){
       let r=(x-X)**2+(d-D)**2
       m.visible=r<limit*limit
       m.geometry=geometry[r<(geometry===ground?48:107)?1:0]
    }
 }}
}

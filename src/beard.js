import {T,group,K,Shapes,rand,lerp,clamp,S,G,cos,sin,max,min,PI,TAU,v} from './kit.js'

// A hair root stays with the face, a long tip lags behind a head turn. The
// vertices are rest positions. Local deformations also reach the moustache.
export function beardRig(o,s,state){
 o.userData.whisker=true
 const m=o.material.clone(),original=o.material
 const {compile:pass,key}=original.fiberShader
 m.name=original.name+'.whiskers'
 m.customProgramCacheKey=()=>key+' /beard'
 m.onBeforeCompile=sh=>{
  pass.call(original,sh)
  sh.uniforms.bristle={value:state}
  sh.vertexShader='uniform vec4 bristle;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   float hang=smoothstep(.085,.191,-position.y);
   float upper=1.-smoothstep(.067,.087,-position.y);
   float smile=bristle.z*smoothstep(.058,.091,position.z);
   float broad=smoothstep(.002,.026,abs(position.x));
   transformed.y+=upper*(.0024*smile*broad+.00058*bristle.w) + (1.-upper)*(-.00486*bristle.w+.00059*smile);
   transformed.x+=upper*.0013*sign(position.x)*smile+bristle.x*hang;
   transformed.z+=hang*bristle.y-.0016*smile*broad-.00048*bristle.w;
   #include <project_vertex>
  `)
 }
 o.material=m
}
export function whiskers(skull,s,front,Fibers,tresses,root){
 if(!s.beard)return ()=>{}
 const {id,age,grey}=s
 const R=rand(8147+23137*id)
 const state=new T.Vector4()
 const work=group(skull)
 const hairs=new Fibers(),mass=new Shapes()
 const short=[14,15,17,7].includes(id)
 const length=s.beard*.00995
 const base=grey?K(id===0?0x514334:id===4?0x40342a:0x4f463c):root.clone().multiplyScalar(1.37)
 const white=K(grey?0xe2d8c7:0xc1af97)
 const brown=K(short?0x553628:0x341d16)
 const broad=[0,14,15,17].includes(id)
 const lip=-s.lip*.001
 const colour=(salt=0,dim=0)=>{
   const num=grey?(id===0?.355:id===4?.162:.312):.172*age**2.65
   const c=R()<num+salt?white.clone().multiplyScalar(R(.097,.52)):base.clone().multiplyScalar(R(.62,1.44))
   if(short)c.lerp(brown,.27+dim*.716)
   return c.multiplyScalar(1-dim*.26)
 }
 const fuzz=(u,side,w=1)=>w*(.00073*cos(18*u+side+.19*id)+.00032*sin(41*u+side*2.381))
 for(const side of [-1,1]){
  const spread=short?(id===14?.045:.038):({0:.0426,4:.0243,5:.0248,8:.0215,9:.0168,14:.037})[id]
  const tip=short?.155:({0:.435,4:.586,5:.221,8:.527,9:.27,14:.249})[id]
  const rake=({0:.634,8:.391,4:.49,14:.339,5:.106})[id]||.368
  function strand(u,f,h,phase,shift){
    // The clump begins in the grain of the jaw. Bend first around the
    // chin, then fall under gravity and gather towards the other side.
    const x=u*spread
    const rise=(broad?.0136:.0039)*u*u
    // Roots form a broken double arc under the lower lip. A few sparse
    // filaments start above it. The denser internal volume starts lower.
    const bow=(id===8?.0031:id===4?.0026:.0042)*G(u-.46,.29)-.0019*G(u,.21)
    const line=short?(id===14?-.0983:-.1047):id===4?-.0991:id===8?-.0994:-.0983
    const y=line+rise+fuzz(u,side,2.158)+h-(short?0:bow)
    const z=front(side*x,y)
    if(short){
      let bend=(.0014+.00069*sin(phase))*f
      let x1=x-bend*(1+u*.911)+.00055*sin(4*f+phase)
      let y1=y-f*(id===7?.00461:id===14?.01567:.00878)*(1+.277*sin(phase*4))
      let z1=front(side*x1,y1)
      return v(side*x1,y1,lerp(z,max(z-.008,z1),.64)+.00072+.00217*f+.00051*sin(phase+3*f))
    }
    const comb=.08*sin(8.614*u+side*.35)+.051*cos(18.17*u+side*1.054)+.03*side
    const along=(length+.019)*(1+comb-rake*u**1.89)
    const t=S(0,1,f)
    let g=.00497*sin(7.291*f+7*u+side*3+id)+.00372*sin(12.318*f+10*u+side+id)
    g+=.00157*sin(19.53*f+21*u+side*1.97)
    if(id===0)g+=.00441*sin(12.615*f+3.3*u+side+id)*S(.14,.87,f)
    let slip=.0031*sin(phase+f*4.18)+.00187*sin(10.355*f+phase)+.00184*sin(16.51*f+2.11*phase+side)
    let w=(.016*sin(2.638*f)+.0043*f+.00192*sin(31*u+7.41*f)+.00262*cos(13*u+8*f))
    let near=(broad?.0773:.0756)-(broad?.016:.009)*u*u
    const dx=side*(x*(1-tip*t)+t*g)+.00564*sin(5.86*f+.66*id)*t+slip*f
    const dz=lerp(z,near,.768*t)+.00119+w+.00293*sin(5*f+phase)*f+shift*(.248+.752*f)
    return v(dx,y-along*f,dz)
  }
  if(id===0||id===8||id===4){
   // Fill the back plane as well as the front. These longer, greyer
   // locks are layered across the chin, then turn in from the jaw.
   for(let j=0;j<(id===0?354:184);j++){
     const u=R(.14,.948),h=R(-.0061,.0064),phase=R(0,TAU)
     const lift=R(.37,.942),slope=R(-.003,.012),along=R(.0048,.022)
     let c=colour(.134,.09)
     hairs.add(15,R(.000076,.000163),c,t=>{
       let p=strand(u,t*lift,h,phase,.00016)
       let b=sin(PI*t)
       p.x+=side*(.00171*sin(9.68*t+phase)+.0021*b+along*t-.032*t*t)
       p.z+=.001*sin(8.37*t+phase)*b-slope*t
       return p
     },true)
   }
  }
  if(!short){
   const shade=base.clone().multiplyScalar(grey?.913:1.24)
   const core=(u,t,inner)=>{
     let p=strand(u,t*(.59-.074*sin(15.37*u+1.19*side)),-.0026,.07,0)
     p.z-=.0033+inner*(.0173-.0089*t)
     p.x*=1-.213*inner
     return [p,shade,(.627+.285*t)*(.911+.193*sin(82*u+t*5.5+.44*side))*(1.-.518*inner)]
   }
   for(let q of [0,1])mass.grid(32,19,(u,t)=>core(u,t,q),shade)
   mass.grid(2,19,(u,t)=>core(.998,t,u),shade)
   mass.grid(32,2,(u,t)=>core(u,.998,t),shade)
   // Soft, uncombed ends at different depths catch the rim light.
   // Thin silver filaments leave the locks near the bend of the jaw.
   for(let j=0;j<(id===5?29:147);j++){
     const u=R(.037,.997),h=R(-.0052,.0048),phase=R(0,TAU)
     const end=R(.5,1.118),away=R(.0021,.0112)
     const c=colour(.184,.029)
     hairs.add(17,R(.000085,.000159),c,t=>{
       const q=strand(u,end*t,h,phase,.0022)
       q.x+=away*t*(sin(2.12*t+phase)+.415*side)
       q.z+=.00202+.00371*sin(t*6.31+phase)*t
       return q
     },true)
   }
   // A handful of larger locks diverge and rejoin the central tuft.
   for(let i=0;i<8;i++){
     const mid=(i+.46)/8,extent=R(.647,.867),phase=R(0,TAU)
     const light=base.clone().multiplyScalar(R(.861,1.137))
     mass.grid(6,23,(u,t)=>{
       const bell=sin(PI*u),width=.097*(1-.96*t*t)
       let p=strand(clamp(.0,1,mid+width*(u-.5)*2),extent*t,-.00297+.00148*cos(7.6*u+phase),phase,.0005)
       p.z+=.00281*bell-.0026-.00431*t**2
       return [p,light,.63+.36*bell]
     },light)
   }
  }
  for(let i=0;i<(short?617:682);i++){
    let u=R(),choice=R()
    let h=short?R(-.0069,.00914):R(-.0081,.0105)
    if(!short&&((u>.851&&choice<.39)||(h>.0047&&choice<.661)))continue
    if(front(side*u*spread,(short?(id===14?-.0983:-.1047):(id===4?-.0991:-.09572))+h+(broad?.0136:.0039)*u*u)<.044)continue
    const w=R(.000059,short?.000117:.000217),tick=R(0,6.283),ext=short?R(.465,1.127):R(.581,1.077)
    const z=R(-.0083,.00491)
    const c=colour(u*.024,choice*.37)
    hairs.add(short?4:14,w,c,t=>strand(u,t*ext,h,tick,z),true)
  }
  if(id===0||id===8||id===4){
    // A few split, partly silvered ends drift out of the locks instead of
    // stopping at the tips of the solid underlayer. Still on the beard rig.
    const loose=rand(7169+id*51+side*177)
    for(let j=0;j<(id===0?57:36);j++){
      const u=j%3?loose(.15,.92):loose(.826,.997),h=loose(-.0048,.0028)
      const phase=loose(0,TAU),lift=loose(.817,1.127),air=loose(.0019,.0072)
      const turn=loose(-.002,.0043),wave=loose(3.3,6.14)
      const c=loose()<.46?white.clone().multiplyScalar(loose(.139,.517)):base.clone().multiplyScalar(loose(.67,1.64))
      hairs.add(17,loose(.000061,.000151),c,t=>{
         const p=strand(u,t*lift,h,phase,.00314)
         p.x+=side*(turn*t*t+air*sin(PI*t)*(.722+u*.344)+.00133*t*sin(wave*t+phase))
         p.z+=air*sin(t*2.64)*(.619+.38*cos(7.1*t+phase))
         return p
      },true)
    }
  }
  // Short subdued hairs around the cheeks and beneath the mouth.
  const count=broad?(id===17?614:id===14?861:782):short?134:id===4?107:43
  for(let j=0;j<count;j++){
    const x=R(broad?.013:.019,.061)
    const slope=.939*x
    const y=-.117+slope+R(-.011,.0174)+.0036*sin(x*209+.21*side)
    const z=front(side*x,y)
    if(z<.039||R()<S(.039,.063,x)*.392)continue
    const l=!broad&&!short&&id!==4?R(.0036,.0098):short?(id===14?R(.005,.0142):R(.00152,.00459)):R(.0046,.0191)+.062*length
    const dx=R(.127,.819)*l
    const c=colour(.024,short?.73:.231)
    hairs.add(5,R(.000061,short?.000113:.00018),c,t=>{
      let x1=x-dx*t*(.548+.51*t)+.00138*sin(j+4.13*t)*t
      let f=front(side*x1,y-l*t)
      return v(side*x1,y-l*t,max(z-.0049,f)+.00043+.00184*t+.00082*sin(t*4.11+j))
    },true)
  }
  for(let j=0;j<(short?96:id===0?341:183);j++){
    const x=R(0,id===0?.0181:id===8||id===5?.0131:.0108),y=s.lipAnchor.x*.001-R(.00986,.01833)-x*.31,z=front(side*x,y)
    const len=(short?R(.0023,.0053):R(.0067,.0231))*(1-.58*x/(id===0?.0181:id===8||id===5?.0137:.011))
    const dx=(id===8||id===5?R(-.377,.411):R(-.212,.317))*len
    hairs.add(7,R(.00007,.000155),colour(.06,.165),t=>{
       let x1=x+dx*t,y1=y-t*len
       return v(side*x1,y1,max(z-.001,front(side*x1,y1))+.0006+.00341*t+.00042*cos(t*4+j))
    },true)
  }
  // Roots beyond the philtrum point outwards, those halfway to the corners
  // curve down. Smooth transition into the beard, including individual greys.
  const power=({0:1.024,4:.69,5:.86,8:1.387,9:.795,14:.595,15:.369,17:.326,7:.214})[id]
  const fan=(u,t,h,wave,rake)=>{
    let a=.00012+(short?.02261:.0239)*u
    let x=a+t*(.00167+.00813*sin(u*2.571)+.00246*cos(wave))*(1-.27*t**2)*rake*(short?.531:1)
    let y=lip+(short?.00212:id===8?.0019:.00291)-.00836*u*u-.000887*cos(5.86*u+id*.3)+h
    if(id===4)y+=.0037*t*u*u
    if(id===5)y+=.0021*t*u*u
    y-=(.00711+.00086*u+.0205*u**2.36)*t*power
    y+=.00097*sin(wave+4*t)*t+.00135*sin(13.49*u+side)*t
    if(id===0||id===8)x+=.00271*sin(3.13*t+1.61*u)*t
    let z=front(side*x,y)
    let arc=(.00149+.00262*power*sin(PI*u))*(.594*sin(t*PI)+.731*t)
    return v(side*x,y,z+.00081+arc+.00082*sin(8*u+4*t+wave))
  }
  if(!short){
    mass.grid(42,8,(u,t)=>{
      let p=fan(.035+.861*u,t*(.51+.141*u),0,.87,1)
      p.z-=.002047+.00134*(1.-sin(PI*u))
      return [p,base,.742+.186*sin(36*u+.262*t)]
    },base)
  }
  for(let j=0;j<(short?213:id===4?201:id===0?524:349);j++){
    const u=R(),h=R(-.0042,.00391),r=R(.741,1.294),l=R(.47,1.342),t0=R(0,TAU)
    if(short&&id===17&&u>.779&&j%3===1)continue
    const c=colour(.023,short?.369:.014)
    hairs.add(8,R(.000087,short?.000174:.000208),c,t=>fan(u,t*l,h,t0,r),true)
  }
 }
 if(mass.idx.length)beardRig(mass.bake(work,tresses),s,state)
 beardRig(hairs.make(work),s,state)
 return beardSwing(s,state)
}
export function beardSwing(s,state){
 const id=s.id
 let last=-100,turn0=0,dx=0,dz=0
 return (time,smile,talk,turn)=>{
   const dt=time-last,snap=dt>.2||dt<=0
   let lift=s.still.elements[7],speed=snap?0:(turn-turn0)/max(.01,dt)
   let tilt=clamp(-.0054,.0165,lift*.085)
   let sway=clamp(-.0094,.0094,-speed*.008+sin(time*1.66+.18*id)*.00173+.00186*sin(4.198*time-.133*id)*Math.abs(lift))
   let follow=snap?1:1-Math.exp(-dt*10.4)
   dx=lerp(dx,sway,follow);dz=lerp(dz,tilt,follow)
   state.set(dx,dz,smile,talk)
   turn0=turn;last=time
 }
}

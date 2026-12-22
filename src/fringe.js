import {T,v,group,Shapes,K,cos,sin,PI,TAU,clamp,G,S,max,min,rand,lerp,paint,mesh} from './kit.js'
export const horn=new T.MeshStandardMaterial({vertexColors:true,roughness:.388,metalness:.24,side:T.DoubleSide})
export const petal=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,side:T.DoubleSide})
export function sprig(root,id,where){
 let fore=id===16,pink=fore||id===13,side=fore?1:-1
 let shapes=new Shapes(),filigree=new Shapes()
 const R=rand(id*4197)
 const shell=K(pink?0xefa49c:0xf7e6c8)
 const centre=K(pink?0x952e34:0xb87e44)
 const amber=K(0xd4a35e),stem=K(0x89703c),jade=K(0x89ad99)
 const flower=(p,scale,start,tilt)=>{
   for(let i=0;i<5;i++){
     const a=i*TAU/5+start+R(-.063,.067)
     const r=scale*R(.0116,.0152),h=scale*R(.0032,.009)
     const u=v(cos(a),sin(a),tilt*sin(a)),b=v(-sin(a),cos(a),tilt*cos(a))
     shapes.grid(12,8,(w,t)=>{
       let dx=w*2-1
       let f=sin(t*2.731)**.631
       let s=t+.066*t*t-.119*(dx*dx)*t**2-.069*G(dx,.238)*t**3
       let b0=p.clone().addScaledVector(u,r*s).addScaledVector(b,dx*.00621*f*scale)
       b0.z+=h*t**1.7+.00198*dx**2*f*scale+.00063*cos(9.21*dx+i)*t*scale
       let c=centre.clone().lerp(shell,S(.043,.921,t))
       return [b0,c,.826+.131*cos(18*w+.78*i)+.21*t]
     },shell)
   }
   filigree.ball(p.clone().add(v(0,0,.0014*scale)),[.0027*scale,.0027*scale,.0012*scale],amber,10,6)
   for(let j=0;j<11;j++){
      let u=j*TAU/11
      let tip=p.clone().add(v(cos(u)*.0035*scale,sin(u)*.0035*scale,R(.003,.006)*scale))
      filigree.tube(q=>p.clone().lerp(tip,q),.000151*scale,stem,4,3)
      filigree.ball(tip,[.000717*scale,.000542*scale,.000713*scale],j%2?amber:shell,6,4)
   }
 }
 const base=where.clone()
 const socket=where.clone().add(v(-.024*side,-.007,-.042))
 filigree.tube(t=>socket.clone().lerp(base,t),.00183,stem)
 for(let i=0;i<3;i++){
    let a=i*2.461-.179
    let mid=base.clone().add(v(.005*cos(a),.003*sin(a),-.002))
    shapes.grid(6,13,(u,t)=>{
       let p=mid.clone()
       p.x+=.021*t*cos(a)-.005*(2*u-1)*sin(PI*t)*sin(a)
       p.y+=.021*t*sin(a)+.005*(2*u-1)*sin(PI*t)*cos(a)
       p.z-=.003*G(2*u-1,.586)+.002*t
       return [p,jade,.56+.278*t]
    },jade)
 }
 flower(base,fore?.766:.916,.377,.17)
 flower(base.clone().add(v(-.011*side,.0118,.002)),.498,1.38,-.155)
 if(fore)flower(base.clone().add(v(.0064,-.011,.003)),.483,-.293,.362)
 shapes.bake(root,petal)
 filigree.bake(root,horn)
 const swing=group(root,base.x+.006*side,base.y-.009,base.z-.001)
 const d=new Shapes()
 for(let j=0;j<2;j++){
   const length=(fore?.048:.036)-j*.011
   const cord=t=>v((.0069-.0089*j)*side*t,-length*t,.0056*t+.0027*sin(PI*t))
   d.tube(cord,.000296,amber,5,15)
   for(let k=0;k<3;k++){
     let size=k===2?.0021:.00168
     d.ball(cord(1.06+(k-.99)*.112),[size,.00183+(k===2?.0022:0),size],k===1?stem:k===0?shell:jade,9,7)
   }
 }
 d.bake(swing,horn)
 return swing
}
export function looseHair(root,detail,s,scalp,wave,edge,height,tresses,Fibers,ink){
 const {id,grey,kid,female,hat}=s
 let charm=null
 if(hat==='flower'||hat==='pearl'||hat==='red'&&id===13)charm=sprig(root,id,v(id===16?.062:-.063,height-(id===16?.029:.014),.044))
 const R=rand(927*id+5561),fall=group(detail),fuzz=new Fibers(),shape=new Shapes()
 if((female||kid)&&!grey){
    const q=id===16?1:-1
    // Face-framing strands are laid in front of the hairline. Deliberately
    // different silhouettes on the two sides of the same face.
    for(let side of [-1,1]){
     const near=q===side
     const length=(id===16?.114:id===1?.108:id===13?.098:kid?.079:.096)*(near?1:.769)
     for(let j=0;j<(kid?1:2);j++){
       let a=side*(.721+.113*j+(near?-.066:.052))
       let guide=wave(a,.239,.0061),hi=edge(a)
       let p=scalp(a,hi+.083,.0083)
       let k=(near?.0541:.0614)-(kid?.0013:0)
       k+=.0053*j
       const end=v(side*(k+.0067),p.y-length*(1-.181*j),.0687-.0111*j)
       let m0=p.clone()
       m0.x=side*(k-.0051)
       m0.z=max(.078-.012*j,p.z+.0099)
       let m1=v(side*(k+.0111),end.y+.029,.0622-.012*j)
       const curve=new T.CubicBezierCurve3(guide,m0,m1,end)
       const w=(j?.0023:.00343)*(near?1:.823)
       const strand=(u,t,off,twist)=>{
         const pt=curve.getPoint(t),r=G(t-.338,.469)*(1.-t*t)
         pt.x+=side*(w*u*r+.00279*sin(5.883*t+.533*j)+twist*t*t)
         pt.y+=.00186*sin(t*4.65+u)
         pt.z+=-(.0046*u+.00191*u*u)*r+.00166*cos(8*t)+off
         return pt
       }
       let c=ink.clone().multiplyScalar(.956)
       shape.grid(7,21,(u,t)=>{
         const a=u*2-1,z=R(-.00017,.00017)
         return [strand(a,t*.742,z,.001),c,.679+.38*sin(PI*u)]
       },c)
       for(let n=0;n<46;n++){
         const shift=R(-1.09,1.11),length=R(.71,1.068),offset=R(.00021,.00177),loose=R(-.004,.004)
         const col=ink.clone().multiplyScalar(R(.761,2.78))
         fuzz.add(16,R(.000067,.000189),col,t=>strand(shift,t*length,offset,loose),true)
       }
     }
    }
    // A light swept lock above one temple. It leaves the brow visible.
    if(!kid&&id!==3)for(let j=0;j<4;j++){
      const sign=id===16?-1:1
      let a0=sign*(.354-.053*j),a1=sign*(-.741-.063*j)
      let initial=wave(a0,.154+j*.036,.0031)
      const loose=(t,u,h)=>{
        let a=lerp(a0,a1,t)+.048*sin(PI*t)+.0171*u
        let el=edge(a)+.182*(1.-t)**3-(.162-.014*j)*sin(PI*t)+(.021+.036*sin(t*PI))*u+.107*G(t-.809,.197)+.023*j
        el=lerp(el,lerp(edge(a0),edge(a1),t)+.089-.216*sin(PI*t)+.042*u+(.024+.012*cos(t*8.1+1.72*j))*j,.704)
        let end=scalp(a,el,.0078+.0067*sin(PI*t)+h)
        return end.lerp(initial,(1.-t)**9)
      }
      for(let i=0;i<27;i++){
        let shade=ink.clone().multiplyScalar(R(.81,2.16))
        let u=R(i<6?-1.11:-.438,.93),h=R(-.0011,.0017)
        fuzz.add(28,R(.000066,.000151),shade,t=>loose(t,u,h),true)
      }
    }
   // Finer groups on top of the first lock, varied from one child to
   // the next. Keep the eyes and the central brow clear during a nod.
   const accents=id===11?[-.65,-.49,-.313,.014,.13,.501]:id===12?[-.61,-.342,.421,.568,.747]:id===3?[-.647,.538]:id===13?[-.39,.486]:[]
   for(let [j,az] of accents.entries()){
     const bias=(id===11?-.196:id===12?.142:id===3?.216:-.178)+R(-.108,.067)
     const cut=(id===11?.293:id===12?.253:.166)*R(.731,1.131)
     const angle=R(-.033,.047),full=kid?42:28
     for(let i=0;i<full;i++){
       const side=R(-1,1),stray=i>full*.84
       const offset=(stray?R(-.068,.069):R(-.018,.028)),lift=R(.0054,.0083)
       const amp=cut*(1-.33*side*side)+R(-.024,.023)
       const tint=ink.clone().multiplyScalar(R(.651,2.189))
       fuzz.add(16,R(.000084,.000167),tint,t=>{
          const a=az+bias*sin(t*2.15)+side*.041*(1.-.83*t)+offset*t
          const high=edge(az)+.25*(1.-t)**2-amp*t+.033*sin(PI*t)*side
          return scalp(a,high,lift+.0071*sin(PI*t)+.0024*t)
       },true)
     }
   }
   shape.bake(fall,tresses);fuzz.make(fall)
 }
 fall.userData.tuft=true
 if(charm)charm.userData.drop=true
 return tipsSwing(s,fall,charm)
}
export function tipsSwing(s,fall,charm){
 const id=s.id
 let previous=-1,oldTurn=0,w=0,z=0
 return (time,turn)=>{
    const step=time-previous,snap=step>.24||step<=0
    const angular=snap?0:clamp(-1.64,1.64,(turn-oldTurn)/max(.01,step))
    let y=clamp(-.172,.231,s.still.elements[7])
    w=lerp(w,.093*angular+.051*sin(time*2.8+.74*id)+.031*sin(time*4.6-2.211*id),snap?1:1-Math.exp(-step*8.03))
    z=lerp(z,y,snap?1:1-Math.exp(-step*7.68))
    if(charm)charm.rotation.set(-.783*z,.36*w,-w,'ZXY')
    // A short elastic deformation for the lock ends, no traverse of
    // the mesh when it is far from the camera.
    fall.rotation.z=-.163*w
    fall.position.x=-.0128*w
    fall.position.z=.0068*z
    previous=time;oldTurn=turn
 }
}

import {T,v,K,clamp,group,mesh,rand,cos,sin,PI,TAU,S,abs,max,min,lerp,G,Shapes} from './kit.js'
// A spray is a small branched crown, never the silhouette of an entire
// tree. Randomly inclined sprays make multiple depth layers in the wood.
let spray
export function twigs(){
 if(spray)return spray
 const c=document.createElement('canvas'),s=c.width=c.height=512,a=c.getContext('2d')
 const R=rand(517931)
 function shoot(x,y,A,L,n){
   const q=x+L*cos(A),r=y+L*sin(A)
   a.beginPath();a.moveTo(x,y);a.quadraticCurveTo((x+q)/2+L*.08,(y+r)/2,q,r)
   a.lineWidth=n>3?3.7:n>1?1.8:.88
   a.strokeStyle=n>2?'#5a493e':'#827455';a.stroke()
   if(n<4){
      let b=n===1?10:5
      for(let j=0;j<b;j++){
        const px=q+R(-15,15),py=r+R(-11,11)
        const f=R(.51,1.21),z=R(.581,1.)*(.86-.14*(py-200)/256)
        a.fillStyle='rgb('+[242,250,233].map(f=>Math.min(255,Math.floor(f*z))).join()+')'
        a.beginPath();a.ellipse(px,py,R(6,11)*f,R(3.2,5.7)*f,A+R(-1.18,1.18),0,TAU);a.fill()
      }
   }
   if(n>1){
      for(let j=0;j<3;j++)shoot(q,r,A+.7*(j-1)+R(-.31,.31),L*R(.59,.741),n-1)
   }
 }
 for(let i=0;i<12;i++)shoot(251,283,TAU*(i+.227)/12,R(31,73),4)
// Dense leaves around inner forks and sparse young growth outside.
// Multiple boughs fill the core without forming a circular silhouette.
// An asymmetrical light falloff gives each cluster a darker underside.
 const bundles=[]
 function canopy(x,y,rx,ry,j,angle=0){
   const warm=R(-.045,.049),width=R(.841,1.11),n=rx*ry*(.051+.016*j)
   for(let l=0;l<n;l++){
      const f=R(0,TAU),h=Math.sqrt(R())*(R()<.044?R(1.05,1.38):1)
      const dx=cos(f)*rx*h,dy=sin(f)*ry*h
      const u=x+dx*cos(angle)-dy*sin(angle),v=y+dx*sin(angle)+dy*cos(angle)
      const value=R(.711,1.226)*(.858+.109*j-.191*dy/ry-.131*(v-246)/217+.068*cos(.092*u+.061*v))
      if(u>8&&v>12&&u<504&&v<502)bundles.push([u,v,R(4.41,11.42)*width,R(2.52,5.4),angle+R(-1.559,1.158),min(1.075,value),warm,j+R(-.24,.24)-.0034*dy])
   }
 }
 // A shadowed core with nooks cut at branch junctions, broken twig tips.
 canopy(247,261,121,95,-.77,-.247)
 for(let k=0;k<17;k++){
    const ang=2.399*k+.285,r=R(.28,1.)
    canopy(251+cos(ang)*r*126,268+sin(ang)*r*98,R(32,59),R(26,57),R(-.5,.13),R(-.763,.62))
 }
 for(let k=0;k<29;k++){
    let f=2.397*k+.111,h=.241+.863*Math.sqrt((k+.441)/29)
    let x=243+h*157*cos(f),y=261+h*143*sin(f)+.252*(x-246)
    const s=R(23,57),g=R(.13,1.)
    canopy(x,y,s,s*R(.564,.961),g,.278*cos(.021*x))
    if(k%3===1)canopy(x-25,y-21,s*.687,s*.543,.886,R(-1,1))
 }
 bundles.sort((a,b)=>a[7]-b[7])
 for(const [x,y,w,h,angle,z,warm] of bundles){
    let c=clamp(46,254,z*238)
    a.fillStyle='rgb('+Math.floor(c*(.997+warm))+','+Math.floor(c)+','+Math.floor(c*(.91-.52*warm))+')'
    a.beginPath();a.ellipse(x,y,w,h,angle,0,TAU);a.fill()
 }

 spray=new T.CanvasTexture(c);spray.anisotropy=4
 return spray
}
export function stand(root,seed,storm=false){
 const rng=rand(seed),branches=new Shapes(),crown=new Shapes()
 function sprig(x,y,z,r,h,angle,pitch,color,grade){
    const offset=crown.xyz.length/3,a=cos(angle)*r,b=sin(angle)*r
    const dx=-sin(angle)*sin(pitch)*h,dz=cos(angle)*sin(pitch)*h,dy=cos(pitch)*h
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
       crown.xyz.push(x+i*a+j*dx,y+j*dy,z+i*b+j*dz)
       const f=grade*(1+.334*j-.057*i)
       crown.rgb.push(color.r*f,color.g*f,color.b*f)
       crown.uv.push((i+1)/2,(j+1)/2)
    }
    crown.idx.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
 }
 function tree(x,y,d,h,sp,color,sc=1){
    const z=-d,rot=rng(-PI,PI),L=rng(-.13,.11)*h,U=rng(-.052,.063)*h
    const foot=v(x,y-.28,z),fork=v(x+L*.48,y+.41*h,z+U*.28),tip=v(x+L,y+.92*h,z+U)
    const bark=K(storm?0x403d35:0x524431).multiplyScalar(rng(.62,1.02))
    if(h>2.18){
      branches.tube(t=>foot.clone().lerp(fork,t),t=>h*(.025-.014*t),bark,4,1)
      branches.tube(t=>fork.clone().lerp(tip,t),t=>h*(.013-.011*t),bark,3,1)
    }
    const n=Math.ceil(rng(6,11)*sc)
    for(let k=0;k<n;k++){
       let a=rot+k*2.402,b=k/(n-1),dist=Math.pow(1-b,.57)*rng(.41,1.)*sp
       let p=v(x+L+dist*cos(a),y+h*(.49+b*.44+rng(-.08,.09)),z+U+dist*sin(a))
       const r=(1.02-.287*b)*rng(.78,1.234)*sp
       if(h>3.161&&k%3===0)branches.tube(t=>fork.clone().lerp(p,t),t=>h*(.0071-.0056*t),bark,3,1)
       let m=rng(.44,.834)+.63*b-.132*cos(a)
       const leaf=K(color).lerp(K(storm?0x83a08b:0xc4bc6e),rng(0,.139))
       for(let l=0;l<2;l++){
          sprig(p.x,p.y,p.z,r,r*rng(.74,1.05),a+l*1.572,rng(-.843,.873),leaf,m)
       }
    }
 }
 function finish(baked){
    const wood=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
    const m=new T.MeshBasicMaterial({map:typeof document==='undefined'?null:twigs(),alphaTest:.364,vertexColors:true,side:T.DoubleSide})
    m.alphaToCoverage=true
    const tops=baked?.tops||(crown.idx.length?crown.geometry():null)
    const stems=baked?.stems||(branches.idx.length?branches.geometry():null)
    if(tops)mesh(root,tops,m)
    if(stems)mesh(root,stems,wood)
    return {tops,stems}
 }
 return {tree,finish}
}
// Continue the valley well beyond the last habitable houses. The far banks
// climb gradually around an opening in the middle where two tributaries meet.
export function foothills(parent,height,grit){
 const root=group(parent)
 const R=rand(9603),wood=stand(root,498)
 const terrace=new Shapes(),steps=new Shapes()
 const palette=[0x697546,0x8b8d4e,0x9f984e,0xc1ad55,0x7e944d,0x8d8d5d,0x7d8c49,0x658052]
 const leaf=[0x5a7545,0x546343,0x485939,0x698344,0x536844,0x42715b,0x525d3a,0x809047,0x8c9a53]
 const trees=(b=false)=>b?[0xce8883,0xe9a096,0xe3bbb2,0xe09195][R(0,4)|0]:leaf[R(0,leaf.length)|0]
 function loc(i,u,side){
   const d=110+i*8.87+9.84*sin(.069*i+u*3.9)+3.9*sin(u*24.2-.29*i)+1.5*sin(41*u+2.)
   const center=9+10.72*sin(.031*d+1.29)
   const x=center+side*(4.5+3.21*sin(d*.135+.32)+u*(141+.31*i))
   const h=1.04+i*.247+S(8,16,i)*1.5+S(16,93,abs(x))*(8+5*S(0,9,i)+3.46*cos(.1*x+d*.014))
   return v(x,h,-d)
 }
 const silt=K(0x89905e)
 for(let side of [-1,1])for(let k=0;k<15;k++){
    let tone=K(palette[R(0,palette.length)|0])
    const color=(k%5===0?K(0xa5a781):tone).multiplyScalar(R(.711,1.13))
    for(let i=0;i<13;i++){
       const u0=i/13,u1=(i+1)/13
       const c=color.clone().lerp(K(palette[R(0,palette.length)|0]),R(.03,.84))
       terrace.grid(7,1,(u,j)=>{
          let p=loc(k+j,lerp(u0,u1,u),side)
          return [p,c,.88+.127*j+.068*sin(p.x*.23+p.z*.334)]
       },c)
       if(R()<.49){
          const seam=K(0x515f32)
          steps.grid(7,2,(u,j)=>{
             let p=loc(k+j*.092,lerp(u0,u1,u),side)
             p.y+=j===.5?.213:.026
             return [p,seam,.57+.85*j]
          },seam)
       }
    }
    if(side===1)terrace.grid(2,2,(u,j)=>{
       let p=loc(k+j,0,-1).lerp(loc(k+j,0,1),u);p.y-=.172*sin(u*PI)
       return [p,0x99b2aa,.9+.25*sin(u*PI)]
    },silt)
 }
 const ground=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 terrace.bake(root,ground);steps.bake(root,ground)
 for(let j=0;j<446;j++){
    const side=R()<.5?-1:1,k=R(.16,12.4)
    const u=R()<.245?R(0,.037):R(0,.908)
    const p=loc(k,u,side)
    const h=R(2.05,6.58)+2*S(.1,.5,u)
    wood.tree(p.x,p.y-.23,-p.z,h,h*R(.24,.467),trees(R()<.24),.65)
 }
 // Barriers of coppice along the backs of the lots. The walkable map
 // ends at x=34 and depth=108, so these never cut into a footpath.
 for(let side of [-1,1]){
   for(let i=0;i<166;i++){
      let d=R(-6,125),x=R(36.45,68)*side
      let h=R(2.46,8.3)+S(40,56,abs(x))*2.45
      wood.tree(x,height(x,d)-.63,d,h,h*R(.19,.387),trees(R()<.092),.81)
   }
 }
 for(let i=0;i<62;i++){
    let x=R(-45,45),d=R(110.42,124)
    if(abs(x-10)<4.6)continue
    const h=R(2.12,6.34)
    wood.tree(x,height(x,d)-.7,d,h,h*R(.28,.5),trees(R()<.17),1)
 }
 // The band below the taller standards also screens bare triangular
 // banks from ground level. Its stems remain well off the walkable land.
 const scrub=rand(84482)
 for(let side of [-1,1]){
    for(let k=0;k<172;k++){
      const x=side*scrub(34.9,48),d=scrub(1.,102.)
      const h=scrub(1.28,3.81)
      wood.tree(x,height(x,d)-.388,d,h,h*scrub(.49,.943),trees(scrub()<.04),.78)
    }
 }
 wood.finish()
 root.name='春山 · 远畴'
 return root
}

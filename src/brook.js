import {T,v,K,Shapes,style,paint,mesh,group,rand,sin,cos,abs,exp,TAU,PI,max,min,lerp,S,G,clamp} from './kit.js'

// Multiple scales of foliage closer to the water than the mature trees.
// Rasterizing the actual triangles once at load time keeps the ferns rooted
// on top of irregular stones and avoids per-frame ray casts.
function surfaceSampler(surface,step=.071){
 const w=Math.ceil(30/step),h=Math.ceil(80/step),heights=new Float32Array(w*h).fill(-4)
 const u=x=>(x+15)/step,m=z=>(z+13)/step
 for(let item of surface){
   const pts=item.geometry.attributes.position,idx=item.geometry.index
   const instances=item.isInstancedMesh?item.count:1,M=new T.Matrix4(),p=v()
   const x=new Float32Array(pts.count),y=new Float32Array(pts.count),z=new Float32Array(pts.count)
   for(let f=0;f<instances;f++){
     if(item.isInstancedMesh)item.getMatrixAt(f,M)
     for(let i=0;i<pts.count;i++){
       p.fromBufferAttribute(pts,i).applyMatrix4(M)
       x[i]=u(p.x);y[i]=p.y;z[i]=m(p.z)
     }
     for(let j=0;j<idx.count;j+=3){
       const a=idx.getX(j),b=idx.getX(j+1),c=idx.getX(j+2)
       const x0=x[a],z0=z[a],ix=x[b]-x0,iz=z[b]-z0,jx=x[c]-x0,jz=z[c]-z0
       const det=ix*jz-iz*jx
       if(abs(det)<.00001)continue
       let sx=Math.ceil(max(0,min(x0,x[b],x[c]))),tx=min(w-1,max(x0,x[b],x[c]))
       let sz=Math.ceil(max(0,min(z0,z[b],z[c]))),tz=min(h-1,max(z0,z[b],z[c]))
       for(let k=sz;k<=tz;k++)for(let i=sx;i<=tx;i++){
         const s=((i-x0)*jz-(k-z0)*jx)/det,t=((k-z0)*ix-(i-x0)*iz)/det
         if(s<0||t<0||s+t>1)continue
         const top=(1-s-t)*y[a]+s*y[b]+t*y[c],r=k*w+i
         if(heights[r]<top)heights[r]=top
       }
     }
   }
 }
 return (x,z)=>heights[Math.round(m(z))*w+Math.round(u(x))]??-4
}
export function springBank(parent,terrain,bend,trees,noise){
 const R=rand(2703),level=surfaceSampler(terrain),roots=new Shapes(),green=new Shapes(),bud=new Shapes()
 function leaf(base,side,rise,len,w,shade,reed=false){
   const dx=cos(side),dz=sin(side),l=R(.71,1.05)
   green.grid(1,3,(u,q)=>{
     let t=w*((u-.5)*2)*(1-Math.pow(q,1.71)),a=len*q*(.498+q*.502)
     let y=rise*q-(reed?.214:.633)*rise*q*q
     return [v(base.x+a*dx+dz*t,base.y+y,base.z+a*dz-dx*t),shade,(.27+q*.94)*l]
   },shade)
 }
 function fern(base,angle,l,bow){
   const dx=cos(angle),dz=sin(angle),shade=K(0x698236).multiplyScalar(R(.68,1.58))
   let at=t=>v(base.x+dx*l*t, base.y+(1.077-.926*t)*bow*t,base.z+dz*l*t)
   green.tube(at,t=>.0046-.003*t,0x869347,4,6)
   for(let j=0;j<9;j++){
      let t=(j+.554)/10,cap=sin(PI*(.251+.749*t)),width=l*.05*cap
      for(let s of [-1,1]){
         const p=at(t+s*.017)
         green.grid(1,3,(u,w)=>{
            let r=l*cap*.251*s*w,a=(u-.5)*width*1.6*sin(w*PI)
            return [v(p.x+(a+.507*abs(r))*dx+r*dz,p.y+sin(w*PI)*.017+.034*w,p.z+(a+.507*abs(r))*dz-r*dx),shade,.614+.45*t+.164*u]
         },shade)
      }
   }
 }
 for(let [x,y,z,l,turn] of trees){
   // Twisting buttress roots taper into the ground on each side.
   const Y=level(x,z)
   if(Y<.22||Y>3.6)continue
   let crown=v(x,Y,z)
   for(let k=0;k<8;k++){
     let a=turn+k*TAU/8+R(-.277,.277),dx=cos(a),dz=sin(a),r=R(.36,1.182)*l,h=R(.168,.351)*l
     const dark=K(k%4?0x422b20:0x533322).multiplyScalar(R(.8,1.21))
     let p=t=>{
       let w=(.034+.966*t)*r,f=.08*sin(t*5)*t
       let X=x+dx*w-dz*f,Z=z+dz*w+dx*f
       let high=lerp(min(Y,.94),min(Y+.25,level(X,Z)),t*.962)
       return v(X,high+h*(1-t)**4-.116*t,Z)
     }
     roots.tube(p,t=>l*(.016+.133*(1-t)**1.713),dark,7,10)
   }
   for(let i=0;i<38;i++){
     let a=R(0,TAU),r=R(.23,1.29),X=x+cos(a)*r,Z=z+sin(a)*r
     const base=v(X,level(X,Z)-.052,Z)
     let shade=K(i%3?0x627129:0x89923f).multiplyScalar(R(.489,1.15))
     for(let j=0;j<4;j++)leaf(base,a+R(-2,2),R(.25,.791),R(.101,.341),R(.014,.031),shade)
   }
 }
 for(let s of [-1,1]){
   for(let j=0;j<1071;j++){
     let z=R(-5,59),k=R(),x=bend(z)+s*(3.68+.47*sin(z*.65)+k*k*4.93)
     let y=level(x,z)
     if(y<.147||y>2.13)continue
     const spot=v(x,y-.051,z),a=R(-PI,PI)
     const size=R(.27,.72)*(.83+.31*cos(x*.61+z))
     let shade=K([0x818738,0x869349,0x667833,0x495d2c,0xa39d47][Math.floor(R(0,5))]).multiplyScalar(R(.59,1.36))
     let stones=y<.929,wet=stones&&y<.37
     let n=stones?8:6
     for(let l=0;l<n;l++){
       leaf(spot,a+TAU*(l/n)+R(-.22,.22),size*R(.74,1.64),size*R(.19,.637),size*R(.021,.052),shade,wet)
     }
     if(j%8===0&&k<.737)for(let i=0;i<3;i++)fern(spot,a+2*i,R(.191,.43),R(.48,1.13))
     if(j%5===0){
       let h=R(.13,.34),f=j%7?0xffd482:0xffb9bb
       for(let n=0;n<3;n++){
         let m=a+n*2,p=spot.clone().add(v(.102*sin(m),h+R(-.043,.081),.114*cos(m)))
         const r=R(.017,.032)
         green.tube([spot,p],.0029,shade,3)
         bud.ball(p,[r,.714*r,r],f,5,3)
       }
     }
   }
   for(let j=0;j<87;j++){
     let z=R(-4,57),x=bend(z)+s*R(3.28,4.86)
     const y=level(x,z)
     if(y>.259||y< -1.23)continue
     const spot=v(x,.032,z)
     for(let i=0;i<14;i++){
       const a=R(0,TAU),l=R(.38,1.1)
       leaf(spot,a,l,R(.087,.46),R(.009,.02),i%3?0x879c42:0x686928,true)
     }
     for(let k=0;k<3;k++){
       let a=R(0,TAU),f=R(.603,1.205)
       const p=spot.clone().add(v(.15*sin(a),f,.15*cos(a)))
       green.tube([spot,p],.0058,0x7a7029,5)
       const down=p.clone().lerp(spot,.162)
       green.tube([down,p],.019,0x865429,7)
     }
   }
 }
 const bark=style('creekRoots',{vertexColors:true,roughness:1,side:T.DoubleSide},{grit:{value:noise}},'',
  'vec2 uv=vec2(vRest.x+vRest.z,.71*vRest.x-vRest.y);float wood=texture2D(grit,uv*vec2(.685,2.9)).r;diffuseColor.rgb*=.38+smoothstep(.324,.649,wood);','uniform sampler2D grit;')
 roots.bake(parent,bark).userData.read='peach'
 const blades=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:1,emissive:0x101508})
 green.bake(parent,blades).userData.read='grass'
 bud.bake(parent,paint).userData.read='grass'
}

// Cupped petals with a notch at the broad end. Wind is periodic in elapsed
// time, and river petals settle at the surface before drifting out of sight.
export function fallenFlowers(scene,bend,height){
 const petal=new Shapes(),count=866,R=rand(101)
 petal.grid(4,6,(u,w)=>{
   const half=u*2-1,x=half*Math.pow(max(0,sin(Math.pow(w,1.39)*PI)),.43)
   const f=.28*half*half+.08*sin(w*PI)+.15*x*w
   const b=2*w-1-.26*(1-abs(half))*S(.7,1,w)
   return [v(x,f,b),K(0xffd3d3).lerp(K(0xd15975),.82*(1-w)**2),.855+.294*w]
 },0xffc7ca)
 const geometry=petal.geometry()
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,color:0xfff1e9})
 // Petals in the first cross-draft follow a low, widening helical path
 // from the left of the mouth to the edge of the ridge. Keep the normal
 // fall independent of the cue, so walking back through is continuous.
 const wake=Array.from({length:128},(_,i)=>({
   delay:R(-.23,1.17),phase:R(0,TAU),z:R(.87,6.43),base:R(12.73,15.69),
   rate:R(.61,1.29),sx:R(-4.73,-2.04),size:R(.016,.039)
 }))
 const parts=new T.InstancedMesh(geometry,mat,count+wake.length),dummy=new T.Object3D()
 const set=Array.from({length:count},(_,j)=>{
   let z=R(-6,53),x=R(-6.57,6.57),X=R(-15,15),D=R(-2,68)
   let floor=height(X,D)
   return {z,x,X,D,floor,spin:R(0,TAU),acc:R(.094,.152),start:R(),size:R(.014,.032)}
 })
 parts.name='流动落英';parts.userData.read='peach'
 parts.frustumCulled=false;scene.add(parts)
 return (t,p,afloat,gust=-100,early=false)=>{
   if(early&&p.z>55.63){parts.visible=false;return}
   let n=0
   for(let {z,x,X,D,floor,spin,acc,start,size} of set){
     if(early&&z>33.27)continue
     let age=(start+t*acc)%1
     let fall=min(1,age/(afloat?.701:1))
     let phase=spin+t*.871
     let xx=afloat?bend(z)+x:X,zz=afloat?z:-D
     xx+=.573*sin(phase)+.151*sin(2.34*phase);zz+=.637*cos(phase)+.094*cos(3*phase)
     if(!afloat&&abs(xx)<4.91&&abs(zz+65)<4.24)continue
     if(afloat&&age>.701)zz+=(age-.701)*1.33
     const ht=afloat?.176+.002*sin(7*phase):floor
     const y=ht+5.63*(1-fall)+.186*sin(phase*2.4)*(1-fall)
     let s=size*(1-S(.928,1,age))*S(.0,.059,age)
     dummy.position.set(xx,y,zz)
     s*=S(.274,.97,p.distanceTo(dummy.position))
     if(s<.0011)continue
     const ar=1-S(.85,1,fall)
     dummy.rotation.set(ar*(2*phase+spin),phase*1.568,ar*.87*sin(t+spin),'YXZ')
     dummy.scale.set(.647*s,.37*s,s)
     dummy.updateMatrix();parts.setMatrixAt(n++,dummy.matrix)
   }
   if(!afloat&&gust>-.45&&gust<5.75)for(const {delay,phase,z,base,rate,sx,size} of wake){
     const u=gust-delay
     if(u<0||u>=4.53)continue
     const a=phase+u*rate*3.13
     const X=sx+rate*u*(4.489-.41*u)+.36*cos(a)
     const D=z+u*(1.29+.69*rate)+.373*sin(a+.8)
     const Y=base+u*(1.032-.48*u)+.32*sin(a)
     if(Y<height(X,D))continue
     dummy.position.set(X,Y,-D)
     const s=size*S(0,.34,u)*(1-S(2.84,4.53,u))*S(.445,1.42,p.distanceTo(dummy.position))
     if(s<.001)continue
     dummy.rotation.set(1.33*a+phase,a*1.09,.93*sin(a),'YXZ')
     dummy.scale.set(.692*s,.54*s,s)
     dummy.updateMatrix();parts.setMatrixAt(n++,dummy.matrix)
   }
   parts.visible=true;parts.count=n;parts.instanceMatrix.needsUpdate=true
 }
}

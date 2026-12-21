import {T,Shapes,K,v,rand,PI,TAU,G,lerp,abs,min,max,S,sin,cos,style,group,mesh} from './kit.js'
const clock={value:0}
// A flower is cupped, with five overlapping petals, a calyx, anthers
// on curved filaments, and a split along the distal edge of each petal.
function floret(k){
 const R=rand(409+k),f=new Shapes(),start=R(0,TAU),lift=R(.21,.94)
 const base=K(0xb92e4a),tip=K([0xfbd8d1,0xf79baf,0xffeee3,0xffcacf][k])
 f.ball(v(0,0,-.0033),[.0056,.0057,.0069],0x955f31,7,4)
 for(let i=0;i<5;i++){
    let a=start+i*TAU/5+R(-.06,.06)
    let x=cos(a),y=sin(a),w=R(.01,.013),l=R(.018,.024),z=R(.0016,.0071)*lift
    let cup=R(.0009,.0039)
    let p=(s,t)=>{
       let u=2*s-1,k=u*w*Math.pow(max(.0,sin(PI*t**1.264)),.467)
       let d=.002+l*t-.00245*G(u,.313)*S(.797,1,t)
       let h=z*t+(.001+cup*u*u)*sin(t*PI)+u*.0017+.00087*sin(s*11.3+a)*t*t
       let c=base.clone().lerp(tip,S(-.053,.775,t))
       return [v(d*x-k*y,d*y+k*x,h),c,.79+.22*t+.05*sin(a)]
    }
    f.grid(6,6,p,tip)
 }
 const gold=0xe79b36
 for(let j=0;j<15;j++){
    let a=2.41*j,r=R(.0023,.0072),l=R(.0069,.0121)
    let end=v(r*cos(a),r*sin(a),l)
    f.tube([v(end.x*.57,end.y*.57,.0009),end],.000193,0xffe9bd,3,1)
    f.ball(end,[.00073,.00081,.00054],gold,4,2)
 }
 return f.geometry()
}
export function branches(scene,creek,spots,noise){
 const R=rand(7543)
 const geometry=[0,1,2,3].map(floret)
 const bloom=style('peach.calyx',{vertexColors:true,roughness:.803,side:T.DoubleSide},{},'','','',`
   float scatter=.184+.24*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   outgoingLight=outgoingLight*.791+diffuseColor.rgb*vec3(.91,.772,.782)*scatter;`)
 const skin=style('peach.bark',{vertexColors:true,roughness:.906,side:T.DoubleSide},{markT:{value:noise}},'',
  `float bark=texture2D(markT,vec2(.53*vRest.x,vRest.y+vRest.z)*3.162).r;
   diffuseColor.rgb*=.28+1.27*smoothstep(.296,.742,bark);`,'uniform sampler2D markT;')
 let set=[]
 function budTwig(parent,points,h,code){
    const foot=points[0].clone()
    const b=new Shapes(),tips=new Shapes(),flowers=geometry.map(()=>[])
    const root=group(parent,...foot.toArray())
    root.name='桃梢'
    const holder=new T.Object3D()
    const line=new T.CatmullRomCurve3(points.map(p=>p.clone().sub(foot)))
    const trunk=t=>line.getPoint(t)
    b.tube(trunk,u=>.0042+h*.094*(1-u)**1.75,0x392419,11,42)
    const twinkle=(p,dir,s)=>{
      const head=p.clone().addScaledVector(dir,.014*s)
      b.tube([p,head],.001471,0x995840,4)
      if(R()<.26){
        tips.ball(head,[.006*s,.0087*s,.0065*s],R()<.55?0xd9677b:0xcf4263,6,4)
        return
      }
      holder.position.copy(head)
      holder.quaternion.setFromUnitVectors(v(0,0,1),dir)
      holder.scale.setScalar(s)
      holder.rotateZ(R(0,TAU));holder.updateMatrix()
      flowers[R(0,4)|0].push(holder.matrix.clone())
    }
    function sprig(begin,delta,depth){
      let mid=R(-.061,.067),angle=R(0,TAU)
      const sample=t=>begin.clone().addScaledVector(delta,t).add(v(mid*sin(PI*t),.03*sin(t*4.7)*t+.083*(t*t-t),.021*sin(4.901*t)))
      b.tube(sample,t=>(depth?.013:.006)*(1-.763*t),depth?0x503527:0x6e432c,6,8)
      let count=depth?12:7
      for(let j=0;j<count;j++){
         const t=.134+.832*(j+R(.1,.91))/count
         const p=sample(t),a=angle+j*2.399
         const dir=v(.62*cos(a),sin(a),.38+R(-.88,.633)).normalize()
         if(depth&&j%5===2){
            let d=dir.clone().setX(dir.x*.32+delta.x*.9).setZ(dir.z*.624+delta.z*.81)
            d.multiplyScalar(R(.176,.337));d.y+=R(.09,.157)
            sprig(p,d,0)
         }else {
            twinkle(p,dir,R(.941,1.443))
            if(R()<.284)twinkle(p,v(dir.x+.24,-dir.y*.53,.952).normalize(),R(.73,.983))
            if(R()<.39){
              let phi=R(0,TAU),len=R(.036,.091)
              const color=R()<.65?0x749739:0x956039
              tips.grid(2,5,(u,r)=>{
                 let w=.011*(2*u-1)*sin(PI*r)
                 return [p.clone().add(v(w*cos(phi),.021*sin(r*3.29),w*sin(phi))).addScaledVector(dir,len*r),color,.52+.55*r]
              },color)
            }
         }
      }
    }
    for(let j=0;j<12;j++){
       let t=.281+.714*(j+.5)/12
       let p=trunk(t),a=.412+j*2.39996+code
       let d=v((code===2||code===4?.219:-.247)+.32*cos(a),-.063+.312*sin(a),.319*cos(a+.6)).multiplyScalar(R(.581,1.26))
       if(p.y+foot.y>14&&p.y+foot.y+d.y<14.93)d.y=.163+R(0,.243)
       sprig(p,d,1)
    }
    b.bake(root,skin).castShadow=true
    tips.bake(root,bloom)
    flowers.forEach((row,k)=>{
       const b=new T.InstancedMesh(geometry[k],bloom,row.length)
       row.forEach((m,i)=>b.setMatrixAt(i,m))
       b.receiveShadow=true
       root.add(b)
    })
    set.push({root,code,foot})
 }
 // Left and right branches grow back into the existing trees. The ends
 // stay above the head, even where the footpath climbs the last slope.
 budTwig(scene,[v(5.72,13.67,-6),v(4.59,15.17,-5.12),v(3.39,15.61,-3.87),v(2.943,15.28,-3.84),v(2.061,15.283,-3.469),v(1.309,15.233,-2.837)],1.05,.1)
 const tips=[37.148,26.85,13.13,4.57]
 for(let i=0;i<tips.length;i++){
   const side=i%2?-1:1
   const z=tips[i]
   const point=spots.filter(q=>(q[0]-3.5*sin(q[2]*.122))*side>0).sort((a,b)=>abs(a[2]-z)-abs(b[2]-z))[0]
   let right=side,X=3.5*sin(.122*z),s=i*.716
   budTwig(creek,[v(point[0],2.929,point[2]),v(X+3.673*right,3.67,z-.427),v(X+2.484*right,3.079,z-.63),v(X+1.69*right,2.634,z-.221),v(X+.867*right,2.455,z-.36)],1.03,i+1)
 }
 return (pos,t,water,branch=null)=>{
  for(let {root,foot,code} of set){
    root.visible=(water===(code>=1))&&pos.distanceToSquared(foot)<295
    if(code===1){
      if(branch)root.position.copy(branch)
      else root.position.copy(foot)
    }
    if(root.visible)root.rotation.set(.0063*sin(t*.82+code)+.0017*sin(3.12*t),.0027*cos(t*.618+1.73*code),.0028*cos(t*.978+code))
  }
 }
}

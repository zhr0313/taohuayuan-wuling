import {T,attr,field,posAttr,clamp,catalog,sin,cos,S,G,lerp,v,mesh,Shapes,K,min,max,PI,abs,sqrt} from './kit.js'

import groups from './stitch.json'

// Correct split UV normals without welding positions. Different skin regions
// use the same anatomical vertex more than once in the texture atlas.
export function joinNormals(g,kind='face'){
 const n=g.attributes.normal.array
 for(const ids of groups[kind]){
   let x=0,y=0,z=0
   for(const i of ids){x+=n[3*i];y+=n[3*i+1];z+=n[3*i+2]}
   const L=Math.hypot(x,y,z)
   if(L>.1)for(const i of ids){n[3*i]=x/L;n[3*i+1]=y/L;n[3*i+2]=z/L}
 }
}

// The eyelid targets come from a single neutral MPFB topology. The actor's
// resting eye opening, particularly at the outer canthus, is not neutral.
// Determine the exact amount of travel from opposing points on that face.
function matchEyelids(rest,blink,ex){
 const bottom=catalog.lids.wet[1],top=catalog.lids.rim[1]
 function sample(xs,x,f){
   let i=1
   while(i<xs.length-1&&xs[i][0]<x)i++
   const p=xs[i-1],q=xs[i]
   return lerp(p[f],q[f],clamp(0,1,(x-p[0])/max(.000001,q[0]-p[0])))
 }
 const rim=bottom.map(i=>[rest.getX(i),rest.getY(i),blink.getY(i),rest.getZ(i)])
 const arc=catalog.lids.lash[1].map(i=>[rest.getX(i),rest.getZ(i)])
 const weights=top.map(i=>{
   const x=rest.getX(i)
   let desired=rest.getY(i)-sample(rim,x,1)+.000186
   let shift=sample(rim,x,2)-blink.getY(i)
   return [x,clamp(.472,1.19,desired/max(.0001,shift))]
 })
 for(let k=0;k<rest.count;k++){
   let p=3*k,x=abs(rest.array[p]),y=rest.array[p+1],z=rest.array[p+2]
   if(z<.023||abs(y)>.04||abs(x-ex)>.029)continue
   const factor=sample(weights,x,1)
   blink.array[p]*=factor
   blink.array[p+1]*=factor
   blink.array[p+2]*=factor
   if(blink.array[p+1]<-.0008){
     // The outer skin unrolls over the ball, meeting the lower rim.
     // The stock target raises the lashes several millimetres too high.
     // Fit the closed section to the two measured edges of this orbit.
     const low=sample(rim,x,1),depth=sample(rim,x,3)
     const h=y+blink.array[p+1]-low
     const band=S(-.0008,.0074,h)
     const turn=lerp(depth+.00051,sample(arc,x,1)+.00023,band)+.00074*sin(PI*band)
     const weight=S(depth-.0001,depth+.0016,z)*(1-S(.0064,.011,h))*(1-S(.011,.0174,abs(x-ex)))
     blink.array[p+2]=lerp(blink.array[p+2],turn-z,weight)
   }
 }
}

// Correct specular response along the eyelids, cheeks and vermilion as the
// muscles contract. Each pose keeps the UV seams and tangent conventions.
export function expressionRig(g,spec,ex){
 joinNormals(g)
 const a=g.attributes.position, n=g.attributes.normal.array
 let shapes=['shut','listen','warm','speak','round','thought'].map(k=>posAttr(field(k)))
 matchEyelids(a,shapes[0],ex)
 const follow=attr(new Float32Array(a.array.length)),ey=catalog.roles[spec.id][1][1]
 shapes.push(follow)
 const sign=sin(spec.id*.919+.323)
 for(let i=0;i<a.count;i++){
   let k=i*3,x=a.array[k],y=a.array[k+1],z=a.array[k+2],side=Math.sign(x)
   if(z<.032)continue
   const h=y-ey,dx=abs(x)-ex
   // The levator follows the rotation of the globe. Lower lid movement
   // is smaller, with both ends pinned near the canthi.
   const weight=S(.043,.067,z)*Math.exp(-((dx/.01299)**4))*G(h,.01218)
   follow.array[k+1]=-(.000887+.00155*S(-.005,.004,h))*weight
   follow.array[k+2]= .157*h*weight
   const asym=.142*sign*side
   let smile=shapes[2].array
   const cheek=G(abs(x)-.036,.019)*G(y+.032,.023)
   smile[k]*=1+asym
   smile[k+1]=smile[k+1]*(1+asym)+.00229*cheek
   smile[k+2]+=.00161*cheek
   // In a warm greeting the orbital muscle lifts the lower lid and
   // cheek. Keep the wet edge and both canthi together during a blink.
   const crinkle=G(dx-.007,.0112)*G(h+.009,.0066)*S(.037,.062,z)
   smile[k+1]+=.00131*crinkle*(.25+.75*S(.0029,.0071,-h))
   smile[k+2]+=.00063*crinkle
   // The jaw pulls the lower lip, with a smaller opposing slide at the
   // corners. The centre of a rounded lip rolls forward before it opens.
   const lip=spec.lipAnchor.x*.001
   const oral=G(x,.0223)*G(y-lip,.0159)*S(.036,.068,z)
   const jaw=G(x,.033)*G(y-lip+.017,.027)*S(.036,.069,z)
   const working=shapes[3].array
   working[k]+=jaw*.00118*sign+oral*.00039*side
   working[k+1]*=1.+.069*jaw+.083*side*sign*oral
   working[k+2]+=.00069*oral
   const pursed=shapes[4].array
   pursed[k]*=1.086
   pursed[k+2]*=.891
   if(spec.kid||spec.female)smile[k+1]*=1.-.267*G(abs(x)-.021,.0081)*G(y-lip,.0094)
   shapes[1].array[k+1]*=1-.195*side*cos(spec.id*1.887)
   shapes[5].array[k+1]*=1+side*.101*cos(spec.id*2.12+.7)
 }
 g.morphAttributes.position=shapes
 g.morphAttributes.normal=shapes.map(channel=>{
    const m=new T.BufferGeometry()
    const moved=new Float32Array(a.array.length)
    for(let i=0;i<moved.length;i++)moved[i]=a.array[i]+channel.array[i]
    m.setAttribute('position',attr(moved));m.setIndex(g.index)
    m.computeVertexNormals();joinNormals(m)
    const result=m.attributes.normal
    for(let i=0;i<n.length;i++)result.array[i]-=n[i]
    return result
 })
 g.morphTargetsRelative=true
}

export function mouthDetail(parent,a,spec){
 const forms=new Shapes()
 const y=a.getY(550),z=a.getZ(550)
 // Inside the arch, the underside of the upper lip obscures nearly all
 // enamel at rest. The warmer, darker rear plane is visible during vowels.
 const size=spec.kid?.844:spec.female?.928:.994
 const tooth=K(spec.age>.71?0x8d715c:0xb09988)
 const amount=spec.kid?.383:.451
 for(const sign of [-1,1]){
   let cursor=0
   for(let j=0;j<3;j++){
     let w=[.0082,.00691,.00647][j]*size
     const x=cursor+.5*w
     cursor+=w
     const end=.00183-.00034*j+.00029*cos(1.612*spec.id+j*3.618+sign*.81)
     forms.grid(10,7,(u,t)=>{
       let edge=abs(u-.5)*2
       let coord=x+w*(u-.5)*.988
       let front=z-(.00399+.00081*j)-coord*coord*12.4
       let height=y-end+.0061*t+.00065*edge**3+.00054*(coord/.022)**2
       let tone=tooth.clone().multiplyScalar((1-.473*edge**5)*(1-.22*j)*(.818+.158*S(0,.237,t))*(1-.61*S(.38,.88,t)))
       return [v(sign*coord,height,front-.00054*edge*edge-.00049*(2*t-1)**4),tone,1]
     },tooth,sign<0)
   }
 }
 forms.grid(22,5,(s,t)=>{
   const x=(s-.5)*.047,scroll=z-.0108-x*x*12
   return [v(x,y+.005-t*.021,scroll-.00031*sin(PI*t)),K(0x5b2924),.551+.476*G(t-.665,.184)]
 },0x3b1d20,true)
 let enamel=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const teeth=forms.bake(parent,enamel)
 // Keep just a reflected sliver. Its colour follows the open jaw.
 return (talk,smile)=>{
   const f=.036+amount*S(.028,.411,talk+.066*smile)+.273*S(.12,.779,talk)
   enamel.color.setRGB(f,.932*f,.828*f)
   teeth.position.y=.00041*smile
 }
}

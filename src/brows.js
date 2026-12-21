import {T,mesh,rand,PI,sin,cos,G,S,min,max,K,clamp} from './kit.js'
// Inner height, lateral rise, arch height, tail drop and max radius, in mm.
// Evaluate the same curve in the follicle shader and on the actual mesh.
const shapes=[
 [12.32,.61,2.66,5.24,3.622],
 [11.84,3.623,2.65,4.31,2.461],
 [10.23,4.716,2.187,3.73,3.44],
 [12.8,1.21,3.277,4.57,2.41],
 [13.4,-1.06,2.166,4.71,2.94],
 [8.86,4.836,1.16,2.31,4.33],
 [10.64,4.14,2.01,2.817,3.234],
 [9.14,3.58,1.14,2.78,3.78],
 [12.87,1.09,3.217,4.977,3.03],
 [10.88,2.98,1.66,3.9,3.75],
 [11.2,3.6,3.37,4.25,2.92],
 [12.9,1.67,1.93,2.25,2.24],
 [13.4,1.81,2.22,3.81,1.989],
 [11.74,4.18,2.59,4.22,2.49],
 [9.114,3.65,1.97,2.43,4.31],
 [10.1,1.87,1.94,3.21,3.35],
 [11.1,4.53,3.121,4.95,2.283],
 [10.42,3.22,2.74,4.213,3.7],
 [13.02,.962,2.681,5.1,2.891]
]
export function browParams({id,kid,female,grey}){
 let [base,rise,arc,fall,size]=shapes[id]
 return {browArch:{value:new T.Vector4(base,rise,arc,fall)},browBase:{value:new T.Vector4(
  (kid?8.71:female?10.11:9.04)+.92*cos(2.33*id),
  (kid?39.107:female?43.398:46.334)+1.112*sin(2.91*id),size,.521*sin(11.981*id+.9))},
  browColor:{value:K(grey?id===18?0x5b4b42:0x594b42:female?0x392524:0x261712)}}
}
export const browUniforms=`
uniform vec4 browArch;
uniform vec4 browBase;
uniform vec3 browColor;
`
export const follicles=`
 float u=(x-browBase.x)/browBase.y;
 float h=browArch.x+browArch.y*u+browArch.z*sin(2.785*u)
  -browArch.w*smoothstep(.634,1.092,u)+browBase.w*side*gauss(u-.24,.31);
 float a=browBase.z*(.67+.38*smoothstep(.004,.25,u))*(1.-.829*smoothstep(.482,1.015,u));
 float normH=(y-h+(.474-.14*u)*(fleck-.5))/max(.33,a);
 float pen=texture2D(grain,vec2(u*.03-normH*.018,(normH+u)*.052)).g;
 float feather=.5+.5*sin(13.*normH+1.63*sin(u*7.)+pen*4.8);
 float ends=smoothstep(-.014,.174,u)*(1.-smoothstep(.757,.982,u));
 float fur=gauss(normH,1.12)*(.74+.129*pen+.157*feather+.19*fleck)*ends*faceMask;
 skin*=1.-gauss(y-h+1.5,a+1.11)*.165*ends*faceMask;
 skin=mix(skin,browColor,min(fur*.942,.926));
`
// Bucket the front-facing triangles once. Attach each strand to the actual
// barycentric surface, including moving skin normals at the inner brow.
function attachment(geometry){
 const data=geometry.attributes.position.array,ix=geometry.index.array
 const scale=1000
 let buckets=new Map()
 for(let k=0;k<ix.length;k+=3){
   let a=ix[k]*3,b=ix[k+1]*3,c=ix[k+2]*3
   if(data[a+2]<.018||Math.abs(data[a])>.081||data[a+1]<-.006||data[a+1]>.042)continue
   let ax=data[a]*scale,ay=data[a+1]*scale
   let bx=data[b]*scale,by=data[b+1]*scale,cx=data[c]*scale,cy=data[c+1]*scale
   let D=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
   if(D<.001)continue
   let rec={a,b,c,ax,ay,xx:(cy-ay)/D,xy:(ax-cx)/D,yx:(ay-by)/D,yy:(bx-ax)/D}
   for(let x=Math.floor(min(ax,bx,cx)/4);x<=Math.floor(max(ax,bx,cx)/4);x++)
    for(let y=Math.floor(min(ay,by,cy)/4);y<=Math.floor(max(ay,by,cy)/4);y++){
     const key=x+64*y
     if(!buckets.has(key))buckets.set(key,[])
     buckets.get(key).push(rec)
    }
 }
 return (x,y)=>{
   const key=Math.floor(x/4)+64*Math.floor(y/4)
   const cell=buckets.get(key)
   let best=.023,sol=null
   if(cell)for(const {a,b,c,ax,ay,xx,xy,yx,yy} of cell){
     let du=x-ax,dv=y-ay
     let v=xx*du+xy*dv,w=yx*du+yy*dv,u=1-v-w
     if(min(u,v,w)<-.0001)continue
     let z=data[a+2]*u+data[b+2]*v+data[c+2]*w
     if(z>best){best=z;sol={a,b,c,u,v,w,x:x/1000,y:y/1000,z}}
   }
   return sol
 }
}
// These are actual tapered, folded fibres. Their base is just inside the
// forehead, the tip inclines with the direction of hair growth.
import {silk,filaments} from './filament.js'
const strands=silk(true)
export function shapeBrows(group,face,spec){
 const {browArch:{value:A},browBase:{value:B},browColor:{value:C}}=browParams(spec)
 const {id,grey,female,kid}=spec
 const surface=attachment(face.geometry),R=rand(551+83*id)
 const widths=[],positions=[],colors=[],tri=[]
 const deltas=face.geometry.morphAttributes.position.map(()=>[])
 const channels=face.geometry.morphAttributes.position
 const count=grey?194:kid?86:female?116:178
 for(let s of [-1,1]){
  const back=t=>A.x+A.y*t+A.z*sin(2.785*t)-A.w*S(.634,1.092,t)+B.w*s*G(t-.24,.31)
  const thick=t=>B.z*(.67+.38*S(.004,.25,t))*(1-.829*S(.482,1.015,t))
  for(let i=0;i<count;i++){
    let t=R(.011,.891),span=R(.062,.168)*(.55+.62*S(0,.368,t)),start=R(-.92,.68)
    let lift=R(.132,1.056)*(.731+.448*(1-S(.082,.249,t))),h=R(.102,.52)
    let radius=R(.058,.099)*(female?.925:1.093)
    if(i%9===2){start*=1.16;lift*=1.21;span*=1.09}
    let c=C.clone().multiplyScalar(R(.56,1.15))
    if(grey&&R()<.21)c.lerp(K(0xb6a48e),R(.091,.31))
    const path=[]
    let ok=true
    for(let j=0;j<=5;j++){
      let u=j/5,q=t+span*u
      let dy=(start+lift*(u-.238*u*u))*thick(q)+.321*sin(u*PI)
      let pt=surface((B.x+q*B.y)*s,back(q)+dy)
      if(!pt){ok=false;break}
      path.push(pt)
    }
    if(!ok)continue
    for(let j=0;j<=5;j++){
      let {a,b,c:d,u,v,w,x,y,z}=path[j]
      let along=j/5,L=path[max(0,j-1)],U=path[min(5,j+1)]
      let dx=U.x-L.x,dy=U.y-L.y
      let r=radius*(1-.95*along**1.9)*.001/Math.hypot(dx,dy)
      z+=.000067+.000241*along+.001*h*sin(PI*along)
      let k=positions.length/3
      if(j)tri.push(k-2,k-1,k,k,k-1,k+1)
      widths.push((j?1:-1)*r*Math.hypot(dx,dy))
      positions.push(x-r*dy,y+r*dx,z,x+r*dy,y-r*dx,z)
      colors.push(c.r,c.g,c.b,c.r,c.g,c.b)
      for(let channel=0;channel<deltas.length;channel++){
        let f=channels[channel].array
        const x=f[a]*u+f[b]*v+f[d]*w
        const y=f[a+1]*u+f[b+1]*v+f[d+1]*w
        const z=f[a+2]*u+f[b+2]*v+f[d+2]*w
        deltas[channel].push(x,y,z,x,y,z)
      }
    }
  }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(tri);g.computeVertexNormals()
 g.morphTargetsRelative=true
 g.morphAttributes.position=deltas.map(arr=>new T.Float32BufferAttribute(arr,3))
 let o=filaments(mesh(group,g,strands),positions,widths)
 o.morphTargetInfluences=face.morphTargetInfluences
 return o
}

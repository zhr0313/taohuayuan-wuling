import {T,v,catalog,rand,attr,mesh,lerp,S,sin,cos,PI,K} from './kit.js'
// Lash roots and the wet line are sampled on each individual's moving eyelid.
// Reuse the same animation channels that raise the cheek and close the eye.
import {silk,filaments} from './filament.js'
const fiber=silk(true)
export function lashes(head,face,spec){
 const {lash,rim,wet}=catalog.lids
 const ref=face.geometry,channels=[ref.attributes.position,...ref.morphAttributes.position]
 const widths=[],data=channels.map(()=>[]),color=[],tri=[]
 const R=rand(8931+17*spec.id)
 const gray=spec.grey,young=spec.female||spec.kid
 const root=K(gray?0x573c2d:young?0x311e1a:0x40251e)
 const corner=K(gray?0xac7e6d:young?0xc19080:0xaf7965)
 for(let side=0;side<2;side++){
  const sign=side*2-1
  const from=(attr,ids)=>ids[side].map(i=>v().fromBufferAttribute(attr,i))
  const outer=channels.map(a=>from(a,lash)),inner=channels.map(a=>from(a,rim)),lower=channels.map(a=>from(a,wet))
  const curve=(arr,t)=>{
   const end=arr.length-1,x=t*end,i=Math.min(end-1,Math.floor(x))
   return arr[i].clone().lerp(arr[i+1],x-i)
  }
  function strip(n,fn,col){
    let offset=color.length/3
    for(let i=0;i<=n;i++){
     let a=i/n,base=offset+2*i,c=col(a)
     if(i)tri.push(base-2,base-1,base,base,base-1,base+1)
     for(let j of [-1,1]){
      color.push(c.r,c.g,c.b)
      for(let k=0;k<channels.length;k++){
        let p=fn(a,k,j)
        data[k].push(p.x,p.y,p.z)
      }
     }
     const p=data[0],z=p.length-6
     const w=.5*Math.hypot(p[z]-p[z+3],p[z+1]-p[z+4],p[z+2]-p[z+5])
     widths.push((i?1:-1)*Math.max(.000002,w))
     for(let k=1;k<data.length;k++)for(let q=z;q<z+3;q++){
      data[k][q]=data[k][q+3]=.5*(data[k][q]+data[k][q+3])
     }
    }
  }
  function rootPoint(t,k,offset){
    const point=curve(inner[k],t).lerp(curve(outer[k],t),offset)
    if(k===1){
     // A closed eyelid stretches between the fold and the new lash
     // line. Reattach the lashes to the leading edge of that fold.
     const innerClosed=curve(inner[0],t).add(curve(inner[1],t))
     const outerClosed=curve(outer[0],t).add(curve(outer[1],t))
     const start=curve(inner[0],t).lerp(curve(outer[0],t),offset)
     const close=innerClosed.lerp(outerClosed,offset*.217)
     close.z+=.000257
     return close.sub(start)
    }
    return point
  }
  strip(48,(t,k,j)=>{
    let p=rootPoint(t,k,.804+.19*j)
    if(!k){p.z+=.00026;p.y+=j*(young?.00039:.000259)*sin(PI*t)*(.824+.492*t)}
    return p
  },t=>root.clone().lerp(corner,.089+.564*(1-sin(PI*t))**2))
  strip(33,(t,k,j)=>{
    let p=curve(lower[k],t)
    if(!k){p.z+=.00033;p.y+=j*.000154*sin(t*PI)}
    return p
  },t=>corner.clone().multiplyScalar(.399+.179*sin(t*PI)))
  for(let i=0;i<76;i++){
   const t=R(.124,.954)
   const arc=sin(PI*t),l=(young?.00531:.00423)*R(.71,1.15)*(.4+.6*arc)
   const reach=(.39-.252*cos(t*PI)+R(-.17,.17))*l
   const r=R(.000058,.000114),offset=R(.72,.992),elev=R(-.072,.314)
   const c=root.clone().multiplyScalar(R(.65,1.57))
   strip(4,(a,k,j)=>{
     let p=rootPoint(t,k,offset)
     if(k===0){
      p.z+=.00028+l*(.911*a-.14*a*a)
      p.y+=l*(elev*a+.47*a*a-.196*sin(PI*a))
      p.x+=sign*(reach*a+r*j*(1-.87*a))
     }else if(k===1){
      p.y-=l*.513*a
      p.z-=l*.23*a*a
     }
     return p
   },t=>c)
  }
  for(let i=0;i<27;i++){
   const t=R(.258,.972),l=R(.00092,.00236)*sin(PI*.836*t)
   const dx=sign*R(.087,.59)
   let c=corner.clone().lerp(root,R(.34,.81))
   strip(3,(a,k,j)=>{
     let p=curve(lower[k],t)
     if(!k){
       p.y-=.00021+l*.813*a
       p.z+=.000146+l*.565*a
       p.x+=l*dx*a+.000073*j*(1-a*.83)
     }
     return p
   },()=>c)
  }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(data[0],3));g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(tri);g.computeVertexNormals();g.morphTargetsRelative=true
 g.morphAttributes.position=data.slice(1).map(a=>new T.Float32BufferAttribute(a,3))
 let o=filaments(mesh(head,g,fiber),data[0],widths)
 o.morphTargetInfluences=face.morphTargetInfluences
 return o
}

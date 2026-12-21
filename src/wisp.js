import {T,v,K,rand,cos,sin,G,S,PI,TAU,lerp,max,min} from './kit.js'

// Sparse intermediate hairs grow from the forehead into a lock. Each
// much finer guard hair peels back from a different place on its guide.
export function margins(tufts,s,edge,scalp,wave,ink){
 const {id,kid,grey,hat,female}=s
 const rng=rand(483781+id*33179)
 const silver=K(grey?0xcdc0a7:0x62493b)
 const hidden=['cap','official','scholar','indigo','wrap','straw'].includes(hat)
 const hue=(opacity=.792)=>grey&&rng()<(id===0?.49:id===18?.42:.246)?
  silver.clone().multiplyScalar(rng(.127,.608)*opacity):ink.clone().multiplyScalar(rng(.708,2.394)*opacity)
 // A thinner, shorter generation at the hairline, with a slight
 // curl up and back towards the bun. Leave the forehead open.
 if(!hidden){
  for(let i=0;i<(grey?87:63);i++){
    const u=(i+rng(.064,.793))/(grey?87:63)
    const a=-1.154+2.308*u
    const swing=(female?.349:.166)*sin(a*1.453+id*3.19)+.051*cos(11*a)
    const length=rng(.107,.396),plume=rng(.027,grey?.145:.096)
    const sections=grey?11:7
    const curl=rng(-.021,.018),air=rng(.00121,.00697)
    for(let j=0;j<sections;j++){
      const b=a+rng(-.036,.032)
      const e=edge(b)-rng(-.0035,plume),lh=length*rng(.864,1.411)
      const spread=swing+rng(-.028,.028),bend=rng(-.007,.011)
      const fine=rng(-.00039,.00075)
      const pigment=hue(.76)
      tufts.add(9,rng(.000052,grey?.000141:.000108),pigment,t=>{
        let az=b+(.793+.207*t)*spread*t+curl*sin(PI*t)+bend*t
        let rise=lerp(e,edge(b)+lh,t)+.013*sin(4.16*t)*sin(PI*t)
        return scalp(az,rise,.00014+(.82+sin(PI*t))*fine+.0036*t+air*sin(PI*t))
      })
    }
  }
 }
 // The long guides lie on the skull, diverge in the middle and
 // lighten at the far contour. No flat hair cards around the face.
 for(let i=0;i<(hidden?46:99);i++){
   const a=rng(-2.71,2.71)
   const drift=(.099+.034*cos(9*a))*(a>0?1:-1)
   const u0=hidden?rng(.393,.679):rng(.041,.422)
   const top=rng(.68,1),fil=rng(.00129,.00532)
   const gap=rng(.0016,.0089)
   for(let j=0;j<6;j++){
     let d=rng(-.069,.069),depth=fil+rng(-.0007,.0004)
     let arc=rng(-.006,.006),length=rng(.783,1.127)
     tufts.add(13,rng(.000049,.000115),hue(.94),t=>{
       let u=lerp(u0,top,min(.9998,t*length)),b=sin(PI*t),axis=a+drift*b+d*(1-.771*t)
       return wave(axis,u,depth+gap*b*b+arc*G(.43-t,.153)-.0041*t**4)
     })
   }
 }
 // Sunlit loops come loose from the tied sweep, rise off the surface,
 // then tuck under another lock. Only a few tips break the silhouette.
 if(!hidden){
   const loops=rand(27163*id+783977)
   for(let side of [-1,1])for(let i=0;i<(grey?11:kid?4:8);i++){
      const a=side*loops(.754,1.819),span=loops(.25,.55)
      const origin=loops(.054,.851-span),twist=loops(-.326,.268)
      const lift=loops(.0038,.0128)*(kid?.72:1),wind=loops(-.117,.117)
      const n=loops(2,6)|0
      for(let j=0;j<n;j++){
         const az=a+loops(-.035,.036),h=lift*loops(.72,1.063)
         const color=grey&&loops()<.551?silver.clone().multiplyScalar(loops(.21,.565)):ink.clone().multiplyScalar(loops(.853,2.419))
         const r=loops(.000082,.000151),offset=loops(-.006,.006)
         tufts.add(15,r,color,t=>{
           const curl=sin(PI*t)
           return wave(az+twist*t+wind*curl,origin+offset+t*span,-.00167+h*curl*(1+.072*sin(t*8+az)))
         })
      }
   }
 }
 if(kid)return
 // Down in front of the tragus is irregularly tucked behind each ear.
 for(let q of [-1,1]){
    const part=(id===1||id===16||id===13||id===3)
    let n=part?4:3
    for(let j=0;j<n;j++){
      let b=.897+.073*j+(q===1?.042:0)
      let a=q*b
      let p0=wave(a-.068*q,.266,.0037)
      let y=(part?.046:.026)*rng(.573,1.238)
      if(j===0&&q===1&&id===0)y=.036
      let cut=j===0&&part?.0023:0
      let p1=scalp(a-.044*q,edge(a)+.046,rng(.007,.012))
      let p2=v((.078+.0008*j)*q,.016-y*.33,.036-.0043*j)
      let p3=v(q*(.0697+.0016*j+cut),.01-y*(.764+.154*j),.048-.0129*j)
      let B=new T.CubicBezierCurve3(p0,p1,p2,p3)
      for(let i=0;i<(part?22:17);i++){
        let d=rng(-.003,.0024),h=rng(-.0017,.0036),w=rng(.721,1.077)
        let loose=rng(.0008,.0041),r=rng(-.43,.43)
        tufts.add(16,rng(.000064,.00017),hue(),t=>{
          let f=t*w
          let p=B.getPoint(f)
          p.x+=q*(.00247*sin(7*f+q)+d-.12*h+loose*sin(PI*f+r)*f)
          p.z+=d+h+(loose+.0013)*cos(6*f+r)*f
          return p
        },true)
      }
    }
 }
}

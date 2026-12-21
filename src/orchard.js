import {T,v,S,rand,sin,cos,TAU} from './kit.js'

// The exported orchard has six short overlapping cylinders per trunk
// and two separate tubes per fork. Keep the centre-lines and the blossom
// anchors, but continue the rings through each bend, without end caps
// sticking out of the middle of a branch. No duplicate UV seam vertices
// are needed for the position-mapped bark.
export function growBark(g,seed){
 const ix=g.index.array,p=g.attributes.position
 if(ix.length!==30852||p.count!==20520)return false
 const rng=rand(42701+seed),xyz=[],ids=[]
 const mid=(offset,n,end=false)=>{
   const a=v()
   for(let k=0;k<n;k++)a.add(v().fromBufferAttribute(p,ix[offset+k*6+(end?5:0)]))
   return a.multiplyScalar(1/n)
 }
 function wood(points,sides,steps,radius,strength){
   const line=new T.CatmullRomCurve3(points)
   let y=v(0,0,1),base=xyz.length/3
   const phase=rng(0,TAU)
   for(let i=0;i<=steps;i++){
     const t=i/steps
     const pos=line.getPoint(t),dir=line.getTangent(t)
     if(i===0&&Math.abs(y.dot(dir))>.94)y.set(1,0,0)
     const x=y.clone().cross(dir).normalize()
     y=dir.clone().cross(x).normalize()
     const r=radius(t)
     for(let j=0;j<sides;j++){
        const a=TAU*j/sides
        const lobe=1+strength*(.058*sin(3*a+phase+4*t)+.043*cos(5*a+2*phase-6.15*t)+.036*sin(7*a-2*t))
        const q=pos.clone().addScaledVector(x,r*cos(a)*lobe).addScaledVector(y,r*sin(a)*lobe)
        xyz.push(q.x,q.y,q.z)
        if(i===0)continue
        const k=base+(i-1)*sides,b=k+j,c=k+(j+1)%sides
        ids.push(b,c,b+sides,b+sides,c,c+sides)
     }
   }
 }
 const joints=[]
 let cursor=0
 for(let j=0;j<6;j++){
   const a=mid(cursor,12),b=mid(cursor,12,true)
   if(!j)joints.push(a)
   else joints.at(-1).lerp(a,.405)
   joints.push(b)
   cursor+=102
   if(j<2)continue
   // The original exporter walked two binary trees in depth-first order.
   for(let u=0;u<2;u++)for(let n=0;n<15;n++){
      const root=mid(cursor,7),bend=mid(cursor+84,7,true).lerp(mid(cursor+126,7),.476)
      const tip=mid(cursor+210,7,true)
      cursor+=252
      const depth=n===0?0:n===1||n===8?1:[2,5,9,12].includes(n)?2:3
      const radius=[.142,.076,.0436,.0248][depth]
      const r=tip.clone().sub(root).normalize()
      const y=r.clone().cross(v(0,1,0)).normalize()
      root.addScaledVector(r,-.017)
      bend.addScaledVector(y,rng(-.032,.043))
      const k=[9,7,6,5][depth],m=[8,7,5,4][depth]
      wood([root,bend,tip],k,m,t=>radius*(1-.433*t+.117*(1-S(0,.247,t))+.052*sin(8*t+1.354*n)),1)
      if(depth!==3)continue
      // The last three fine forks arc towards individual banks of bloom.
      const point=tip.clone().lerp(bend,.092)
      const drift=rng(-.41,.47)
      const far=tip.clone().addScaledVector(r,rng(.176,.395)).addScaledVector(y,drift*.44)
      far.y+=rng(-.089,.14)
      const pip=tip.clone().lerp(far,.43).addScaledVector(y,.031)
      wood([point,pip,far],4,3,t=>.0169-.0146*t,0)
      const low=bend.clone().lerp(tip,.766),sprig=tip.clone().addScaledVector(y,rng(-.34,.39))
      sprig.y+=rng(.072,.273)
      wood([low,tip.clone().lerp(sprig,.36),sprig],3,3,t=>.0097-.0086*t,0)
   }
 }
 // A thick base separates into raised buttresses and softens at the
 // fork. The fine ripples of the bark are shaded in trees.js.
 if(seed===8)g.userData.centerline=new T.CatmullRomCurve3(joints).getPoints(32)
 wood(joints,22,32,t=>.313-.186*t+.113*(1-S(0,.289,t))+.023*sin(6.49*t)+.021*sin(18.5*t),1.31)
 if(cursor!==ix.length||!xyz.every(Number.isFinite))return false
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 for(const key of Object.keys(g.attributes))if(key!=='position')g.deleteAttribute(key)
 g.setIndex(ids)
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 g.userData.trunk=true
 return true
}

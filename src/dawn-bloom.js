import {T,v,K,S,TAU,PI,Shapes,rand,sin,cos,min,max,lerp} from './kit.js'
import {bankX,bed} from './dawn-path.js'

// Keep the elevated tree line behind the first row of the original
// Blender orchard. The opening is seen for several seconds from below.
export function anchor(wood,lists,target){
 const data=lists.transforms(wood),path=wood.geometry.userData.centerline
 let index=-1,least=Infinity
 for(let i=0;i<data.length;i+=16){
    const r=(data[i+12]-target.x)**2+(data[i+14]-target.z)**2
    if(r<least){least=r;index=i}
 }
 if(index<0||least>.22||!path)return target
 const m=new T.Matrix4().fromArray(data,index)
 let foot=path[0].clone().applyMatrix4(m)
 for(let j=1;j<path.length;j++){
    const high=path[j].clone().applyMatrix4(m)
    if(high.y>=target.y&&high.y>foot.y)return foot.lerp(high,(target.y-foot.y)/(high.y-foot.y))
    foot=high
 }
 return foot
}
export function crown(parent,creek,lists){
 const R=rand(23131),dummy=new T.Object3D(),line=[]
 const wood=creek.children.find(o=>o.userData.read==='peach'&&o.geometry.userData.trunk)
 const sprays=creek.children.find(o=>o.userData.read==='peach'&&o.material.name.startsWith('Blossom'))
 if(!wood||!sprays)throw Error('Missing original creek orchard')
 for(let s of [-1,1])for(let j=0;j<10;j++){
    const z=30.325-(s<0?1.21:0)-j*2.95+R(-.481,.66)
    const offset=R(6.516,8.743)+1.856*(j%2)
    const x=bankX(z,offset,s),y=bed(z,offset,s)
    const sz=R(.746,1.123)
    dummy.position.set(x,y-.382,z)
    dummy.rotation.set(R(-.141,.123),R(0,TAU),s*R(-.121,.083),'YXZ')
    dummy.scale.set(sz*.996,sz*R(.751,1.093),sz)
    dummy.updateMatrix();line.push(dummy.matrix.clone())
 }
 for(let object of [wood,sprays]){
    const row=new T.InstancedMesh(object.geometry,object.material,line.length)
    row.name='夹岸数百步';row.userData.read='peach';row.userData.terrace=true
    row.receiveShadow=true;row.castShadow=object===sprays
    for(let i=0;i<line.length;i++)row.setMatrixAt(i,line[i])
    parent.add(row);lists.track(row,'stream',.216)
 }
 // Flowering spurs hang from the first branches over the reach. Model
 // these as small clusters of cupped blossoms on a dark calyx.
 const bough=new Shapes(),flowers=new Shapes(),seeds=new Shapes()
 const rose=K(0xfa99aa),tips=K(0xffe7df),bud=K(0xc44c5b)
 function blossom(p,size,angle){
    const rot=new T.Euler(R(-1.43,.641),R(-1.52,1.53),R(-PI,PI),'YXZ')
    const pink=rose.clone().lerp(tips,R(.047,.856))
    const foot=v(0,0,-size*.138).applyEuler(rot).add(p)
    seeds.ball(foot,[size*.293,size*.293,size*.293],0x9b322d,4,3)
    for(let i=0;i<5;i++){
       const a=i*TAU/5+angle,dx=cos(a),dy=sin(a),lift=R(.076,.346)
       flowers.grid(2,3,(u,t)=>{
          const w=(u*2-1)*.459*sin(t*PI)**.514
          const reach=.068+.911*t
          let point=v(dx*reach-dy*w,dy*reach+dx*w,lift*t+.492*w*w).multiplyScalar(size).applyEuler(rot).add(p)
          return [point,bud.clone().lerp(pink,S(.0,.763,t)),.86+.384*t]
       },pink)
    }
    seeds.ball(v(0,0,size*.233).applyEuler(rot).add(p),[size*.177,size*.177,size*.177],0xf5c484,4,3)
 }
 function limb(points,breadth){
    const knots=points.map(q=>v(...q))
    knots[0]=anchor(wood,lists,knots[0])
    const line=new T.CatmullRomCurve3(knots)
    const bark=K(0x47281c)
    bough.tube(t=>line.getPoint(t),t=>breadth*(1.-t)**1.43+.0071,bark,8,19)
    for(let j=0;j<15;j++){
       const pos=line.getPoint(.318+.652*j/14),a=R(-.863,.431)+2.401*j
       const r=R(.326,.882),side=points[0][0]<0?1:-1
       const branch=t=>v(pos.x+t*r*(side*.41+cos(a)),pos.y+.247*sin(3.66*t)*r+t*(.127+.127*sin(7*a)),pos.z+r*t*sin(a))
       bough.tube(branch,t=>.023-.019*t,bark,4,4)
       for(let k=0;k<6;k++){
          const p=branch(.153+.847*(k+R(.08,.971))/6)
          const az=a+k*2.41
          const head=p.clone().add(v(.093*cos(az),R(-.073,.098),.063*sin(az)))
          bough.tube([p,head],.0034,0x954838,3)
          if(R()>.8)seeds.ball(head,[.013,.017,.013],0xd34e6d,5,3)
          else blossom(head,R(.031,.061),az)
          if(R()>.567)blossom(p,R(.028,.049),az)
       }
    }
 }
 limb([[-7.94,3.22,28.98],[-6.52,3.685,28.19],[-5.62,3.414,27.89],[-4.37,3.19,27.457],[-3.236,2.891,27.631]],.193)
 limb([[3.38,3.446,31.5],[2.691,3.821,31.27],[1.722,3.623,31.44],[1.15,3.272,31.704],[.382,3.114,31.577]],.132)
 limb([[-6.71,2.737,25.27],[-5.739,3.048,24.739],[-4.61,3.244,24.7],[-3.795,2.907,23.991],[-3.16,2.66,24.236]],.106)
 const petals=new T.MeshStandardMaterial({vertexColors:true,roughness:.841,side:T.DoubleSide,emissive:0x826063,emissiveIntensity:.683})
 const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide})
 for(let layer of [bough,seeds,flowers]){
    const patch=layer.bake(parent,layer===flowers?petals:body)
    patch.userData.read='peach';patch.castShadow=layer===bough
    lists.reach(patch.geometry,true)
 }
 return anchor(wood,lists,v(3.92,2.929,35.25))
}

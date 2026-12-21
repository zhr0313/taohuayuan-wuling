import {T,v,K,Shapes,style,paint,mesh,group,rand,sin,cos,abs,exp,TAU,PI,max,min,lerp,S,G,clamp} from './kit.js'

export function landing(p,timber,noise){
 const root=group(p,-17,.61,-34.3),R=rand(473711)
 root.userData.read='ford'
 const boards=new Shapes(),pegs=new Shapes(),ropes=new Shapes()
 const wood=style('landing boards',{map:timber.map,normalMap:timber.normalMap,normalScale:new T.Vector2(.712,.713),roughness:.634,vertexColors:true,side:T.DoubleSide},
    {pulp:{value:noise}},'',
    `vec3 q=vRest;
     float rough=texture2D(pulp,vec2(.373*q.x,q.z)*1.49).r;
     float grain=texture2D(pulp,vec2(.31*q.x,8.*q.z)).r;
     diffuseColor.rgb*=vec3(.831,.904,1.)*(.761+1.24*smoothstep(.263,.748,rough+.31*(grain-.5)));
     diffuseColor.rgb*=.417+.583*smoothstep(-.527,-.073,q.y);
    `,'uniform sampler2D pulp;',`
     vec3 V=normalize(vViewPosition);
     vec3 worldNormal=normal*mat3(viewMatrix);
     vec3 vRay=reflect(-V,normal)*mat3(viewMatrix);
     float puddle=smoothstep(.447,.673,rough-.16*(grain-.47))*smoothstep(.862,1.,worldNormal.y);
     vec3 shine=vec3(.271,.344,.366)*(.018+.349*pow(max(0.,1.-abs(dot(normal,V))),2.761));
     float lit=pow(max(.0,dot(vRay,normalize(vec3(-.143,.172,-1.)))),12.);
     outgoingLight=outgoingLight*(1.-.176*puddle)+(shine+.089*lit)*(.201+.929*puddle);
    `)
 // A continuous rounded section is swept along each split oak board.
 // Texture coordinates follow the cut. Dark end grain and the nails
 // are separate geometry, so a low angle never sees through the gaps.
 function plank(pt,u,w,n,thick,shade,slip,rails=false){
   const edge=.012
   const section=[[-w+.018,thick],[w-.018,thick],[w-.004,thick-.004],[w,thick-edge],[w,-thick+.02],[w-.008,-thick],[-w+.008,-thick],[-w,-thick+.02],[-w,thick-.013],[-w+.004,thick-.004],[-w+.018,thick]]
   const off=(.5+Math.floor(R(0,9)))/9,s=R()
   const V=(k,j)=>{
     let a=section[j],h=a[1]
     const y=pt.y+h+.0038*sin(5.47*k+slip)+.0024*cos(11.13*k+slip)*sin(PI*k)
     const d=lerp(-u,u,k),z=a[0]+.0022*cos(6.916*k+slip)
     return v(pt.x+(rails?z:d),y,pt.z+(rails?d:z))
   }
   let b=boards.uv.length
   boards.grid(n,10,(k,q,i,j)=>{
     const a=V(k,j)
     return [a,shade,(j<2||j===10?1:.708+.094*sin(j*3.47))*(.722+.278*S(0,.054,1-abs(k-.5)*2))]
   },shade)
   for(let i=b;i<boards.uv.length;i+=2){
     let x=boards.uv[i],y=boards.uv[i+1]
     boards.uv[i]=off+section[Math.round(10*y)][0]*.264
     boards.uv[i+1]=s+x*.646*u
   }
   for(let j of [0,1])
     pegs.grid(10,1,(x,t,k)=>V(j,k).lerp(v(pt.x+(rails?0:(2*j-1)*u),pt.y,pt.z+(rails?(2*j-1)*u:0)),t),0x43372d)
 }
 for(let q of [-1,1])plank(v(q*.519,-.113,.01),3.247,.087,59,.104,K(0xbfb7a5),R(0,TAU),true)
 // Raised pegs deliberately keep one edge free to pass a guest.
 for(let k=-10;k<=10;k++){
   const z=k*.315+R(-.0034,.0047),x=R(-.017,.046),y=R(.026,.043)
   plank(v(x,y,z),R(.953,1.041),R(.144,.154),23,.063,K(0xffdbb3).multiplyScalar(R(1.221,2.128)),R(0,TAU))
   for(let q of [-1,1]){
     for(let f of [-1,1])pegs.ball(v(q*(.514+.021*f),y+.0634,z+f*.072),[.013,.006,.013],0x28241d,7,4)
     if(R()<.72)for(let j=0;j<3;j++){
       const a=R(-.13,.118),d=R(.087,.376)
       pegs.tube(t=>v(q*(.934-t*d),y+.062,z+a+.004*sin(2.742*t+k)),t=>.0037*(1-t*.94),0x211c18,4,6)
     }
   }
 }
 const moor=K(0x917050)
 
 function hauser(fn,n,rad,loops){
   let samples=[]
   for(let i=0;i<=n;i++)samples.push(fn(i/n))
   let path=new T.CatmullRomCurve3(samples),frame=path.computeFrenetFrames(n,false)
   for(let j=0;j<3;j++){
     let line=[]
     for(let i=0;i<=n;i++){
       let a=TAU*(j/3+loops*i/n)
       line.push(samples[i].clone().addScaledVector(frame.normals[i],rad*cos(a)*.437).addScaledVector(frame.binormals[i],rad*sin(a)*.437))
     }
     ropes.tube(line,rad*.564,moor.clone().multiplyScalar(1.057-.097*j),5,n)
   }
 }
 for(let q of [-1,1])for(let k=0;k<4;k++){
   const z=2.826-1.892*k,x=q*.91
   const top=R(.507,.784),a0=R(0,TAU),slope=R(-.031,.042)
   const edge=(a,y,r=0)=>{
     let d=.102+r+.0051*sin(7*a+.821*y)+.00253*sin(16*a-.871*y)+.037*(1.-S(-.76,.292,y))
     return v(x+cos(a)*d+slope*y,y,z+d*sin(a)+.0131*y)
   }
   let base=boards.uv.length
   boards.grid(42,16,(u,t)=>{
     let a=u*TAU,h=lerp(-1.46,top+.0076*sin(9*a),t)
     return [edge(a,h),0xdac6ac,(.649+.371*S(-.66,.21,h))*(1.142+.164*sin(13*a+1.194*h))]
   },moor)
   for(let i=base;i<boards.uv.length;i+=2){
     boards.uv[i]=.609+.091*(boards.uv[i]-.5)
   }
   pegs.grid(42,7,(u,t)=>[edge(u*TAU,top+.0076*sin(9*TAU*u)+.003*t,-.102*t),0x635344,.878+.094*sin(t*27+a0)],0x635344)
   for(let j=0;j<4;j++){
     let a=R(0,TAU)
     pegs.tube(t=>edge(a+.021*sin(t*9),top-.027-.316*t,.001),t=>.0028*(1-t),0x35281d,5,8)
   }
   if(q>0&&k===1||q<0&&k===0)continue
   let turns=(R(2.1,4.7)|0)
   hauser(t=>edge((turns*t+q*.104)*TAU,top-.114-turns*.034*t+.009*sin(TAU*t),.018),117,.0171,13)
 }
 const c=v(.563,.124,.207)
 hauser(t=>{
   let a=t*4.54*TAU,d=.261-.161*t+.02*cos(a*3+.842*t)
   return v(.787*cos(a)*d,.014*sin(a+.371)+.026*t,sin(a)*d).add(c)
 },207,.0151,21)
 hauser(t=>v(.64+.147*t+.068*sin(4.87*t),.127+.124*t*t+.211*t**5,.329-1.38*t),65,.0147,7)
 const rings=ropes.bake(root,new T.MeshStandardMaterial({vertexColors:true,roughness:.712,side:T.DoubleSide}));rings.castShadow=true
 boards.bake(root,wood).castShadow=true;pegs.bake(root,paint)
 // Bowline attachment is parented to land at one end and re-solved
 // every frame from the moving boat at the other.
 const geom=new T.BufferGeometry()
 let a=new Float32Array(33*6*3),tri=[]
 for(let i=0;i<32;i++)for(let j=0;j<6;j++){
    let k=i*6+j,l=i*6+(j+1)%6
    tri.push(k,l,k+6,k+6,l,l+6)
 }
 geom.setAttribute('position',new T.BufferAttribute(a,3));geom.setIndex(tri)
 let line=mesh(root,geom,new T.MeshStandardMaterial({color:0x896849,roughness:.849,side:T.DoubleSide}))
 line.frustumCulled=false
 const start=v(.932,.36,-2.841)
 const axis=v(),direction=v(),up=v(0,1,0),lat=v(),point=v(),end=v()
 return {root,tie(boat){
    boat.updateWorldMatrix(true,false)
    end.set(.263,.581,-2.61).applyMatrix4(boat.matrixWorld).sub(root.position)
    for(let j=0;j<=32;j++){
      let t=j/32
      point.lerpVectors(start,end,t);point.y-=.32*sin(t*PI)
      direction.subVectors(end,start);direction.y-=.32*PI*cos(PI*t)
      lat.crossVectors(direction,up).normalize()
      axis.crossVectors(lat,direction).normalize()
      for(let k=0;k<6;k++){
        let phi=k*TAU/6
        let q=point.clone().addScaledVector(lat,.0151*cos(phi)).addScaledVector(axis,.0151*sin(phi))
        q.toArray(a,3*(6*j+k))
      }
    }
    geom.attributes.position.needsUpdate=true;geom.computeVertexNormals()
 }}
}

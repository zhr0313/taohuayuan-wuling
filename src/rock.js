import {sculpt,landingSites} from './scars.js'
import {springhead} from './springhead.js'
import {T,v,K,Shapes,group,mesh,rand,style,cos,sin,abs,min,max,exp,PI,TAU,G,lerp,S,paint} from './kit.js'

export function leaflets(geometry,material,parent,grass){
 const leaves=new Shapes(),idx=geometry.index,p=geometry.attributes.position
 const R=rand(315+idx.count)
 for(let j=0;j<idx.count;j+=6){
  const a=v().fromBufferAttribute(p,idx.getX(j)),b=v().fromBufferAttribute(p,idx.getX(j+1))
  const c=v().fromBufferAttribute(p,idx.getX(j+2)),d=v().fromBufferAttribute(p,idx.getX(j+5))
  const side=d.sub(b),axis=c.sub(a),norm=axis.clone().cross(side).normalize()
  const tone=material.color.clone().multiplyScalar(R(.66,1.139))
  if(grass)tone.multiplyScalar(.79)
  leaves.grid(grass?4:3,grass?6:5,(u,t,i)=>{
    let w=2*u-1
    let f=grass?t:Math.pow(t,1.27)
    let width=(grass?.42:.334)*Math.pow(max(0,sin(PI*(grass?t**.799:t**1.33))),grass?.716:.549)
    const q=a.clone().addScaledVector(axis,f).addScaledVector(side,w*width)
    q.addScaledVector(norm,(grass?.009:.003)*sin(t*PI)*(.51*abs(w)+t+.1))
    if(!grass)q.y+=.002*w*w
    return [q,tone,grass?.568+.552*t+(i===2?.35:0):.65+.36*t]
  },tone)
 }
 let mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.938,emissive:grass?0x191f0a:0x24070a})
 let g=leaves.bake(parent,mat);g.castShadow=grass
}

// The vertical and overhanging faces near the narrowest part of the
// passage use the actual rock atlases without projecting across a fold.
export function stoneMaterial(rock,lichen,noise){
 const mat=style('entranceStone',{roughness:.867,side:T.DoubleSide},{
   rock:{value:rock.map},lichen:{value:lichen.map},grit:{value:noise}
 },'',`
  vec3 onFace=abs(normalize(cross(dFdx(vRest),dFdy(vRest))));
  vec3 weights=onFace*onFace*onFace;
  weights/=max(.0001,dot(vec3(1.),weights));
  vec3 point=vRest*.2843;
  float drips=texture2D(grit,vec2(.684*(point.x+point.z),point.y*.209)).r;
  point+=.067*drips;
  vec3 shade=texture2D(rock,point.yz).rgb*weights.x+
             texture2D(rock,point.xz).rgb*weights.y+
             texture2D(rock,point.xy).rgb*weights.z;
  vec2 k=point.xz+.604*point.yy;
  vec3 moss=texture2D(lichen,k*1.68).rgb;
  float soil=texture2D(grit,k*.771).r;
  float stratum=texture2D(grit,k*vec2(.511,3.114)).r;
  float blend=smoothstep(.437,.681,.551*soil+.317*drips+.146*stratum+.138*onFace.y);
  vec3 col=mix(shade*vec3(.915,1.,1.067),moss*vec3(.69,.779,.644),blend);
  diffuseColor.rgb=col*(.583+.851*stratum)*(.672+.572*smoothstep(12.637,13.97,vRest.y));
  float grooves=dot(col,vec3(1.473,1.421,1.581))+.245*stratum;
 `,'uniform sampler2D rock,lichen,grit;',`
   float depth=smoothstep(6.284,10.191,-vRest.z);
   float back=smoothstep(.333,1.789,vRest.y-.213*(vRest.x+3.1))*(1.-smoothstep(.439,1.164,abs(vRest.x+2.974)));
   vec3 bounce=mix(vec3(.033,.051,.054),vec3(.72,.584,.318),back);
   outgoingLight+=bounce*depth*depth*(.16+.25*stratum)*(.56+.44*smoothstep(.09,.53,onFace.x));
 `)
 const f=mat.onBeforeCompile
 mat.onBeforeCompile=sh=>{
    f(sh)
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',
      'normal=normalize(normal+vec3(-dFdx(grooves),-dFdy(grooves),0.)*1.483);')
 }
 return mat
}
export function farLight(creek,bend,rock,lichen,noise){
 const cutX=bend(-7)
 const stone=stoneMaterial(rock,lichen,noise)
 springhead(creek,bend,stone)
 // Young vines hang from the lip into the reflected band of daylight.
 let mass=new Shapes(),R=rand(732)
 for(let j=0;j<27;j++){
  let a=R(-1.55,1.429),Z=R(-7.87,-6.01),X=cutX+a,y=R(3.967,4.63),drop=R(1.17,1.936)+.784*abs(a)
  const path=t=>v(X+.078*sin(t*8.16+j)+.151*t*sin(3.73*j),y-t*drop,Z+.138*sin(3.17*t+j))
  mass.tube(path,t=>lerp(.014,.003,t),0x4c3a20,4,15)
  for(let k=0;k<23;k++){
    let at=(k+R(.1,.9))/23,p=path(at),azi=k*2.4+j
    let f=R(.66,1.393)*(.6+.39*sin(PI*at))
    const c=K(k%4?0x718d37:0x876833).multiplyScalar(R(.741,1.329))
    mass.grid(2,5,(u,t)=>{
      let dx=.122*t*f,r=.053*(u*2-1)*f*(sin(t*PI)**.669)
      return [v(p.x+dx*cos(azi)-r*sin(azi),p.y-.139*t*t+.009*sin(t*PI),p.z+dx*sin(azi)+r*cos(azi)),c,.68+.37*t+(u===.5?.26:0)]
    },c)
  }
 }
 mass.bake(creek,paint).userData.read='source'
}

export function waymarks(parent,bend,noise){
 const set=[]
 const bark=style('waymark',{vertexColors:true,side:T.DoubleSide,roughness:.921},{map0:{value:noise}},'',`
  vec3 p=vRest;
  vec2 a=vec2(1.539*p.x+1.066*p.z,p.y*.343+p.x*.211);
  float n=texture2D(map0,a*.51).r;
  float k=texture2D(map0,a*2.44+.29*n).r;
  float b=sin(137.*a.x+7.*k+16.*n);
  diffuseColor.rgb*=.354+1.267*smoothstep(.274,.699,.63*k+.37*n+.127*b);
  float lichen=smoothstep(.68,.813,k+.244*(1.-smoothstep(.096,.893,p.y)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.137,.139,.029),lichen);
 `,'uniform sampler2D map0;')
 for(let i=0;i<3;i++)for(const bank of [1,-1]){
   const z=landingSites[i][bank===1?0:1]
   const X=bend(z)+bank*(3.541+.078*sin(z))
   const snag=group(parent,X,.153,z)
   snag.userData.read='mark'
   snag.rotation.y=-bank*PI/2
   snag.name='留记 · '+(i+1)+(bank===1?' / 阳':' / 阴')
   let a=new Shapes(),core=new Shapes()
   const tilt=(i-1)*.127+.018*bank
   const center=(t)=>v(tilt*(t-1.28)+.029*sin(4.1*t),t,.084*cos(t*2.47+i))
   const end=t=>2.141+i*.077+.161*bank+.096*sin(4*t+i)+.073*sin(11*t+3)+.025*cos(22*t)
   function edge(theta,y,extra=0){
     let r=.23+.107*(1-S(.07,.951,y))-.046*S(1.1,2.314,y)+.012*sin(9*theta+.53*y)+.008*sin(13*theta-2.46*y)
     return center(y).add(v(sin(theta)*(r+extra),0,cos(theta)*(r+extra)))
   }
   a.grid(75,47,(u,w)=>{
      let theta=u*TAU,y=lerp(-.317,end(theta),w)
      return [edge(theta,y),0x6d4832,(.317+.69*S(0,.84,y))*(.836+.155*sin(9*theta+.53*y))]
   },0x6d4832)
   core.grid(75,3,(u,w)=>edge(u*TAU,end(u*TAU)).lerp(center(2.187+i*.077),w),0x91613b)
   let side=i===1?bank:-bank
   a.tube(t=>center(1.561).add(v(side*(.624*t-.047*sin(5.2*t)),.423*t*t+.051*t,-.212*t)),t=>.14*(1-.721*t),0x62442b,12,18)
   for(let k=0;k<9;k++){
    let theta=TAU*k/9
    a.tube(t=>edge(theta,.648-.741*t,.368*t*t),t=>.113*(1-.783*t),0x523624,7,7)
   }
   const oak=a.bake(snag,bark);oak.castShadow=true
   core.bake(snag,paint)
   set.push({index:i,side:bank,z,X,snag,center,edge,oak})
 }
 return sculpt(set,noise)
}

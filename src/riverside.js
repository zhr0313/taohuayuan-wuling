import {T,v,K,Shapes,group,mesh,S,PI,TAU,rand,sin,cos,abs,min,max,lerp,style,yarn} from './kit.js'

// The hostess is first glimpsed washing cloth on the bank. The same woman
// receives the traveller at supper. Both actions use her original arm rig.
export const fordSeat={x:-5.64,d:47.401,angle:.746}
const {x:X,d:D,angle}=fordSeat
const c=cos(angle),s=sin(angle)
export function washBlock(x,d,occupied){
 if(abs(x-X)>2.26||abs(d-D)>1.78)return false
 const u=(x-X)*c+(d-D)*s,w=(x-X)*s-(d-D)*c
 // While occupied, the sitting actor supplies the stool collision disc.
 return !occupied&&u*u+(w-.041)**2<.502**2||u*u+(w-.748)**2<.598**2||
        (u+.716)**2+(w-.254)**2<.489**2||abs(u-1.376)<.316&&abs(w+.62)<1.01
}
export function rinse(t,reply){
 const cycle=t*1.042+.238
 const lift=S(-.103,.776,sin(cycle))**2
 const rub=(1-lift)*(.5+.5*sin(t*6.796+.371*sin(2.814*t)))
 const beat=sin(cycle*2-.713)*(.5+.5*lift)
 return {lift:lift*(1-reply)+reply*.692,rub:rub*(1-reply),beat,reply}
}
export function washGesture(a,t,stage,face){
 const {lift,rub,beat,reply}=stage
 a.lean=.217+.129*rub-.095*lift-.076*reply
 a.turn=.052*beat+reply*.135*face
 a.roll=.041*beat-.034*reply
 a.smile+=.073+.098*reply
 a.drop=.992*(1-reply)
 a.glance=.046*sin(t*.947)*(1-reply)
 a.down=(.517-.137*lift-.068*rub)*(1-reply)
}
export function rinseGrip(side,rig,stage){
 const {lift,rub,beat}=stage
 const x=side*(.119+.03*lift)+beat*.025
 const y=.122+.198*lift-.071*rub+.043*side*beat
 const z=.363+.036*lift+.094*rub+side*.013*sin(beat*PI)
 return v(x,y,z).applyQuaternion(rig.chest.quaternion.clone().invert())
}
const timber=()=>style('willow-tub',{side:T.DoubleSide,vertexColors:true,roughness:.81},
 {weft:{value:yarn}},'',`
  vec2 uv=vec2(vRest.x*.78+vRest.z*.64,vRest.y*.09);
  float y=texture2D(weft,uv).g;
  float stripe=.5+.5*sin(276.*uv.x+1.7*sin(30.*uv.x+14.*uv.y)+y);
  diffuseColor.rgb*=.661+.46*y+.214*stripe;
 `,'uniform sampler2D weft;')
const linen=()=>style('rinse-linen',{side:T.DoubleSide,vertexColors:true,roughness:.646},
 {weft:{value:yarn}},'',`
   vec2 p=vRest.xy+vRest.z*vec2(.394,.614);
   float shade=texture2D(weft,p*.957).r;
   diffuseColor.rgb*=.601+.829*shade;
 `,'uniform sampler2D weft;')
export function washHouse(parent,floor,shadow){
 const base=group(parent,X,floor(X,D),-D)
 base.rotation.y=angle
 base.name='溪畔浣衣'
 const staves=new Shapes(),R=rand(6352),wood=timber(),weave=linen()
 const twine=0x7a5230
 function post(a,b,r,tone,end=r){
   staves.tube(t=>a.clone().lerp(b,t),t=>lerp(r,end,t),tone,9,2)
 }
 // Water tub with tapered individual staves, rolled edges and split hoops.
 const rim=.413,bowl=.79
 const point=(u,y,dr=0)=>v((.254+y*.129+dr)*sin(u),y,bowl+(.254+y*.129+dr)*cos(u))
 for(let j=0;j<26;j++){
   const hue=K(0x946039).multiplyScalar(R(.68,1.272))
   const profile=[[-.085,-.054],[.01,-.034],[.27,-.019],[rim-.005,-.017],[rim,-.011],[rim,-.002],[rim-.006,0],[.25,0],[.009,0],[0,-.004],[-.088,-.061]]
   staves.grid(4,profile.length-1,(u,t,i,k)=>{
     const [y,r]=profile[k]
     const p=point((j+u)*TAU/26,y,r)
     return [p,hue,(.59+.38*S(.0,.19,y))*(k>2?1:.591)*(i===0?.652:1.)]
   },hue)
 }
 for(let y of [.066,.337])for(let j=-1;j<=1;j++){
    staves.tube(u=>point(TAU*u,y+j*.012,.005),.0076,j?0x412e24:0x584334,6,60)
 }
 for(let i of [-1,1])for(let j of [-1,1]){
    post(v(i*.118,-.071,j*.094),v(i*.091,.398,j*.072),.028,0x644129,.031)
    post(v(.118,.133,j*.084),v(-.118,.133,j*.084),.012,twine)
 }
 staves.tube(t=>v(0,.361+.04*t,.021),t=>.129+.006*sin(t*PI),0x714229,28,4)
 staves.grid(26,3,(u,t)=>v(.129*sin(u*TAU)*t,.401,.021+.129*cos(u*TAU)*t),0x8c633e)
 // Clothes pole and hemp lashing. The foot posts are also obstacles.
 const rail=(z,y)=>v(1.376+.026*y,y,z-.62)
 for(let sign of [-1,1]){
    post(rail(.728*sign,-.138),rail(.728*sign,1.476),.034,0x866a34,.025)
    for(let j=0;j<6;j++)staves.tube(u=>{
       const a=TAU*u
       return rail(.728*sign,1.304+.009*j+.025*cos(a)).add(v(.052*cos(a),0,.068*sin(a)))
    },.0056,0x73502a,5,14)
 }
 post(rail(-.918,1.334),rail(.916,1.334),.025,0x94774b,.021)
 const material=staves.bake(base,wood);material.castShadow=true
 const drying=new Shapes()
 for(let k of [0,1]){
   const colour=k?K(0x8ba29f):K(0xc6a37b)
   const end=k?.611:.791
   drying.grid(32,36,(u,t)=>{
      const z=k?.327:-.318,z0=(u-.5)*.519+z
      const f=Math.abs(t*2-1),y=1.381-(t<.5?.869:1)*f*end+.017*f*sin(u*13.)
      const wave=.018*sin(u*TAU*4.2+f*f)+.011*cos(u*38+3*f)+.012*sin(u*11.3-f)
      const dx=(t<.5?-1:1)*(.042+.038*f)*S(.0,.029,f)+wave*(.21+.79*f)
      return [rail(z0+.03*f*f*sin(u*5+k),y).add(v(dx,0,0)),u<.051||u>.941||f>.917&&f<.963?0x41535a:colour,.781+.178*cos(u*24.95)*f+.19*S(0,.81,f)]
   },colour)
 }
 const folds=drying.bake(base,weave)
 folds.castShadow=true
 // A low woven hamper kept just behind the washer.
 const ham=new Shapes()
 const pail=(f,g,w=0)=>v(-.716+(.183+.096*g+w)*sin(f),-.013+.271*g,.254+(.152+.083*g+w)*cos(f))
 ham.grid(48,14,(u,b)=>[pail(u*TAU,b),0x996738,.69+.18*cos(u*37*TAU)+.29*b],0x926539)
 for(let i=0;i<22;i++)ham.tube(f=>pail(f*TAU,i/21,.005*cos(f*18*TAU+i*PI)),i===21?.012:.0067,i%4?0xb18953:twine,5,64)
 for(let i=0;i<36;i++)ham.tube(f=>pail(i*TAU/36,f,.004),.0047,twine,5,4)
 for(let i=0;i<6;i++)ham.ball(v(-.716+.11*sin(2.34*i),.188+.022*i,.254+.085*cos(i*2.34)),[.143,.081,.105],i<3?0x817561:i===5?0xd4c8a8:0x576c72,18,12)
 ham.bake(base,wood).castShadow=true
 for(let [x,z,k] of [[0,.072,.871],[0,bowl,1.01],[-.716,.254,.727]]){
   const spot=shadow(base,k,k*.879)
   spot.position.set(x,.018,z)
 }
 const water=new Shapes()
 water.grid(54,4,(u,w)=>point(TAU*u,.344,-.019-(1-w)*.279),0x5f918f)
 const timer={value:0}
 const pool=style('tub-water',{side:T.DoubleSide,metalness:.12,roughness:.149},{tock:timer},'',`
    vec2 off=vRest.xz-vec2(.0,.79);
    float distance0=length(off);
    float rise=sin(96.*distance0-11.*tock+1.8*sin(37.*off.x-4.*tock));
    float wave=.5+.5*sin(167.*off.y+44.*off.x+1.51*rise-3.78*tock);
    vec3 sky=mix(vec3(.14,.221,.189),vec3(.57,.68,.593),.31+.14*rise);
    float glint=.41*pow(wave,9.)*max(0.,rise);
    diffuseColor.rgb=(sky+glint)*(.88-.63*smoothstep(.13,.286,distance0));
 `,'uniform float tock;')
 const flow=water.bake(base,pool)
 const silks=new Shapes(),n=21,m=28
 silks.grid(n,m,(u,t)=>[v(u,0,t),u<.059||u>.941?0x7e775c:0xc9b789,.574+.14*cos(23*u)+.286*(1-t)],0xc6b594)
 const wet=silks.bake(base,weave);wet.castShadow=true;wet.frustumCulled=false
 const cloth=wet.geometry,points=cloth.attributes.position
 const flecks=new T.InstancedMesh(new T.SphereGeometry(.0037,5,4),new T.MeshBasicMaterial({color:0xd9ede0}),18)
 base.add(flecks);flecks.frustumCulled=false
 const tmp=new T.Object3D()
 const tips=[v(),v()]
 let then=-2
 function update(a,t,x,d,enabled){
   base.visible=(x-X)**2+(d-D)**2<29**2
   if(!base.visible)return
   wet.visible=enabled
   flecks.visible=false
   if(!enabled||!a.avatar||!a.root.visible||!a.avatar.rig.visible||then===a.renderTime)return
   then=a.renderTime
   const {chest,arms}=a.avatar
   // Pin the two ends to the solved, posed hand grips. The rest of the
   // fabric folds back into the water and clings to the side of the tub.
   for(let arm of arms){
     let tip=tips[arm.side<0?0:1]
     tip.set(-arm.side*.0322,-.094,0).multiplyScalar(arm.hand.scale.y).applyQuaternion(arm.pivot.quaternion)
       .add(arm.wrist).applyQuaternion(chest.quaternion).add(chest.position).multiplyScalar(a.size)
   }
   const [A,B]=tips
   const turn=sin(t*4.21);timer.value=t
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const f=j/m,u=i/n,arc=sin(PI*f),mass=S(.719,1,f)
      const curve=sin(5*PI*u+.8*f+.51*sin(7.1*f+2.31*t))+.42*sin(u*29-f*2.75)
      const width=(.093*mass+.116*arc+.069*(1-f))*(u-.5)
      const z=lerp(A.z,B.z,u)+(bowl-lerp(A.z,B.z,u))*f+.025*curve*arc+.075*arc+.079*mass
      const y=lerp(lerp(A.y,B.y,u),.338,f)-.041*sin(PI*u)*(1-mass)+.022*arc*sin(u*9+t*2)+.022*curve*mass
      const xx=lerp(A.x,B.x,u)+width+.014*arc*turn+.012*curve*arc
      points.setXYZ(j*(n+1)+i,xx,y,z)
   }
   points.needsUpdate=true;cloth.computeVertexNormals()
   flow.position.y=.002*sin(t*6.5)
   if((x-X)**2+(d-D)**2>10**2)return
   let used=0
   for(let j=0;j<18;j++){
     const f=(t*2.26+j*.472)%1,u=.137+(j*.378)%.704
     const y=lerp(A.y,B.y,u)-.14-.71*f*f
     if(y<.344)continue
     tmp.position.set(lerp(A.x,B.x,u)+.031*sin(7*j),y,.669+.082*cos(11*j))
     tmp.scale.set(1,1.6+2.3*f,1);tmp.updateMatrix()
     flecks.setMatrixAt(used++,tmp.matrix)
   }
   flecks.visible=used>0;flecks.count=used;flecks.instanceMatrix.needsUpdate=true
 }
 return {base,update,tips,wet}
}

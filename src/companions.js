import {T,Shapes,v,K,style,group,paint,organic,rand,TAU,PI,abs,cos,sin,G,S,min,max,lerp,yarn} from './kit.js'

// Several lengths of guard hair run over the soft coat. Coordinates are
// stable local positions, with a separate longitudinal field on the legs.
export const shortCoat=style('honey',{vertexColors:true,roughness:.894,side:T.DoubleSide},
 {peltT:{value:yarn}},'',`
 vec3 p=vRest;
 vec2 band=vec2(p.x+.412*p.y+.416*p.z,p.y-.37*p.z);
 float wave=texture2D(peltT,band*.093).g;
 float underfur=texture2D(peltT,p.xz*.093+p.yy*.053).g;
 vec2 f=vec2(p.x+.094*p.y,p.z-.68*p.y);
 f+=vec2(.0017,.0031)*(wave-.5);
 float rough=texture2D(peltT,vec2(2.824*f.x,.371*f.y)).g;
 float streak=texture2D(peltT,vec2(1.487*band.x,.567*band.y)).g;
 diffuseColor.rgb*=.873+.254*wave+.365*(underfur-.5)+.573*(rough-.5)+.564*(streak-.5);

`,'uniform sampler2D peltT;',`
 float scatter=1.-abs(dot(normal,normalize(vViewPosition)));
 outgoingLight=outgoingLight*.908+diffuseColor.rgb*vec3(1.,.948,.827)*(.081+.337*scatter*scatter);
`)
export const featherCoat=style('nacre',{vertexColors:true,roughness:.746,side:T.DoubleSide},
 {peltT:{value:yarn}},'fan0=uv;',`
 float f=clamp(2.*fan0.x-1.,-1.,1.);
 float shaft=(1.-smoothstep(.028,.089+fwidth(f),abs(f)));
 float bend=fan0.y-.176*abs(f)-.083*f*f;
 float limit=1.-smoothstep(.008,.088,fwidth(bend));
 float veins=texture2D(peltT,vec2(bend*.609,.05*f)).g;
 float lines=sin(217.37*bend)*.061*limit;
 float tuft=1.-.253*pow(abs(f),4.);
 diffuseColor.rgb*=tuft*(.994+.317*(veins-.5)+lines+.11*shaft);

`,'uniform sampler2D peltT;varying vec2 fan0;',`
 float specFeather=pow(max(.0,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
 float emerald=1.-smoothstep(.007,.05,diffuseColor.r);
 vec3 sheen=mix(diffuseColor.rgb*vec3(.27,.211,.16),vec3(.001,.037,.029),emerald);
 outgoingLight+=sheen*(.109+specFeather*(.361+.46*veins));
`)
const bakeFan=featherCoat.onBeforeCompile
featherCoat.onBeforeCompile=sh=>{
 bakeFan(sh)
 sh.vertexShader='varying vec2 fan0;\n'+sh.vertexShader
 // The centre of a multisample pixel can be well outside a feather.
 // Interpolate at a covered sample for thin tips and overlapping barbs.
 for(const side of ['vertex','fragment']){
   const key=side+'Shader',chunk='color_pars_'+side
   sh[key]=sh[key].replace('#include <'+chunk+'>',T.ShaderChunk[chunk])
      .replace(/varying (vec[234]) (fan0|vColor|vRest);/g,'centroid varying $1 $2;')
 }
 sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
   if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=vec3(.122,.063,.021);
   outgoingLight=clamp(outgoingLight,vec3(0.),vec3(4.));
   #include <opaque_fragment>`)
}

// A single sweep connects the upper limb, carpus/hock and foot. Guide
// points are driven by the same ground contacts as the IK solver.
export function dogLeg(root,side,front,red,cream,earth,dark){
 const pad=group(root),toes=new Shapes(),nails=new Shapes()
 const tawny=cream.clone().lerp(earth,dark?.51:.158)
 const foot=tawny.clone().multiplyScalar(.797)
 toes.ball(v(0,.004,.009),[.032,.023,.037],tawny,16,11)
 for(let k=0;k<4;k++){
   const x=k-1.5,z=.043-.006*x*x
   toes.ball(v(x*.014,-.004,z),[.0107,.0163-.0011*x*x,.0198],tawny.clone().multiplyScalar(.95+.034*x),11,8)
   nails.tube(t=>v(x*(.014+.001*t),-.007-.008*t*t,z+.015+.009*t),t=>.00374*(1-.83*t),0x4b3b30,6,5)
 }
 toes.ball(v(0,-.012,.024),[.024,.009,.031],foot,14,9)
 toes.bake(pad,shortCoat);nails.bake(pad,paint)
 // Radius across and along the plane of flexion. A strip of fur trails
 // the elbow. The tendon, wrist, and pastern have separate cross sections.
 const shape=front?
  [[.026,.039],[.051,.068],[.06,.076],[.056,.061],[.041,.049],[.033,.042],
   [.031,.036],[.028,.031],[.022,.025],[.021,.023],[.023,.026],[.021,.025],[.021,.023],[.025,.029],[.022,.025]]:
  [[.024,.038],[.06,.078],[.072,.091],[.067,.088],[.057,.072],[.049,.061],
   [.045,.056],[.038,.048],[.029,.039],[.024,.032],[.023,.028],[.02,.023],[.018,.021],[.021,.022],[.024,.024]]
 const curve=Array.from(shape,()=>v()),n=16,m=(curve.length-1)*2,skin=new Shapes()
 const basis=[],V=v(),U=v()
 const path=new T.CatmullRomCurve3(curve,false,'catmullrom',.482)
 const widths=shape.map(([x,y])=>v(x,y,0))
 const section=new T.CatmullRomCurve3(widths,false,'catmullrom',.51)
 const darkSide=red.clone().lerp(earth,.47)
 for(let j=0;j<=m;j++){
    const C=section.getPoint(j/m)
    basis.push({c:v(),r:C,items:[],tangent:v()})
 }
 skin.grid(n,m,(u,t,i,j)=>{
    const theta=TAU*u,back=cos(theta),q=sin(theta)
    let k=.667+(dark?.107:0)+(front?-.102:.024)+.057*back-.036*sin(4*theta+side)
    const white=S(k-.088,k+.076,t)
    const c=darkSide.clone().lerp(red,.87*S(.054,.4,t)).lerp(tawny,white)
    basis[j].items.push([q*basis[j].r.x,back*basis[j].r.y])
    return [v(),c,.812+.131*q*side+.128*S(-1,.3,back)-.076*G(t-.396,.071)]
 },tawny,true)
 const leg=skin.bake(root,shortCoat),g=leg.geometry,P=g.attributes.position,N=g.attributes.normal
 P.setUsage(T.DynamicDrawUsage);N.setUsage(T.DynamicDrawUsage)
 leg.frustumCulled=false
 function move(start,elbow,wrist,end){
    V.copy(start)
    curve[0].copy(V).add(U.set(-.036*side,.061,front?-.028:.013))
    curve[1].copy(V).add(U.set(-.015*side,.039,front?-.019:.01))
    curve[2].copy(V).lerp(elbow,.074).add(U.set(-.004*side,.004,front?-.006:.004))
    curve[3].copy(V).lerp(elbow,.386)
    curve[4].copy(V).lerp(elbow,.728)
    curve[5].copy(elbow)
    curve[6].copy(elbow).lerp(wrist,.158)
    curve[7].copy(elbow).lerp(wrist,.373)
    curve[8].copy(elbow).lerp(wrist,.689)
    curve[9].copy(elbow).lerp(wrist,.898)
    curve[10].copy(wrist)
    curve[11].copy(wrist).lerp(end,.209)
    curve[12].copy(wrist).lerp(end,.583)
    curve[13].copy(end).add(U.set(0,.011,.003))
    curve[14].copy(end).add(U.set(0,.003,.006))
    for(let j=0;j<=m;j++)path.getPoint(j/m,basis[j].c)
    for(let j=0;j<=m;j++){
      const row=basis[j],c=row.c,b=basis[max(0,j-1)].c,a=basis[min(m,j+1)].c
      const y=b.y-a.y,z=a.z-b.z,L=Math.max(.0001,Math.hypot(y,z))
      // A minimum vertical component keeps the inner bend from collapsing.
      const dz=.612*z/L,dy=Math.sqrt(1-dz*dz)
      for(let i=0;i<=n;i++){
         const [w,d]=row.items[i]
         P.setXYZ(j*(n+1)+i,c.x+w,c.y+d*dz,c.z+d*dy)
      }
    }
    P.needsUpdate=true;g.computeVertexNormals()
    for(let j=0;j<=m;j++){
       const a=j*(n+1),b=a+n
       V.fromBufferAttribute(N,a).add(U.fromBufferAttribute(N,b)).normalize()
       N.setXYZ(a,V.x,V.y,V.z);N.setXYZ(b,V.x,V.y,V.z)
    }
    if(!g.boundingSphere)g.boundingSphere=new T.Sphere(v(0,.248,0),.771)
 }
 return {side,front,pad,leg,move}
}

const undercoat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
export function brushTail(tail,red,earth,cream,dark){
 const R=rand(dark?919:47),brush=new Shapes(),nap=new Shapes()
 const path=new T.CatmullRomCurve3([
   v(0,-.018,0),v(.009,.006,-.064),v(.027,.061,-.123),v(.036,.134,-.131),
   v(.061,.19,-.077),v(.084,.207,-.004),v(.091,.184,.079),v(.086,.152,.137),v(.067,.129,.17)
 ])
 const axis=v(1,0,0)
 function sample(t){
   const p=path.getPoint(t),u=path.getTangent(t),b=u.clone().cross(axis).normalize(),a=b.clone().cross(u).normalize()
   return {p,u,a,b}
 }
 const radius=t=>(.028+.013*S(0,.33,t)+.012*G(t-.644,.176))*(1-.97*t**8)
 const dye=(t,theta)=>earth.clone().lerp(red,.853*S(.14,.672,t)).lerp(cream,(dark?.641:.84)*S(.49,.88,t+.131*cos(theta-1.)+.061*sin(3.3*theta)))
 const rows=Array.from({length:41},(_,j)=>sample(j/40))
 brush.grid(24,40,(q,t,i,j)=>{
   const theta=q*TAU,{p,a,b}=rows[j],r=radius(t)
   return [p.clone().addScaledVector(a,r*cos(theta)).addScaledVector(b,r*sin(theta)),dye(t,theta),.833+.147*sin(theta+1.23)+.08*cos(54*q)]
 },earth)
 brush.bake(tail,shortCoat)
 for(let j=0;j<2140;j++){
   const t=R(.04,.978),q=R(0,TAU),{p,u,a,b}=sample(t),r=radius(t)
   const front=a.multiplyScalar(cos(q)).addScaledVector(b,sin(q))
   const cross=front.clone().cross(u)
   const start=p.addScaledVector(front,r-.002)
   const width=R(.00053,.00197),length=R(.015,.059)*(.56+.58*S(.13,.61,t))
   const c=dye(t+R(-.129,.113),q).multiplyScalar(R(.72,1.197))
   const r0=R(.005,.019),swing=R(-.007,.007)
   nap.grid(1,2,(x,w)=>{
      const point=start.clone().addScaledVector(u,w*length).addScaledVector(front,w*r0+.006*sin(w*PI)).addScaledVector(cross,swing*w+(2*x-1)*width*(1-.982*w))
      return [point,c,.762+.316*w]
   },c)
 }
 return nap.bake(tail,undercoat)
}

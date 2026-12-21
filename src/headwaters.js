import {T,v,K,S,G,min,max,sin,cos,PI,TAU,rand,group,Shapes,style} from './kit.js'
import {stand} from './grove.js'
import {dawnSky} from './dawn-light.js'

// The original landscape is a rectilinear plate, never a 360-degree sky.
// Both the skydome and the non-planar portion of the reflection use the
// same world direction. Neither colour nor noise depends on the atan seam.
export const airLight=`
uniform float isCreek;
uniform vec3 firstLight;
vec3 skyTint(vec3 ray,sampler2D rng){
  float h=clamp(ray.y,0.,1.);
  vec2 x=ray.xz/(h+.161)*vec2(.593,.773);
  float rough=textureLod(rng,x*.647+.21,4.16).r;
  vec2 drift=x+vec2(.217*rough,.164*rough);
  float wave=textureLod(rng,drift*1.24,3.93).r;
  float roll=textureLod(rng,drift*vec2(2.31,3.64)+.067,3.87).r;
  float strand=textureLod(rng,drift*vec2(3.77,7.14)-.022,2.96).r;
  float grain=textureLod(rng,drift*vec2(8.56,15.8)+.409,2.79).r;
  float noise=.302*rough+.336*wave+.19*roll+.109*strand+.063*grain;
  float beam=max(0.,dot(ray,normalize(vec3(-.387,.464,-1.))));
  float halo=pow(beam,7.);
  vec3 zenith=mix(vec3(.248,.476,.647),vec3(.329,.531,.623),isCreek);
  vec3 horizon=mix(vec3(.973,.917,.826),vec3(.906,.919,.869),isCreek);
  vec3 base=mix(horizon,zenith,1.-exp(-2.59*max(.0,h-.044)));
  float mass=smoothstep(.509,.575,noise+.014*(1.-h)-.031*h);
  vec3 cloud=mix(vec3(.992,.953,.881),vec3(.567,.693,.739),smoothstep(.536,.606,noise)*(.372+.587*h));
  cloud+=vec3(.9,.751,.58)*(roll-.507)*.477;
  cloud+=vec3(.21,.154,.109)*halo*(1.-smoothstep(.486,.617,noise));
  base=mix(base,cloud,mass*smoothstep(.0,.19,h)*.977);
  base+=vec3(1.,.762,.436)*(.218*halo+.391*pow(beam,58.)+.881*pow(beam,393.));
  return mix(horizon,base,smoothstep(-.021,.147,ray.y));
}
vec3 scenery(vec3 ray,sampler2D plate,sampler2D rng){
  vec3 base=skyTint(ray,rng);
  if(isCreek>.5){
    // Only the cloud bank is used above the navigable stream. A Cartesian
    // projection also stays continuous when the boat spins through north.
    vec2 cloudUV=vec2(.562-.298*ray.x+.036*ray.z,.719+.463*ray.y);
    float fade=smoothstep(.071,.237,ray.y)*(1.-smoothstep(.822,.999,cloudUV.y));
    vec3 veil=texture2D(plate,clamp(cloudUV,vec2(.184,.697),vec2(.875,.999))).rgb;
    ${dawnSky}
    return mix(base,mix(veil,vec3(.78,.839,.87),.14),fade*.722);
  }
  if(ray.z>=.0||ray.y>.661)return base;
  float rad=atan(ray.x,-ray.z);
  float lat=asin(clamp(ray.y,-1.,1.));
  vec2 coord=vec2(.458+.381*rad,.391+lat*.962);
  float f=smoothstep(.004,.102,coord.x)*(1.-smoothstep(.88,.997,coord.x));
  f*=smoothstep(-.25,.07,coord.y)*(1.-smoothstep(.837,1.,coord.y));
  if(f<.001)return base;
  vec3 hill=texture2D(plate,clamp(coord,.001,.999)).rgb;
  hill*=mix(vec3(.907,.952,.98),vec3(1.),smoothstep(.291,.51,coord.y));
  float strand=texture2D(rng,vec2(rad*.377,lat*3.481)).r;
  float veil=1.-smoothstep(.277,.47,coord.y+.09*(strand-.5));
  return mix(base,mix(hill,vec3(.712,.743,.703),veil*.56),f);
}`

export const channel=z=>3.5*sin(z*.122)+6.54*S(49,69,z)-16.79*S(65,92,z)+9.72*S(89,115,z)
export const bankEdge=(z,side)=>4+.47*sin(z*.65)+S(42,54,z)*(.394*sin(.493*z+2*side)+.77*sin(.158*z-.97*side)+.083*cos(1.177*z))
export function terrace(z,l,side){
 const cusp=S(2.9,12,l),b=S(42,56,z)
 const first=-.34+min(l,1.65)*.83+max(0,l-5)*(.64+.27*cos(z*.43)+.16*sin(z*1.4))
 const toe=-.344+.819*min(l,1.66)-.26*S(.53,1.51,l)
 const shelf=toe+.129*cos(.799*z-l*.831+side)*S(.3,1.151,l)+.229*sin(.336*z+l*.461)*S(1.,4.,l)
 const grade=cusp*(.354+.137*sin(z*.3+side*2.5)+.096*sin(z*.59+.27*l)+.041*cos(.477*l-z))*max(0,l-1)
 const hill=G(z-(side>0?71:63),7.8)*S(1.29,8.1,l)*(side>0?2.56:1.713)
 return first*(1-b)+b*(shelf+hill+grade+.049*cos(l*3.1-z*1.9))
}

// Beyond the navigable reach, the channel snakes behind overlapping
// outcrops. All silhouettes and the water's edge are world-space meshes.
export function headwaters(creek,noise,stone,lichen){
 const random=rand(532601)
 const groupRear=group(creek);groupRear.name='溪回山合'
 const trees=stand(groupRear,29716)
 const backs=new Shapes(),ledges=new Shapes(),shore=new Shapes(),spires=new Shapes()
 const pale=K(0x829793),dark=K(0x344b42),grass=K(0x61714a)
 function field(a,x){
   return .417*sin(1.319*x+a)*sin(.547*x-.681*a)+.129*sin(4.16*x-a*1.44)*cos(1.483*x+.29*a)+.083*sin(7.344*x+4.19*a)+.185*cos(.619*x+2.617*a)
 }
 // Irregular high limestone folds with bands of valley fog on the lower slopes.
 for(let k=0;k<3;k++){
  const scale=[1,1.47,2.13][k],start=[55,82,127][k],fall=[.34,.18,.09][k]
  
  const position=(u,t)=>{
    const a=(u-.5)*2.72
    const p=field(7.127*k,22*a+.179)
    let profile=18+12*cos(4.2*a+.27+k*2.2)+7.7*cos(a*8.17+1.66*k)+6.51*p+1.88*field(a*59,47*a+2*k)
    profile+=12*G(a+.18*k-.7,.122)
    if(k===0)profile=14.8+6.1*cos(6.31*a-.98)-8.3*G(a-.273,.328)+3.18*p+2.3*field(17*a,7*a)
    // Leave space between the two lower shoulders. The higher passes
    // must still be legible in the small patch of sky between the trees.
    const ridges=[.31*profile+7.1+7.21*G(a-.187,.099)+4.7*G(a+.347,.13),
       14.93+.298*profile+7.8*G(a+.138,.083)+4.41*G(a-.131,.076)+6.71*G(a-.362,.097),
       18.86+.276*profile+9.48*G(a-.049,.089)+6.7*G(a+.229,.14)]
    const high=ridges[k]+2.766*p+2.163*field(a*9.16,51*a+2*k)+1.01*field(a*9.01,149*a)+.47*field(29*a,364*a)
    
    const z=37+(start+scale*(4.53*sin(11.63*a+2.23*k)+3.61*field(17*k,a*37+t*1.9)+2.13*p+7.06*t))*cos(a)
    const x=-3+(start+scale*(2.38*sin(16.274*a)+2.46*field(k,a*17+1.23*t)+8.45*t))*sin(a)
    return v(x,scale*high*t-2.6,z)
  }
  backs.grid(557,24,(u,t)=>{
    let point=position(u,t)
    let m=S(1.01,.23,t),tone=K([0x3d5243,0x486059,0x526772][k])
    const rock=.388+.29*sin(37*u+.58*k)+.343*field(17*u,t)
    tone.lerp(K(0x818378),.63*S(.41,.71,rock))
    tone.multiplyScalar(.744+.236*t+.253*field(8.47*t,u*111)+.103*sin(u*531+t*9.22))
    tone.lerp(K(0xcfdbd4),.042+fall*m*m+.034*sin(u*13.18))
    return [point,tone]
  },dark)
  // Broken treelines. Culled with this bank when the camera faces the cave.
  for(let i=0;i<(k===0?113:65);i++){
    let u=random(.15,.85),t=random(.84,1.)
    const pt=position(u,t),s=random(.721,2.379)*scale
    trees.tree(pt.x,pt.y-.76,-pt.z,s+.68,.48*s,0x4d6351,.49)
  }
 }
 // Shafted side light and a low layer of pale blue vapour, continuous
 // across ridge surfaces and tree tips. No image of a valley in the gap.
 const ridgeMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const depthTone=(mat,wood=false)=>{
    mat.fog=false
    mat.customProgramCacheKey=()=>wood?'cedars above the creek':'high pass'
    mat.onBeforeCompile=sh=>{
       sh.uniforms.humid={value:noise}
       sh.vertexShader='varying vec3 reach;\n'+sh.vertexShader.replace('#include <begin_vertex>','reach=position;\n#include <begin_vertex>')
       sh.fragmentShader='varying vec3 reach; uniform sampler2D humid;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 q=reach;
          float farOff=length(cameraPosition-q);
          float range=max(.0,farOff-13.);
          vec2 slope=vec2(.022*(q.x+.61*q.z),.037*q.y+.014*q.z);
          float flake=texture2D(humid,slope*vec2(1.,.43)).r;
          float outcrop=texture2D(humid,slope*vec2(4.1,1.72)+.099*flake).r;
          float light=smoothstep(.419,.663,flake+.419*(outcrop-.461));
          float grit=smoothstep(.27,.629,texture2D(humid,2.91*slope).r);
          float edge=smoothstep(.38,.713,texture2D(humid,.443*slope).r+.171*(outcrop-.59));
          vec3 fog=mix(vec3(.432,.551,.626),vec3(.818,.775,.655),.604*edge);
          float veil=1.-exp(-.00769*range);
          vec2 uv=vec2(.0089*(q.x-.437*q.z),.071*q.y+.014*q.z);
          float vapour=texture2D(humid,uv).r+.331*texture2D(humid,2.11*uv).r;
          float bank=(1.-smoothstep(.077,.213,q.y/max(11.,range)+.21*(vapour-.66)));
          float h=(q.y-.164*range+7.87*(vapour-.713))/(1.1+.021*range);
          float wisp=exp(-h*h);
          veil+=(1.-veil)*smoothstep(6.,44.,range)*(.229*bank+.221*wisp+.11*edge*light);
          vec3 bright=mix(vec3(.639,.783,.846),vec3(1.714,1.496,1.017),light);
          outgoingLight*=mix(vec3(1.),bright*(.724+.367*grit),.98*smoothstep(9.,37.,range));
          // Near trees share the dark, damp shade of the toe of the bank.
          ${wood?`float distanceFade=smoothstep(14.,53.,range);
          veil*=.373+.627*distanceFade;
          outgoingLight*=mix(vec3(.863,.888,.864),vec3(1.),distanceFade);`:''}
          outgoingLight=mix(outgoingLight,fog,clamp(veil,.0,.89));
          #include <opaque_fragment>`)
    }
 }
 depthTone(ridgeMat)
 const ridge=backs.bake(groupRear,ridgeMat)
 ridge.name='雾岭';ridge.userData.read='bank'
 // The tall river rock and small shingle use the same limestone as the
 // cave, but the lower face stays wet and partly covered with lichen.
 function rock(x,z,base,sx,h,sz,turn,small=false){
   const col=K(small?0xb7a796:0x918678)
   const phase=random(0,TAU)
   const run=random(-.451,.439),slope=random(-.221,.469)
   const n=small?9:37,m=small?4:26
   ;(small?shore:ledges).grid(n,m,(u,t)=>{
     const a=TAU*u,c=cos(a),d=sin(a)
     const section=.68+.11*sin(3*a+phase)+.058*sin(7*a+phase*5)+.037*sin(2*phase+11*a-1.331*t)
     const shape=(.95+.084*sin(17*t+phase)+.026*cos(t*54+a*4))*Math.pow(max(.00001,sin(PI*t)),.207)
     const fracture=.065*sin(12.126*t+phase*5.3+1.86*c)+.061*cos(8.316*t+.52*phase+5.13*d)
     const rough=field(35.1*t+4.88*phase,11.8*c+10.836*d)
     const scale=shape*(section+fracture+.083*rough)*(1.134-.286*t)
     const X=(Math.sign(c)*Math.pow(abs(c),.733)*scale+t*run)*sx
     const Z=(Math.sign(d)*Math.pow(abs(d),.733)*scale+t*slope)*sz
     let y=base+h*(t-.061+.051*cos(a*4+phase)*shape+.102*c*shape+.035*rough)
     const moss=S(.68,.927,t)*.58+.119*sin(a*3.1+t*9)
     const hue=col.clone().lerp(grass,max(0,moss)).multiplyScalar(.83+.173*t+.095*field(7*c,t*13))
     return [v(x+X*cos(turn)-Z*sin(turn),y,z+Z*cos(turn)+X*sin(turn)),hue]
   },0x908275)
 }
 const {abs}=Math
 for(let side of [-1,1]){
   const base=side<0?64.08:74.1
   for(let j=0;j<30;j++){
     let z=random(53.6,88.1)
     if(j<6)z=base+random(-3.11,3.83)
     const l=random(1.7,8.59)
     const x=channel(z)+side*(bankEdge(z,side)+l)
     const f=G(z-base,5.147)
     const sc=random(.681,1.61)
     let h=(2.23+f*2.51)*sc
     rock(x,z,-1.05,sc*random(1.7,3.26),h,sc*random(1.8,4.15),random(-1,1))
   }
   for(let i=0;i<221;i++){
     const z=random(44.683,86.1)
     const l=random(-.63,1.19),X=channel(z)+side*(bankEdge(z,side)+l)
     const s=.136+random()**3*.78
     rock(X,z,min(.378,terrace(z,l,side))-.094,s*1.14,s*random(.593,1.28),s*1.6,random(-1.1,1.1),true)
   }
   // Close peaches end in the inside corner. The darker woodland starts
   // above the bend, separated from the orchard by the stream and scree.
   for(let n=0;n<151;n++){
     let z=random(48,95),l=random(4.8,24.7)
     const low=l<5.36&&z<72.42
     const x=channel(z)+side*(bankEdge(z,side)+l),y=terrace(z,l,side)
     const pink=low||l<9.4&&z<63&&random()>.66
     let col=(pink?[0xaa6e65,0xd08278,0xad6466,0xe19583]:[0x4f694c,0x687347,0x466453,0x82915a])[random(0,4)|0]
     let h=low||z<58?random(.916,2.57):random(2.13,6.342)
     trees.tree(x,y-.186,-z,h,h*random(.267,.459),col,.886)
   }
   for(let i=0;i<258;i++){
     let z=random(43.,78.6),l=random(.688,4.328)
     const x=channel(z)+side*(bankEdge(z,side)+l),y=terrace(z,l,side)-.11
     let h=random(.22,.699)
     const pat=K(i%6?0x698342:0x8c8a38).multiplyScalar(random(.58,1.12))
     for(let k=0;k<6;k++){
       const a=TAU*random(),s=h*random(.6,1.251)
       spires.grid(1,3,(u,t)=>{
         const r=(u-.5)*(1.01-t)*.065,lean=s*(.2*t+.667*t*t)
         return [v(x+cos(a)*lean+r*sin(a),y+s*(1.092*t-.458*t*t),z+sin(a)*lean-r*cos(a)),pat,.39+.86*t]
       },pat)
     }
   }
 }
 // Scrub along the steep return bank partly hides the bare scree
 // beneath the high trees. The near edge follows the exact bank profile.
 const thicket=rand(14355)
 for(const side of [-1,1])for(let j=0;j<356;j++){
    const z=thicket(47.37,77.91),l=thicket(3.64,16.58)
    if(l<6.9&&z<54)continue
    const x=channel(z)+side*(bankEdge(z,side)+l)
    const h=thicket(.568,2.67)*(.61+.245*S(3.8,11.,l)+.18*sin(x+z*.571))
    const col=[0x653f2c,0x314737,0x4c5d2b,0x505a35,0x52633a,0x44573e,0x524124,0x7b7536][Math.floor(thicket(1,7.99))]
    trees.tree(x,terrace(z,l,side)-.18,-z,h,h*thicket(.391,.658),col,.72)
 }
 const rockMat=style('damp cliff',{color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.966},
  {crag:{value:stone.map},lichen:{value:lichen.map},grit:{value:noise}},'',
 `
    vec3 N=abs(normalize(cross(dFdx(vRest),dFdy(vRest))));
    vec3 weights=pow(N,vec3(3.));weights/=max(.001,weights.x+weights.y+weights.z);
    vec3 a=vRest*.431;
    vec2 cut=vec2(.293*vRest.x+.194*vRest.z,.439*vRest.y+.078*vRest.x+.069*vRest.z);
    float lm=texture2D(grit,cut*.517).r;
    float rough=texture2D(grit,cut*1.081).r;
    float grain=texture2D(grit,cut*3.061).r;
    float seam=abs(fract(6.4*cut.y+lm*1.367+.225*rough)-.53);
    float marks=1.-smoothstep(.015,.085,seam);
    vec3 strata=texture2D(crag,a.xy).rgb*weights.z+texture2D(crag,a.yz).rgb*weights.x+texture2D(crag,a.xz).rgb*weights.y;
    float wet=smoothstep(.173,.831,vRest.y);
    vec3 moss=texture2D(lichen,a.xz*.871+a.yy*.411).rgb;
    float mossClump=smoothstep(.503,.597,.477*lm+.31*rough+.22*grain+.104*N.y-.078);
    float chips=smoothstep(.298,.686,grain+.42*rough-.192);
    vec3 granite=mix(vec3(.171,.207,.216),vec3(.613,.631,.636),chips)*(.427+2.673*strata);
    vec3 tuft=(vec3(.097,.108,.014)+vec3(.86,1.366,.68)*moss)*(.578+.78*chips);
    float damp=smoothstep(.216,.536,vRest.y-.144*grain);
    float fault=1.-smoothstep(.017,.069,abs(lm-.561+.41*(rough-.47)));
    float scaleChip=.78+.357*grain+.221*smoothstep(.212,.676,rough);
    granite*=scaleChip*(1.-.177*fault*(1.-marks));
    diffuseColor.rgb*=mix(granite,tuft,mossClump)*(.424+.265*wet+.384*damp)*(.657+.594*rough+.215*grain)*(1.-.268*marks);
    diffuseColor.rgb+=vec3(.023,.017,.007)*smoothstep(.641,.726,grain)*wet;
 `,'uniform sampler2D crag,lichen,grit;','outgoingLight+=vec3(.006,.008,.0115)*(.31+lm);')
 const wall=ledges.bake(groupRear,rockMat);wall.castShadow=true
 const shingle=shore.bake(groupRear,rockMat)
 const blades=spires.bake(groupRear,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 for(const b of [wall,shingle,blades])b.userData.read='bank'
 const foliage=groupRear.children.length
 trees.finish()
 for(const tree of groupRear.children.slice(foliage)){
   depthTone(tree.material,true)
   tree.userData.read='bank'
 }
 return groupRear
}

// Integrate the visible part of a low bank of mist along the view ray.
// The depth tested end point keeps it behind the closest boat, boughs
// and shore rocks. Positions and noise are fixed in the world.
export const creekMist=`
 if(streamView>.5 && z>5.34 && pinhole.z>12.){
    vec4 clipPos=toWorld*vec4(u*2.-1.,texture2D(depthT,u).x*2.-1.,1.);
    vec3 deltaW=clipPos.xyz/max(.00001,clipPos.w)-pinhole;
    float rangeW=length(deltaW);
    vec3 ray=deltaW/rangeW;
    if(ray.z>.111){
      float limit=min(78.,rangeW);
      float begin=max(5.,(46.2-pinhole.z)/ray.z);
      float lengthW=max(.0,limit-begin);
      float od=0.,warm=0.;
      for(int idx=0;idx<6;idx++){
         float distanceW=begin+lengthW*((float(idx)+.5+.386*(f-.5))/6.);
         vec3 p=pinhole+distanceW*ray;
         vec2 uvCloud=vec2(.037*p.x+.018*p.z-.0017*flowClock,.063*p.y+.023*p.z);
         float mist=textureLod(tide,uvCloud,3.24).r;
         float curl=textureLod(tide,uvCloud*2.814+vec2(.0028*flowClock,.24),2.3).r;
         float layer=mix(.29,1.,smoothstep(.382,.644,mist+.299*(curl-.5)));
         float k=(p.y-1.66+1.23*(mist-.47)+.53*(curl-.52))*.523;
         float density=exp(-k*k)*layer*smoothstep(46.1,59.3,p.z)*(1.-smoothstep(68.,83.,p.z));
         od+=density;
         float beam=p.x+.61*p.y-.186*(p.z-54.)+4.8;
         warm+=density*(.437+.326*sin(1.44*beam+1.82*mist)+.192*curl);
      }
      float opacity=1.-exp(-.0179*od*lengthW/6.);
      vec3 fog=mix(vec3(.344,.469,.512),vec3(.824,.716,.481),warm/max(.01,od));
      col=mix(col,fog,min(.41,opacity)*smoothstep(.109,.56,ray.z)*smoothstep(12.,23.,pinhole.z));
    }
 }
`

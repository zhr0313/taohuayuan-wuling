import {T,v,mesh,group,clamp,lerp,cos,sin,min,max,exp,S,catalog} from './kit.js'

// The lid and the light both move relative to the iris. Evaluate each in
// its own coordinate system. Socket distances and pupil diameters are in mm.
const vertexShader=`
uniform mat3 socket;
varying vec3 ball;
varying vec3 orbit;
varying vec3 V;
varying vec3 viewLocal;
varying vec3 N;
void main(){
 vec4 mv=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*mv;
 ball=position*1000.;
 orbit=socket*ball;
 V=-mv.xyz;
 N=normalMatrix*position;
 viewLocal=V*normalMatrix;
}
`
const fragmentShader=`
uniform vec2 margins[11];
uniform vec4 shade;
uniform float side;
uniform float pupil;
uniform float closure;
uniform float room;
varying vec3 ball;
varying vec3 orbit;
varying vec3 V;
varying vec3 viewLocal;
varying vec3 N;

float g(float a,float w){float s=a/w;return exp(-s*s);}
float gauss2(vec2 q){return exp(-dot(q,q));}
float radial(vec2 r0,vec2 a,vec2 spread){return gauss2((r0-a)/spread);}

void main(){
 float bank=clamp(5.+side*orbit.x/2.934,.0,9.999);
 int j=int(floor(bank));
 vec2 rim=mix(margins[j],margins[j+1],fract(bank));
 float top=rim.x-orbit.y;
 float floorY=orbit.y-rim.y;
 float ease=smoothstep(-.51,4.36,top);
 float cover=smoothstep(-.98,1.26,min(top,floorY));
 vec3 view=normalize(V),n=normalize(N);
 vec3 sv=normalize(viewLocal);
 // Parallax beneath the curved, transparent front. Slightly enlarge the
 // dark rim when viewing the iris at an angle, with a warmer lower stroma.
 vec2 xy=ball.xy-.827*sv.xy;
 float r=length(xy);
 float theta=atan(xy.y,xy.x);
 float pixel=clamp(.709*length(fwidth(xy)),.036,2.81);
 float thetaFine=1.-smoothstep(.15,.571,pixel);
 float limbus=shade.x;
 float t=clamp((r-pupil)/max(.47,limbus-pupil),0.,1.);
 float inner=sin(theta*19.+1.71*sin(theta*5.+.61)+shade.z);
 float dots=sin(47.*theta+.41*r+2.36*inner);
 float grain=.49+.211*inner+.116*dots+.12*sin(27.*theta-.92*r+inner);
 grain+=thetaFine*(.18*sin(107.*theta+dots+.72*inner)+.115*cos(64.*theta-.717*r));
 float collarette=g(t-.28-.081*inner-.034*dots,.12);
 float rays=.64+.463*grain+.352*collarette+.31*sin(t*3.1416);
 vec3 honey=vec3(.052,.029,.015)*shade.y*rays;
 vec3 dark=vec3(.012,.006,.0041);
 vec3 stroma=mix(dark,honey,.35+.535*grain);
 float low=clamp(.47-.62*xy.y/limbus,0.,1.);
 stroma*=.34+low*low*1.06;
 stroma+=vec3(.023,.0122,.0052)*g(t-.46,.437)*low*(.79+.3*inner);
 stroma+=vec3(.012,.004,.001)*g(t-.086,.128);
 stroma*=1.-.73*smoothstep(.667,1.,t);
 stroma=mix(vec3(.0021,.00115,.001),stroma,smoothstep(pupil-.071-.52*pixel,pupil+.13+.52*pixel,r));
 // Scleral colour is restrained in the orbital corners. The caruncle and
 // the last fraction of a millimetre under the upper lid stay in shadow.
 float caruncle=smoothstep(8.26,12.56,-orbit.x*side);
 float corner=smoothstep(.44,1.,abs(orbit.x)/14.8);
 vec3 ivory=mix(vec3(.219,.209,.198),vec3(.194,.092,.087),.797*caruncle+.232*corner);
 // Shallow blue-grey limbus and the red return from each tear duct.
 // Both are softened over the surface footprint of the current pixel.
 float fringe=g(r-limbus-.118,.29+.49*pixel);
 ivory=mix(ivory,vec3(.052,.069,.088),fringe*.42);
 float lining=g(floorY-.223,.249+.316*pixel)*corner;
 ivory*=1.-vec3(.03,.176,.169)*lining;
 ivory*=1.-.335*corner-.144*smoothstep(5.,10.,r);
 float disc=1.-smoothstep(limbus-.39-.47*pixel,limbus+.071+.53*pixel,r);
 vec3 c=mix(ivory,stroma,disc);
 c*=mix((.174+.826*ease)*(.44+.56*cover)*(.72+.28*smoothstep(.0,2.21,floorY)),
   (.495+.505*ease)*(.684+.316*cover),disc);
 c*=.96-.167*room;
 c*=1.-.196*smoothstep(.42,1.81,pixel);
 // The reflected farmhouse opening and sky move with the viewer and head,
 // independently of the pupil. Two different-sized light sources.
 float h=clamp(dot(view,n),.0,1.);
 vec3 worldR=reflect(-view,n)*mat3(viewMatrix);
 vec2 mask=worldR.xy;
 float ff=clamp(pixel/17.6,.0,.377);
 float front=smoothstep(-.32,.69,worldR.z);
 // One broad aperture, bisected at the window only indoors. The
 // narrow pin below the sill moves over the pupil during a glance.
 vec3 reflectEye=reflect(-view,n);
 vec2 card=.841*reflectEye.xy+.159*worldR.xy-view.xy*.73;
 float wKey=.061+.949*ff;
 vec2 light=vec2(-.257,.143)+room*vec2(-.038,.042);
 float area=.067/wKey;
 vec2 q=(card-light)/vec2(.139,.073);
 float lattice=.724+.276*smoothstep(.046,.191,abs(q.x+.105));
 float opening=mix(length(q*vec2(.951,.837)),max(abs(q.x),abs(q.y)),room);
 float glass=(1.-smoothstep(.461,1.141+ff*6.,opening))*mix(1.,lattice,room);
 float mainSpot=radial(card,light+vec2(.043,-.008),vec2(wKey,.87*wKey));
 float glimmer=area*(.716*mainSpot+.168*glass);
 glimmer+=.096*area*radial(card,vec2(.354,.105),vec2(wKey*.774,wKey*.628));
 vec3 reflected=vec3(1.,.946,.864)*glimmer;
 reflected+=vec3(.061,.044,.028)*radial(card,vec2(.228,-.36),vec2(.123,.042+ff*.48));
 vec2 irisReflection=xy-.858*sv.xy;
 reflected+=vec3(.066,.071,.079)*radial(irisReflection,vec2(-1.71,1.11),vec2(.614,.445)+pixel*.353)/(1.+.751*pixel);
 float openSky=smoothstep(.018,.247,worldR.y)*(1.-smoothstep(.558,.93,worldR.y));
 float horizon=.31+.69*abs(sin(16.*worldR.x+2.92*worldR.y));
 reflected+=vec3(.59,.83,1.)*openSky*(.036+pow(1.-h,3.)*.165)*(.542+.458*horizon)*(1.-.51*room);
 reflected+=vec3(.038,.022,.011)*radial(mask,vec2(-.022,-.613),vec2(.49,.059+ff))*front;
 // Fluid along the lower margin catches a thin band of light.
 float wet=g(floorY-.179,.119+pixel*.42)*smoothstep(-1.2,1.,top);
 float band=g(orbit.x+2.6,3.61)+.34*g(orbit.x-5.2,2.);
 c+=vec3(.167,.173,.186)*band*wet*(1.-smoothstep(.71,1.47,pixel));
 c+=vec3(.115,.081,.057)*g(floorY-.338,.354+ff)*g(orbit.x-1.28,4.86)
   *smoothstep(.19,3.2,top)*(1.-smoothstep(.42,1.94,pixel));
 c+=reflected*(1.-.842*smoothstep(.53,2.46,pixel))*mix(.21,1.,cover)*(.793+.207*ease)*(1.-.774*smoothstep(.07,.79,closure));
 gl_FragColor=vec4(c,.223);
 #include <colorspace_fragment>
}
`
const shell=new T.SphereGeometry(.01512,48,32)
const rotations=new T.Matrix4()
// Interpolate the actual opposed rims, including all active expression targets.
// Cache edge indices and their weights so no geometries are rebuilt per frame.
function samples(face,ids,side,origin){
 const g=face.geometry,base=g.attributes.position,channels=g.morphAttributes.position
 let map=ids.map(i=>({i,x:side*(base.getX(i)-origin.x)*1000}))
 let table=[]
 for(let j=0;j<11;j++){
   let x=(j-5)*2.934,a=1
   while(a<map.length-1&&map[a].x<x)a++
   const p=map[a-1],q=map[a]
   const w=clamp(0,1,(x-p.x)/max(.00001,q.x-p.x))
   const sample=k=>lerp(k.getY(p.i),k.getY(q.i),w)*1000
   table.push([sample(base)-origin.y*1000,...channels.map(sample)])
 }
 return (slot,out)=>{
   const f=face.morphTargetInfluences
   for(let j=0;j<11;j++){
     const row=table[j];let y=row[0]
     for(let k=0;k<f.length;k++)y+=f[k]*row[k+1]
     out[2*j+slot]=y
   }
 }
}
export function gazePair(skull,face,spec,ex,ey,ez){
 const eyes=[],{id,kid,female,age}=spec
 // The limbus is only just covered by a relaxed lid. Children and older
 // characters keep the different eye proportions of their base mesh.
 const origin=v(0,ey+.00068,ez-.01539)
 const radius=(spec.articulate?(kid?.37:.256):0)+(kid?6.133:female?6.157:6.127)+.093*sin(id*1.686)-.082*age
 const amber=(.862+.168*cos(2.19*id+1.3)+.113*age)
 for(let i=0;i<2;i++){
   const side=i*2-1
   const pivot=group(skull,side*(ex+.00022),origin.y,origin.z)
   const margins=new Float32Array(22)
   const socket=new T.Matrix3()
   const upper=samples(face,catalog.lids.rim[i],side,pivot.position)
   const lower=samples(face,catalog.lids.wet[i],side,pivot.position)
   const uniforms={socket:{value:socket},margins:{value:margins},side:{value:side},
     shade:{value:new T.Vector4(radius,amber,7.381*id+side*.133,age)},pupil:{value:2.959},closure:{value:0},room:{value:0}}
   const mat=new T.ShaderMaterial({name:'cornea',vertexShader,fragmentShader,uniforms})
   const eye=mesh(pivot,shell,mat)
   const update=(b=0,dilation=2.96,indoor=0)=>{
     socket.setFromMatrix4(rotations.makeRotationFromQuaternion(pivot.quaternion))
     upper(0,margins);lower(1,margins)
     uniforms.pupil.value=dilation
     uniforms.closure.value=b
     uniforms.room.value=indoor
     eye.visible=b<.981
   }
   update()
   eyes.push({pivot,eye,side,update})
 }
 return {eyes,origin}
}

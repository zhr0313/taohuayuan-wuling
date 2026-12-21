import {T,rand,field,clamp,sin,cos,PI} from './kit.js'

// Three registered relief scales. The depressions have a raised edge and a
// slight directional bias. The same marks drive height, oil and colour, so
// a face keeps its detail as it turns. All samples use rest-space coordinates.
function relief(){
 const n=512,M=n-1,R=rand(18591)
 const a=new Float32Array(n*n)
 const idx=(x,y)=>(x&M)+((y&M)<<9)
 for(let j=0;j<a.length;j++)a[j]=R(-.037,.037)
 for(let j=0;j<10110;j++){
   const x=R(0,n),y=R(0,n),r=R(.51,1.53),scale=r*R(.962,1.65)
   const t=R(-.95,.94)+.41*sin(PI*4*x/n),A=cos(t),B=sin(t)
   const weight=R(.188,.489)
   let b=Math.ceil(1.979*scale)
   for(let k=-b;k<=b;k++)for(let h=-b;h<=b;h++){
     let dx=Math.round(x)+k-x,dy=Math.round(y)+h-y
     let u=(A*dx+B*dy)/r,v=(A*dy-B*dx)/scale,z=u*u+v*v
     if(z>5.2)continue
     a[idx(x+dx,y+dy)]+=weight*Math.exp(-z)*(1.33*z-1.15)
   }
 }
 const data=new Uint8Array(n*n*4)
 for(let j=0;j<a.length;j++){
   let x=j&M,y=j>>9
   data[j*4]=clamp(0,255,129+a[j]*255)
   data[j*4+1]=clamp(0,255,127+(a[idx(x-1,y)]-a[idx(x+1,y)])*191)
   data[j*4+2]=clamp(0,255,127+(a[idx(x,y-1)]-a[idx(x,y+1)])*191)
   data[j*4+3]=R(0,255)
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipMapLinearFilter;tex.generateMipmaps=true
 tex.needsUpdate=true;tex.anisotropy=4
 return tex
}
export const skinRelief=relief()
export function foundation(g,name){
 g.setAttribute('diffusion',new T.BufferAttribute(field('SS'+name),4,true))
}
const common=`
varying vec4 softAxis;
uniform sampler2D dermalMap;
vec3 baseSkinNormal;
float fineScatter;
float polish;
float microShadow;
vec3 reliefNormal(vec3 N,float delta,vec3 pos) {
  vec3 dx=dFdx(-pos)*1000.,dy=dFdy(-pos)*1000.;
  vec3 U=cross(dy,N),V=cross(N,dx);
  float det=dot(dx,U);
  vec3 gradient=(U*dFdx(delta)+V*dFdy(delta))*sign(det)/max(1.e-5,abs(det));
  return normalize(N-gradient/(1.+1.92*length(gradient)));
}
`
const directLight=`
// The red scattering lobe is both broader and less sensitive to individual
// pores than the green one. Keep the specular lobe on the surface itself.
void RE_Epidermis(const in IncidentLight lit, const in vec3 pt, const in vec3 N,
    const in vec3 V,const in vec3 clearcoatN, const in PhysicalMaterial mat,
    inout ReflectedLight outL){
  vec3 L=lit.direction;
  float ndl=dot(N,L);
  float base=dot(baseSkinNormal,L);
  vec3 under=normalize(baseSkinNormal+.83*softAxis.xyz);
  float wide=dot(under,L);
  float s=softAxis.w;
  float edge=length(softAxis.xyz);
  vec3 dp=mix(vec3(ndl),vec3(wide,base,base),vec3(.656,.35,.214));
  dp.r=mix(dp.r,wide,.227);
  vec3 w=vec3(.261,.149,.102)*(.56+.681*edge+fineScatter);
  vec3 scat=max(vec3(.0),(dp+w)/(1.+w));
  float behind=max(.0,-wide);
  float transmitted=(.615+.385*max(.0,dot(-L,V)))*(.121+.879*behind)*s;
  scat+=vec3(.396,.126,.068)*transmitted;
  outL.directDiffuse+=lit.color*BRDF_Lambert(mat.diffuseColor)*scat;
  vec3 sheen=BRDF_GGX(L,V,N,mat);
  outL.directSpecular+=lit.color*max(.0,ndl)*sheen*(.632+.174*polish);
}
#undef RE_Direct
#define RE_Direct RE_Epidermis
`
// A large, soft reflection of the open sky remains on the darker side of
// the face. This uses surface normals, not a highlight painted on an atlas.
const result=`
 vec3 Vcam=normalize(vViewPosition);
 vec3 Lday=normalize(mat3(viewMatrix)*vec3(-.95,.56,.718));
 vec3 rimDir=normalize(mat3(viewMatrix)*vec3(.89,.57,-.81));
 vec3 softBox=normalize(mix(Lday,vec3(-.673,.524,.693),.373));
 vec3 midN=normalize(baseSkinNormal+.537*softAxis.xyz);
 float skyIrr=clamp(.289+.711*dot(midN,softBox),0.,1.);
 float sunRim=max(.0,dot(midN,rimDir));
 float fres=1.-clamp(dot(Vcam,midN),.0,1.);
 float facial=pow(max(.0,dot(normal,normalize(Vcam+softBox))),19.);
 float faceHot=pow(max(.0,dot(normal,normalize(Vcam+softBox))),88.);
 vec3 skyWhite=vec3(.946,.96,1.041);
 vec3 ambientWrap=diffuseColor.rgb*(vec3(.042,.039,.037)+vec3(.136,.136,.132)*skyIrr);
 vec3 glimmer=skyWhite*((.0086+.0116*polish)*facial+(.015+.036*polish)*faceHot);
 float grazing=pow(max(.0001,dot(normal,normalize(vec3(-.663,.379,.783)+Vcam))),57.);
 glimmer+=vec3(.887,.933,1.)*(.0029+.0184*polish)*grazing;
 float fuzz=pow(fres,2.96)*(.129+.782*sunRim+.182*skyIrr);
 vec3 capillary=vec3(.121,.038,.023)*softAxis.w*max(.0,-dot(midN,rimDir));
 float flux=dot(totalDiffuse,vec3(.231,.677,.092));
 float maxLux=1.-.337*smoothstep(.38,1.47,flux);
 outgoingLight=totalDiffuse*maxLux*mix(.731,.931,skyIrr)+totalSpecular*.781*(.94-.246*smoothstep(.047,.281,totalSpecular.g));
 outgoingLight+=ambientWrap+glimmer*microShadow+capillary;
 outgoingLight+=vec3(.234,.157,.106)*fuzz*(.48+.52*microShadow);
 vec3 blue=normalize(mat3(viewMatrix)*vec3(.933,.389,.32));
 float skinSky=smoothstep(-.183,.909,dot(midN,blue));
 float halfBlue=pow(max(.0,dot(normal,normalize(blue+Vcam))),31.);
 outgoingLight+=vec3(.578,.755,1.)*(skinSky*diffuseColor.rgb*.123+.028*halfBlue*microShadow);
 
`
export function layer(sh,after){
 sh.uniforms.dermalMap={value:skinRelief}
 sh.vertexShader='attribute vec4 diffusion; varying vec4 softAxis;\n'+sh.vertexShader
   .replace('#include <project_vertex>',`
    vec3 offset=normalMatrix*((diffusion.xyz*255.-128.)/211.);
    softAxis=vec4(offset/max(length(normalMatrix[2]),.01),diffusion.w);
    #include <project_vertex>
   `)
 sh.fragmentShader=common+'\n'+sh.fragmentShader
   .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+directLight)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n baseSkinNormal=normal;\n'+after)
   .replace('#include <opaque_fragment>',result+'\n#include <opaque_fragment>')
}


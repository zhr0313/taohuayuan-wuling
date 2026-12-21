import {stand} from './grove.js'
import {T,v,K,Shapes,style,paint,mesh,group,rand,sin,cos,abs,exp,TAU,PI,max,min,lerp,S,G,clamp} from './kit.js'

// The ranges completely encircle this reach of water. Their azimuth does
// not track the viewer. A narrow pass opens opposite the landing, with no
// houses, bridge, roofs or orchard in any line of sight.
export function mountains(root,noise,clock,cached){
 const rng=rand(532457)
 const ranges=new Shapes()
 const center=v(-13,0,-29)

 const slopes=group(root),wood=stand(slopes,436502,true)
 const base=[17.64,34.1,55.62,77.36,107.12]
 const crest=[4.14,8.21,15.6,21.44,32.6]
 function point(a,j,t){
    let q=a+2.733*j
    let path=.16+.84*S(.061,.919,abs(sin(a+.372*cos(2.24*j)-.269)))
    let n=.7+.307*sin(4*q+.516)+.124*cos(11*q+1.02*j)+.058*sin(17*q+j)+.053*sin(26*q+.39*j)+.031*cos(q*51+.414*j)
    const first=1.-S(0,.984,j)
    path=lerp(path,.053+.927*S(.317,1.291,abs(sin(a-.239))),first)
    const wr=.147*sin(3*q+.61)+.087*sin(5*q+.83)+.043*cos(10*q-.801)
    let far=base[j]*(1+wr)+10.*first*(1.-path)
    let r=far+t*base[j]*(.56+.099*cos(a*3+.22*t+j))
    let h=crest[j]*path*(.249+1.089*n*n)
    if(j===1)h+=3.1*G(a-1.128,.392)
    if(j===2)h+=4.2*G(a-.128,.312)
    const x=center.x+r*sin(a),z=center.z-r*cos(a)
    // Secondary gullies run downhill. The next ridge starts lower than
    // the far side of the preceding one, leaving no gaps in silhouette.
    const grit=.092*sin(.351*x+.537*z)+.037*cos(.697*x-.832*z)+.03*sin(.964*z+.416*x)+.019*cos(1.469*z-.251*x)
    const y=-.91+(h+1.03)*(.858*t+.166*t*t+.177*sin(t*PI)+grit*t*.654)
    return v(x,y,z)
 }
 if(!cached){
  for(let j=0;j<5;j++){
    const green=K([0x364639,0x263d34,0x233931,0x32463f,0x394d49][j])
    ranges.grid(708,31,(u,t)=>{
       let a=u*TAU
       let f=.713+.141*cos(9.4*a+2*j)+.093*sin(38*a+.741*j)
       return [point(a,j,t),green,f]
    },green)
    for(let i=0;i<(j===0?783:j===1?944:841);i++){
       let a=rng(0,TAU),p=point(a,j,rng()<.797?rng(.642,1):rng(.234,.711))
       if(p.y<.17)continue
       let k=(.624+.7*S(.34,4.69,p.y))*rng(.651,1.89)*(1.+.197*j)
       let shade=[0x394d3a,0x263c32,0x253c37,0x2b3b36,0x4c6046,0x3e4a37][rng(0,6)|0]
       wood.tree(p.x,p.y-k*.238,-p.z,k,k*rng(.209,.547),shade,.457)
    }
  }
 }
 const forest=wood.finish(cached)
 // A common, world-space extinction curve for rock and foliage. The light
 // haze over the high pass thins over the near, darker spur.
 const materials=[new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})]
 const hills=cached?.hills||ranges.geometry()
 mesh(root,hills,materials[0])
 for(let c of slopes.children)materials.push(c.material)
 for(let m of materials){
    m.fog=false
    m.customProgramCacheKey=()=>m.map?'leaves in rain':'rain shadow'
    m.onBeforeCompile=sh=>{
       sh.uniforms.silt={value:noise};sh.uniforms.cloudClock=clock
       sh.vertexShader='varying vec3 wc;\n'+sh.vertexShader.replace('#include <project_vertex>','wc=position;\n#include <project_vertex>')
       sh.fragmentShader='varying vec3 wc;uniform sampler2D silt;uniform float cloudClock;\n'+sh.fragmentShader.replace('#include <opaque_fragment>', `
         float range=distance(wc,cameraPosition);
         vec3 p=wc;
         vec2 q=vec2(.079*p.x+.047*p.z,.073*p.y-.018*p.x+.058*p.z);
         float details=.48*texture2D(silt,q).r+.36*texture2D(silt,q*3.92).r+.16*texture2D(silt,q*11.).r;
         float cloud=texture2D(silt,vec2(.008*p.x+.006*p.z,.079*p.y)+vec2(-.00091*cloudClock,.349)).r;
         vec2 bearing=normalize(p.xz+vec2(13.,29.));
         float bright=pow(max(.0,dot(bearing,normalize(vec2(-.381,-1.)))),13.81);
         vec3 pearl=vec3(.347,.453,.487)+vec3(.145,.106,.066)*bright;
         float haze=(1.-exp(-.0114*range));
         float low=(1.-smoothstep(.113,3.03+range*.084,p.y+5.136*(cloud-.485)));
         float cloudLine=(1.-smoothstep(2.48,11.4,p.y))*smoothstep(.449,.657,cloud);
         float band=.372*low+.199*cloudLine+.099*(cloud-.5);
         float veil=clamp(haze+(.97*band)*(1.-haze),.0,1.);
         vec3 c=diffuseColor.rgb*(.268+1.481*details)+vec3(.007,.0144,.022);
         c=mix(c,vec3(.069,.112,.124),.146+.25*details);
         outgoingLight=mix(c,pearl,veil);
         #include <opaque_fragment>`)
    }
 }
 return {hills,...forest}
}
export function voile(root,noise,clock){
 const mat=new T.ShaderMaterial({
  uniforms:{cloud:{value:noise},clock},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec3 uvw;
    void main(){
      uvw=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`varying vec3 uvw;uniform float clock;
   uniform sampler2D cloud;
   void main(){
      vec2 p=vec2(.016*(uvw.x+uvw.z*.34),uvw.y*.117);
      float n=texture2D(cloud,p-vec2(.00079*clock,0.)).r;
      float v=texture2D(cloud,p*vec2(2.438,1.474)+vec2(-.00257*clock,0.)).r;
      float h=uvw.y-.221+.627*(n-.5);
      float band=smoothstep(-.091,.456,h)*(1.-smoothstep(.542,3.171+.921*v,h));
      float w=smoothstep(.349,.654,.772*n+.421*v);
      gl_FragColor=vec4(vec3(.671,.728,.747),w*band*.132);
   }`
 })
 mat.forceSinglePass=true
 let s=new Shapes()
 for(let j=0;j<4;j++){
   let z=-43-j*6.84
   s.grid(12,2,(x,t)=>v(-77+128*x,6.36*t-.36,z+sin(x*9.6+3.12*j)*4.56),0xffffff)
 }
 let veil=s.bake(root,mat)
 veil.renderOrder=2
}

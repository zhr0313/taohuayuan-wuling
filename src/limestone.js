import {T,v,K,Shapes,style,mesh,group,decode,sin,cos,abs,PI,rand,S,min,max,TAU,lerp,G} from './kit.js'
import limits from './walk-limits.json'

// A shallow S bend at the last squeeze. Shear entire cross sections,
// including their ceiling, and use the same transform for navigation.
// Extend the overhang towards the meadow. Only the rock moves forward.
// The inverse table keeps sideways steps and head clearance in sync.
function overhang(d){return d+.743*S(-2.52,.01,d)}
const passages=[]
for(let i=0;i<=960;i++){
 const y=(i-800)*.025
 let a=y-.744,b=y
 for(let j=0;j<13;j++){
   const mid=(a+b)*.5
   if(overhang(mid)<y)a=mid
   else b=mid
 }
 passages.push((a+b)*.5)
}
export function tunnelCoord(d){
 if(d<=-2.52)return d
 if(d>=.754)return d-.743
 const i=d*40+800,j=Math.floor(i)
 return lerp(passages[j],passages[j+1],i-j)
}
export function lastBend(d){
 if(d<=-8.3||d>=.03)return 0
 return -.474*S(-8.3,-5.11,d)*(1-S(-4.74,-1.57,d))
   +.337*S(-3.83,-1.97,d)*(1-S(-1.78,.03,d))
}
// One lateral interval per 25 mm. It includes both the upper wall and
// the rock under the shoulder so the passage is safe even when strafing.
export function corridor(y){
 const d=tunnelCoord(y)
 const k=2*min(limits.length/2-1,max(0,Math.round((d+19.5)*40)))
 const dx=lastBend(d),inside=.095*S(-7.56,-4.49,d)*(1-S(-1.44,0,d))
 return [limits[k]+dx+inside,limits[k+1]+dx-inside]
}
export function wall(x,d){
 if(d>2.48)return false
 const [a,b]=corridor(d)
 return x<a||x>b
}
function coating(source,lichen,noise){
 const m=style('karst.gully',{vertexColors:true,roughness:.697,side:T.DoubleSide},{
    strataT:{value:source.map},normalT:{value:source.normalMap},mossT:{value:lichen.map},deposition:{value:noise}
 },'',`
   vec3 p=vRest;
   vec3 gn=normalize(cross(dFdx(p),dFdy(p)));
   vec3 w=abs(gn);
   w=w*w;w*=w;w/=max(.001,w.x+w.y+w.z);
   vec3 st=p*.278;
   vec2 wallUv=vec2(.764*p.x+.45*p.z,p.y*.31+.08*p.z);
   float damp=texture2D(deposition,wallUv*.48).r;
   float speck=texture2D(deposition,p.xz*.67+p.y*.654).r;
   st+=vec3(.078*smoothstep(.18,.71,speck),.08*damp,.034*speck);
   vec3 mineral=texture2D(strataT,st.zy).rgb*w.x+texture2D(strataT,st.xz).rgb*w.y+texture2D(strataT,st.xy).rgb*w.z;
   vec3 moss=texture2D(mossT,wallUv*.693+.127*p.yz).rgb;
   float up=smoothstep(-.32,.56,gn.y);
   float wet=smoothstep(.32,.671,damp+.121*(speck-.5));
   float patina=smoothstep(.42,.683,.37*damp+.535*speck+.126*up-.073*smoothstep(2.,10.,p.z));
   vec3 limestone=mix(mineral*vec3(.772,.877,.951),moss*vec3(.582,.875,.607),patina);
   float outside=smoothstep(-.662,.681,-p.z);
   float foot=smoothstep(12.61,14.48,p.y);
   diffuseColor.rgb*=limestone*(.48+foot*.509)*(.947-.452*wet)*(.742+.372*outside);
   float heightCue=dot(mineral,vec3(.33,.34,.21))+.271*damp;
 `,'uniform sampler2D strataT,normalT,mossT,deposition;',
 `
   float backEcho=smoothstep(1.,4.5,vRest.z)*(1.-smoothstep(8.6,20.4,vRest.z));
   outgoingLight=totalDiffuse+min(vec3(.138),totalSpecular)*(.59-.168*backEcho)+diffuseColor.rgb*vec3(.28,.362,.466)*backEcho;
   outgoingLight+=diffuseColor.rgb*vec3(.146,.228,.297)*smoothstep(9.,-1.,vRest.z);
 `.replace('smoothstep(9.,-1.,vRest.z)','(1.-smoothstep(-1.,9.,vRest.z))'))
 const reg=m.onBeforeCompile
 m.onBeforeCompile=sh=>{
    reg(sh)
    sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=mix(.811,.377,wet*(1.-patina));
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec2 rx=texture2D(normalT,st.zy).xy-.5;
       vec2 ry=texture2D(normalT,st.xz).xy-.5;
       vec2 rz=texture2D(normalT,st.xy).xy-.5;
       vec3 deviation=vec3(.0,rx.y,rx.x)*w.x+vec3(ry.x,.0,ry.y)*w.y+vec3(rz.x,rz.y,.0)*w.z;
       normal=normalize(normal+mat3(viewMatrix)*deviation*.823-vec3(dFdx(heightCue),dFdy(heightCue),0.)*.581);
    `)
 }
 return m
}
function ivy(out,pts,N,J){
 const R=rand(13226),stems=new Shapes(),blades=new Shapes(),traces=new Shapes()
 const sample=(i,j)=>v().fromBufferAttribute(pts,i+j*N)
 const green=[0x66783a,0x3e6b2f,0x788448,0x9b9d43,0x4b6e4a]
 for(let k=0;k<238;k++){
   let side=k%2,edge=k>177
   let a=R(.112,k%4===2?.363:.282)
   let i=Math.round((side?a:1-a)*(N-1))
   let j=R(322,edge?397:365)|0
   const root=sample(i,j)
   if(root.y<13.49||root.z>2.473)continue
   const outer=abs(root.x)>1.72
   let l=R(.28,1.96)*(.65+S(1.,3.,abs(root.x)))
   if(outer)l*=1.38
   if(!outer&&abs(root.x-lastBend(tunnelCoord(-root.z)))<1.05)l=min(l,max(.1,root.y-15.23))
   let curl=R(.071,.19),sign=Math.sign(root.x),seed=R(0,TAU)
   const q=t=>root.clone().add(v(-sign*(.029+.061*t)+curl*(.261+.739*t)*sin(seed+t*7.1),-l*t+.06,.161*t+.108*sin(t*5.74+seed)*t))
   stems.tube(q,t=>lerp(.0073,.0017,t),k%7?0x4d4525:0x7d6830,4,12)
   let n=Math.ceil(l*R(8.26,13.1))
   for(let m=0;m<n;m++){
      let t=(m+.27)/n,a=m*2.39996+seed
      let p=q(t),dx=cos(a),dz=sin(a),w=R(.015,.041),h=R(.062,.139)*(1-.45*t)
      let hue=K(green[R(0,5)|0]).multiplyScalar(R(.7,1.48))
      const trail=(k+m)%4===1
      blades.grid(4,6,(u,b)=>{
         let s=(u-.5)*2,r=w*s*max(0,sin(b**.81*PI))**.67
         let f=h*(b*.79-.14*b*b)
         let y=h*(.2*b+.61*b*b)-.198*w*(1-s*s)+.005*sin(b*7+a)
         return [p.clone().add(v(dx*f-r*dz,-y,dz*f+r*dx)),hue,(.633+.48*b)*(u===.5?1.16:1.)]
      },hue)
   }
 }
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x040801})
 const stem=stems.bake(out,new T.MeshLambertMaterial({vertexColors:true}))
 const greens=blades.bake(out,mat)
 greens.castShadow=true
 // Occlusion stems grow directly into selected sculpt vertices and the
 // free ends, rather than the whole plant, respond to the outside breeze.
 let tip={value:0}
 mat.onBeforeCompile=s=>{
   s.uniforms.tip=tip
   s.fragmentShader='varying vec2 vane;\n'+s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
     float r=abs(vane.x-.5)*2.;
     float ribs=abs(sin(7.52*vane.y*3.14159-r*1.963));
     float edge=smoothstep(.947,1.,r)*.38;
     diffuseColor.rgb*=.764+.369*smoothstep(.111,.61,ribs)-edge+.421*(1.-smoothstep(.0,.052,r));
    `)
   s.vertexShader='varying vec2 vane;\n'+s.vertexShader
   s.vertexShader='uniform float tip;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vane=uv;float wind=sin(1.19*tip+position.x*2.32+position.z*4.6)+.371*sin(tip*3.032+position.y*8.74);
    transformed+=vec3(.0091,.003,.006)*wind*uv.y;`)
 }
 return t=>tip.value=t
}
export function limestone(scene,stone,lichen,noise){
 const bytes=decode('karst'),file=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const N=file.getUint32(0,true),J=file.getUint32(4,true),L=N*J
 const delta=new Int32Array(file.buffer,file.byteOffset+8,3*L)
 const norm=new Int8Array(file.buffer,file.byteOffset+8+12*L,3*L)
 const idx=new Uint32Array((N-1)*(J-1)*6),a=new Float32Array(L*3),n=new Float32Array(L*3),c=new Float32Array(L*3)
 let dst=0
 for(let i=0;i<L;i++){
   let k=i*3
   if(i>=N)for(let j=k;j<k+3;j++)delta[j]+=delta[j-N*3]
   let u=file.getUint8(8+15*L+i)/255
   a[k]=delta[k]*.0002;a[k+1]=delta[k+2]*.0002;a[k+2]=-delta[k+1]*.0002
   n[k]=norm[k]/127;n[k+1]=norm[k+2]/127;n[k+2]=-norm[k+1]/127
   const D=-a[k+2]
   const bend=lastBend(D)
   if(bend){
     a[k]+=bend
     // Transform normals with the inverse transpose of the lateral shear.
     const slope=(lastBend(D+.004)-lastBend(D-.004))/.008
     n[k+2]+=slope*n[k]
     const inv=1/max(.01,Math.hypot(n[k],n[k+1],n[k+2]))
     for(let h=0;h<3;h++)n[k+h]*=inv
   }
   if(D>-2.52){
      a[k+2]=-overhang(D)
      n[k+2]/=(overhang(D+.002)-overhang(D-.002))/.004
   }
   c[k]=u*.968;c[k+1]=u;c[k+2]=u*1.078
   if(i>=N&&i%N!==0){
       idx[dst++]=i-N-1;idx[dst++]=i-N;idx[dst++]=i
       idx[dst++]=i-N-1;idx[dst++]=i;idx[dst++]=i-1
   }
 }
 const g=new T.BufferGeometry()
 for(let [key,data] of [['position',a],['normal',n],['color',c]])g.setAttribute(key,new T.BufferAttribute(data,3))
 g.setIndex(new T.BufferAttribute(idx,1))
 const out=group(scene)
 const rock=mesh(out,g,coating(stone,lichen,noise));rock.castShadow=true
 rock.name='连山'
 const wind=ivy(out,g.attributes.position,N,J)
 return {out,wind}
}

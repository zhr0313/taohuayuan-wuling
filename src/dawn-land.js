import {T,v,K,group,style,rand,Shapes,S,G,max,min,abs,sin,cos,sqrt,TAU,PI,lerp} from './kit.js'
import {outer,current,bed,bankX,reach,heading,skylight} from './dawn-path.js'

// Two wooded promontories screen the grove. These outcrops follow the
// outside of a *curved* shore. Even their undercuts leave room for the bow.
function mineral(stone,moss,noise){
 const mat=style('Wuling, moss and quartz', {side:T.DoubleSide,vertexColors:true,roughness:.927},
    {grainMap:{value:noise},stoneMap:{value:stone},mossMap:{value:moss}},'',
 `
 vec3 N=normalize(vNormal*mat3(viewMatrix)+vec3(1e-9));
 vec3 w=pow(abs(N),vec3(3.3)); w/=max(.0001,w.x+w.y+w.z);
 vec3 p=vRest;
 vec2 cut=vec2(.184*p.x+.127*p.z,.246*p.y+.051*p.z-.029*p.x);
 cut+=vec2(.107*p.z+.064*p.x,.051*p.y+.041*p.z);
 float sheet=texture2D(grainMap,.871*cut).r;
 float part=texture2D(grainMap,cut*2.13+.27).r;
 float bit=texture2D(grainMap,cut*8.3+sheet*.06).r;
 vec3 a=p*.423+vec3(.039,.049,-.027)*(sheet-.5)+vec3(.021,.026,.016)*(bit-.5);
 vec3 flake=texture2D(stoneMap,a.yz).rgb*w.x+texture2D(stoneMap,a.xz).rgb*w.y+texture2D(stoneMap,a.xy).rgb*w.z;
 vec3 tuft=texture2D(mossMap,p.xz*.91+vec2(-.76,.643)*p.y+vec2(.139,.231)*sheet).rgb;
 float crack=abs(fract(.804*p.y+.124*p.x+.17*p.z+sheet*.916+part*.121)-.5);
 float join=1.-smoothstep(.001,.017,crack);
 float chips=smoothstep(.293,.739,.91*bit+.71*part-.245);
 float stain=smoothstep(.45,.64,sheet+.413*(part-.47)+.62*(bit-.52)+.231*N.y);
 vec3 bare=(vec3(.071,.082,.085)+1.49*flake)*(.49+.68*chips+.526*sheet);
 vec3 plant=(vec3(.046,.075,.017)+tuft*vec3(.791,1.271,.576))*(.69+.534*chips);
 float low=smoothstep(.193,.711+.322*(part-.51),p.y);
 diffuseColor.rgb*=mix(bare,plant,stain*low)*(.618+.382*low)*(.423+1.191*bit)*(1.-.397*join);
 float split=texture2D(grainMap,vec2(cut.x*8.67,cut.y*21.4+bit*.21)).r;
 float layer=1.-smoothstep(.061,.139,abs(fract((cut.y+.093*cut.x)*3.2+.491*sheet+.47*bit+.177*split)-.5));
 float grooves=dot(flake,vec3(1.81,1.719,.905))+.563*bit+.276*split-.137*layer;
 diffuseColor.rgb*=.632+split*.754-.293*layer;
 diffuseColor.rgb+=.0093;
 `,'uniform sampler2D grainMap,stoneMap,mossMap;',`
 float crust=smoothstep(.112,.216,vRest.y)*(1.-smoothstep(.17,.469,vRest.y));
 outgoingLight+=vec3(.041,.057,.067)*crust*(.21+bit);
 outgoingLight+=vec3(.020,.027,.028)*(.26+.619*low)*(.312+.724*grooves);
 float bands=.5+.5*cos(vRest.y*15.71+bit*6.26+sheet*14.9);
 outgoingLight+=vec3(.067,.096,.089)*bands*(.184+.816*part)*exp(-1.87*max(0.,vRest.y-.24));
 `)
 const compile=mat.onBeforeCompile
 mat.onBeforeCompile=sh=>{
   compile(sh)
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(-dFdx(grooves),-dFdy(grooves),0.)*2.616);')
 }
 return mat
}
export function rocks(root,stone,lichen,noise){
 const R=rand(30465),light=K(0xc6c4b6),dark=K(0x626967),fern=K(0xa4b569)
 const crags=new Shapes(),bars=new Shapes(),shingle=new Shapes(),ledges=[]
 const field=(x,z)=>.44*sin(x*1.97+z*1.242)*cos(z*2.24+x*.437)+.171*cos(z*4.821-x*3.294)+.102*sin(z*8.53+x*4.374)
 function escarpment(side,z,offset,len,width,h,base=-1.35){
    const bevel=R(-1,1),tilt=R(-.3,.37),slope=R(.16,.48)
    const seed=R(0,TAU),tone=light.clone().lerp(dark,R(.034,.352))
    const point=(u,t)=>{
       const a=TAU*u,c=cos(a),s=sin(a)
       const r=max(.00001,sin(PI*t))**.263
       const p=.92+.087*sin(3*a+.73*seed)+.041*cos(7*a+seed)+.046*sin(a*9.31-1.16*t+seed)
       const q=s*Math.pow(abs(s)+.0001,-.312)*p
       const e=c*Math.pow(abs(c)+.0001,-.36)*p
       const stratum=t+.043*q+.026*e
       const rough=field(13.07*t+seed*3.1+4.21*c,7.58*s+3.17*seed)
       const stria=.052*sin(29.*stratum+seed)+.026*sin(74*stratum+seed*2.73)+.045*rough
       const Z=z+len*(q*r+tilt*t+.057*rough*r)
       const l=offset+width*(1.081+(e*(1+stria)+.041*rough)*r+slope*t*t+.069*q)
       const straight=bankX(z,l,side)+(Z-z)*min(.58,max(-.58,(current(z+2.)-current(z-2.))*.25))
       const X=side*max(side*bankX(Z,offset-.17,side),side*lerp(bankX(Z,l,side),straight,.771))
       const Y=base+h*(1.-.907*skylight(X,Z))*(t+r*(bevel*q*.101+.025*sin(3*a+seed)+.031*rough))
       return v(X,Y,Z)
    }
    const high=h>5.77,n=high?57:32,m=high?32:20
    crags.grid(n,m,(u,t)=>{
       let here=point(u,t)
       let shade=tone.clone().lerp(fern,.311*S(.6,.92,t))
       const a=u*TAU
       return [here,shade,(.52+.413*t+.113*field(5.81*cos(a),12.6*t+6.31*sin(a)))]
    },tone,side>0)
    if(h>3.04)ledges.push({side,z,point,h,offset,len,width})
 }
 for(const [side,z,l,len,w,h] of [
   [-1,61.8,.04,4.85,4.21,12.79],[-1,59.3,.61,4.51,2.85,8.55],[-1,64.97,.62,4.16,2.97,6.33],
   [-1,57.17,3.4,3.94,5.82,14.87],[-1,63.73,4.48,6.62,5.43,16.2],
   [1,43.28,-.13,4.34,3.96,11.02],[1,47.19,.39,4.03,3.61,9.21],
   [1,40.96,.17,2.78,3.69,7.89],[1,45.01,3.81,4.48,4.5,14.72],
   [1,50.1,2.41,4.5,3.6,10.37],[1,48.63,6.97,6.13,5.36,15.92],
   [-1,41.7,1.42,3.39,3.28,5.13],[-1,37.73,1.71,3.51,2.41,4.84],[-1,71.7,2.232,3.37,2.8,4.63],[1,73.21,1.14,3.98,2.88,4.72],
   [1,69.64,.937,3.14,2.26,3.79],[1,65.45,8.36,5.3,4.07,5.46],
   [-1,84.72,.972,4.61,4.43,7.1],[1,89.531,1.72,6.1,3.28,9.72]
 ])escarpment(side,z,l,len,w,h)
 function boulder(x,z,y,r,h,long,angle,close){
   const a=R(0,TAU),tx=cos(angle),tz=sin(angle)
   const tilt=R(-.24,.22),ye=R(-.16,.157),base=light.clone().lerp(dark,R(.01,.52))
   const obj=close?bars:shingle
   const n=close?15:8,m=close?9:5
   obj.grid(n,m,(u,t)=>{
      const theta=TAU*u,c=cos(theta),s=sin(theta)
      const shape=max(.0001,sin(PI*t))**.356
      const fac=.78+.129*cos(3*theta+a)+.05*sin(7*theta+2*a)+.068*field(c*5+t*3,s*7+2*t+a)
      const X=r*(c*shape*fac+t*tilt),Z=long*(shape*s*fac+ye*t)
      const Y=y+h*(t+shape*(tilt*c+.063*sin(2*theta+a)))
      return [v(x+X*tx-Z*tz,Y,z+X*tz+Z*tx),base,.45+.581*t+.06*sin(t*7+c*4)]
   },base,true)
 }
 for(let side of [-1,1]){
   for(let j=0;j<135;j++){
      const z=R(36.37,98.3),l=R(3.08,18.47),r=R(.531,1.676)*(1.-.66*skylight(bankX(z,l,side),z))
      const y=bed(z,l,side)-.29-r
      boulder(bankX(z,l,side),z,y,r*1.36,r*R(1.341,2.49),r*1.66,R(-2,2),false)
   }
   for(let j=0;j<717;j++){
      const z=R(35.3,87.9)
      const scale=R()**3.42
      const r=.073+.886*scale*(.818+.254*cos(z*1.34+side))
      const off=R(-.29,1.524)+.441*r
      const L=off*reach(z),x=bankX(z,L,side)
      const y=clampY(bed(z,L,side),r)
      function clampY(y,r){return min(.56,max(.12,y))-.519*r-.061}
      boulder(x,z,y,r*R(.86,1.39),r*R(.61,1.22),r*R(1.12,1.741),R(0,PI),r>.54)
   }
 }
 const mat=mineral(stone,lichen,noise)
 for(let s of [crags,bars,shingle]){
    const rock=s.bake(root,mat)
    rock.userData.read='slate'
    if(s!==shingle)rock.castShadow=true
 }
 return ledges
}

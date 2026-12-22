// The sculpt is fitted into the same manifold with independent inner lips,
// moving wet margins and an anchored throat. The high, tied, irregular parts
// of the original TripoSG isosurface remain a second, unflattened mesh.
import {T,v,mesh,K,max,min,sin,cos,style,attr,yarn,group,rand,S} from './kit.js'
import {unzlibSync} from 'three/examples/jsm/libs/fflate.module.js'
const entries=new Map()
export async function loadResidents(){
 const encoded=window.payload.residents
 if(!encoded)return
 const load=async source=>{
  const tex=await new T.TextureLoader().loadAsync('data:image/jpeg;base64,'+source)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
 }
 await Promise.all(Object.entries(encoded).map(async([i,row])=>{
   const [skin,hair]=await Promise.all([load(row.skin),load(row.hair)])
   entries.set(+i,{skin,hair,scalp:row.scalp,info:row.data})
 }))
 delete window.payload.residents
}
export const portraitEntry=i=>entries.get(i)
export function mapSkin(g){
 const p=g.attributes.position
 const uv=new Float32Array(p.count*2)
 for(let j=0;j<p.count;j++){
   const theta=Math.atan2(p.getX(j),p.getZ(j)+.012)
   uv[2*j]=max(.001,min(.999,.5+.417*Math.atan(theta*1.09)))
   uv[2*j+1]=max(.001,min(.999,.5+(p.getY(j)+.022)/.264))
 }
 g.setAttribute('uv',attr(uv,2))
}
// Clean albedo only. Eye whites, reflected light, lashes, teeth, tongue,
// vellus hairs and moving facial folds are separate geometric/shaded layers.
export const livingSkin=`
 vec3 mm=vRest*1000.;
 float x=abs(mm.x),y=mm.y,z=mm.z;
 float faceMask=smoothstep(26.,64.,z);
 float age=weather*weather,soft=feature.x,kid=feature.y;
 float px=x-eyeLine.x,py=y-eyeLine.y;
 float smile=faceCue.x,wink=faceCue.w;
 float lipY=y-lipAnchor.x;
 float nx=x/feature.w;
 float hairShade=1.-smoothstep(12.,65.,z);
 float interior=smoothstep(-.076,1.9,lipAnchor.y-z-.013*x*x)*faceMask*(1.-smoothstep(.77,1.075,nx))*gauss(lipY,9.42);
 float mouth=gauss(lipY-1.23*nx*nx,5.61)*(1.-smoothstep(.7,1.08,nx))*faceMask;
 float cheek=gauss(px-7.,17.)*gauss(py+22.,15.)*faceMask;
 float tip=gauss(x,11.5)*gauss(y+feature.z,12.)*faceMask;
 float rim=gauss(x-74.,10.)*gauss(y+16.,30.)*hairShade;
 float socket=gauss(px,14.)*gauss(py,8.52)*faceMask;
 float eyelid=gauss(py-2.1,5.84)*gauss(px,14.56)*faceMask;
 float skinMask=1.-smoothstep(.68,.98,interior);
 float fresnelDetail=1.-smoothstep(.28,1.22,length(fwidth(mm)));
 vec2 st=mm.xy+vec2(.398*mm.z,-.247*mm.z);
 vec4 pore=texture2D(dermalMap,st*.0138+profileSeed*.071);
 vec4 pulp=texture2D(dermalMap,(st+vec2(.24,-.12)*st.yx)*.0054-profileSeed*.049);
 float organic=(.48+.49*age-.18*kid)*(.845-.396*eyelid);
 float pits=((pore.x-.50)*.763+(pulp.x-.5)*.581)*organic;
 float hue=.025*(pore.a-.48)+.037*(pulp.a-.5);
 float brow=gauss(py-14.,4.3)*gauss(px-2.,21.)*faceMask;
 float eyePleat=gauss(py-7.11-.391*sin(px*.381)+.0072*px*px,1.07)*gauss(px,11.87)*faceMask*(1.-wink);
 float tail=px-12.82;
 float lines=(gauss(py+.16*tail+2.42,.67)+.47*gauss(py-.256*tail+1.,.89)+.57*gauss(py+.44*tail+3.5,.59))*gauss(tail-6.73,6.22)*faceMask;
 float laughter=gauss(x-21.-.327*(lipAnchor.x-y)+.761*sin(.19*y+profileSeed),2.48)*gauss(lipY+2.1,11.1)*faceMask;
 float creases=(.029+.087*age+.084*smile+.039*wink)*lines+(.14*smile+.027*age)*laughter+.076*eyePleat;
 float undertone=.83*cheek+.36*tip+.22*rim;
 float seam=smoothstep(-52.,-21.,z);
 vec3 pigment=mix(napeTone*diffuse*vColor.rgb,diffuseColor.rgb,seam);
 float keratinTone=1.-smoothstep(.036,.16,min(.25,pigment.g));
 float scruff=clamp(whiskers*keratinTone*smoothstep(24.,66.,z)*smoothstep(22.,68.,-y),0.,1.);
 float collar=1.-smoothstep(-161.,-92.,y);
 vec3 flesh=pigment*(1.+pits*.211+hue-creases-.137*collar);
 flesh*=mix(vec3(1.),vec3(1.073,.943,.944),undertone);
 flesh+=vec3(.012,.0064,.0041)*(.68*socket+.45*cheek+.47*tip);
 flesh*=1.+.142*wink*eyelid;
 flesh*=vec3(1.+.078*rim,1.-.084*rim,1.-.094*rim);
 flesh=mix(flesh,vec3(.022,.0046,.003),interior*.96);
 diffuseColor.rgb=flesh;
 fineScatter=clamp((.899-.278*age+.086*kid)*skinMask,0.,1.);
 polish=clamp(.19+.33*tip+.086*cheek+.279*mouth+.175*eyelid-.19*brow,0.,1.);
 microShadow=clamp(1.-.943*interior-.527*socket-.174*mouth-.829*scruff-.633*keratinTone-.57*rim,0.,1.);
`
export const livingRelief=`
 vec3 sampleSkin=texture2D(map,vMapUv,1.68).rgb;
 float fine=dot(pigment-sampleSkin*diffuse*vColor.rgb,vec3(.24,.57,.19));
 float dd=.225*pits-.56*creases+clamp(fine,-.12,.12)* .285*seam;
 normal=reliefNormal(normal,dd*skinMask,vViewPosition);
 roughnessFactor=clamp(.581-.144*polish+.029*age+.119*scruff-.025*soft+.074*pits+.109*interior,.365,.797);
`
export function crown(skull,spec){
 const source=entries.get(spec.id)
 if(!source)return
 const {info,scalp,hair}=source
 const data=unzlibSync(Uint8Array.fromBase64?Uint8Array.fromBase64(scalp):Uint8Array.from(atob(scalp),c=>c.charCodeAt(0)))
 const {buffer,byteOffset:base}=data
 const [nv,nt]=new Uint32Array(buffer,base,2)
 const position=new Int16Array(buffer,base+8,nv*3)
 const uv=new Uint16Array(buffer,base+8+6*nv,nv*2)
 const colour=new Uint8Array(buffer,base+8+10*nv,nv*4)
 const faces=new Uint16Array(buffer,base+8+14*nv,nt*3)
 const g=new T.BufferGeometry()
 g.setAttribute('position',attr(Float32Array.from(position,x=>x/110000)))
 g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 g.setAttribute('color',new T.BufferAttribute(colour,4,true))
 g.setIndex(attr(faces,1));g.computeVertexNormals()
 const mat=style('coiffure',{map:hair,roughness:.699,vertexColors:true,side:T.DoubleSide},
    {weft:{value:yarn},character:{value:spec.id}},
    '',`
     vec3 pp=vRest*1000.;
     float turn=atan(pp.x,pp.z+12.);
     float hairFlow=turn+sin(pp.y*.032+.54*character)*.158;
     vec2 silk=vec2(hairFlow*1.126+.0019*pp.y,.00088*pp.y+.0212*turn);
     float highlight=texture2D(weft,silk).g;
     float row=sin(hairFlow*351.+highlight*2.);
     float fade=1.-smoothstep(.037,.43,abs(fwidth(hairFlow))*42.);
     vec3 baseTint=pow(max((vColor.rgb+.055)/1.055,vec3(.0001)),vec3(2.4));
     diffuseColor.rgb=mix(baseTint,texture2D(map,vMapUv).rgb,vColor.a);
     float fibre=1.+(.14*row+.53*(highlight-.5))*fade;
     float fabric=0.;
     if(character==2. || character==5. || character==6. || character==7. || character==9. || character==10. || character==17.){
       float height=pp.y-(42.3+26.4*cos(turn)+2.22*sin(3.*turn)+1.18*cos(5.*turn));
       bool strip=character==9.;
       float band=1.-smoothstep(13.2,18.2,abs(height));
       fabric=strip?band:smoothstep(18.,39.,pp.y);
       if(character==2. || character==17.)fabric*=1.-smoothstep(80.,102.,pp.y);
       vec2 weaveUV=vec2(turn*86.,pp.y)+.019*pp.xz;
       vec3 weave=texture2D(weft,weaveUV*.0113).rgb;
       float fold=cos((height+sin(turn*6.))*.972);
       float dye=1.+.499*(weave.r-.5)+.325*(weave.g-.5)+.135*(weave.b-.5);
       if(strip){
          float cord=abs(abs(height)-12.8);
          float bevel=1.-smoothstep(.0,.762+fwidth(cord),cord);
          float farCord=1.-smoothstep(.61,2.69,fwidth(cord));
          dye*=1.+.142*fold+.262*bevel*farCord;
       }
       fibre=mix(fibre,dye,fabric);
     }
     diffuseColor.rgb*=fibre;
     diffuseColor.a=1.;
   `,`uniform sampler2D weft;uniform float character;`,`
     float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.),3.);
     // Keep sunlight on dark, combed sections from looking like a bald patch.
     float lit=dot(outgoingLight,vec3(.2126,.7152,.0722));
     float dark=(1.-smoothstep(.036,.155,dot(baseTint,vec3(.29,.54,.17))))*(1.-fabric);
     outgoingLight*=1.-dark*smoothstep(.085,.386,lit)*.382;
     outgoingLight+=vec3(.025,.023,.021)*edge;
   `)
 const coif=mesh(skull,g,mat)
 coif.name=spec.name+' · TripoSG'
 coif.castShadow=true
 coif.userData.sculpt=info.source
 skull.userData.performer={id:spec.id,name:spec.name,shift:info.shift,cv:nv,ct:nt}
 source.scalp=null
 return coif
}

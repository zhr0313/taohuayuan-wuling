// Below ~105 px per face, relief smaller than a pixel is integrated into a
// single roughness. Keep the same atlas, face landmarks, light rig and folds.
// The shared uniforms still follow the eyes, brows and small wrist rotations.
import {threadColor,grainNormal,textileLight} from './loom.js'
import {pigment,cuticle} from './epidermis.js'
import {follicles} from './brows.js'

const weave=`
 bool lapel=loom.x>=3.&&loom.x<14.;
 float edge0=lapel?.047*fract(loom.x):loom.x;
 vec2 st=vec2(edge0,loom.y);
 if(loom.x>=14.)st.x-=loom.x>=17.?17.:14.;
 float coarse=texture2D(yarn,st*vec2(.598,.431)).r-.5;
 float thread=texture2D(yarn,st.yx*vec2(1.13,.348)).g-.5;
 diffuseColor.rgb*=.987+.421*coarse+.177*thread;
 float flash=0.;
 if(lapel){
   float q=abs(2.433*(fract(loom.x)-.5));
   float edge=clamp(fwidth(q),.015,.747);
   float fade=1.-smoothstep(.087,.662,edge);
   float piping=threadLine(q-.79,.032,edge)+.66*threadLine(q-.62,.015,edge);
   float diamond=threadLine(q*.87+dotWeave(loom.y*23.67+.071)-.497,.061,.056+edge);
   float damask=loom.x<4.?.052:.22;
   flash=fade*piping*(loom.x<4.?.43:.89);
   diffuseColor.rgb*=1.-fade*.242*threadLine(q-.897,.076,edge);
   vec3 silk=loom.x>=6.?vec3(.55,.454,.27):vec3(.616,.368,.166);
   diffuseColor.rgb=mix(diffuseColor.rgb,silk,min(.64,.529*flash+damask*diamond*fade));
 }else if(loom.x<-.61){
   float edge=clamp(fwidth(st.y),.00017,.021);
   float y=loom.x<-5.?st.y-.034:loom.x<-2.24?-st.y-.037:st.y-.5985;
   float gold=threadLine(abs(y)-.023,.0015,edge)*(1.-smoothstep(.0021,.0124,edge));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.495,.357,.188),.24*gold);
 }
`
const nap=`
 vec3 E=normalize(vViewPosition);
 vec3 K=normalize(vec3(-.49,.879,.51));
 float velvet=clamp(1.-dot(normal,E),0.,1.);
 float lightSpot=clamp(.23+dot(normal,K)*.793,0.,1.);
 float glow=pow(max(0.,dot(normal,normalize(E+K))),32.);
 vec3 hue=mix(vec3(.18,.162,.143),sqrt(clamp(diffuseColor.rgb,vec3(.00013),vec3(1.4))),.78);
 outgoingLight+=hue*(.068*velvet*velvet*velvet+.029*glow)*(.34+.66*lightSpot);
 outgoingLight+=vec3(.212,.159,.082)*flash*(.137+.688*glow+.26*lightSpot);
`
const colour=`
 vec3 mm=vRest*1000.;
 float signedX=mm.x,side=sign(signedX);
 float x=abs(mm.x),y=mm.y,z=mm.z;
 float faceMask=smoothstep(32.,67.,z);
 float px=x-eyeLine.x,py=y-eyeLine.y;
 float soft=feature.x;
 vec3 young=texture2D(map,vMapUv).rgb;
 vec3 older=texture2D(creases,vMapUv).rgb;
 vec3 skin=diffuseColor.rgb/max(young,vec3(.0001))*mix(young,older*vec3(1.017,1.006,.986),weather);
 float nose=gauss(y+feature.z,10.2)*gauss(x,14.);
 float heat=faceMask*(gauss(px-10.,19.8)*gauss(py+21.,17.)+.45*nose+.07);
 float orbit=gauss(py,12.13)*gauss(px,14.12)*faceMask;
 float ridge=gauss(y+feature.z*.441,25.)*gauss(x,7.1)*faceMask;
 skin*=vec3(1.0+.104*heat,1.-ruddy*.062*heat,1.-.077*heat);
 skin*=1.+ridge*.086+orbit*.123+.061*gauss(y-24.,15.)*gauss(x,29.)*faceMask;
 skin*=1.+.137*gauss(px+.312,15.71)*gauss(py+9.77,6.16)*faceMask;
 float makeup=gauss(py-3.01,5.15)*gauss(px-6.41,10.4)*faceMask*soft;
 skin*=vec3(1.-.043*makeup,1.-.226*makeup,1.-.197*makeup);
 float Ly=y-lipAnchor.x;
 float nx=x/feature.w;
 float arch=Ly-1.743*nx*nx;
 float lips=(1.-smoothstep(4.682,8.48,abs(arch-.56)/max(.217,1.-nx*nx*.848)))*faceMask*(1.-smoothstep(.633,1.12,nx));
 float interior=smoothstep(-1.331,2.631,lipAnchor.y-z-.01335*x*x)*faceMask*(1.-smoothstep(.796,1.09,nx))*gauss(Ly,11.);
 float red=(.272+.22*soft-.116*feature.y)*lips;
 skin*=mix(vec3(1.),vec3(1.007,.69,.767),red);
 skin*=1.-.289*gauss(arch+.316,1.53)*lips;
 skin=mix(skin,vec3(.027,.0049,.0038),.953*interior);
 float fleck=.5;
 ${follicles}
 float jawLine= -y+.716*max(0.,x-10.);
 float jaw=smoothstep(86.,111.,jawLine)*(1.-smoothstep(41.,73.,x));
 float lip=gauss(y+beardline+.39*x,5.46)*smoothstep(-.39,5.,x)*(1.-smoothstep(15.,26.,x));
 float root=.86*lip+.84*jaw+.35*gauss(x,7.9)*gauss(Ly+16.,6.13)+.31*gauss(jawLine-101.,15.47)+.421*gauss(x-48.,14.)*gauss(y+63.,18.);
 float scruff=clamp(whiskers*root*smoothstep(26.,68.,z),0.,1.);
 vec3 undertone=mix(vec3(.032,.018,.014),vec3(.116,.107,.092),smoothstep(.583,.981,weather));
 skin=mix(skin,undertone,scruff*.761*smoothstep(.394,.62,whiskers));
 skin*=1.-scruff*.443;
 skin*=1.-.172*gauss(y+feature.z+10.15,3.93)*gauss(x,14.)*faceMask;
 skin*=.621+.379*smoothstep(-146.,-94.,y);
 diffuseColor.rgb=mix(skin,vec3(dot(skin,vec3(.28,.6,.12))),.064);
 fineScatter=.173+.16*soft+.12*heat;
 polish=clamp(.186+.784*ridge+.518*nose+.59*lips+.269*heat+.29*orbit,0.,1.368);
 microShadow=clamp(1.-.918*interior-.61*orbit-.462*lips-.657*scruff-.39*fur,0.,1.);
`
export function integrate(sh,program){
 let src=sh.fragmentShader
 if(program==='homespun'){
   src=src.replace(threadColor,weave)
     .replace(grainNormal,'roughnessFactor=.823-.087*float(lapel);')
     .replace(textileLight,nap)
 }else if(program==='skin'){
   src=src.replace(pigment,colour)
     .replace(cuticle,'roughnessFactor=clamp(.61-.148*polish+.119*scruff-.043*soft+.129*interior,.361,.776);')
 }
 sh.fragmentShader=src
}

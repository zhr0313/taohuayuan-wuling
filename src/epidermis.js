import {neckSkin} from './nape.js'
import {browUniforms,follicles} from './brows.js'
// Rest-space distances below are millimetres. The lip, brow and eye origins
// come from each individual's sculpt, so the details follow its expressions.
export const dermis=`
uniform sampler2D creases;
uniform sampler2D grain;
uniform float weather;
uniform float whiskers;
uniform float ruddy;
${browUniforms}
uniform float profileSeed;
uniform vec2 eyeLine;
uniform float beardline;
uniform vec2 lipAnchor;
uniform vec4 feature;
uniform vec4 faceCue;
float gauss(float a,float b){float p=a/b;return exp(-p*p);}
`
export const pigment=`
 vec3 mm=vRest*1000.;
 float signedX=mm.x;
 float x=abs(mm.x),y=mm.y,z=mm.z;
 float faceMask=smoothstep(32.,67.,z);
 float side=sign(signedX);
 float px=x-eyeLine.x;
 float py=y-eyeLine.y;
 float soft=feature.x;
 float kid=feature.y;
 float age=weather*weather;
 float longSide=gauss(x-57.,21.);
 vec3 older=texture2D(creases,vMapUv).rgb;
 vec3 young=texture2D(map,vMapUv).rgb;
 vec3 skinBase=mix(young,older*vec3(1.017,1.006,.986),weather);
 vec3 skin=diffuseColor.rgb/max(young,vec3(.0001))*skinBase;
 // Coarse irregularity is separate from the actual surface relief.
 vec2 lay=mm.xy+vec2(.27*mm.z,-.225*mm.z);
 vec2 orient=vec2(mm.z+.283*mm.x,mm.y-.184*mm.x);
 vec4 poreMap=mix(texture2D(dermalMap,lay*.01443+profileSeed*.1271),
                 texture2D(dermalMap,orient*.01443+profileSeed*.1213),
                 smoothstep(54.,78.,x));
 vec4 leather=texture2D(dermalMap,(lay+vec2(.18,-.14)*lay.yx)*.00541+profileSeed*.111);
 float fleck=poreMap.a;
 float melanin=texture2D(grain,lay*.00068+profileSeed).g-.5;
 float freckle=texture2D(grain,mm.xy*.00123+vec2(.22,.32)*profileSeed).g;
 float salt=texture2D(grain,mm.xy*.000254+vec2(.7,.237)*profileSeed).g-.5;
 float fineFade=1.-smoothstep(.44,1.79,length(fwidth(mm.xy)));
 float grainFade=1.-smoothstep(1.05,3.72,length(fwidth(mm.xy)));
 // Vascular undertone under the cheekbones and the tip of the nose.
 float noseY=feature.z;
 float nose=gauss(y+noseY,10.21)*gauss(x,14.);
 float cheek=gauss(px-10.,19.8)*gauss(py+21.,17.);
 float temple=gauss(px-22.,12.81)*gauss(py+7.,16.);
 float heat=faceMask*((.978+.22*soft)*cheek+(.456+.114*kid)*nose+.216*temple+.054+.186*kid*cheek);
 float warm=heat*(.82+.11*soft+.41*salt+.39*melanin+.17*fleck);
 float orbit=gauss(py,12.13)*gauss(px,14.12)*faceMask;
 float ridge=gauss(y+noseY*.441,25.)*gauss(x,7.1)*faceMask;
 float shadow=gauss(abs(px)-6.2,8.2)*gauss(py+5.,1.28)*faceMask;
 skin*=vec3(1.0+.096*warm,1.-ruddy*.041*warm,1.-.046*warm);
 skin*=1.+.067*(fleck-.5)+.146*melanin+.096*salt;
 skin*=1.+ridge*.086+.061*gauss(y-24.,15.)*gauss(x,29.)*faceMask;
 skin*=1.+orbit*(.121+.026*soft)-.037*shadow;
 float infra=gauss(px+.312,15.71)*gauss(py+9.77,6.16)*faceMask;
 skin*=1.+infra*(.101+.054*age);
 skin+=vec3(.0067,.0039,.0021)*infra;
 // Subtle unevenness across the cheeks, nasal base and the ear.
 vec2 bridgeUV=mm.xy*.00177+vec2(.311,.428)*profileSeed;
 float tipD=texture2D(grain,bridgeUV).g-.5;
 float faceRise=gauss(py+24.,16.41)*gauss(px-9.79,22.)*faceMask;
 float flush=(.069+.139*kid+.061*soft)*faceRise*(.76+.423*salt+.64*tipD);
 skin*=vec3(1.+.349*flush,1.-.517*flush,1.-.43*flush);
 float bridgeDapple=gauss(py+16.,8.7)*gauss(x,35.)*faceMask;
 skin*=1.-vec3(.145,.246,.277)*smoothstep(.655,.912,freckle-.134*tipD)*bridgeDapple*grainFade;
 float flare=gauss(y+noseY+5.39,2.945)*gauss(x-(11.71-1.23*soft),3.57)*faceMask;
 skin*=1.-.161*flare;
 
 // Capillaries and freckles along sunlit faces. Keep variation out of the
 // eye whites and leave pore-scale changes to the normal lobe.
 float speck=(.427+age*.795+.236*sin(profileSeed))*smoothstep(.752,.968,freckle);
 skin*=1.-vec3(.263,.471,.487)*speck*(.59*heat+temple*faceMask)*grainFade;
 float pores=(poreMap.r-.5)*(.52+.45*(1.-soft)+.27*age);
 float bump=(leather.r-.5);
 skin*=1.+pores*.326+.246*bump;
 // Thin colour in the middle of the cheek picks up cool daylight.
 // A narrow red band over the cheekbone survives in backlight.
 float apples=gauss(px-9.74,19.58)*gauss(py+16.14,8.15)*faceMask;
 float veins=clamp(.761+tipD+.611*melanin+.343*salt,.177,1.25);
 skin*=vec3(1.+.135*apples*veins,1.-.052*apples,1.-.031*apples+.058*soft);
 skin+=vec3(.0081,.0038,.0027)*(.361*faceRise+.477*ridge+.571*temple*faceMask);
 // A more definite alar groove, kept separate from the eye sockets.
 float wing=gauss(x-14.1+2.34*soft,1.81)*gauss(y+noseY+2.7,4.64)*faceMask;
 skin*=1.-wing*.118;
 // A muscle map: folds form only where skin compresses. Fade the smallest
 // ridges as they approach a single pixel instead of sharpening everything.
 float smiling=faceCue.x;
 float listen=faceCue.y;
 float thought=faceCue.z;
 float wink=faceCue.w;
 float wave=.33*sin(x*.682+profileSeed+.296*cos(.226*y))+.158*sin(y*1.251+x*.16)+.97*melanin;
 float row=y+1.88*sin(.087*signedX+profileSeed)+.0037*x*x+.416*wave;
 float lines=gauss(row-31.,.697)+.763*gauss(row-37.43,.564)+.586*gauss(row-25.5,.831);
 float fineCrease=(.096+.189*listen)*lines*gauss(x,38.5)*(.016+.92*age);
 float knot=gauss(x-5.81-.28*(y-17.)-.54*wave,1.07)*gauss(y-18.,9.7);
 fineCrease+=.172*knot*(.272*age+.928*thought);
 float crows=py+2.42+.217*px+.527*sin(px*.34+profileSeed+.43*side)+.65*wave;
 float wrinkles=gauss(crows,.74)+.44*gauss(crows+3.2,.57)+.51*gauss(crows-.17*(px+2.7),.53);
 fineCrease+=.211*wrinkles*gauss(px-15.,9.)*(.062+.89*age+.438*smiling*weather);
 float smileLine=x-(21.5+1.86*side*sin(profileSeed)-.291*(y+47.)-.0043*(y+55.)*(y+55.));
 float laugh=gauss(smileLine+wave,1.24)*gauss(y-lipAnchor.x-11.44,15.);
 fineCrease+=.162*laugh*(.15+1.15*age+.436*smiling);
 fineCrease*=faceMask*grainFade;
 float rootFold=gauss(py+.074*px+7.81,1.001)*gauss(px,11.21)*(.37+weather);
 float trough=.124*gauss(py+12.-.027*px*px,1.661)*gauss(px,12.39)*age;
 fineCrease+=faceMask*grainFade*(.036*rootFold+trough);
 skin*=1.-fineCrease*1.174;
 // Fold of the upper lid, warm lower lash line and soft shadow under the brow.
 float edgeY=py-6.97+.0327*px*px-.091*px;
 float lidFold=(1.-.638*wink)*gauss(edgeY,.661)*gauss(px,11.26)*faceMask;
 float underFold=(1.-.339*wink)*gauss(py+6.41-.016*px*px-.061*px,.813)*gauss(px-2.51,11.665)*faceMask;
 float makeup=(1.-.874*kid)*gauss(py-3.01,5.15)*gauss(px-6.41,10.4)*faceMask*soft;
 skin*=vec3(1.-.048*makeup,1.-.173*makeup,1.-.136*makeup);
 float lowerRose=(1.-.759*kid)*gauss(py+6.14,4.54)*gauss(px-6.39,9.17)*soft*faceMask;
 skin*=vec3(1.-.047*lowerRose,1.-.096*lowerRose,1.-.061*lowerRose);
 skin*=1.-(.147*lidFold+.054*underFold)*(1.-.42*kid);
 // Tiny colour changes where vessels lie close to the lower lid.
 float ciliary=gauss(py+4.46-.0197*px*px-.079*px,1.14)*gauss(px,12.76)*faceMask;
 skin*=vec3(1.004,1.-.086*ciliary,1.-.091*ciliary);
 float ageSpot=smoothstep(.742,.978,abs(salt+.743*melanin)+.331*fleck)*(.283+.684*age);
 skin*=1.-ageSpot*(.72*heat+.85*temple)*vec3(.08,.128,.157);
 
 skin*=1.-(.061-.038*wink)*gauss(py-.191,2.56)*gauss(px,14.3)*faceMask;
 // Rose comes through the thinner vermilion. The inside of the mouth has
 // no sky reflection. A narrow line of moisture sits on the lower roll.
 float L=lipAnchor.x;
 float rad=feature.w;
 float Ly=y-L;
 float nx=x/rad;
 float arch=Ly-1.743*nx*nx+.498*gauss(x,2.91)-.39*gauss(x-6.9,4.12);
 float border=(1.-smoothstep(.633,1.12,nx));
 float blade=1.-pow(clamp(nx/1.09,0.,1.),2.03);
 float lips=(1.-smoothstep(4.682,8.48,abs(arch-.56)/max(.217,blade)))*faceMask*border;
 float chin=gauss(Ly+16.,5.02)*gauss(x,14.3)*faceMask;
 float concave=lipAnchor.y-z-.01335*x*x;
 float interior=smoothstep(-1.331,2.631,concave)*faceMask*(1.-smoothstep(.796,1.09,nx))*gauss(Ly,11.);
 float red=(.236+.194*soft-.23*kid)*lips;
 skin*=mix(vec3(1.),vec3(1.007,.69,.767),red);
 skin+=vec3(.0088,.0037,.0042)*red*soft;
 skin=mix(skin,skin*vec3(.961,1.186,1.169),kid*lips);
 skin*=1.-.048*chin-.079*gauss(arch-3.8,2.4)*lips;
 skin=mix(skin,vec3(.027,.0049,.0038),.953*interior);
 float lipLine=gauss(arch+.316,1.27)*(1.-smoothstep(.64,1.,nx))*faceMask;
 float lowerLip=gauss(arch+3.67,2.57)*lips;
 skin*=1.-.227*lipLine;
 float lipRibs=sin(3.776*signedX+.33*Ly+.52*wave)*lips*grainFade;
 skin*=1.+lipRibs*.032;
 float tint=gauss(arch-2.42,3.41)*lips*.065;
 skin*=vec3(1.+.318*tint,1.-.763*tint,1.-.61*tint);
 skin*=1.-.096*gauss(x-rad+1.,3.91)*gauss(arch,2.6)*faceMask;
 float cornerRose=gauss(x-rad,4.3)*gauss(arch,3.21)*faceMask;
 skin+=vec3(.008,.0024,.0017)*soft*cornerRose;
 // Brow follicles and facial hair. The 3D groom picks up the highlights.
 ${follicles}
 float grown=smoothstep(.394,.62,whiskers);
 float hairZone=smoothstep(26.,68.,z);
 float jawLine= -y+.716*max(0.,x-10.)+wave*2.253;
 float jaw=smoothstep(86.,111.,jawLine)*(1.-smoothstep(41.,73.,x));
 float crest=gauss(jawLine-101.,15.47);
 float jawShadow=.72*jaw+.36*crest+.161*gauss(jawLine-88.,13.11);
 float storm=gauss(x-48.,14.)*gauss(y+63.,18.)*mix(1.,.793,age);
 float saltRim=smoothstep(23.,57.,-y)*gauss(x-52.,7.41)*gauss(y+40.,18.);
 float lipEdge=y+beardline+.321*x+.94*wave;
 float lip=gauss(lipEdge,5.27)*smoothstep(-.39,5.,x)*(1.-smoothstep(15.,26.,x));
 float rootLine=gauss(lipEdge-1.47+.221*x,3.976+1.7*gauss(x-12.,4.5))*smoothstep(.2,4.,x)*(1.-smoothstep(13.,26.,x));
 float soul=gauss(x,7.9)*gauss(y-L+16.,6.13);
 float scruff=clamp(whiskers*(jawShadow+.729*lip+.38*storm+.717*soul+.413*saltRim)*hairZone,0.,1.);
 vec3 undertone=mix(vec3(.032,.018,.014),vec3(.116,.107,.092),smoothstep(.583,.981,weather));
 float softRoots=clamp(.988*rootLine+.783*jaw+.372*soul+.237*crest+.427*storm,0.,1.);
 float beads=smoothstep(.431,.733,texture2D(grain,(mm.xy+wave+mm.zz*.14)*vec2(.00331,.001871)).g);
 float tuft=clamp(.849+.357*(beads-.5)+.617*(fleck-.5)+.481*melanin,.35,1.43);
 skin=mix(skin,undertone,clamp(softRoots*hairZone*grown*tuft*(.619+.106*grainFade),0.,.949));
 skin*=1.-min(.688,scruff*(.213+.451*fleck+.31*melanin));
 // Skin stretched over a closed eyelid receives light where the
 // resting face has baked socket occlusion. Recover that diffuse lobe.
 float closed=wink*gauss(py-4.13,2.71)*gauss(px,13.1)*faceMask;
 skin=mix(skin,skinBase*diffuse*vec3(.919,.826,.758),closed*.678);
 skin*=1.+(.11*wink)*orbit;
 skin*=1.-.172*gauss(y+noseY+10.15,3.93)*gauss(x,14.)*faceMask;
 skin*=.758+.242*smoothstep(-152.,-89.,y);
 ${neckSkin}
 float helix=gauss(x-76.,11.)*gauss(y+18.,31.)*(1.-faceMask);
 skin*=vec3(1.+.071*helix,1.-.069*helix,1.-.045*helix);
 // A softer, warm return on thin lower-lid skin avoids the hard
 // transition from a sunlit cheek to a recessed socket.
 skin+=vec3(.018,.0114,.0091)*gauss(py+6.1,4.7)*gauss(px-1.2,11.2)*faceMask*(.57+.49*soft);
 skin=mix(skin,vec3(dot(skin,vec3(.28,.6,.12))),.059);
 diffuseColor.rgb=skin;
 fineScatter=.173+.16*soft+.12*heat;
 polish=clamp(.186+.784*ridge+.518*nose+.246*lips+1.16*lowerLip+.187*heat+.133*apples+.257*orbit+.196*salt+.128*bump,0.,1.368);
 microShadow=clamp(1.-.918*interior-.61*orbit-.67*lips+.512*lowerLip-.657*scruff-.39*fur-.72*helix,0.,1.);
`
export const cuticle=`
 float skinHeight=neckHeight+(.386-.127*kid)*pores+.226*bump-1.22*fineCrease-.147*lidFold-.085*underFold+.008*lipRibs;
 normal=reliefNormal(normal,skinHeight,vViewPosition);
 roughnessFactor=clamp(.568-.156*polish+.026*age+.118*scruff-.043*soft+.118*bump+.129*interior,.361,.776);
`


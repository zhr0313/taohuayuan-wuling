import {needlework,stitched} from './brocade.js'
// Pattern space in metres is independent of the view and of joint transforms.
// Signed UV ranges mark sleeves, hems and sashes. The diagonal facing uses a
// separate normalized width, so its piping follows the folded edge.
export const textileDeclarations=needlework+`
varying vec2 loom;
uniform sampler2D yarn;
float threadLine(float d,float halfWidth,float aa){
 return 1.-smoothstep(max(.0,halfWidth-aa*.533),halfWidth+.62*aa,abs(d));
}
float rhombus(vec2 p){return abs(p.x)+abs(p.y);}
float dotWeave(float x){return abs(fract(x)-.5);}
`
export const threadColor=`
 float cut=floor(loom.x);
 bool decorated=loom.x>=14.;
 bool lapel=loom.x>=3.&&!decorated;
 bool coatHem=loom.x<-2.24&&loom.x>-4.71;
 bool cuffs=loom.x<-.61&&loom.x>-2.24;
 bool sash=loom.x<-5.;
 vec2 st=loom;
 if(decorated)st.x-=loom.x>=17.?17.:14.;
 if(lapel)st.x=fract(loom.x)*.048;
 if(cuffs)st.x+=2.;
 if(coatHem)st.x+=4.;
 if(sash)st.x+=7.;
 // The longitudinal slubs are independent of transverse colour variation.
 
 float farWeave=1.-smoothstep(.0024,.009,length(fwidth(st)));
 vec4 a=texture2D(yarn,st*vec2(1.183,.277));
 vec4 b=texture2D(yarn,st.yx*vec2(1.411,.182));
 vec4 dye0=texture2D(yarn,st*vec2(.122,.328));
 vec4 thread=texture2D(yarn,st*3.673);
 float indigo=texture2D(yarn,st*.086+vec2(.28,.13)).g;
 float slub=(.334*a.r+.229*b.r+.199*dye0.r+.238*thread.r-.5);
 float grain=.173*(thread.b-.5)+.174*(a.g-.5)+.145*(b.g-.5);
 float haze=1.+.071*(indigo-.5)+.082*(dye0.g-.5);
 float fine=slub+grain*.61;
 diffuseColor.rgb=max(vec3(.00019),diffuseColor.rgb);
 diffuseColor.rgb*=haze*(.993+.574*slub+.523*grain*farWeave);
 // Worn selvedges and blocks of uneven plant dye. Coordinates
 // stay in cloth space through skinning, walking, and folds at the elbow.
 float s0=st.x*19.7+.183*sin(22.13*st.y+st.x*4.3);
 float starchy=texture2D(yarn,vec2(s0*.0031,st.y*.00891)).g-.5;
 float worn=texture2D(yarn,vec2(st.x*.0149,st.y*.0116)).r-.5;
 float fibre=texture2D(yarn,vec2(st.x*1.804,st.y*.0572)).g-.5;
 float loft=texture2D(yarn,vec2(st.x*.043,st.y*1.71)).r-.5;
 float hairs=clamp(1.-smoothstep(.0008,.0041,length(fwidth(st))),0.,1.);
 float yarnEnds=.42*fibre+.513*loft;
 float mottled=.137*worn+.072*starchy;
 diffuseColor.rgb*=1.+mottled+(.254+.194*hairs)*yarnEnds;
 float bindingDust=smoothstep(.29,.476,yarnEnds+.14*starchy);
 diffuseColor.rgb+=vec3(.032,.026,.019)*hairs*bindingDust;
 float gold=0.,depthStitch=0.,seamFloor=0.,damask=0.,flash=0.;

 if(lapel){
    float f=fract(loom.x);
    float q=(f-.5)*2.433;
    float x=abs(q),y=loom.y;
    float edge=clamp(fwidth(q),.006,.71);
    float fade=1.-smoothstep(.082,.56,edge);
    float shadow=threadLine(x-.88,.068,.043+edge);
    float piping=threadLine(x-.79,.031,edge);
    float twin=threadLine(x-.62,.013,.009+edge);
    float placket=threadLine(x-.674,.022,.019+edge);
    float stitch=threadLine(x-.903,.013,edge)*threadLine(dotWeave(y*177.+sign(q)*.24),.326,.12);
    gold=(piping+.69*twin+.496*stitch)*(cut==3.?.477:.863);
    seamFloor=shadow*.61+.57*placket;
    depthStitch=.432*piping+.374*twin;
    vec2 k=vec2(q,fract(y*23.67+.071)-.5);
    float pattern=0.;
    
    vec3 silk=mix(vec3(.369,.314,.226),diffuseColor.rgb,.157);
    if(cut==3.){
       // Narrow everyday tape, with diamonds figured on the reverse.
       float on=threadLine(rhombus(vec2(k.x*.87,k.y))-.497,.046,.047+edge);
       float inlay=threadLine(rhombus(vec2(k.x*.89,k.y))-.293,.019,edge);
       pattern=.344*on+.339*inlay;
       damask=.137;
    }else if(cut==4.||cut==7.){
       // A continuous stem and paired willow leaves picked in silk.
       float t=y*19.74,stem=.128*sin(t*6.28318);
       vec2 leaf=vec2(q,fract(t)-.5);
       float v=abs(leaf.x);
       
       float u=leaf.x>0.?1.:-1.;
       float vein=abs(leaf.y+.703*leaf.x-.176*u);
       float blade=length(vec2(3.496*(v-.243),vein*5.92));
       pattern=.758*threadLine(q-stem,.023,edge)+.683*threadLine(blade-.839,.108,edge*3.);
       pattern+=.527*threadLine(vein,.021,.017+edge)*(1.-smoothstep(.127,.198,abs(v-.245)));
       pattern+=.716*threadLine(length(vec2(leaf.x-.09,leaf.y+.333))-.072,.023,edge);
       silk=vec3(.684,.42,.193);
       if(cut==7.)silk=vec3(.771,.38,.196);
       damask=.443;
    }else if(cut==5.){
       // The magistrate's narrow gilt key fret.
       vec2 f0=vec2(x,abs(fract(y*29.)-.5));
       vec2 g0=abs(f0-vec2(.254,.251));
       vec2 g1=abs(f0-vec2(.295,.286));
       float outerKey=threadLine(max(g0.x,g0.y)-.209,.028,edge);
       float innerKey=threadLine(max(g1.x,g1.y)-.083,.032,edge);
       pattern=.931*outerKey+.815*innerKey;
       silk=vec3(.786,.411,.125);
       damask=.684;
    }else{
       // Paired ripples for the elder and scholar.
       vec2 uv0=vec2(k.x,k.y*.884);
       float l0=length(vec2(abs(uv0.x)-.282,uv0.y));
       float l1=length(vec2(uv0.x,.442-abs(uv0.y)));
       pattern=.73*threadLine(l0-.239,.029,edge)+.56*threadLine(l0-.121,.026,edge);
       pattern+=.691*threadLine(l1-.293,.028,edge);
       pattern+=.8*threadLine(rhombus(k)-.161,.026,edge);
       silk=vec3(.542,.472,.301);
       damask=.347;
    }
    float center=1.-smoothstep(.45,.577,x);
    pattern*=center;
    flash=fade*gold;
    depthStitch+=.543*pattern;
    float gloss=clamp((.544*gold+damask*pattern)*fade,0.,.65);
    diffuseColor.rgb*=1.-.44*seamFloor*fade+.104*pattern;
    diffuseColor.rgb=mix(diffuseColor.rgb,silk*(.842+.318*thread.r),gloss);
 }else if(coatHem||cuffs||sash){
    // Rows of wrapped thread along the cut edge, followed by a small
    // woven border. The inside of a cuff falls back into soft shadow.
    float y=st.y;
    float edge=clamp(fwidth(y),.00017,.021);
    float fade=1.-smoothstep(.0021,.0124,edge);
    float width=sash?.068:cuffs?.061:.074;
    float across=sash?y:cuffs?y-.568:-y;
    float turn=abs(across-.5*width);
    float rim=threadLine(turn-width*.362,.00113,edge);
    float trough=threadLine(turn-width*.431,.002,edge+.00081);
    float band=threadLine(turn-width*.261,.00056,edge);
    float stitch=threadLine(turn-width*.436,.00041,edge)*threadLine(dotWeave(st.x*131.43),.263,.17);
    float tape=length(vec2(.738*dotWeave(st.x*37.38),turn*26.7));
    float brocade=threadLine(tape-.333,.034,edge*26.7);
    float border=1.-smoothstep(.016,.026,turn);
    depthStitch=(.58*rim+.33*band+.534*stitch+.237*brocade*border)*fade;
    flash=.236*depthStitch;
    diffuseColor.rgb*=1.-.411*trough*fade+.126*brocade*border*fade;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.495,.357,.188),.293*depthStitch);
 }
 ${stitched}
 // Jacquard only catches the light at glancing angles. It is expressed
 // through the normal and the rough sheen, never cut into the silhouette.
 float drift=sin(3.14*dot(st,vec2(7.,9.)))*.017;
 vec2 ikat=vec2(st.x+st.y*.624+drift,st.x-st.y*.691);
 float jac=dotWeave(ikat.x*31.242)+dotWeave(ikat.y*31.242);
 float warp=threadLine(jac-.581,.075,.081)*farWeave;
 float coarse=threadLine(jac-.337,.024,.053)*farWeave;
 float nap=(.23*warp+.092*coarse);
 diffuseColor.rgb*=.991+nap*.066;
`
export const grainNormal=`
 vec3 rawNormal=normal;
 vec3 across=dFdx(-vViewPosition),along=dFdy(-vViewPosition);
 vec3 N1=dFdx(normal),N2=dFdy(normal);
 float radius1=length(across),radius2=length(along);
 float curvature=(dot(across,N1)/max(1.e-7,dot(across,across))+dot(along,N2)/max(1.e-7,dot(along,along)))*.5;
 vec3 Tx=cross(along,normal),Ty=cross(normal,across);
 float det=dot(Tx,across);
 float h=.00069*fine+.000239*nap+.00093*depthStitch+.00038*yarnEnds+.00042*mottled;
 vec3 dd=(Tx*dFdx(h)+Ty*dFdy(h))*sign(det)/max(.000000047,abs(det));
 normal=normalize(normal-dd/(1.27+length(dd)));
 float mobileWeave=1.-smoothstep(.002,.014,max(radius1,radius2));
 roughnessFactor=clamp(.832-.088*float(lapel)-.272*depthStitch+.231*slub+.098*grain,.448,.947);
`
export const textileLight=`
 vec3 E=normalize(vViewPosition);
 vec3 K=normalize(vec3(-.586,.75,.518));
 float NdotV=clamp(dot(rawNormal,E),0.,1.);
 float velvet=pow(max(.0001,1.-NdotV),2.8);
 float lightSpot=clamp(.23+dot(normal,K)*.793,0.,1.);
 float glow=pow(max(0.,dot(normal,normalize(E+K))),32.);
 float pore=clamp(curvature,-171.,116.)*.00151;
 float valley=smoothstep(.0,71.,-curvature);
 float dimples=mix(1.,1.-.167*valley+.489*pore,.35+.65*mobileWeave);
 vec3 hue=mix(vec3(.18,.162,.143),sqrt(clamp(diffuseColor.rgb,vec3(.00013),vec3(1.4))),.78);
 float clothW=lapel?.951:cuffs?.613:sash?.64:.542;
 vec3 edgeLight=hue*(.089*velvet+.043*glow+.051*nap*lightSpot)*(.27+.73*lightSpot)*clothW;
 float diffuseRoll=clamp(dot(rawNormal,K)*.452+.74,.37,1.23);
 float softNap=1.-smoothstep(.043,.77,dot(rawNormal,E));
 // A raised ridge wears and reflects side light first. Uneven dye and
 // slubs move with each fold, so this glint stays fixed to the fabric.
 float wornFold=mix(.943,1.095,smoothstep(-.041,.111,pore));
 float napLift=clamp(.37+2.19*pore+1.32*mottled+.547*yarnEnds,.0,1.);
 float grazed=(.137+.863*softNap)*napLift*lightSpot;
 edgeLight+=mix(hue,vec3(.53,.429,.312),.142)*(.074+.042*grain)*grazed;
 dimples*=mix(.804,1.144,diffuseRoll)*wornFold;
 edgeLight+=hue*(.022+.037*yarnEnds)*softNap*lightSpot;
 outgoingLight=outgoingLight*dimples+edgeLight;
 outgoingLight+=vec3(.212,.159,.082)*flash*(.137+.688*glow+.26*lightSpot);
`

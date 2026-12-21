// MPFB rest-space hand landmarks (millimetres). The finger joints move
// with the original skin, even on the hand carrying the basket or flower.
export const handUniforms=`
 uniform sampler2D sunSpots;
 uniform vec4 ageAndWork;
 varying float wristOcclusion;
 varying vec4 vDigit;
 float riseAt(float x,float radius){float a=x/radius;return exp(-a*a);}
`
export const palmShade=`
 vec3 uvw=1000.*vDigit.xyz;
 float D=-uvw.y,T=uvw.z;
 float dorsal=smoothstep(-.247,.492,vDigit.w);
 float pad=smoothstep(-.127,.712,-vDigit.w);
 float weather=ageAndWork.x*ageAndWork.x;
 float labor=ageAndWork.y;
 float thin=ageAndWork.z;
 float offset=ageAndWork.w;
 float adult=.531+.524*weather+.146*labor;
 float thumb=smoothstep(42.8,47.,T);
 float seg=clamp(floor((T+46.)*.04444),0.,3.);
 vec4 joint=seg<1.?vec4(94.,116.,131.,152.):seg<2.?vec4(102.,133.,158.,183.):seg<3.?vec4(106.,140.,167.,194.):vec4(103.,131.,154.,182.);
 float axial=seg<1.?-33.1:seg<2.?-11.76:seg<3.?11.53:34.17;
 joint=mix(joint,vec4(34.,56.,87.,119.),thumb);
 float lateral=mix(T-axial,uvw.x+36.1,thumb);
 float across=mix(dorsal,smoothstep(58.4,64.,T),thumb);
 float lateralMask=mix(riseAt(lateral,9.3),riseAt(lateral,10.),thumb);
 float digit=smoothstep(joint.x-21.,joint.x+9.,D);
 float end=digit*smoothstep(joint.w-24.,joint.w-5.,D);
 vec3 color0=texture2D(map,vMapUv).rgb;
 vec3 dry=texture2D(sunSpots,vMapUv).rgb;
 vec3 delta=mix(vec3(1.),clamp(dry/max(color0,vec3(.003)),.46,1.64),weather*.616);
 diffuseColor.rgb*=delta*wristOcclusion;
 diffuseColor.rgb*=vec3(1.,.993,1.026)+vec3(.0,.036,.058)*(1.-smoothstep(41.,139.,D));
 vec2 q=(vec2(T,D)+uvw.x*vec2(.247,.142));
 vec4 detail=texture2D(dermalMap,q*.016332+offset);
 vec4 ridge=texture2D(dermalMap,(q+q.yx*vec2(-.073,.177))*.005843+offset*.313);
 float grain=detail.r-.5;
 float noise=ridge.r-.5;
 float fidelity=1.-smoothstep(.649,2.83,length(fwidth(q)));
 float irregular=.453*noise+.69*grain+.16*sin(1.257*D-.493*T);
 float y=D-.0166*lateral*lateral;
 float base=riseAt(D-joint.x+4.,9.7);
 float knuckle=riseAt(y-joint.y,6.9)+riseAt(y-joint.z,5.3);
 float red=clamp((base*.84+knuckle*.943)*lateralMask+.506*end+.379*pad,0.,1.);
 diffuseColor.rgb*=vec3(1.+.037*red,1.-red*(.096+.039*weather),1.-.122*red);
 diffuseColor.rgb*=1.+(.351*grain+.293*noise)*adult+.126*(detail.a-.5);
 float ageSpot=smoothstep(.792,.957,texture2D(dermalMap,q*.00126+offset*.0225).a)*adult*(.37+.54*weather)*dorsal*(1.-.81*digit);
 diffuseColor.rgb*=1.-vec3(.161,.31,.347)*ageSpot;
 // The white nail bed and the tip reflect daylight on a much smoother
 // surface than the knuckle. The specular follows the finger's normal.
 float nailCenter=joint.w-(seg<.6?7.47:9.6);
 float span=mix(seg<.6?4.3:5.58,6.81,thumb);
 float nailRatio=pow(abs(lateral/span),2.55)+pow(abs((D-nailCenter)/(span*1.37)),2.55);
 float nail=(1.-smoothstep(.777,1.38,nailRatio))*across;
 float tip=nail*smoothstep(joint.w-4.85,joint.w-2.19,D);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.063,1.027,1.093)+vec3(.014,.009,.009),nail);
 diffuseColor.rgb+=vec3(.058,.041,.027)*tip;
 // Shade and relief accumulate separately. A bend has a dominant line
 // on the palm side, with finer transverse folds on the outside.
 float groove=riseAt(y-joint.y+irregular,.87)+riseAt(y-joint.z-.19-irregular,.816);
 float trace=riseAt(y-joint.y+irregular-2.61,.614)+riseAt(y-joint.y+irregular+2.32,.61);
 trace+=riseAt(y-joint.z+irregular+2.11,.61)+riseAt(y-joint.z+irregular-2.1,.668);
 trace+=.64*riseAt(y-joint.x+2.37+irregular,.971)+.41*riseAt(y-joint.x-.58+irregular,.896);
 groove=(groove*(.72+.29*pad)+trace*.458)*lateralMask;
 float bent=D-14.+.21*T;
 float cut=.67*riseAt(bent-.0071*T*T+irregular,1.14)+.51*riseAt(bent-5.46-irregular,.79);
 float life=riseAt(T-(.00936*(D-42.)*(D-42.)+3.4)+irregular,1.31)*riseAt(D-41.,32.);
 float middle=riseAt(D-66.-.196*T-.0033*T*T+irregular+.88*sin(.221*T),1.26)*riseAt(T-6.,31.);
 float upper=riseAt(D-76.+.157*T+.0031*T*T+irregular+1.75*cos(.116*T),1.23)*riseAt(T+16.,24.);
 float sweep=riseAt(D-96.8-.178*T+irregular+.851*sin(.29*T),1.16)*riseAt(T+6.,32.);
 float rail=(life+.91*middle+.883*upper+.673*sweep+cut)*pad;
 float crease=(groove+rail)*adult*(.637+.363*fidelity)*(.928+.473*noise+.27*grain);
 diffuseColor.rgb*=1.-.162*crease;
 // Translucent veins and extensor tendons on the dorsum. Each branch
 // tapers out before the wrist and fades beneath the knuckles.
 float track=T+6.76+2.92*sin(.093*D+offset)-.176*D+.41*irregular;
 float vessel=riseAt(track-7.2,1.95)*riseAt(D-49.,43.);
 vessel+=.749*riseAt(track+.34*(D-46.)-6.2+2.87*cos(.17*D),1.47)*riseAt(D-68.,24.);
 vessel+=.83*riseAt(T+17.7-.1*D+3.47*sin(.07*D+offset),1.67)*riseAt(D-32.,50.);
 vessel*=dorsal*(.141+.264*labor+.588*weather);
 float tendon=riseAt(lateral-axial*.0033*(D-106.)+.237*irregular,3.65)*riseAt(D-74.,35.)*dorsal;
 float hollow=riseAt(abs(lateral)-5.01,2.72)*riseAt(D-69.,32.)*dorsal;
 diffuseColor.rgb*=1.-vessel*vec3(.213,.058,.026)+vec3((.085*tendon-.087*hollow)*adult);
 float relief=.215*grain+.128*noise-.338*crease-.042*ageSpot+.503*vessel+.727*tendon*adult;
 fineScatter=.294+.169*end+.053*thin;
 polish=.212+.811*nail+.134*red;
 microShadow=.794*wristOcclusion;
 normal=reliefNormal(normal,relief*fidelity,vViewPosition);
 roughnessFactor=clamp(.609+.078*weather-.168*nail+.069*noise,.394,.757);
`

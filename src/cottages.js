import {T,group,mesh,style,decode,attr,K,rand,sin,cos} from './kit.js'
// Blender's original tiled roofs, caps and ridge stay in place. Match
// by primitive and instance count so terrain rock or bridge wood cannot
// be discarded merely because it shares the same material.
const previous={
  'Karst limestone':[324,360,324],'Lime plaster':[468,468,468],
  'Cedar':[5364,10440,6444],'Timber':[4104,8352,4104],'Vermilion':[408,816,408]
}
export function replacesHouse(material,geometry,items){
 const key=previous[material.name]
 return !!key&&key[5-items.length]===geometry.index?.count&&items.length>=3&&items.length<=5
}
function frame(data,offset){
 const n=data.getUint32(offset,true)
 offset+=4
 const p=new Float32Array(3*n),norm=new Int8Array(3*n),c=new Float32Array(3*n),slot=new Uint8Array(n)
 const gamma=Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r)
 for(let i=0;i<n;i++,offset+=13){
   for(let j=0;j<3;j++){
     p[3*i+j]=data.getInt16(offset+2*j,true)/3000
     norm[3*i+j]=data.getInt8(offset+6+j)
     c[3*i+j]=gamma[data.getUint8(offset+10+j)]
   }
   slot[i]=data.getUint8(offset+9)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',attr(p))
 g.setAttribute('normal',new T.BufferAttribute(norm,3,true))
 g.setAttribute('family',attr(slot,1))
 g.setAttribute('color',attr(c))
 g.computeBoundingSphere()
 return [g,offset]
}
const villageVarying=`
varying float panel;
varying vec3 shopAxis;
varying vec4 footing;
`
const material=`
 vec3 q=vRest;
 float height=q.y;
 float high=footing.y;
 float halfWidth=footing.x;
 float seed=footing.z;
 float weight=footing.w;
 bool wall=(abs(panel-1.)<.2||abs(panel-11.)<.2);
 bool paper=(abs(panel-7.)<.2||abs(panel-12.)<.2);
 bool stone=abs(panel-2.)<.2;
 bool bronze=abs(panel-6.)<.2;
 bool fixture=abs(panel-8.)<.2;
 bool cedar=(panel>2.5&&panel<5.5)||abs(panel-10.)<.2;
 vec3 absolute=abs(shopAxis);
 bool side=absolute.x>max(absolute.y,absolute.z);
 bool top=absolute.y>max(absolute.x,absolute.z);
 vec2 st=top?q.xz:vec2(side?q.z:q.x,height);
 if(abs(panel-4.)<.2)st=st.yx;
 vec2 un=st+vec2(1.467,3.1)*seed;
 float rough=texture2D(grit,un*.237).x-.5;
 float muck=texture2D(grit,un*.0878+vec2(.129,.537)).r-.5;
 float dust=texture2D(grit,un*vec2(.243,.038)).r-.5;
 float salt=texture2D(grit,un*2.1).r-.5;
 float lime=texture2D(grit,un*.711+vec2(0.,.85)).r-.5;
 float edge=clamp(.744+.32*smoothstep(.317,.816,height),.7,1.);
 float distress=0.;
 float lamp=0.;
 vec3 lampColour=vec3(1.,.581,.274);
 float lit=1.;
 float distanceFade=1.-smoothstep(.014,.132,length(fwidth(st)));
 if(cedar){
   vec2 uv=un*vec2(1.191,.317);
   vec3 wood=texture2D(plank,uv*.441).rgb;
   float fibre=texture2D(grit,uv*vec2(2.14,.159)).r-.5;
   float knots=.331*wood.r+.536*wood.g+.133*wood.b;
   float grain=.534*fibre+.417*dust+.537*lime+1.46*(knots-.166);
   float erosion=clamp(grain+.518*rough+.267,0.,1.);
   diffuseColor.rgb*=clamp(.883+grain,.433,1.759);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.168,.133,.092),erosion*.236);
   distress=.00116*fibre+.0018*knots+.00057*dust;
   lit=(.79+.21*smoothstep(.597,1.41,height))*(1.-.351*smoothstep(high-.848,high+.271,height));
 }else if(stone){
   vec3 face=texture2D(slate,un*.381).rgb;
   float wet=.27*(1.-smoothstep(.216,.653,height+rough*.61+muck*.43));
   diffuseColor.rgb*=clamp(.727+.964*face+.27*lime+.938*rough+.736*salt,vec3(.361),vec3(1.471));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.042,.014),wet);
   lit=.53+.45*smoothstep(-.046,.819,height);
   distress=.0024*face.r+.0011*lime+.0007*dust;
 }else if(wall){
   // Absorbed water, lime bloom and a broad overhang shadow.
   float drip=texture2D(grit,un*vec2(.794,.096)).r-.5;
   float tide=rough*.28+.4*muck+.027*sin(q.x*3.28+q.z*4.)+drip*.113;
   float damp=1.-smoothstep(.713,1.279,height-.254*rough+tide);
   float eaves=1.-.436*smoothstep(high-.931,high+.112,height+.514*dust);
   float border=side?2.477-abs(q.z):halfWidth-abs(q.x);
   float mottle=smoothstep(.112,.266,abs(rough)+.56*lime+.324*muck)*(.46+.46*damp);
   float plaster=.862+.546*rough+.193*salt+.517*lime+.34*drip;
   float angle=abs(sin(seed*4.252));
   float seal=smoothstep(.014,.267,border);
   vec3 dye=mix(vec3(1.,.976,.916),vec3(.819,.903,.951),angle);
   diffuseColor.rgb*=dye*clamp(plaster,.401,1.182)*(.667+.333*seal);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.204,.159,.092),.43*mottle+.337*damp);
   lit=eaves*(1.-.311*damp)*(.966+.071*muck);
   distress=.00149*salt+.0023*mottle+.00117*lime;
 }else if(paper){
   float u=side?abs(q.z)-1.21:abs(q.x)-halfWidth*.658;
   float v=height-(side?1.895:1.864)-2.38*step(3.06,height);
   float radius=length(vec2(u*1.21,v*1.37));
   float edgeShade=clamp(.281+.587*(1.-smoothstep(.36,1.11,radius))+.54*muck+.453*rough+.24*salt,.118,.918);
   lamp=edgeShade*(panel>11.5?.238:.098)*weight;
   lampColour=mix(vec3(1.,.522,.209),vec3(.713,.781,.752),step(11.5,13.-panel));
   diffuseColor.rgb*=.61*edgeShade;
   distress=.00027*salt;
 }else if(fixture){
   float y=height-(high-.826);
   lamp=(.45+.53*cos(5.69*y))*(.731+.526*rough)*weight;
   diffuseColor.rgb*=.765+.277*cos(8.77*y)+rough;
   lampColour=vec3(.582,.081,.012);
 }else if(bronze){
   diffuseColor.rgb*=.87+.63*salt+.278*muck;
   distress=.00052*salt;
 }
 diffuseColor.rgb*=edge*lit;
`
const relief=`
 vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
 vec3 TX=cross(dy,normal),TY=cross(normal,dx);
 float det=dot(TX,dx);
 vec3 grade=(TX*dFdx(distress)+TY*dFdy(distress))*sign(det)/max(.00000014,abs(det));
 normal=normalize(normal-grade*(.34+.66*distanceFade)/(1.243+length(grade)));
 roughnessFactor=bronze?.391:paper?.49:stone?.777:.884;
`
export function byways(root,lots,height,grit,plank,slate){
 const raw=decode('cottages'),data=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),models=[]
 let offset=0
 for(let n=0;n<3;n++){
   let [g,p]=frame(data,offset)
   models.push(g);offset=p
 }
 if(offset!==raw.byteLength)throw Error('村舍数据有误')
 const street=group(root)
 street.name='屋舍俨然'
 const rng=rand(53718)
 for(const [x,d,key,angle] of lots){
    let props=new T.Vector4([3.5,4,5][key],key===1?5.66:3.28,rng(.81,44.28),rng(.42,1.04))
    let m=style('Carpentry',{vertexColors:true,roughness:.849,side:T.DoubleSide},
      {grit:{value:grit},plank:{value:plank},slate:{value:slate},positionInfo:{value:props}},
      'panel=family;shopAxis=normal;footing=positionInfo;',material,
      villageVarying+'uniform sampler2D grit,plank,slate;','outgoingLight+=lamp*lampColour;')
    const prepare=m.onBeforeCompile
    m.onBeforeCompile=sh=>{
       prepare(sh)
       sh.vertexShader=villageVarying+'attribute float family; uniform vec4 positionInfo;\n'+sh.vertexShader
       sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+relief)
    }
    const q=mesh(street,models[key],m)
    q.position.set(x,height(x,d)-.13,-d);q.rotation.y=angle;q.castShadow=true
    q.name='山居 '+['东篱','望溪','桑陌'][key]
 }
 return street
}

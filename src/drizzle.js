import {T,PI,TAU,rand,sin,cos,v} from './kit.js'

// Unlike the morning light inside the mountain, the sky here is high
// silver cloud. Wet hills meet it at a common colour and height.
export const silverSky=`
 vec3 dusk=vec3(.636,.731,.754);
 vec2 l=p.xz/(.106+max(.0,p.y))*.113;
 float cloud=.53*texture2D(tex,l).r+.31*texture2D(tex,l*2.31-.3).r+.16*texture2D(tex,l*6.61).r;
 float opening=pow(max(.0,dot(p,normalize(vec3(-.313,.297,-1.)))),16.);
 vec3 wet=mix(vec3(.702,.772,.789),vec3(.252,.367,.454),smoothstep(.0,.96,h+.342*(cloud-.5)));
 wet+=vec3(1.,.864,.663)*opening*(.129+.36*cloud);
 wet+=vec3(.18,.162,.14)*(cloud-.489)*smoothstep(.012,.33,h);
 vec3 behind=mix(c,wet,smoothstep(.04,.944,mist));
 gl_FragColor=vec4(pow(max(vec3(.003),behind),vec3(2.2)),1.);
`
export const rainWave=`
uniform float rainAmount;
vec3 rainSeed(vec2 id){
 vec3 p=fract(id.xyx*vec3(.16351,.15721,.09217));
 p+=dot(p,p.yzx+29.31);
 return fract((p.xxy+p.yzz)*p.zyx);
}
vec3 circles(vec2 p,float ti){
 vec2 id=floor(p);
 vec3 r=rainSeed(id);
 float t=fract(ti+r.x);
 vec2 center=.236+.528*r.yz;
 vec2 q=fract(p)-center;
 float d=length(q);
 float dr=d-.218*sqrt(t);
 float wave=sin(139.*dr)*exp(-dr*dr*539.)*(1.-smoothstep(.22,.875,t));
 wave*=smoothstep(.0,.12,t)*(1.-smoothstep(.196,.261,d));
 return vec3(wave*q/(d+.0004),max(.0,wave));
}
`
export const streamWeather=`
 vec3 wavelets=vec3(0.);
 if(rainAmount>.01){
    vec2 w=world.xz;
    wavelets=circles(w*1.38,clock*.814)+.792*circles((w+.321)*1.978,clock*1.192);
    wavelets*=rainAmount*(1.-smoothstep(3.9,17.,length(cameraPosition-world)));
    wake+=wavelets.xy*.207;
    a*=.737;b*=.788;
 }
`
export const waterWeather=`
 if(rainAmount>.01){
    float z=distance(world,cameraPosition);
    vec3 fogTone=vec3(.374,.468,.489);
    float lightSpread=pow(max(0.,dot(ray,normalize(vec3(-.244,.14,-1.)))),39.);
    float fogFar=1.-exp(-.00081*z*z);
    vec3 dull=mix(vec3(.029,.073,.081)*(.83+.67*a),refl,clamp(.241+.679*pow(1.-facing,3.27),0.,1.));
    dull+=vec3(.91,.804,.72)*(lightSpread*.203+wavelets.z*.069);
    dull=mix(dull,fogTone,.56*fogFar);
    col=mix(col,dull,.939);
 }
`

// Rain exists in a small world-relative volume. No overlay is attached
// to the camera: drops behind a shoulder or a piling disappear naturally.
export function shower(parent,clock){
 const count=2350,r=rand(5314)
 const data=[],shape=[],index=[]
 for(let i=0;i<count;i++){
   let a=r(0,1),b=r(0,1),c=r(0,1),q=r(.517,1.47)
   for(let k=0;k<4;k++){
     data.push(a,b,c)
     shape.push((k%2-.5)*q,Math.floor(k*.5),r(.822,1.144))
   }
   let n=i*4
   index.push(n,n+1,n+3,n,n+3,n+2)
 }
 let geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(data,3))
 geom.setAttribute('drop',new T.Float32BufferAttribute(shape,3))
 geom.setIndex(index)
 let mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:clock},
  vertexShader:`
   attribute vec3 drop;
   uniform float time;
   varying vec2 visibility;
   void main(){
     vec3 side=vec3(16.,9.,16.);
     vec3 wind=vec3(.071,-.894,.028)*time*(7.1+position.x*2.3);
     vec3 center=fract(position+(wind-cameraPosition)/side+.5)-.5;
     vec3 p=cameraPosition+side*center;
     float fade=1.-smoothstep(.384,.499,max(max(abs(center.x),abs(center.y)),abs(center.z)));
     fade*=smoothstep(.53,1.91,distance(p,cameraPosition))*smoothstep(.17,.29,p.y);
     vec4 pos=viewMatrix*vec4(p,1.);
     pos.xy+=vec2(.00449*drop.x+.0092*drop.y,-(.062+.064*position.z)*drop.y);
     gl_Position=projectionMatrix*pos;
     visibility=vec2(.156*fade*drop.z,drop.y);
   }`,
   fragmentShader:`
    varying vec2 visibility;
    void main(){
      gl_FragColor=vec4(.731,.827,.869,visibility.x*(.193+.807*visibility.y));
    }`
 })
 mat.forceSinglePass=true
 const plane=new T.Mesh(geom,mat)
 plane.name='春雨';plane.frustumCulled=false;plane.renderOrder=4
 parent.add(plane)
 return plane
}

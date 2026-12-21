import {T,Shapes,K,v,PI,TAU,S,G,sqrt,min,max,abs,sin,cos,lerp,rand,style,group,mesh,yarn} from './kit.js'

// Reflections of the two lattice windows in a concave/convex surface.
// Resolve the broad wash separately from the small wobbles in the glaze.
export const polish=`
 vec3 ns=normalize(normal);
 vec3 rv=reflect(-normalize(vViewPosition),ns)*mat3(viewMatrix);
 float incidence=max(.0,dot(ns,normalize(vViewPosition)));
 vec2 window=rv.zy/max(abs(rv.x),.01);
 vec2 w=abs(window-vec2(.0,.19));
 float pane=(1.-smoothstep(.41,.93,w.x))*(1.-smoothstep(.139,.337,w.y));
 float split=smoothstep(.029,.203,abs(fract(window.x*4.6+.5)-.5));
 float upper=smoothstep(.007,.171,abs(fract(window.y*4.+.5)-.5));
 float lit=mix(.34,1.,step(0.,-rv.x));
 float tint=mix(.266,1.,pow(1.-incidence,2.3));
 outgoingLight*=.891+.089*seed;
 outgoingLight+=vec3(.052,.048,.035)*pow(1.-incidence,3.);
 outgoingLight+=(rv.x<0.?vec3(1.,.885,.697):vec3(.613,.84,1.))*tint*pane*(.22+.677*upper*split)*(.384+.359*dab)*lit;
`
const sauced=style('lacqueredSkin',{roughness:.276,vertexColors:true,side:T.DoubleSide},{kiln:{value:yarn}},'',`
 vec2 p=vec2(vRest.x+.19*vRest.y,vRest.z-.64*vRest.y);
 float seed=texture2D(kiln,p*.48).g;
 float dab=texture2D(kiln,p*1.79).g;
 diffuseColor.rgb*=.61+.456*seed+.21*dab;
 diffuseColor.rgb*=mix(vec3(1.),vec3(.634,.443,.294),smoothstep(.72,.974,seed)*dab);
`,'uniform sampler2D kiln;',polish.replace('tint*pane','(.35*tint)*pane'))

// Braise is carved before serving. Each piece has a moist cross-section,
// a slightly wrinkled browned edge and a contact shadow in the sauce.
export function platter(table,food,glaze,crumb){
 const R=rand(23819),skin=new Shapes(),leaf=new Shapes()
 skin.ball(v(.008,.042,.013),[.32,.009,.191],0x63290d,40,8)
 for(let j=0;j<38;j++){
   const a=j*2.4,r=R(.77,.918)
   const p=v(.33*r*cos(a),.047,.017+.198*r*sin(a))
   skin.ball(p,[R(.006,.013),R(.001,.003),R(.004,.01)],0x97410d,8,4)
 }
 // Wilted, crinkled greens tucked into the sauce, and their central veins.
 function parsley(p,size,a,dy,light=1){
   const hue=K([0x36491a,0x527429,0x6c8525,0x526b1a,0x617a28][R(0,5)|0]).multiplyScalar(light)
   const at=(s,t)=>{
      const r=size*t,z=size*(s-.5)*(.81+.126*cos(22*t))*Math.pow(max(0,sin(t*PI)),.62)
      const y=size*(.152*sin(t*PI)+.055*(.43+cos(5*s))*sin(PI*t)+.084*abs(s-.5)*sin(21*t))+.59*abs(z)*t
      return p.clone().add(v(r*cos(a)+z*sin(a),dy*t+y,r*sin(a)-z*cos(a)))
   }
   leaf.grid(7,11,(s,t)=>[at(s,t),hue,.527+.351*t+.314*abs(2*s-1)+.09*sin(t*14+a)],hue)
   leaf.tube(t=>at(.499,.924*t).add(v(0,.0005,0)),t=>size*.016*(1.-.89*t),0x8e9d43,4,7)
 }
 for(let j=0;j<23;j++){
   const a=TAU*j/23+R(-.08,.06),x=.228*cos(a),z=.122*sin(a)
   parsley(v(x,.046,.018+z),R(.056,.094),Math.atan2(.649*sin(a),cos(a))+R(-.51,.52),R(.016,.035))
 }
 // Uneven diagonal knife cuts. Use a closed section at each end.
 function piece(x,y,z,yaw,wide,tall,long,lean,tone,roll){
    const r=Math.cos(yaw),k=Math.sin(yaw),dust=R(0,TAU)
    const skinColor=K(tone)
    const at=(s,t)=>{
      const a=TAU*s
      const cs=cos(a),sn=sin(a)
      const taper=.935-.103*cs+.097*sin(t*PI)
      const localX=Math.sign(cs)*Math.pow(abs(cs),.81)*wide*taper
      const localY=(Math.sign(sn)*Math.pow(abs(sn),.615)*tall*taper-localX*.103)*(.948+.095*t)
      const u=localX*cos(roll)-localY*sin(roll)
      const h=localY*cos(roll)+localX*sin(roll)
      const length=(t-.5)*long+localX*lean+.003*sn
      const rough=.00174*sin(a*7+10*t+dust)+.0011*cos(a*9-11*t)
      return v(x+u*r+length*k,y+h+rough,z-u*k+length*r)
    }
    skin.grid(28,8,(s,t)=>{
      const drop=.247+.653*S(-.56,.66,sin(s*TAU))+.19*sin(PI*t)
      return [at(s,t),skinColor,drop*(.828+.116*sin(s*27+t+roll)+.12*sin(PI*t))]
    },skinColor)
    for(let j=0;j<2;j++){
      const c=at(0,j).lerp(at(.5,j),.5);
      food.grid(28,7,(s,t)=>{
         const p=at(s,j).lerp(c,1-t)
         const muscle=K(t>.86?0xb75b22:t>.79?0xe7bd78:0xc89157)
         const f=.47+.26*abs(sin(TAU*s))+.21*t+.12*cos(47*s+dust)+.06*sin(t*17)
         return [p,muscle,f]
      },0xca874a,j===1)
    }
    return at
 }
 let top=[]
 for(let j=-1;j<=1;j++){
   const angle=.313+.117*j,z0=.018+j*.085
   const n=j===0?10:7
   for(let i=0;i<n;i++){
      const f=i-(n-1)*.5,thick=R(.034,.045),k=1-.018*f*f
      const x=f*(j===0?.0423:.0461)+.014*j+R(-.004,.005)
      const y=.070+.019*(1-abs(j))+.019*k+R(-.012,.003),z=z0+f*.0061+R(-.013,.008)
      const slice=piece(x,y,z,(j===1?.724:.917)+angle+R(-.24,.291),.051*k+.003,.033*k+.002,thick,R(-.117,.19),[0xb55717,0xb76422,0xd47528,0xad5317,0x943810][R(0,5)|0],R(-.63,.46))
      top.push(slice(.25,R(.27,.77)))
   }
 }
 for(let s of [-1,1]){
    const center=v(s*.213,.076,.017-.071*s)
    const sign=s>0?-.33:.51,extent=R(.092,.117)
    const leg=t=>center.clone().add(v(s*(t-.34)*extent,.022*sin(PI*t)+.016*t,(t-.39)*.07*sign))
    const radius=t=>.006+.034*G(t-.32,.27)+.008*cos(t*PI*.5)
    skin.tube(leg,radius,0x9d4617,17,23)
    const bone=t=>leg(.869+.27*t)
    food.tube(bone,.007,0xd8aa71,9,4)
    for(let u of [-1,1])food.ball(bone(.94).add(v(0,.001,.0046*u)),[.008,.008,.007],0xe3bf8b,10,7)
 }
 // Ginger curls and chopped spring onion lie directly on the carved surface.
 for(let p of top){
   for(let k=0;k<3;k++){
    const a=R(0,TAU),cx=p.x+R(-.018,.017),cz=p.z+R(-.015,.014),cy=p.y+R(0,.005)
    const c=K([0x44681f,0x63872f,0xb0bc66,0xb99547][R(0,4)|0])
    if(k===0)leaf.tube(t=>v(cx+.03*(t-.5)*sin(a),cy+.002+.007*sin(t*PI),cz+.04*(t-.5)*cos(a)),.0016,c,5,5)
    else leaf.tube(t=>v(cx+.0056*sin(TAU*t),cy+.0025+.003*sin(TAU*t+a),cz+.007*cos(TAU*t)),.00195,c,5,8)
   }
   if(abs(p.x)<.091&&abs(p.z)<.046){
      for(let i=0;i<3;i++)parsley(p,.024+R(0,.027),R(-PI,PI),R(.009,.02),1.4)
   }
 }
 skin.bake(table,sauced)
 leaf.bake(table,organicLeaves)
}
const organicLeaves=new T.MeshStandardMaterial({vertexColors:true,roughness:.545,side:T.DoubleSide})
// A transparent ribbon curls about its own axis above the centre dish.
// Its cross section follows the view at grazing angles.
export function steam(table){
 const R=rand(1438)
 const clock={value:0},p=new T.PlaneGeometry(1,1,3,31)
 const m=new T.ShaderMaterial({
   uniforms:{clock},transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
   vertexShader:`
     uniform float clock;
     varying vec2 st;
     varying float wav;
     void main(){
       float h=uv.y;
       float off=position.z;
       st=uv;
       float phase=3.25*clock-8.*h+off;
       float x=.029*sin(phase)+.017*sin(phase*1.692+4.*h);
       float z=.019*cos(phase*.712);
       vec3 base=vec3(h*x+.034*h*h,.34*h+.023,.016*sin(off)+h*z);
       vec4 pt=modelViewMatrix*vec4(base,1.);
       pt.x+=position.x*(.031+.127*h)*(1.+.127*sin(phase+.84));
       gl_Position=projectionMatrix*pt;
       wav=phase;
     }`,
   fragmentShader:`
     varying vec2 st;
     varying float wav;
     void main(){
        float s=st.x-.5+.037*sin(wav*1.903+st.y*11.);
        float alpha=exp(-30.*s*s)*smoothstep(.0,.13,st.y)*pow(clamp(1.-st.y,0.,1.),1.566);
        float strength=.047+.027*sin(wav+3.*st.y)+.013*sin(wav*1.716-.7);
        gl_FragColor=vec4(.968,.922,.817,alpha*strength);
     }`
 })
 for(let i=0;i<9;i++){
    const q=p.clone(),a=q.attributes.position
    const id=R(0,16)
    for(let j=0;j<a.count;j++)a.setZ(j,id)
    q.boundingSphere=new T.Sphere(v(),.55)
    const o=mesh(table,q,m,(i-4)*.031,.118,R(-.063,.056))
    o.receiveShadow=false
    o.renderOrder=3
 }
 return t=>clock.value=t
}

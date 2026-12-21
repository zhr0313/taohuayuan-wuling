import {T,rand,group} from './kit.js'

// Match the two window grids in game.js. The source plane is 8 cm inside
// the exterior of the timber wall. Work in house coordinates, in metres.
export const latticeLight=`
vec2 sill(vec3 p) {
 return p.yz+vec2(.241,.351)*(p.x+4.08);
}
float opening(vec2 q) {
 return smoothstep(.765,.893,q.x)*(1.-smoothstep(2.094,2.278,q.x))*(1.-smoothstep(2.818,3.13,abs(q.y)));
}
float glazing(vec2 q,float distanceFromWindow){
 vec2 bar=abs(fract((q-vec2(.79,0.))/vec2(.288,.172)+.5)-.5);
 float a=clamp(.02+distanceFromWindow*.032,.026,.304);
 vec2 t=smoothstep(vec2(.085,.123)-a,vec2(.085,.123)+a,bar);
 return .776*t.x*t.y+.079+.067*distanceFromWindow;
}
float mulberry(vec2 q){
 // A broken patch of bright sky above the courtyard. Treat the
 // silhouettes on the sill as a low-frequency transmission mask.
 return clamp(.647+.231*cos(3.46*q.y-3.2*q.x)+.204*sin(7.52*q.y+1.46*q.x)+.097*sin(8.1*q.x-10.19*q.y),.277,1.);
}
vec3 chamber(vec3 col,vec3 room,vec3 origin,float human,float blur,float z,float jitter) {
 float edge=(1.-smoothstep(3.08,3.38,abs(room.z)))*(1.-smoothstep(3.91,4.27,abs(room.x)));
 float dx=max(0.,room.x+4.08);
 vec2 q=sill(room);
 float spread=opening(q)*(.40+.6*mulberry(q))*(1.-.057*dx);
 float key=spread*glazing(q,dx);
 float ambient=.716+.086*smoothstep(-.103,1.376,room.y)-.237*smoothstep(2.21,3.7,room.y);
 ambient-=.247*smoothstep(2.4,3.39,abs(room.z))+.075*smoothstep(2.51,3.8,abs(room.x));
 // Radiance under the lanterns has no hard specular term.
 vec2 between=abs(vec2(abs(room.x)-2.66,room.y-2.49));
 float wick=1./(1.+4.8*(dot(between,between)+pow(min(abs(room.z-2.62),abs(room.z+1.92)),2.)));
 vec3 paper=vec3(1.,.46,.112)*wick;
 vec3 dim=vec3(.91,.979,1.065)*ambient;
 vec3 warm=col*(dim+vec3(1.689,1.23,.623)*key+paper*1.73);
 warm+=paper*.102+vec3(.017,.011,.003)*key;
 col=mix(col,warm,edge*(1.-.93*human)*(1.-.39*blur));
 // Integrate filtered sun shafts only up to the visible surface.
 // A closed doorpost or a nearby human therefore cuts off the light.
 vec3 trace=room-origin;
 float l=length(trace);
 vec3 ray=trace/max(.04,l);
 float range=min(8.61,l);
 float integral=0.;
 if(range>.35){
   vec3 stepV=ray*(range/14.);
   vec3 at=origin+(.24+.57*jitter)*stepV;
   for(int i=0;i<14;i++) {
     vec2 hit=sill(at);
     float pupil=opening(hit);
     float e=(1.-smoothstep(3.03,3.29,abs(at.z)))*(1.-smoothstep(4.,4.19,abs(at.x)));
     vec2 w=abs(fract((hit-vec2(.79,0.))/vec2(.288,.172)+.5)-.5);
     float slots=smoothstep(.022,.21,w.x)*smoothstep(.026,.22,w.y);
     float lit=.659+.262*cos(3.46*hit.y-3.2*hit.x)+.139*sin(7.52*hit.y+1.46*hit.x);
     integral+=e*pupil*(.188+.81*slots)*lit*(.69-.068*at.x);
     at+=stepV;
   }
 }
 float view=max(0.,dot(ray,vec3(-.917,.221,.321)));
 float air=integral*range/14.*(.009+.033*view*view+.013*pow(view,8.))*(1.-.417*human);
 col=col*(1.-min(.28,1.44*air))+vec3(1.,.751,.462)*air;
 return col;
}
`

// Pinpricks become visible only in the bright portions of the same shafts.
// A single batch of 3D points is used per room; they never fill the screen.
export function motes(base,seed) {
 const R=rand(11913+seed),g=new T.BufferGeometry(),points=[]
 for(let i=0;i<540;i++) points.push(R(-3.86,3.69),R(.13,2.77),R(-3.02,2.93))
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const clock={value:0}
 const mat=new T.ShaderMaterial({uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
 uniform float clock;
 varying float brightness;
 void main(){
   vec3 p=position;
   float id=dot(position,vec3(17.45,16.18,183.31));
   float phase=clock*(.28+.139*sin(id))+id;
   p+=vec3(.074*cos(phase*1.76),.185*sin(phase+.4),.097*sin(phase*.94));
   vec4 eye=modelViewMatrix*vec4(p,1.);
   vec2 q=p.yz+vec2(.241,.351)*(p.x+4.08);
   vec2 t=abs(fract((q-vec2(.79,0.))/vec2(.288,.172)+.5)-.5);
   float shade=smoothstep(.82,1.32,q.x)*(1.-smoothstep(1.9,2.24,q.x))*(1.-smoothstep(2.59,3.02,abs(q.y)));
   shade*=smoothstep(.03,.17,t.x)*smoothstep(.03,.2,t.y);
   brightness=shade*(.21-.026*p.x)*(.728+.221*sin(phase*1.799))*smoothstep(.29,.88,-eye.z);
   gl_Position=projectionMatrix*eye;
   gl_PointSize=clamp((5.8+1.77*sin(id))/max(.35,-eye.z),1.,3.53);
 }`,
 fragmentShader:`
 varying float brightness;
 void main(){
   vec2 r=gl_PointCoord*2.-1.;
   float a=max(0.,1.-dot(r,r));
   gl_FragColor=vec4(1.,.771,.424,brightness*a*a);
 }`})
 const cloud=new T.Points(g,mat)
 cloud.renderOrder=2
 base.add(cloud)
 return (time,d)=>{clock.value=time; cloud.visible=d<6.82}
}

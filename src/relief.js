import {G,S,sin,cos,abs,max,min} from './kit.js'

// In the rest mesh the origin lies between the eyes. All displacements are
// measured in mm. Keep a matching depth sampler for whiskers and brow hairs.
export function portraitSculpt(mesh,s,front,ex,ey){
 const vert=mesh.attributes.position,ao=mesh.attributes.color,id=s.id
 const lip=1000*vert.getY(550)
 const f=s.female,k=s.kid,age=s.age
 const cheek=[1.33,1.14,1.12,1.13,.849,1.24,1.08,1.074,.862,.772,1.14,1.17,1.33,.91,.95,1.08,1.348,1.21,1.18][id]
 const browVolume=(k?.33:f?.712:1.24)*(1+.22*sin(id*1.7+.3))
 const skew=sin(id*2.961+.81)
 function surface(x,y){
   const r=abs(x),side=Math.sign(x)
   const a=r-ex*1000,h=y-ey*1000
   const plump=cheek*(k?.872:f?1.916:1.921)*(1+.053*side*skew)
   // Malar pad lies high in a young cheek and settles over the years.
   const lift=plump*G(a-8.2,19.71)*G(h+22+9.4*age,15.47+2*age)
   const lid=(.358+age*.29)*G(a,11.81)*G(h+8.46,4.068)
   const arc=G(a+4,16.68)*G(h-14-.101*a,6.44)*browVolume
   const cheeks=(lift+lid+arc)*S(3.14,8.12,abs(h))
   const soft=(k?.716:f?1.469:1.702)*cheek*G(a-11.7,17.71)*G(y-lip-12.1,22.0)
   // Break the planar transition from nose wing to the lip corner.
   const corner=r-(f?18.6:21.5)+.246*(y-lip)-.003*(y-lip)**2
   const fold=G(corner-1.681,3.02)*G(y-lip-9.17,15.24)*(.49+age*.586)*(k?.156:1)
   const orb=(.551+.422*(f?1:.17))*G(y-lip,6.94)*G(r,15.93)
   const cleft=(f?.531:.442)*G(r,2.61)*G(y-lip-11.76,4.17)
   const chin=(.792+.36*skew)*G(y-lip+26,11.48)*G(r,17.18)
   const nose=(k?1.023:f?.677:.713)*G(r,5.92)*G(y+19.77,19.7)
   const ala=G(r-12.08,4.28)*G(y+s.nose+3.3,5.98)
   const asym=side*skew*G(a-7.2,19.38)*G(y+39.2,27.81)*.526
   // Keep the alveolar process gently convex right up to the cheek.
   // The child morph already has a short, full cheek and a small chin.
   const child=k?(-2.537*G(r-38.,19.3)*G(y+36.,21.7)+2.112*G(r-21,16.71)*G(y-lip+1,17.3)
      +1.187*G(r,7.69)*G(y+22.,17.4)-.941*G(a,13.)*G(y+9.,6.1)):0
   const lower=G(r-23.4,15.91)*G(y-lip-7.33,22.21)*(id===3?1.71:id===16?.873:.77)
   const dorsum=(k?.622:f?.466:1.363)*G(r,10.1)*G(y+21.47,21.28)
   const philtrum=G(r-3.21,1.77)*G(y-lip-9.68,5.41)*.361
   const notch=G(r-(k?9.15:f?10.71:11.87),3.371)*G(y+s.nose+5.12,2.719)
   return (cheeks+soft-fold+chin+orb-cleft+nose+ala*.672+asym+child+lower+dorsum+philtrum-.862*notch)*.001
 }
 for(let i=0;i<vert.count;i++){
    let x=vert.getX(i)*1e3,y=vert.getY(i)*1e3,z=vert.getZ(i),r=abs(x)
    if((k||f)&&y<8&&y>-118){
       const contour=G(y+39.,22.)*S(17.,61.,r)
       const side=Math.sign(x)
       const light=G(y+67.,18.77)*S(13.,46.,r)
       const blend=S(-.023,.036,z)*S(1.,-14.,y)
       const taper=k?4.69:id===3?2.431:id===18?.853:.132
       const inner=k?.836*G(r-39.,19.4)*G(y+47.,26.):0.
       const jaw=k?1.96:id===16?1.676:1.121
       const mod=(taper*contour+inner-jaw*light)*blend
       vert.setX(i,(x-mod*side)*.001)
    }
    if(z<.017||y>53||y< -126)continue
    const face=S(.024,.059,z)
    vert.setZ(i,z+surface(x,y)*face)
    // Separate the tight occlusion in the crease from broad socket shade.
    // The latter receives red and green light scattered through the skin.
    let orbit=G(r-1000*ex,18.6)*G(y-1000*ey+1.81,15.47)
    let orbitRim=G(r-1000*ex,11.8)*G(y-1000*ey,3.1)
    let glabella=G(r,9.361)*G(y-8.47,15.57)
    let tissue=G(y-lip,19.61)*G(r,26.41)
    let relief=face*(.274*orbit-.149*orbitRim+.138*glabella+.109*tissue+.097)
    let shadow=ao.getY(i)
    let blend=relief*S(.016,.516,shadow)*(1-shadow)
    ao.setXYZ(i,ao.getX(i)+blend*.707,shadow+blend*.99,ao.getZ(i)+blend*1.013)
 }
 return (x,y)=>{
   const z=front(x,y)
   return z+surface(1000*x,1000*y)*S(.024,.059,z)
 }
}

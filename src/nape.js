import {abs,S,G} from './kit.js'

// Offsets refer to the centre of the eyes, in the local chest frame.
// Shortening at this joint keeps the mouth, loose locks and the wrist
// targets (a flower, a brim, a wipe of the brow) on the same skeleton.
const seat=[.642,.631,.633,.634,.64,.641,.633,.638,.643,.636,.634,.636,.636,.633,.633,.634,.625,.628,.637]
export const headBase=(id)=>seat[id]

export function neckline(a,j,spec){
 if(spec.kid)return
 const x=a[j],y=a[j+1],z=a[j+2]
 const low=-y
 const throat=S(.072,.101,low)*(1-S(.16,.193,low))*(1-S(.03,.049,z))
 if(throat<=0)return
 const depth=z+.015
 const r=Math.hypot(x,depth)
 if(r<.016||r>.08)return
 const front=depth/r,side=x/r
 // Keep the soft hollows behind the jaw. The paired muscle bellies
 // run diagonally toward the top of the sternum.
 const slope=abs(Math.atan2(x,depth))
 const path=1.59-1.332*S(.059,.169,low)+.048*side
 const shape=G(slope-path,.218)-.336*G(slope-path-.29,.219)
 const amount=(spec.female?.00125:.00198)*G(low-.115,.042)
 const throatCurve=-.0014*G(low-.097,.014)+.0032*G(low-.115,.011)-.00124*G(low-.133,.013)
 const prominence=G(slope,.31)*throatCurve*(spec.female?.256:.838)
 const taper=.5+.43*side*side
 const line=G(low-.099,.025)
 const flare=S(.111,.161,low)
 // Keep the low rings inside the open neckline. On some targets the
 // baked shoulders initially flare beyond the inner facing.
 const shift=(shape*amount+prominence-.0024*taper*line+(.00126+.00041*side)*flare)*throat
 const d=shift*(1-S(.049,.066,r))
 a[j]=x+side*d
 a[j+2]=z+front*d
}

// Detail between the sparse neck rings, at the same scale as the sculpt.
export const neckSkin=`
 float neckZone=(1.-smoothstep(-95.,-71.,y))*(1.-smoothstep(32.,56.,z))*(1.-kid);
 float spine=atan(x,z+15.);
 float diagonal=1.59-1.332*smoothstep(59.,169.,-y)+.048*sign(signedX);
 float tendon=gauss(spine-diagonal,.216)-.319*gauss(spine-diagonal-.281,.19);
 float tension=neckZone*gauss(y+116.,41.)*(.716-.291*soft);
 float throat=gauss(y+115.,11.26)*gauss(spine,.274);
 float pit=gauss(y+144.,14.3)*gauss(spine,.291);
 float bandAge=.034+.064*age;
 float bandHeight=y+114.+.214*x-1.383*sin(.13*signedX+profileSeed);
 float band=gauss(bandHeight,1.16)+.613*gauss(bandHeight+10.,1.42);
 float neckHeight=tension*(tendon*.746+throat*.989*(1.-.721*soft)-pit*.869-band*bandAge);
 float underjaw=gauss(y+88.,14.71)*gauss(spine,.928)*(1.-smoothstep(27.,53.,z));
 skin*=1.-.184*underjaw+.096*tension*tendon-.221*neckZone*pit-.76*bandAge*neckZone*band;
 skin*=mix(vec3(1.),vec3(1.093,1.058,1.026),neckZone);
`


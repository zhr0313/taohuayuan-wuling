import {PI,TAU,sin,cos,clamp,G,S,abs,min,max,lerp,rand} from './kit.js'
// Local coordinates run across the two fronts and centre-back. A ridge and
// its narrower shadow are the two sides of one bent piece of cloth.
function roll(x,width){
 const d=x/width
 if(d>3.42||d< -2.91)return 0
 return Math.exp(-d*d)-.683*Math.exp(-2.381*(d-1.178)*(d-1.178))
}
export function bodyFolds(s){
 const id=s.id,a0=3.864*id,light=s.female||s.id===0
 const depth=s.uniform?.863:s.vest?.801:light?.968:.91
 const R=rand(72862+347*id)
 const vertical=[]
 for(let j=0;j<17;j++){
    vertical.push([-.51*PI+j*TAU/17+R(-.113,.127),R(.061,.157),R(.026,.166)*(R()<.5?-1:1),R(.0038,.0094),R(.058,.136)])
 }
 return function evaluate(a,h){
    if(h<.1||h>.51)return 0
    let around=Math.atan2(sin(a),cos(a)),side=around>=0?1:-1,q=abs(around)
    const back=q>PI*.5
    if(back)q=PI-q
    // At the sash excess length is gathered into changing groups of pleats.
    const z=h-.161
    const half=S(.093,.191,q)
    const am=1.-.063*sin(a0+side*.91)
    const along=(.864+.136*cos(7*a+.5*a0))
    let c=0
    if(h<.393){
      const k=a+z*1.049+.0454*sin(6*a+a0+z*11)
      for(const [start,w,turn,amp,height] of vertical){
        const diff=k-start+.313*turn*cos(13.46*z+start*6)+turn*z*6.
        if(diff>TAU+.521||diff< -TAU-.521)continue
        const d=diff-TAU*Math.round(diff/TAU)
        if(abs(d)>.467)continue
        c+=amp*roll(d,w*(.829+z*6))*G(z-.034,height)
      }
      let line=z-.017-.0035*sin(a*11+a0)-.00431*sin(a*5+a0)-.0088*side*half
      c+=.00392*roll(line,.0126)
      c-=.0029*roll(line-.025-.0115*cos(8*a+a0),.0091)
      c+=.00339*roll(line-.047+.022*cos(a*4+.61*a0),.011)
    }
    // Folds fan from beneath the arms to the opposite front, and an
    // independent diagonal returns from the shoulder to the waist.
    const panel=side*(back?-1:1),seed=side*1.82+a0
    const slide=.0093*sin(seed)
    const tuck=q-.707
    const atArmpit=.292+.113*tuck-.035*tuck*tuck+slide
    const bottom=atArmpit-.029+.027*tuck
    const upper=atArmpit+.031+.014*tuck
    const cover=G(tuck+.166,.569)*(.67+.33*half)
    c+=cover*(.0113*roll(h-atArmpit,.0152)+.0069*roll(h-bottom,.0108)+.00531*roll(h-upper,.0116))
    c+=G(q-.533,.429)*.00891*roll(h-.227-.209*tuck-.064*tuck*tuck+.0126*panel,.0146)
    c+=G(q-.468,.257)*.00571*roll(h-.214-.259*(q-.47)-.01*panel,.0128)
    const top=h-.408
    const tension=.467+.081*panel+.047*cos(a0)+.679*top+1.62*top*top
    c+=G(top+.006,.123)*(.00887*roll(q-tension,.129)+.00663*roll(q-tension-.224,.098))
    const seamLine=h-.281-.164*(q-.65)+.032*(q-.65)**2+.018*sin(a0+panel)
    c+=G(q-.76,.303)*(.00671*roll(seamLine,.00941)-.00414*roll(seamLine-.022,.0098))
    // One broad return fold fans out from the bound shoulder. Creases
    // keep their tension line when the two front panels move together.
    const slant=G(q-.578,.319)*G(top+.037,.099)
    c+=slant*(.0057*roll(top+.03+.127*(q-.49)+.01*sin(a0),.01168))

    if(!back){
      // Crossing band is thick and relatively stiff. It casts a contact
      // shadow onto cloth drawn tight just outside it.
      const x=sin(around)*.161
      const lift=(s.id===1?.018:s.id===17||s.id===2?-.013:0)
      c+=.00512*roll(x-.466*(h-.37)-lift+.048,.0171)*G(h-.315,.127)
      c-=.00358*G(x-.413*(h-.348)-lift-.038,.018)*G(h-.293,.116)
    }else{
      c-=.005*roll(abs(around)-3.12+.034*sin(h*9.1),.085)*G(h-.312,.134)
      c+=.00931*roll(h-.312-.126*q+.039*q*q+.014*panel,.026)*G(q-.386,.413)
    }
    return clamp(-.0125,.0174,c*am*depth*along*(.849+.037*z))*S(.103,.171,h)*(1-S(.426,.509,h))
 }
}
// Coefficients for an elbow at rest and at the two extremes of flexion.
// Evaluated in pattern coordinates so the fabric does not slide over skin.
export function sleeveCuts(s,side,a,j,wide,worker){
 const t=j/35,w=cos(a),z=sin(a),near=side*(s.id*.411+1.56)
 const seed=near+.246*side
 const outside=G(w-1.,.758)
 // Axial creases run from the shoulder and collect near the forearm.
 const axis=a+.063*sin(j*.31+seed)+.143*cos(j*.23+z)
 const cord=sin(8*axis+near*.491+.7*cos(3*axis+j*.11))
 const axial=.00306*cord+.00179*sin(13*axis+1.5)+.00084*sin(23*axis+near)*(.75+.25*cos(.17*j+seed))
 
 const r0=sin(a+seed*.081)
 const b=1.27*sin(a*2+seed)+.561*cos(3*a+seed)
 const elbow=.0114*roll(j-15.4-2.09*r0-b*.37,.932)-.00531*roll(j-12.4+1.79*w-.67*z,.747)
 const diagonal=.00867*roll(j-19.326+1.761*w+1.107*z+.46*b,1.131)
 const forearm=.0064*roll(j-21.546-1.871*r0-.47*b,.713)*(.672+.328*w)
 const stack=(worker?.0098:.0067)*roll(j-24.67-b*.52,.814)*(.72+.28*cos(a+seed))+.0048*roll(j-23.181+b*.523,.656)*(.621+.379*cos(3*a+seed))
 const clip=S(3,7,j)*(1-S(25.1,27.03,j))
 const branch=.00816*roll(j-11.27-1.53*r0-.741*w,.812)*G(w+.217,.86)-.0057*roll(j-20.739+2.68*w-.798*z,.823)*G(z-.38,.71)
 const drape=(axial*(wide?1.167:.893)+elbow*.51+diagonal*.646+forearm*.719+stack*.896+branch)*clip
 const fracture=elbow*.41+diagonal*.36+roll(j-14.-1.321*r0+.37*b,.754)*.0101+roll(j-16.08+2.13*w,.824)*.0122+roll(j-18.48-1.02*z,.717)*.0072
 const ridge=.00352*roll(j-17.54+2.572*z-b*.47,1.19)*outside-.00618*roll(j-20.1+1.56*w-.96*z,1.36)
 const tension=sin(8*axis-1.62+near+.51*cos(5*a+seed))*G(j-18.5,6.4)
 return [clamp(-.0128,.0151,drape),fracture,ridge,tension,cord]
}
export function shoulderFolds(s,a,raw,side){
 const phase=side*1.516+s.id*3.61
 const z=sin(a),w=cos(a)
 const socket=G(w+.091,.694)
 const toward=G(z-.88,.464)
 const k=raw-.43,q=raw-.54
 let under=.0097*roll(w+.156+.546*k,.156)-.00824*roll(w+.443-.643*q,.143)
 under+=.00676*roll(w-.156+1.07*q+.064*sin(phase),.17)
 const whole=.00361*sin(a*6.+raw*4.14+phase)+.00251*cos(a*11+raw*1.61+.62*phase)
 const long=.00753*roll(a-.761-.241*raw-.193*cos(phase),.157)-.00476*roll(z-.538+.196*raw,.11)
 const arc=w-.476+raw*.476+sin(phase)*.086
 const diagonal=.00635*roll(arc,.163)*toward+.00441*roll(arc-.181-.06*raw,.121)*toward
 return [(.656*whole+long*.58+diagonal)*sin(PI*raw),under*G(q+.117,.436)*(.571+.382*toward)*socket*sin(PI*raw)]
}

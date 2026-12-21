import {rand,cos,sin,G,S,clamp,lerp,exp,min,max} from './kit.js'
// Silent facial performance. Each phrase has breath, stressed vowels and
// closures. The head follows the phrase while the lips follow syllables.
export function speaking(s){
 const r=rand(12841+19739*s.id),items=[]
 const tempo=s.kid?.864:s.grey?1.119:.953+.062*sin(s.id)
 let cursor=.036
 const phrases=[
   [3,4,3,5,2,4,4,3,6],[4,2,3,4,6,3,5,3,4],[2,3,4,5,3,3,2,4,5],
   [3,5,4,2,4,3,2,5,4],[5,4,5,3,2,3,4,3,4]
 ]
 for(const count of phrases[s.id%5]){
    let stress=r(0,1)<.43?0:count-2
    for(let k=0;k<count;k++){
      const soft=k!==stress
      const duration=r(.174,.287)*(k===count-1?1.193:1)*tempo
      const v=r(),round=v<.34?r(.493,.908):v>.664?r(.071,.281):0
      const closure=k===0||r()<.26
      const amount=(soft?r(.296,.651):r(.619,.878))*(1-.216*round)
      const y=cursor+duration*r(.422,.582)
      items.push({t:y,len:duration,open:amount,purse:round,weight:soft?.134:1,closure,release:k===count-1})
      cursor+=duration
    }
    cursor+=r(.221,.633)*tempo
 }
 let zero=-1,last=-1,mouth=0,round=0
 const cues={opening:0,round:0,nod:0,accent:0,air:0}
 return (time,dt,strength,reset)=>{
   const restart=reset||time-last>.253||time<last
   last=time
   if(strength<.036)zero=-1
   if((zero<0||restart)&&strength>=.036)zero=time
   let a=0,b=0,press=0,lift=0,breath=0
   if(zero>=0){
    const t=(time-zero+.061)%cursor
    for(const v of items){
      const x=t-v.t
      if(x>.674||x<-.559)continue
      const wide=x<0?(v.closure?.26:.41):(v.release?.368:.451)
      a+=v.open*G(x,v.len*wide)
      b+=v.purse*G(x+v.len*.138,v.len*.521)
      press+=v.weight*G(x-.078,.119)-v.weight*.429*G(x+.121,.157)
      lift+=v.weight*G(x+.065,.194)
      if(v.release)breath+=G(x-.159,.151)
    }
   }
   const gain=clamp(0,1,strength)
   mouth=lerp(mouth,min(.946,a)*gain,restart?1:1-exp(-41.9*dt))
   round=lerp(round,min(.949,b)*gain,restart?1:1-exp(-31*dt))
   cues.opening=mouth
   cues.round=round
   cues.nod=clamp(-.027,.044,press*.034)*gain
   cues.accent=min(1,lift)*gain
   cues.air=min(1,breath)*gain
   return cues
 }
}

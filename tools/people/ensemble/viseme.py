"""Shared 24 kHz -> 60 Hz Mandarin articulator curves from the elder rig, without its line-specific retiming."""
import numpy as np
from scipy.ndimage import gaussian_filter1d
sr=24000
gamut=['jaw','part','round','wide','press','lift','tuck']
# jaw hinge in radians followed by shape-key weights
ph={
 'a':(.131,.85,.02,.22,0,.17,0),'i':(.023,.39,0,.76,0,.53,.06),'o':(.081,.7,.88,0,0,.06,0),
 'u':(.034,.6,.98,0,0,.06,0),'v':(.031,.54,.72,.15,0,.18,0),'e':(.067,.61,.11,.18,0,.12,0),
 'r':(.036,.5,.37,.07,0,.14,.11),'n':(.022,.35,.06,.22,0,.23,.04),'g':(.043,.47,.01,.29,0,.19,.03),
 'z':(.012,.26,.05,.32,0,.52,.11),'s':(.012,.31,.29,.09,0,.55,.17),'f':(.006,.17,.06,.11,0,.55,.82),
 'm':(0,0,.035,0,.86,0,0),'b':(0,0,.04,.03,1,0,0),'l':(.024,.39,.03,.25,0,.38,.09),
 'h':(.069,.59,0,.22,0,.19,0),' ': (0,0,0,0,0,0,0)}
def pronounce(word):
    if word in ('zi','ci','si'):return 'z','ze'
    if word in ('zhi','chi','shi','ri'):return 's','sr'
    if word in ('yi','ya','ye','yao','you','yan','yang','yu','yuan','yue','yun','yin'):
        word={'yi':'i','ya':'ia','ye':'ie','yao':'iao','you':'iu','yan':'ian','yang':'iang','yu':'v','yuan':'van','yue':'ve','yun':'vn','yin':'in'}[word]
    if word.startswith('w'):word='u'+word[1:] if word!='wu' else 'u'
    onset=''
    if word[0] in 'bpmfdtnlgkhjqxzcs':
        c=word[:2] if word[1:2]=='h' else word[:1]
        onset={'p':'b','j':'z','q':'z','x':'z','c':'z','t':'l','d':'l','n':'l','zh':'s','ch':'s','sh':'s','k':'g'}.get(c,c)
        word=word[len(c):]
        if c in ('j','q','x') and word.startswith('u'):word='v'+word[1:]
    return onset,word.replace('ng','g').replace('ao','au').replace('iu','iu')
def curve(y,cue,st):
    count=round(len(y)*60/sr)
    t=np.arange(count)/60
    env=np.sqrt(np.maximum(0,gaussian_filter1d(np.square(np.pad(y,(0,max(0,count*400-len(y))))[:count*400].reshape(-1,400)).mean(1),1.05)))
    env=env/max(1.e-5,np.quantile(env,.921))
    aud=np.interp(env,[0,.036,.115,.414,.85,1.43,2.33],[0,.25,.58,.82,.94,1.02,1.06])
    # Each consonant, movement through a diphthong and final nasal are
    # separate events. Overlap each pair to avoid mechanical open/close pulses.
    events=[]
    last=0
    events.append((-.01,' '))
    assert len(cue['raw'])==len(cue['phones'])
    for j,(seg,pin) in enumerate(zip(cue['raw'],cue['phones'])):
        left=cue['s']+seg['start']-st
        right=cue['s']+seg['end']-st
        if right-left<.029:continue
        if left-last>.165:
            events.extend([(last+.073,' '),(left-.117,' ')])
        c,final=pronounce(pin)
        dur=right-left
        if c:
            events.append((left-.031,c))
            reach=min(.103,dur*.284)
            if c in 'bpm':events.append((left+min(.025,reach*.5),c))
            left+=reach
        dur=right-left
        if len(final)==1:
            events.extend([(left+.22*dur,final),(right-.24*dur,final)])
        else:
            for k,p in enumerate(final):
                events.append((left+dur*(.123+(.762*k/(len(final)-1))),p))
        last=right
    events.append((last+.062,' '))
    events.sort()
    ts=np.array([ti for ti,p in events])
    v=np.array([ph[p] for ti,p in events])
    x=np.stack([np.interp(t+.038,ts,a) for a in v.T],axis=1)
    x[:,0]*=np.clip(aud+.046,0,1.09)
    x[:,1:]*=np.clip(aud[:,None]+.38,0,1.)
    close=gaussian_filter1d(x[:,4],1.27)
    x=gaussian_filter1d(x,1.63,axis=0)
    x[:,[0,1,5]]*=np.clip(1-close[:,None]*1.49,0,1)
    x[:,1]*=.844
    x[:,5]*=.79
    x[:,4]=close
    x[:,3]*=.72
    x[:,0]*=.96
    fades=np.clip(np.minimum(t,(len(y)/sr-t))/.067,0,1)
    x*=fades[:,None]
    q=np.column_stack([x,np.clip(env,0,1.)])
    return np.rint(q*np.array([1560]+[220]*7)).astype('i').ravel().tolist()

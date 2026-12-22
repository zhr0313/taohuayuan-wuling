"""Align movement to selected syllable timings. Use the resulting 60Hz motion
tracks against Web Audio's clock, including in the offline player."""
from pathlib import Path
import os,json,subprocess,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt
from viseme import curve
from lines import lines
src=Path('work/company/actual')
dest=Path('work/rendered')
dest.mkdir(exist_ok=True,parents=True)
choices=json.loads((src/'sync.json').read_text())
out={}
for i in lines:
    cue=choices[str(i)]
    y,sr=sf.read(src/(cue['file']+'.wav'))
    assert sr==24000
    # A few light syllables received the same 80 ms timestamp as the next.
    # Restore the actual vowel onsets by checking each selected waveform.
    raw=cue['raw']
    for name,j,text,a,b in [
        ('2',7,'我',2.481,2.56),('4-119',7,'我',5.241,5.44),
        ('8-747',9,'我',3.087,3.30),('9-721',0,'我',.042,.24),
        ('11',10,'大',2.88,3.069),('11',11,'的',3.069,3.20)]:
        if cue['file']==name:
            assert raw[j]['text']==text
            raw[j].update(start=a,end=b)
    assert all(c['end']>c['start'] for c in raw),cue['file']
    if cue['file']=='4-119':
        # Preserve the incredulous hesitation but remove a silent second.
        for lo,hi in [(4.709,5.088),(1.745,2.391)]:
            assert np.max(abs(y[round(lo*sr):round(hi*sr)]))<.003
            y=np.concatenate([y[:round(lo*sr)],y[round(hi*sr):]])
            for c in raw:
                if c['start']>hi:c.update(start=c['start']-hi+lo,end=c['end']-hi+lo)
    s=max(0.,cue['raw'][0]['start']-.163)
    e=min(len(y)/sr,cue['raw'][-1]['end']+.315)
    y=sosfilt(butter(2,64,'highpass',fs=sr,output='sos'),y)
    rms=y[:len(y)//240*240].reshape(-1,240).std(axis=1)
    on=np.flatnonzero(rms>np.quantile(rms,.81)*.086)
    s=min(s,max(0,on.min()*.01-.096))
    e=max(e,min(len(y)/sr,on.max()*.01+.165))
    y=y[int(sr*s):int(sr*e)].copy()
    y*=.112/np.quantile(rms[rms>np.max(rms)*.035],.765)
    y=.971*np.tanh(y/.976)
    y[:589]*=np.linspace(0.,1.,589)
    y[-1780:]*=np.linspace(1.,0.,1780)
    key='v'+str(i)
    wav=src/('mixed-'+key+'.wav')
    sf.write(wav,y,sr,subtype='PCM_24')
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-ar','48000','-ac','1','-codec:a','libmp3lame','-b:a','112k','-map_metadata','-1',str(dest/(key+'.mp3'))],check=True)
    motion=curve(y,cue,s)
    beats=[round(.684*c['start']+.316*c['end']-s,4) for c in raw]
    out[key]=dict(beats=beats,text=cue['text'],duration=round(len(y)/sr,4),motion=motion)
    print(i,cue['text'],round(e-s,3),round(np.std(y),3),len(motion)//8)
(dest/'dialogue.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))

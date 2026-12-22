"""Produce the offline screen reel, 20 seeking chapters and Chinese captions."""
from pathlib import Path as P
import json
import os
import subprocess as sp
import wave
import numpy as np

def stamp(t):
    ms=round(1000*t)
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'

def voice(name):
    folder='assets/elder' if name=='ask' else 'assets/company'
    result=sp.check_output(['ffmpeg','-v','error','-nostdin','-i',f'{folder}/{name}.mp3',
        '-ac','1','-ar','44100','-f','f32le','-'])
    return np.frombuffer(result,'<f4')

def render():
    base=P('test')/os.environ.get('DIR','company-reel')/'visit'
    data=json.loads(base.with_suffix('.json').read_text())
    rate,seconds,frames,cuts=[data[k] for k in ('rate','seconds','frames','journal')]
    sample_rate=44100
    field=np.fromfile(base.with_suffix('.pcm'),'<i2').reshape(-1,2)/32768.
    n=len(field)
    assert len(frames)==seconds*rate and n==seconds*sample_rate
    assert len(cuts)==20 and len(set(c['name'] for c in cuts))==20
    assert len(set(c['i'] for c in cuts))==19
    track=np.zeros(n)
    subtitles=[]
    chapters=[';FFMETADATA1','title=桃花源记 · 武陵春 | 寻访桃源人']
    times=np.arange(len(frames))/rate
    # Use the same distance from the speaker, smooth rolloff and time
    # constant as the running audio node in elder-voice.js.
    ranges=np.array([np.hypot(x['x']-x['pos'][0],x['d']+x['pos'][2]) for x in frames])
    u=np.clip((ranges-2.35)/(10.5-2.35),0,1)
    level=.965-.778*u*u*(3-2*u)
    for k in range(1,len(level)):
        level[k]+=(level[k-1]-level[k])*np.exp(-1./(rate*.12))
    for c in cuts:
        key=c['name']
        utter=voice(key)
        start,end=c['start'],c['end']
        raw=[(k,frames[k]) for k in range(start,end) if frames[k]['type']==key]
        times0=[k/rate-f['sec'] for k,f in raw]
        t=float(np.median(times0))
        assert abs(c['t']-t)<.25/rate and max(times0)-min(times0)<.5/rate
        dur=len(utter)/sample_rate
        a=round(t*sample_rate)
        b=a+len(utter)
        assert a>=0 and b<=n and not track[a:b].any() and t+dur<=end/rate
        track[a:b]=utter*np.interp(t+np.arange(len(utter))/sample_rate,times,level)
        captions=list(dict.fromkeys(row['caption'] for _,row in raw if row['caption']))
        assert len(captions)==1
        text=captions[0]
        who=c['role']
        subtitles.append(f"{len(subtitles)+1}\n{stamp(t)} --> {stamp(min(end/rate-.034,t+dur+.125))}\n{who}　{text}\n\n")
        chapters+=['[CHAPTER]','TIMEBASE=1/1000',f'START={round(start*1000/rate)}',f'END={round(end*1000/rate)}',f"title={c['place']} · {who}"]
        print(key,who,round(t,3),round(dur,3),round(np.max(abs(utter)),3))
    assert all(row['seen']==row['count'] and row['lost']<=1 for row in data['audit'])
    base.with_suffix('.srt').write_text(''.join(subtitles))
    base.with_suffix('.txt').write_text('\n'.join(chapters)+'\n')
    # Smooth only the master opening and end, never the inside of a word.
    m=field+track[:,None]
    m[:11732]*=np.linspace(0,1,11732)[:,None]
    m[-32000:]*=np.linspace(1,0,32000)[:,None]
    m*=min(1.486,.887/np.max(np.abs(m)))
    def db(x):
        return round(float(10*np.log10(np.mean(x*x)+1e-10)),2)
    print('RMS dBFS',db(field),db(track),db(m),'peak',round(np.max(np.abs(m)),3))
    with wave.open(str(base)+'.wav','wb') as stream:
        stream.setnchannels(2)
        stream.setsampwidth(2)
        stream.setframerate(sample_rate)
        stream.writeframes(np.rint(np.clip(m,-1.,1.)*32766).astype('<i2').tobytes())
    if os.environ.get('PROBE'):return
    target=os.environ.get('OUT','成品/武陵春·寻访桃源人·实机.mp4')
    sp.run(['ffmpeg','-v','error','-y','-nostdin','-i',str(base)+'-silent.mp4',
            '-i',str(base)+'.wav','-i',str(base)+'.srt','-f','ffmetadata','-i',str(base)+'.txt',
            '-map','0:v','-map','1:a','-map','2:s','-map_chapters','3','-map_metadata','3',
            '-c:v','copy','-c:a','aac','-b:a','192k','-metadata:s:a:0','language=zho',
            '-c:s','mov_text','-metadata:s:s:0','language=zho',
            '-metadata:s:s:0','handler_name=桃源人 · 情境对白','-disposition:s:0','default',
            '-movflags','+faststart','-t',str(seconds),target],check=True)

if __name__=='__main__':
    render()

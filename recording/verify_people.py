"""Verify real browser runs and the exported character recording.
Run at the project root after the full company-qa.sh and npm run record:people.
"""
from itertools import combinations
import json
import math
from pathlib import Path as P
import re
from subprocess import check_output

import numpy as np

release,qa,people=P('成品'),P('test'),P('assets/company')
name='桃花源记·武陵春'
movie='武陵春·寻访桃源人·'
wide=release/(movie+'实机.mp4')
small=release/(movie+'字幕版.mp4')
rate=12000
def read(path):
    return json.loads(path.read_text())
def report(path):
    return read(qa/(path+'.json'))
def wav(path,hz=rate):
    data=check_output(['ffmpeg','-nostdin','-v','error','-i',path,'-map','0:a:0','-ac','1','-ar',str(hz),'-f','f32le','-'])
    return np.frombuffer(data,'<f4')
def reader():
    sequence=report('sequence')
    assert len({row[2] for row in sequence})==21
    travel=report('allTravel/reports')
    assert len(travel)==20 and all(not a['trouble'] and not a['miss'] for a in travel)
    close=report('allClose/report')
    assert len(close)==19 and {a['name'] for a in close}==set(read(people/'dialogue.json'))
    assert all(a['read'] and a['visible'] and a['alignment'] and a['stopped'] and a['maxJaw']>.5 for a in close)
    for folder in ('allWide','allTall'):
        shots=report(folder+'/results')
        assert len(shots)==20 and {a['i'] for a in shots}==set(range(19))
        assert [a['i'] for a in shots]==[a['i'] for a in travel]
        for shot in shots:
            f,i=shot['first'],shot['i']
            assert f['view']==i and f['visible']
            if i:
                assert f['speaker']==i and shot['revision']['id']==i
                assert f['active'] in read(people/'dialogue.json')
    for folder in ('allStreet','allTouch'):
        live=report(folder+'/live')
        assert not any(a.get('decodeFailed') for a in live['sound'])
        assert sum(a['duration']>2.1 for a in live['sound'])>=7
    arms=report('allHands')
    assert len(arms)==18 and all(item['n']>=236 and item['hits']==0 for item in arms.values())
    hems=report('allHem')['out']
    # The pose probe follows each walk for 272 ticks. Cull a body when it
    # walks out of range. Require at least three seconds of actual samples.
    assert len(hems)==13 and all(t>=3*30 and not bad for t,bad,_ in hems.values())
    lanes=report('allLanes')
    assert len(lanes)==3 and all(len(rows)>=2340 for rows in lanes.values())
    nearest=min(math.hypot(a[1]-b[1],a[2]-b[2])-a[4]-b[4]
        for rows in lanes.values() for frame in rows for a,b in combinations(frame,2) if min(a[0],b[0])<=90)
    assert nearest>=0,nearest
    return dict(verses=len({r[2] for r in sequence}),visits=len(travel),hands=sum(r['n'] for r in arms.values()),
                hems=sum(r[0] for r in hems.values()),traffic=sum(map(len,lanes.values())),minClearance=round(nearest,4))

def seconds(stamp):
    h,m,s=stamp.replace(',','.').split(':')
    return 3600*int(h)+60*int(m)+float(s)

def voice_lag(render,t,actual):
    # Locate the source phrase inside the exported AAC, allowing for both
    # background ambience and the varying spatial gain of the speaker.
    i=round(rate*t)
    span=rate//10
    clip=render[i-span:i+len(actual)+span]
    n=1<<(len(clip)+len(actual)-1).bit_length()
    corr=np.fft.irfft(np.fft.rfft(clip,n)*np.fft.rfft(actual,n).conj(),n)[:span*2+1]
    lag=int(np.argmax(corr))-span
    part=render[i+lag:i+lag+len(actual)]
    return lag/rate,float(np.corrcoef(actual,part)[0,1])
def overlay(path):
    # Inspect the bottom 16% of both actual video streams at 1/4 portable
    # resolution, preserving every frame. The portable captions darken the
    # plate and draw bright lettering. Count only newly lit glyph pixels.
    crop='crop=iw:ih/6:0:ih*5/6,scale=320:30:flags=area,format=gray'
    raw=check_output(['ffmpeg','-nostdin','-v','error','-i',path,'-map','0:v:0','-vf',crop,'-f','rawvideo','-'])
    return np.frombuffer(raw,np.uint8).reshape(-1,30,320)

def film():
    timeline=report('company-reel/visit')
    shots=timeline['journal']
    frames=timeline['frames']
    fps=timeline['rate']
    assert fps==30 and len(shots)==20 and len(set(x['i'] for x in shots))==19
    assert all(rec['count']==rec['seen'] and rec['lost']==0 for rec in timeline['audit'])
    for file,res in ((wide,(1920,1080)),(small,(1280,720))):
        info=json.loads(check_output(['ffprobe','-v','error','-show_streams','-show_chapters','-of','json',file]))
        picture=next(t for t in info['streams'] if t['codec_type']=='video')
        assert (picture['width'],picture['height'])==res
        assert int(picture['nb_frames'])==len(frames) and picture['avg_frame_rate']==f'{fps}/1'
        assert len(info['chapters'])==len(shots)
        for chapter,shot in zip(info['chapters'],shots):
            assert chapter['tags']['title']==shot['place']+' · '+shot['role']
            assert all(abs(float(chapter[t+'_time'])-shot[t]/fps)<.0011 for t in ('start','end'))
    srt=check_output(['ffmpeg','-nostdin','-v','error','-i',wide,'-map','0:s:0','-f','srt','-']).decode()
    entries=re.split(r'\n\s*\n',srt.strip())
    assert len(entries)==len(shots)
    mix=wav(wide)
    assert np.array_equal(mix,wav(small))
    sheet=read(people/'dialogue.json')
    sheet['ask']=read(P('assets/elder/dialogue.json'))['ask']
    out=[]
    for cue,shot in zip(entries,shots):
        t,k=shot['t'],shot['name']
        text=sheet[k]['text']
        src=(people if shot['i'] else P('assets/elder'))/(k+'.mp3')
        actual=wav(src)
        d=len(actual)/rate
        _,times,line=cue.splitlines()
        a,b=[seconds(s) for s in times.split(' --> ')]
        assert line==shot['role']+'　'+text,(line,text)
        assert abs(a-t)<.0011 and abs(b-min(shot['end']/fps-.034,t+d+.125))<.0011,(k,a,b,t,d)
        lag,score=voice_lag(mix,t,actual)
        raw=[(n,frames[n]) for n in range(shot['start'],shot['end']) if frames[n]['type']==k]
        assert raw and {f['caption'] for n,f in raw if f['caption']}=={text}
        clock=max(abs(n/fps-f['sec']-t) for n,f in raw)
        plan=np.array(sheet[k]['motion']).reshape(-1,8)
        jaw=np.interp([f['sec'] for n,f in raw],np.arange(len(plan))/60.,plan[:,0])
        fit=float(np.corrcoef(jaw,[f['jaw'] for n,f in raw])[0,1])
        lo=raw[0][0]
        hi=min(shot['end'],raw[-1][0]+6)
        assert abs(lo/fps-t)<=1/fps+1e-6 and hi>lo
        row=dict(key=k,role=shot['role'],start=round(t,4),duration=round(d,4),fromFrame=lo,toFrameExclusive=hi,
                 audioMs=round(1000*lag,4),audioFit=round(score,5),motionFit=round(fit,5),
                 subtitleMs=round(1000*(a-t),4),frameMs=round(clock*1000,4))
        print(k,row['role'],row['audioMs'],row['audioFit'],row['motionFit'],flush=True)
        assert score>.7 and abs(lag)<.01 and fit>.92 and clock<1/fps,row
        out.append(row)
    film0,film1=overlay(wide),overlay(small)
    assert len(film1)==len(film0)==len(frames)
    glyphs=((film1[:,10:20,28:292].astype(np.int16)-film0[:,10:20,28:292])>33).sum(axis=(1,2))
    expected=np.zeros(len(frames),bool)
    for c in out:expected[c['fromFrame']:c['toFrameExclusive']]=True
    print('Bright ink per frame (minimum while captioned / maximum when clear)',glyphs[expected].min(),glyphs[~expected].max())
    assert np.min(glyphs[expected])>np.max(glyphs[~expected])
    return dict(seconds=len(frames)/fps,frames=len(frames),captions=len(entries),burntFrames=int(expected.sum()),cues=out)

if __name__=='__main__':
    data=dict(browser=reader())
    print(data,flush=True)
    data['film']=film()
    (qa/'company-verified.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    print('PASS · visitor menu, movement, lines, sound, chapters and both caption tracks.')

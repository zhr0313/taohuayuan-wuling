"""Local, seedable voice direction, audio generation and alignment for Wuling Spring.
HF_HUB_OFFLINE=1 work/voice/env/bin/python -B ensemble/voices.py speak [IDs or ID-SEED]
HF_HUB_OFFLINE=1 work/voice/env/bin/python -B ensemble/voices.py align [IDs]"""
from lines import lines
from takes import takes
from pathlib import Path
from time import perf_counter
import numpy as np, soundfile as sf
import os,json,sys,re
os.environ.update(HF_HUB_OFFLINE='1',TOKENIZERS_PARALLELISM='false')
folder=Path('work/company/actual')
folder.mkdir(parents=True,exist_ok=True)
root=Path('work/voice')
mode=sys.argv[1]
keys=sys.argv[2:] or list(map(str,lines.keys()))
if mode=='speak':
    import mlx.core as mx
    from mlx_audio.tts.utils import load_model
    model=load_model(root/'qwen3-tts-voicedesign')
    for key in keys:
        i=int(key.split('-')[0])
        line,_,direction,seed=lines[i]
        if '-' in key:
            seed=int(key.split('-')[1])
            direction=takes.get('4-new' if i==4 and seed in [696,754,155] else i,direction)
        out=folder/(key+'.wav')
        if out.exists():continue
        mx.random.seed(seed)
        t=perf_counter()
        direction+=' 自然流畅的普通话，近距离说话，像在和眼前的人聊天，有停顿和轻重，字音清晰，干净的电影对白。'
        for res in model.generate_voice_design(text=line,instruct=direction,language='chinese',temperature=.765,top_p=.93,top_k=40,max_tokens=155,verbose=False):
            y=np.array(res.audio).squeeze()
            print(key,line,len(y)/res.sample_rate,round(perf_counter()-t,1),flush=True)
            assert res.sample_rate==24000
            sf.write(out,y,24000,subtype='PCM_24')
elif mode=='align':
    from mlx_audio.stt.utils import load_model
    from scipy.signal import resample_poly
    model=load_model(root/'qwen3-forced-aligner')
    result=folder/'sync.json'
    info=json.loads(result.read_text()) if result.exists() else {}
    for key in keys:
        i=int(key.split('-')[0])
        line,phones,_,_=lines[i]
        v,sr=sf.read(folder/(key+'.wav'),dtype='float32')
        seq=model.generate(audio=resample_poly(v,2,3),text=line,language='Chinese')
        text=re.sub('[^一-龥]','',line)
        segs=seq.segments
        print(i,len(text),len(segs),' '.join(f"{q['text']}{q['start']:.2f}-{q['end']:.2f}" for q in segs),flush=True)
        assert len(segs)==len(text)
        info[str(i)]=dict(file=key,s=0,e=len(v)/sr,text=line,phones=phones.split(),raw=segs)
        result.write_text(json.dumps(info,ensure_ascii=False,indent=2))
else:
    raise ValueError(mode)

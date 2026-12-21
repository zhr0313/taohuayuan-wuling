"""Prepare the site's optional, local, user-initiated soundscape."""
from pathlib import Path as P
from subprocess import run,check_output
from functools import lru_cache
import numpy as np
rate=32000
dst=P('assets')
dst.mkdir(exist_ok=True)
@lru_cache(None)
def decode(source,ch,cut,lowpass):
    return np.frombuffer(check_output(['ffmpeg','-v','error','-i','tools/'+source+'.ogg','-af',f'highpass=f={cut},lowpass=f={lowpass}','-ac',str(ch),'-ar',str(rate),'-f','f32le','-']),'<f4').reshape(-1,ch).astype(float)
def save(name,track,level=-21,bits=80):
    a=track.copy()
    peak=np.abs(a).max()
    gain=min(.79/peak,10**(level/20)/np.sqrt(np.mean(a**2)))
    # Keep some dynamic range. No peak normalization at runtime.
    a*=gain
    run(['ffmpeg','-y','-v','error','-ar',str(rate),'-ac',str(a.shape[1]),'-f','f32le','-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a',str(bits)+'k',str(dst/(name+'.mp3'))],input=a.astype('<f4').tobytes(),check=True)
    print(name,'%.2f sec, rms/peak %.2f %.2f dB'%(len(a)/rate,20*np.log10(np.sqrt(np.mean(a*a))),20*np.log10(np.abs(a).max())))
def segment(name,source,begin,finish,high=72,low=12950,ch=1,level=-18,tail=.062,attack=.013,bits=68):
    signal=decode(source,ch,high,low)[int(begin*rate):int(finish*rate)].copy()
    t=np.arange(len(signal))/rate
    amp=np.sin(np.minimum(np.minimum(1,t/attack),t[::-1]/tail)*np.pi/2)**2
    signal*=amp[:,None]
    save(name,signal,level,bits)
    return signal
def floorboards(dust,k):
    grain=np.random.default_rng(7815+k)
    t=np.arange(len(dust))/rate
    attack=(1-np.exp(-t*63))**1.8*np.exp(-t*22)
    sample=grain.normal(0,1,len(t))*attack
    kernel=np.zeros(len(t))
    for f,a,b in [(84,.71,19),(136,1.2,26),(189,.26,15),(338,.61,22),(519,.48,31),(791,.33,38),(1273,.24,29)]:
        kernel+=np.sin(t*2*np.pi*f*grain.uniform(.946,1.056)+grain.uniform(0,3.1))*np.exp(-b*t)*a
    n=2*len(kernel)
    wet=np.fft.irfft(np.fft.rfft(kernel,n)*np.fft.rfft(sample,n),n)[:len(kernel)]
    wet=wet/(np.abs(wet).max()+.001)
    fric=dust[:,0]/np.abs(dust).max()
    result=.56*wet+.33*fric
    save('deck'+str(k),result[:,None],-19)
# Render a low airy, asymmetric droplet with damped stone reflections in JS.
def drip():
    t=np.arange(int(.48*rate))/rate
    a=np.sin(2*np.pi*(376*t+232*t*t-3.7*np.exp(-56*t)))*np.exp(-46*t)
    a+=.31*np.sin(2*np.pi*(734*t+261*t*t-5.85*np.exp(-91*t)))*np.exp(-57*t)
    a*=1-np.exp(-t*589)
    a+=np.random.default_rng(6).normal(0,.179,len(t))*np.exp(-49*t)
    save('drop',a[:,None],-24,48)
if __name__=='__main__':
    # Ambience is looped after decode, to include any AAC/MP3 encoder delay.
    segment('creek','creek',.126,17.53,102,9080,2,-20,.43,.316,96)
    segment('birds','birds',.255,36.18,263,11800,2,-22,.583,.351,96)
    segment('shower','rain',.208,29.32,112,8950,1,-20,.47,.319,72)
    segment('hen','crow',1.089,2.82,156,9040,tail=.221,attack=.08)
    segment('crow','crow',2.786,5.77,211,8280,tail=.24,attack=.043)
    segment('coop','hens',2.676,5.26,194,8690,tail=.31,attack=.084)
    segment('bark','hound',1.004,1.625,91,6860,tail=.088)
    segment('bark2','hound',1.693,3.632,102,7590,tail=.207)
    for i,(lo,hi) in enumerate(((1.89,2.43),(2.74,3.326),(3.61,4.17),(6.096,6.67))):
        dust=segment('grit'+str(i),'steps',lo,hi,70,7120,tail=.167,attack=.025,level=-20)
        if i<3:floorboards(dust,i)
    segment('leaf','tread',2.423,3.105,79,7543,tail=.132,attack=.062,level=-20)
    drip()

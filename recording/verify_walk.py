"""Verify the complete recording, chapter positions and subtitle text."""
import subprocess as sp,json,hashlib,argparse
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--trace',type=Path,default=Path('test/full'))
p.add_argument('--dest',type=Path,default=Path('dist'))
p.add_argument('--decode',action='store_true',help='Also decode every frame and sound sample')
p.add_argument('--source',type=Path,default=Path('成品/桃花源记·武陵春.html'))
opt=p.parse_args()
def f(suffix):return opt.trace.with_name(opt.trace.name+suffix)
def call(*args):return sp.check_output([str(a) for a in args])
def stream_hash(path,stream):
    return call('ffmpeg','-nostdin','-v','error','-i',path,'-map','0:'+stream+':0','-c','copy','-f','hash','-hash','sha256','-')
x=json.loads(f('.json').read_text())
assert hashlib.sha256(opt.source.read_bytes()).hexdigest()==x['sha']
assert x['trail']['found']==3 and not x['trail']['abbreviated']
assert [r[1] for r in x['rows']]==list(range(21))
seconds=x['count']/x['fps']
audio=None
srt=f('.srt').read_text()
lines=lambda s:''.join(q for q in s.splitlines() if q and not q.isdigit() and '-->' not in q and q!='WEBVTT')
assert lines(srt)==lines((opt.dest/'text.vtt').read_text())==''.join(dict((i,q) for _,i,q in x['words']).values())
assert srt.count('-->')==40
for which,src in [('full','ui'),('cinema','land')]:
    file=opt.dest/(which+'.mp4')
    info=json.loads(call('ffprobe','-v','error','-show_chapters','-show_format','-show_streams','-of','json',file))
    video,a,ss=info['streams'][:3]
    assert (video['codec_name'],video['width'],video['height'],video['r_frame_rate'],int(video['nb_frames']))==('h264',1920,1080,'30/1',x['count'])
    assert (a['codec_name'],int(a['sample_rate']),a['channels'])==('aac',44100,2)
    assert max(abs(float(s['duration'])-seconds) for s in (video,a,info['format']))<.005
    assert ss['codec_name']=='mov_text' and ss['tags']['language']=='zho'
    assert int(ss['disposition']['default'])==(which=='cinema')
    assert [i['tags']['title'] for i in info['chapters']]==['缘溪遇林','舍船入洞','桃源人家','避秦旧事','再寻无路']
    assert all(abs(float(c['start_time'])-x['rows'][n][0]/x['fps'])<.002 for c,n in zip(info['chapters'],[0,4,7,10,16]))
    assert call('ffmpeg','-nostdin','-v','error','-i',file,'-map','0:s:0','-f','srt','-').decode().replace('\r','')==srt
    assert stream_hash(file,'v')==stream_hash(f('_'+src+'.mp4'),'v')
    digest=stream_hash(file,'a')
    assert audio is None or audio==digest
    audio=digest
    with file.open('rb') as handle:
        head=handle.read(2**20)
        assert 0<head.index(b'moov')<head.index(b'mdat')
    if opt.decode:
        sp.run(['ffmpeg','-nostdin','-loglevel','error','-xerror','-threads','4','-i',str(file),'-map','0:v:0','-map','0:a:0','-f','null','-'],check=True)
    print('PASS',which,x['count'],'frames',round(seconds,3),'s, 5 chapters, 40 subtitles, original video stream, matching stereo sound, fast start',flush=True)

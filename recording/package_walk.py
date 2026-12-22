"""Publish an uninterrupted dual-view recording from walkthrough.cjs.
Run in the Wuling project. Writes subtitle scratch tracks beside --trace and the media files under --dest.
"""
from pathlib import Path
import sys, subprocess, json, hashlib, math, argparse

args=argparse.ArgumentParser()
args.add_argument('--trace',type=Path,default=Path('test/full'))
args.add_argument('--dest',type=Path,default=Path('dist'))
args.add_argument('--source',type=Path,default=Path('成品/桃花源记·武陵春.html'))
args.add_argument('--plan',action='store_true')
args.add_argument('--page-only',action='store_true')
opt=args.parse_args()
dest=opt.dest
dest.mkdir(exist_ok=True,parents=True)
def f(suffix):return opt.trace.with_name(opt.trace.name+suffix)
def hashfile(p):
    h=hashlib.sha256()
    with p.open('rb') as r:
        for k in iter(lambda:r.read(2048*1024),b''):h.update(k)
    return h.hexdigest()
x=json.loads(f('.json').read_text())
assert hashfile(opt.source)==x['sha']
rate=x['fps'];frames=x['count'];dur=frames/rate
assert [r[1] for r in x['rows']]==list(range(21))
assert x['trail']['found']==3 and x['trail']['strokes'][0]==3
assert not x['trail']['abbreviated']
sec=[a[0]/rate for a in x['rows']]+[dur]
quotes={i:q for frame,i,q in x['words']}
changes=lambda k:[frame/rate for frame,i,q in x['words'] if i==k]
assert len(changes(6))==2 and len(changes(18))==3
assert quotes[0].startswith('晋太元中') and quotes[20].endswith('后遂无问津者。')
assert len(quotes)==21 and '遂迷，不复得路。' in quotes[18]
chapters=['缘溪遇林','舍船入洞','桃源人家','避秦旧事','再寻无路']
starts=[0,4,7,10,16]
points=[round(sec[i]*1000) for i in starts]+[round(dur*1000)]
# Short captions repeat no words. Never pre-announce either reveal, even
# when the original web interface releases the second half of a sentence.
cues=[]
def put(i,pieces):
    whole=''
    for a,b,q in pieces:
        assert b>a+1.3 and a>=0 and b<=dur and (not cues or a>=cues[-1][1]),(i,a,b,cues[-1:] or '')
        cues.append((a,b,q));whole+=q.replace('\n','')
    assert whole==quotes[i],(i,whole,quotes[i])
def group(i,parts,offset=.08):
    length=sum(w for w,q in parts)
    span=sec[i+1]-sec[i]-offset-.047
    seg=[]
    cursor=sec[i]+offset
    for w,q in parts:
        end=cursor+w*span/length
        seg.append((cursor,end-.03,q));cursor=end
    put(i,seg)
def one(i,limit=6.4,delay=.09):
    a=sec[i]+delay
    put(i,[(a,min(a+limit,sec[i+1]-.08),quotes[i])])
one(0,5,.35);one(1,4.21)
group(2,[(11,'忽逢桃花林，夹岸数百步，'),(14,'中无杂树，芳草鲜美，落英缤纷。')],.21)
one(3,5.35)
group(4,[(10,'林尽水源，便得一山，'),(10,'山有小口，仿佛若有光。')])
put(5,[(sec[5]+.09,sec[6]-.12,'便舍船，从口入。'),(sec[6]+.03,sec[6]+2.91,'初极狭，才通人。')])
cave=changes(6)[1]
put(6,[(sec[6]+3.05,sec[6]+5.3,'复行数十步，'),(cave+.12,sec[7]-.15,'豁然开朗。')])
group(7,[(4,'土地平旷，屋舍俨然，'),(6,'有良田、美池、桑竹之属。')])
one(8,5.26)
group(9,[(4,'其中往来种作，'),(5,'男女衣着，悉如外人。'),(5,'黄发垂髫，并怡然自乐。')])
speech={c['name']:c['start'] for c in x['speech']}
a=sec[10]
put(10,[(a+.22,speech['reply']-.18,'见渔人，乃大惊，问所从来。'),
        (speech['reply'],speech['invite']-.04,'具答之。')])
a,b=sec[11:13]
put(11,[(a+.17,speech['threshold']+1.6,'便要还家，'),
        (speech['threshold']+2.06,speech['drink']-.13,'设酒杀鸡作食。'),
        (speech['drink']+.09,b-.36,'村中闻有此人，咸来问讯。')])
group(12,[(6,'自云先世避秦时乱，'),(7,'率妻子邑人来此绝境，'),(8,'不复出焉，遂与外人间隔。')])
one(13)
group(14,[(1,'此人一一为具言所闻，皆叹惋。'),(1,'余人各复延至其家，皆出酒食。')])
group(15,[(1,'停数日，辞去。'),(2,'此中人语云：“不足为外人道也。”')])
a=sec[16]
put(16,[(a+.15,a+4.99,'既出，得其船，便扶向路，'),(a+5.14,a+11.88,'处处志之。')])
one(17)
a,b,c=changes(18)
put(18,[(a+.13,b+1.4,'太守即遣人随其往，'),(b+1.53,b+7.71,'寻向所志，'),(c,sec[19]-.025,'遂迷，不复得路。')])
group(19,[(11,'南阳刘子骥，高尚士也，'),(9,'闻之，欣然规往。')])
group(20,[(4,'未果，寻病终。'),(6,'后遂无问津者。')],.87)
assert ''.join(q for a,b,q in cues)==''.join(quotes[k] for k in range(21))
def stamp(t,comma):
    s,ms=divmod(round(t*1000),1000)
    return '%02d:%02d:%02d%s%03d'%(s//3600,(s//60)%60,s%60,comma,ms)
def timed(comma):
    return ''.join(f'{j}\n{stamp(a,comma)} --> {stamp(b,comma)}\n{q}\n\n' for j,(a,b,q) in enumerate(cues,1))
f('.srt').write_text(timed(','))
(dest/'text.vtt').write_text('WEBVTT\n\n'+timed('.'))
f('.ffmeta').write_text(';FFMETADATA1\n'+''.join(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={a}\nEND={b}\ntitle={title}\n' for a,b,title in zip(points,points[1:],chapters)))
print('playhead',dur,'chapters',points,'captions',len(cues),flush=True)
if opt.plan:sys.exit()
assert (x['w'],x['h'],rate)==(1920,1080,30)
def run(*cmd):subprocess.run(list(map(str,cmd)),check=True)
base=['ffmpeg','-hide_banner','-nostdin','-v','error','-y']
def default_off(path):
    """FFmpeg may enable a sole subtitle track even with disposition 0.
    The UI already contains the poem. Clear just track_enabled for that
    timed text track, retaining track_in_movie and all selectable samples.
    """
    def boxes(buf,start,stop,key):
        pos=start
        while pos<stop:
            length=int.from_bytes(buf[pos:pos+4],'big')
            assert 8<=length<=stop-pos
            if buf[pos+4:pos+8]==key:yield pos+8,pos+length
            pos+=length
    with path.open('r+b') as h:
        buf=h.read(4096*1024)
        # A fast-start file begins with ftyp and moov, before the large mdat.
        movie=next(boxes(buf,0,len(buf),b'moov'))
        picked=[]
        for tr in boxes(buf,*movie,b'trak'):
            md=next(boxes(buf,*tr,b'mdia'))
            hd,_=next(boxes(buf,*md,b'hdlr'))
            if buf[hd+8:hd+12] not in (b'sbtl',b'subt',b'text'):continue
            if b'tx3g' not in buf[md[0]:md[1]]:continue
            k,_=next(boxes(buf,*tr,b'tkhd'))
            picked.append(k+3)
        assert len(picked)==1
        pos=picked[0]
        assert buf[pos] in (2,3)
        h.seek(pos)
        h.write(bytes([buf[pos]&~1]))
        print('UI caption flag',pos,buf[pos],'->',buf[pos]&~1)
def mux(tag,outfile,mode):
    # Keep the exact video stream. Add mix, chapters, selectable text and fast start.
    final=dest/(outfile+'.mp4')
    staging=f('_mux_'+outfile+'.mp4')
    gain=min(5,20*math.log10(.866/x['sound']['peak']))
    run(*base,'-i',f('_'+tag+'.mp4'),'-f','s16le','-ar',44100,'-ac',2,'-i',f('.pcm'),'-i',f('.srt'),'-i',f('.ffmeta'),
        '-map','0:v:0','-map','1:a:0','-map','2:s:0','-map_chapters',3,
        '-c:v','copy','-c:a','aac','-b:a','192k','-af',f'volume={gain:.2f}dB,afade=t=in:st=0:d=0.18',
        '-c:s','mov_text','-disposition:s:0','0' if tag=='ui' else 'default',
        '-metadata:s:a:0','handler_name=溪声、村声与渡口','-metadata:s:s:0','language=zho',
        '-metadata:s:s:0','handler_name=陶渊明《桃花源记》全文',
        '-metadata','title=桃花源记 · 武陵春｜'+mode,
        '-metadata','comment=五章连续实机走读。由网页高清档按固定时间步采集，保留游戏环境声。','-movflags','+faststart',staging)
    if tag=='ui':default_off(staging)
    staging.replace(final)
    print(outfile,final.stat().st_size,flush=True)
if not opt.page_only:
    assert abs(f('.pcm').stat().st_size-4*dur*44100)<6
    mux('ui','full','实机操作')
    mux('land','cinema','纯画面')

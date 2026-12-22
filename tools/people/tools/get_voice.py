"""Download pinned, publicly available voice weights. No reference clip or text leaves the machine."""
import json,hashlib,subprocess,concurrent.futures
from pathlib import Path
folder=Path('work/voice')
import sys
align='--align' in sys.argv
project,revision,tag,loc=('mlx-community/Qwen3-ForcedAligner-0.6B-8bit','0e1a68e91d815300c7c9754b2a7639378b23db15','align','qwen3-forced-aligner') if align else ('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit','f90d617701d9f7f4ca499291e0b57f2b3c2fd2ee','model','qwen3-tts-voicedesign')
if not (folder/(tag+'.json')).exists():
    folder.mkdir(exist_ok=True,parents=True)
    subprocess.run(['curl','-fLsS','--retry','3','https://huggingface.co/api/models/'+project+'/revision/'+revision+'?blobs=true','-o',str(folder/(tag+'.json'))],check=True)
d=json.loads((folder/(tag+'.json')).read_text())
assert d['modelId']==project and d['sha']==revision
def one(entry):
    r=entry['rfilename']
    if r in ['.gitattributes','README.md']:return
    assert not r.startswith('/') and '..' not in r
    dest=folder/loc/r;dest.parent.mkdir(parents=True,exist_ok=True)
    if not dest.exists() or dest.stat().st_size!=entry['size']:
        url='https://huggingface.co/'+d['modelId']+'/resolve/'+d['sha']+'/'+r
        print(r,entry['size'],flush=True)
        subprocess.run(['curl','-fLsS','--retry','5','--connect-timeout','20','--speed-limit','16000','--speed-time','55','--max-time','4600','-C','-',url,'-o',str(dest)],check=True)
    assert dest.stat().st_size==entry['size']
    if 'lfs' in entry:
        with open(dest,'rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==entry['lfs']['sha256']
    print(r,'verified',flush=True)
with concurrent.futures.ThreadPoolExecutor(4) as ex:list(ex.map(one,sorted(d['siblings'],key=lambda x:-x['size'])))

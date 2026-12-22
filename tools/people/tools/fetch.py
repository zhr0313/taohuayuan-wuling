"""Optional, reproducible inference setup. Only public upstream artifacts are fetched.
The playable book and fitted heads never need this step or any network access."""
from pathlib import Path
import json,hashlib,subprocess,sys,shutil
base=Path('work');base.mkdir(exist_ok=True)
def fetch(link,dest,sha=None,size=None):
    dest.parent.mkdir(exist_ok=True,parents=True)
    if not dest.is_file() or size and dest.stat().st_size!=size:
        subprocess.run(['curl','-fLsS','--connect-timeout','30','--max-time','7200','--retry','4','-C','-',link,'-o',str(dest)],check=True)
    if size and dest.stat().st_size!=size:raise ValueError(dest)
    if sha:
        with dest.open('rb') as f:
            if hashlib.file_digest(f,'sha256').hexdigest()!=sha:raise ValueError('checksum mismatch: '+str(dest))
    print(dest,'ready')
for short,repo,rev in [('sg','TripoSG','fc5c40990181e2a756c4e0b1c2f4d6b5202faf8c')]:
    if len(sys.argv)>1 and short not in sys.argv:continue
    folder=base/repo
    if not folder.exists():
        subprocess.run(['git','clone','--filter=blob:none','https://github.com/VAST-AI-Research/'+repo+'.git',str(folder)],check=True)
        subprocess.run(['git','-C',str(folder),'checkout','--detach',rev],check=True)
    if subprocess.check_output(['git','-C',str(folder),'rev-parse','HEAD'],text=True).strip()!=rev:raise ValueError('unexpected revision: '+str(folder))
    d=json.load(open('tools/'+short+'-source.json'))
    dest=base/'weights'/short.upper()
    for part in d['siblings']:
        p=part['rfilename']
        if not p.endswith(('.json','.yaml','.ckpt','.safetensors')):continue
        if p.startswith('/') or '..' in p:raise ValueError(p)
        link='https://huggingface.co/'+d['modelId']+'/resolve/'+d['sha']+'/'+p
        fetch(link,dest/p,part.get('lfs',{}).get('sha256'),part['size'])

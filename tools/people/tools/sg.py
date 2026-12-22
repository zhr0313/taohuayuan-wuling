"""TripoSG 1.5B: upstream image encoder, rectified flow, DiT and VAE.
Metal reference adapter. Use dense attention, cache the original decoder K/V,
resample near sign changes and extract the zero isosurface with Lewiner MC.
No priors or reference mesh vertices are mixed into the generated geometry.
"""
from pathlib import Path
import os,time,gc,argparse
start=time.monotonic()
os.environ['PYTORCH_ENABLE_MPS_FALLBACK']='1'
os.environ['HF_HUB_OFFLINE']='1'
os.environ['TOKENIZERS_PARALLELISM']='false'
from prep import setup,condition
setup('sg')
import numpy as np,torch,trimesh
from skimage import measure
from scipy import ndimage
from triposg.pipelines.pipeline_triposg import TripoSGPipeline
from triposg.models.autoencoders.autoencoder_kl_triposg import TripoSGVAEModel
from triposg.models.transformers.triposg_transformer import TripoSGDiTModel
from triposg.schedulers.scheduling_rectified_flow import RectifiedFlowScheduler
from transformers import BitImageProcessor,Dinov2Model
torch.set_num_threads(6)
p=argparse.ArgumentParser()
p.add_argument('inputs',nargs='+')
p.add_argument('--resolution',type=int,default=384)
p.add_argument('--seed',type=int,default=42)
p.add_argument('--steps',type=int,default=50)
p.add_argument('--cfg',type=float,default=7.)
p.add_argument('--tokens',type=int,default=2048)
p.add_argument('--chunk',type=int,default=8192)
p.add_argument('--ratio',type=float,default=1/1.2)
p.add_argument('--device',default='mps' if torch.backends.mps.is_available() else 'cpu')
p.add_argument('--precision',default='half',choices=['half','bfloat16','float'])
p.add_argument('--vae-test',action='store_true')
p.add_argument('--tag',default='')
p.add_argument('--latent-only',action='store_true')
p.add_argument('--preflight',action='store_true')
p.add_argument('--field-only',action='store_true')
a=p.parse_args()
dev=a.device
dtype={'half':torch.float16,'bfloat16':torch.bfloat16,'float':torch.float32}[a.precision] if dev!='cpu' else torch.float32
tag=a.tag or f'fp-s{a.seed}t{a.steps}n{a.tokens}'
root='work/weights/SG'
def msg(*m):print(f'{time.monotonic()-start:6.1f}s',*m,flush=True)
def collect():
    gc.collect()
    if dev=='mps': torch.mps.empty_cache()
def latent_path(name):return Path(f'work/{name}-{tag}.pt')
def finite(x):
    if not torch.isfinite(x).all().item():raise ArithmeticError('Nonfinite output. Retry in bfloat16 or float32.')
    return x
def latent(name,pipe):
    image=condition('art/'+name+'.png','sg',a.ratio)
    image.save(f'work/{name}-sg-in.png')
    pipe._guidance_scale=a.cfg
    pos,neg=pipe.encode_image(image,torch.device('cpu'),1)
    em=finite(torch.cat([neg,pos],dim=0)).to(dev,dtype)
    msg(name,'DINOv2',list(em.shape))
    pipe.scheduler.set_timesteps(a.steps,device=dev)
    rng=torch.Generator(device='cpu').manual_seed(a.seed)
    z=pipe.prepare_latents(1,a.tokens,pipe.transformer.config.in_channels,em.dtype,torch.device(dev),rng)
    for i,t in enumerate(pipe.scheduler.timesteps):
        x=torch.cat([z,z],dim=0)
        pred=pipe.transformer(x,t.expand(x.shape[0]),encoder_hidden_states=em,attention_kwargs=None,return_dict=False)[0]
        u,c=pred.chunk(2)
        z=pipe.scheduler.step(u+a.cfg*(c-u),t,z,return_dict=False)[0].to(em.dtype)
        if i in [0,1] or (i+1)%5==0:
            msg(name,'denoise',i+1,'/',a.steps,'σ',round(finite(z).float().std().item(),4))
    if not a.preflight:torch.save(finite(z).cpu().float(),latent_path(name))
    return z
class Field:
    def __init__(self,vae,z):
        self.vae=vae
        self.base=vae.post_quant(z)
        self.cache=None
    def __call__(self,pts):
        x=torch.from_numpy(np.ascontiguousarray(pts,dtype=np.float32)).to(device=dev,dtype=dtype)
        u=self.vae.embedder(x.unsqueeze(0))
        f,self.cache=self.vae.decoder(self.base,u,self.cache)
        values=f.float().cpu().numpy().ravel()
        if not np.isfinite(values).all(): raise ArithmeticError('nonfinite SDF')
        return values
def sample(field,res,name):
    n=res
    while n>=96:
        if n%2: raise ValueError('Use resolution 192, 256, 384, 512 or 768')
        n//=2
    ids=np.arange((n+1)**3)
    sdf=np.empty((n+1,)*3,dtype=np.float32)
    while True:
        axis=np.linspace(-1.005,1.005,n+1,dtype='f')
        msg('grid',n,'·',len(ids),'queries')
        note=time.monotonic()
        for i in range(0,len(ids),a.chunk):
            j=ids[i:i+a.chunk]
            x=np.stack([axis[j//((n+1)**2)],axis[(j//(n+1))%(n+1)],axis[j%(n+1)]],axis=1)
            sdf.ravel()[j]=field(x)
            if time.monotonic()-note>15:
                note=time.monotonic()
                msg('grid',n,f'{i/len(ids):.1%}')
        if n==res:break
        mask=sdf>0
        # Refine all cubes touching the zero set. Parent samples are reused.
        band=(ndimage.maximum_filter(mask,size=3)!=ndimage.minimum_filter(mask,size=3))
        if n<100:band=ndimage.binary_dilation(band)
        if band.sum()==0: raise ValueError(('no surface',sdf.min(),sdf.max()))
        n*=2
        prev=np.arange(n+1)//2
        sub=np.ix_(prev,prev,prev)
        sdf=sdf[sub]
        active=band[sub]
        active[::2,::2,::2]=False
        ids=np.flatnonzero(active)
        del active,mask,band
    msg('mesh extraction',sdf.shape,round(float(sdf.min()),4),round(float(sdf.max()),4))
    if a.field_only:
        np.save(f'work/{name}-{tag}-{res}-field.npy',sdf.astype('e'))
        return None
    v,f,_,_=measure.marching_cubes(sdf,0,method='lewiner',allow_degenerate=False)
    v=v/n*2.01-1.005
    return trimesh.Trimesh(vertices=v,faces=f,process=False)
def extract(name,vae,z):
    field=Field(vae,z)
    m=sample(field,a.resolution,name)
    if a.field_only:return
    if m.volume<0:m.invert()
    pref=f'work/{name}-{tag}-{a.resolution}'
    np.savez(pref+'.npz',v=m.vertices.astype('f'),f=m.faces.astype('i'))
    msg(name,'raw mesh',pref,len(m.vertices),len(m.faces),np.round(m.bounds,3),round(m.volume,4),m.is_watertight)
@torch.no_grad()
def run():
    msg('device',dev,dtype,torch.__version__)
    pipe=None
    if a.vae_test or (not a.preflight and all(latent_path(n).is_file() for n in a.inputs)):
        vae=TripoSGVAEModel.from_pretrained(root+'/vae',local_files_only=True,torch_dtype=dtype).eval().to(dev)
        if a.vae_test:
            msg('VAE test')
            z=torch.randn((1,a.tokens,64),device=dev,dtype=dtype)
            field=Field(vae,z)
            for n in (256,a.chunk,a.chunk,a.chunk):
                y=field(np.random.uniform(-1,1,(n,3)))
                msg(n,y.min(),y.max())
            return
    else:
        def load(cls,sub):
            return cls.from_pretrained(root+'/'+sub,local_files_only=True,torch_dtype=dtype).eval().to(dev)
        vae=load(TripoSGVAEModel,'vae')
        encoder=Dinov2Model.from_pretrained(root+'/image_encoder_dinov2',local_files_only=True,torch_dtype=torch.float32).eval()
        processor=BitImageProcessor.from_pretrained(root+'/feature_extractor_dinov2',local_files_only=True)
        scheduler=RectifiedFlowScheduler.from_pretrained(root+'/scheduler',local_files_only=True)
        if a.preflight:
            msg('Shape and attention test only. No mesh or latent exported.')
            dit=TripoSGDiTModel(num_attention_heads=4,width=512,num_layers=3).to(dev,dtype)
        else:dit=load(TripoSGDiTModel,'transformer')
        pipe=TripoSGPipeline(vae=vae,transformer=dit,scheduler=scheduler,image_encoder_dinov2=encoder,feature_extractor_dinov2=processor)
        if a.preflight:
            a.steps=2
            latent(a.inputs[0],pipe)
            return
        pipe.transformer.eval()
        pipe.image_encoder_dinov2.eval()
        msg('loaded transformer',sum(x.numel() for x in pipe.transformer.parameters()))
    for name in a.inputs:
        if latent_path(name).is_file():
            z=torch.load(latent_path(name),weights_only=True,map_location='cpu').to(dev,dtype)
            msg(name,'loaded latent',tag)
        else:
            z=latent(name,pipe)
        collect()
        if not a.latent_only:extract(name,vae,z)
        del z
        collect()
if __name__=='__main__':run()

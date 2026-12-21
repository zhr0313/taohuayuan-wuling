"""Pack only used UV islands for head and hand materials. Keep the original game GLB hierarchy."""
from pathlib import Path as P
import json,struct,zlib,io
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
def texels():
 meta=json.loads(P('src/faces.json').read_text())['index'];raw=P('assets/faces.dat').read_bytes()
 def channel(k,n):
  start,count,dtype=meta[k]
  return np.frombuffer(raw,dtype,offset=start,count=count).reshape(-1,n)
 from zipfile import ZipFile
 archive=ZipFile('inputs/skins01_cc0.zip')
 subjects={'young':'toigo_light_skin_male_bronze','old':'onlytheghosts_old_eurasian_male',
           'spring':'onlytheghosts_young_eurasian_female','autumn':'onlytheghosts_old_eurasian_female'}
 for name,folder in subjects.items():
  if folder.endswith('_female'):
   f=io.BytesIO(archive.read(next(s for s in archive.namelist() if f'/{folder}/' in s and s.endswith('diffuse.png'))))
   side=2048
  else:
   f=next((P('inputs/skins')/folder).glob('*.png'))
   side=3072
  img=Image.open(f).convert('RGB');img.thumbnail((side,side),Image.Resampling.LANCZOS)
  w,h=img.size
  mask=Image.new('L',(w,h));draw=ImageDraw.Draw(mask)
  for k in ['face','hand']:
   uv=channel(k+'Uv',2).astype(float)/65535
   uv[:,1]=1-uv[:,1]
   coords=np.rint(uv*[w,h]).astype(int)
   for tri in coords[channel(k+'F',3)]:draw.polygon([tuple(v) for v in tri.tolist()],fill=255)
  # padding for mip selection
  mask=mask.resize((w//4,h//4),Image.Resampling.BOX).filter(ImageFilter.MaxFilter(9)).resize((w,h))
  packed=Image.new('RGB',(w,h),(173,121,94));packed.paste(img,mask=mask)
  packed.save('assets/'+name+'.jpg',quality=94,subsampling=0,optimize=True)
  print(name,packed.size,P('assets/'+name+'.jpg').stat().st_size)
def landscape():
 raw=P('inputs/Peach.glb').read_bytes()
 n=struct.unpack_from('<I',raw,12)[0]
 g=json.loads(raw[20:20+n]);binary=memoryview(raw)[28+n:]
 imgs={a['bufferView']:a for a in g['images']}
 out=bytearray()
 for i,v in enumerate(g['bufferViews']):
  b=v.get('byteOffset',0);data=binary[b:b+v['byteLength']]
  if i in imgs:
   a=imgs[i]
   im=Image.open(io.BytesIO(data));rough='Rough' in a['name'];normal='nor_gl' in a['name']
   if a['name']=='sprig':
    im.thumbnail((1536,1536),Image.Resampling.LANCZOS)
    f=io.BytesIO();im.save(f,format='PNG',optimize=True);data=f.getvalue()
   else:
    t=768 if rough else 1536 if normal else 2048
    im.thumbnail((t,t),Image.Resampling.LANCZOS)
    f=io.BytesIO();im.convert('RGB').save(f,format='JPEG',quality=(82 if rough else 91),subsampling=0 if normal else 2,optimize=True)
    data=f.getvalue();a['mimeType']='image/jpeg'
  v['byteOffset']=len(out);v['byteLength']=len(data)
  out+=data
  out+=bytes((-len(out))%4)
 g['buffers'][0]['byteLength']=len(out)
 text=json.dumps(g,separators=(',',':')).encode();text+=b' '*((-len(text))%4)
 glb=struct.pack('<4sIIII',b'glTF',2,len(text)+28+len(out),len(text),0x4e4f534a)+text+struct.pack('<II',len(out),0x004e4942)+out
 P('assets/valley.z').write_bytes(zlib.compress(glb,5))
 print('GLB',len(raw),len(glb),P('assets/valley.z').stat().st_size)
 Image.open('inputs/vista.png').convert('RGB').save('assets/vista.jpg',quality=92,optimize=True)
if __name__=='__main__':
 texels();landscape()

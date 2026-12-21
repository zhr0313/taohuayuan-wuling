"""Blender authoring file for the 12 neighbouring houses. Preserve the
existing tiled roofs and paths. Rebuild the volume below the eaves and
produce the mesh used in the offline scene. Work in metres, +Y up, +Z front.
"""
from math import *
from pathlib import Path as P
import json,zlib,struct,bpy,bmesh,random
from mathutils import Vector as V
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
B=bpy.context.scene
B.name='村居 · 武陵春'
B.unit_settings.system='METRIC'
out=P.cwd()
lots=[(-12,56,0,.29),(12,60,1,-.33),(-23,61,1,.18),(23,68,2,-.52),(-6,74,2,.14),(7,82,0,-.12),(-20,79,0,.66),(21,92,1,.2),(-31,94,2,.06),(6,102,1,.36),(24,32,0,-.5),(-22,29,0,.59)]
# IDs used by the realtime material. 1 clay, 2 fieldstone, 3 cedar along
# grain, 4 cross beam, 5 shutters, 6 bronze, 7 paper shade, 8 lantern,
# 9 black pottery, 10 tarred beam, 11 gable, 12 warm interior, 13 ochre.
mats=[]
def make(label,key,hexcolor):
 col=tuple(int(hexcolor[k:k+2],16) for k in range(0,6,2))
 m=bpy.data.materials.new(label)
 m.diffuse_color=tuple((c/255)**2.2 for c in col)+(1.,)
 m['slot']=key;m['tone']=col
 mats.append(m)
 return len(mats)-1
clay=make('白灰 · 土墙',1,'e2d9bf')
stone=[make('片石 '+str(i),2,c) for i,c in enumerate(['706b60','767168','615b4e','817765','68645a'])]
lime=make('砖缝',2,'3b3833')
pillar=make('木柱',3,'63412d')
beam=make('横梁',4,'583923')
edge=make('木枋',4,'694c36')
bark=make('窗框',3,'4a3022')
cedar=[make('门扇 '+str(i),5,c) for i,c in enumerate(['79553a','745036','68442f'])]
bronze=make('扣环',6,'aa8650')
hinge=make('旧铁',6,'3f392c')
paper=make('帛',7,'b69e7b')
glow=make('檐灯',8,'c4512d')
char=make('瓦',9,'51514c')
dark=make('梁底',10,'2c211a')
gables=make('山墙',11,'d0c6a6')
warm=make('暮光',12,'d2a36b')
twine=make('麻线',13,'c19b55')
willow=make('青绿',13,'6c8051')
def yUp(p):return (p[0],-p[2],p[1])
class Build:
 def __init__(self):
  self.v=[];self.f=[];self.m=[];self.sm=[]
 def face(self,f,m,s=False):self.f.append(f);self.m.append(m);self.sm.append(s)
 def box(self,p,w,h,d,m):
  x,y,z=p;k=len(self.v)
  self.v.extend([(x+i*w/2,y+j*h/2,z+l*d/2) for l in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]])
  for f in [(3,2,1,0),(4,5,6,7)]+[(j,(j+1)%4,(j+1)%4+4,j+4) for j in range(4)]:self.face([k+a for a in f],m)
 def grid(self,n,m,fun,col,smooth=True,flip=False):
  k=len(self.v)
  for j in range(m+1):
   for i in range(n+1):self.v.append(fun(i/n,j/m))
  for j in range(m):
   for i in range(n):
    u=k+j*(n+1)+i
    face=[u,u+1,u+n+2,u+n+1]
    self.face(face[::-1] if flip else face,col,smooth)
 def bar(self,a,b,r,m,n=8,taper=1,smooth=False):
  a=V(a);b=V(b)
  t=(b-a).normalized();x=t.orthogonal().normalized();y=t.cross(x);k=len(self.v)
  self.v.extend(tuple(p+(x*cos(i*tau/n)+y*sin(i*tau/n))*size) for p,size in ((a,r),(b,r*taper)) for i in range(n))
  for i in range(n):
   j=(i+1)%n
   self.face((k+i,k+j,k+j+n,k+i+n),m,smooth)
  self.face(tuple(reversed(range(k,k+n))),m)
  self.face(tuple(range(k+n,k+2*n)),m)
 def knob(self,x,y,z,r,c,flat=1):
  self.grid(10,6,lambda t,u:(x+r*cos((u-.5)*3.109)*sin(tau*t),y+r*sin((u-.5)*3.109),z+r*flat*cos((u-.5)*3.109)*cos(tau*t)),c)
 def object(self,label,bevel=0):
  mesh=bpy.data.meshes.new(label);mesh.from_pydata([yUp(p) for p in self.v],[],self.f);mesh.update()
  for m in mats:mesh.materials.append(m)
  for face,m,sm in zip(mesh.polygons,self.m,self.sm):face.material_index=m;face.use_smooth=sm
  ob=bpy.data.objects.new(label,mesh);B.collection.objects.link(ob)
  if bevel:
   # A single chamfer catches the sky on each dressed edge.
   bm=bmesh.new();bm.from_mesh(mesh)
   bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=1,affect='EDGES',clamp_overlap=True)
   bm.to_mesh(mesh);bm.free()
  mesh.update()
  if mesh.validate(verbose=False):raise ValueError(label)
  return ob
def build(w,tall,label):
 rng=random.Random(w*3748)
 g=Build();base=Build();mill=Build()
 box,rod=g.box,g.bar
 h=3.28+tall*2.38
 # Each slab of stone has a pitched edge. The lowest course intersects
 # the uneven ground. The staircase is exactly inside the old footprint.
 box((0,.207,0),w+.425,.808,5.576,lime)
 for j in range(3):
  for m in range(4):
   size=w+.487 if m<2 else 5.48
   n=int(1.83*size);s=(-1)**m
   for i in range(n):
    x=(i+.5-n/2)*size/n
    y=.064+j*.221+rng.uniform(-.009,.009)
    width=size/n-.012
    if m<2:base.box((x,y,(2.777+rng.uniform(.0,.011))*s),width,.219,.137,rng.choice(stone))
    else:base.box(((w/2+.181)*s,y,x),.133,.22,width,rng.choice(stone))
 for side in (-1,1):
  for j in range(4):
   base.box((0,.083+j*.141,side*(4-j*.32)),2.68,.24,.36,stone[(1+j%3)])
  base.box((0,.567,side*3.005),w+.549,.142,.722,stone[0])
  for k in range(14):
   u=(k-6.5)*(w+.529)/14.
   box((u,.642,side*3.007),(w+.529)/14-.005,.033,.723,edge)
 # Load-bearing frame and the filled gables.
 box((0,(h+.483)*.5,0),w,h-.483,4.94,clay)
 for e in (-1,1):
  x0=w/2*e
  g.grid(16,1,lambda q,t:(x0,.0+h-.035+t*(.135+2.268*(1.-abs(2*q-1.)*.634)**1.56),(2*q-1.)*2.467),gables,False,e<0)
  box((x0,h-.094,0),.188,.182,5.143,beam)
  box((x0,h+.543,0),.182,.126,4.697,edge)
  box((x0,h+1.148,0),.151,.125,2.76,beam)
  box((x0,h+1.05,0),.178,2.17,.16,pillar)
  for sign in (-1,1):
   box((x0,h+.492,sign*1.33),.16,1.034,.14,pillar)
   rod((x0,h+.041,sign*2.21),(x0,h+1.117,sign*.33),.076,beam,5)
   box((x0,1.86+(h-3.28)*.5,2.448*sign),.195,h-.389,.196,pillar)
   box((x0-2.2*e,h-.178,2.482*sign),3.9,.184,.161,beam)
  box((x0,(h+.29)*.5,0),.145,h-.255,.16,pillar)
  box((x0,.733,0),.137,.211,4.938,bark)
  if tall:
   box((x0,3.031,0),.164,.27,5.14,edge)
  for f in range(tall+1):
   y=f*2.38
   # Small paper windows in a mortised wooden frame. The dark outer
   # sill projects just 20 cm. The frieze is free of the player's path.
   for j in (-1,1):
    center=j*1.21
    box((x0+.047*e,y+1.895,center),.079,1.374,1.468,paper if w!=8 or f else warm)
    for l in (-1,1):
     box((x0+.106*e,y+1.895,center+l*.711),.102,1.468,.105,bark)
     box((x0+.099*e,y+1.895+l*.686,center),.11,.115,1.588,beam)
    mill.box((x0+.132*e,y+1.153,center),.197,.1,1.733,edge)
    for i in range(-3,4):box((x0+.118*e,y+1.905,center+.174*i),.054,1.317,.044,bark)
    for i in [-2,-1,1,2]:box((x0+.113*e,y+1.905+i*.228,center),.057,.036,1.381,edge)
    if w!=8:
     for i in (-1,1):
      for k in (-1,1):
       rod((x0+.135*e,y+1.905,center+i*.181),(x0+.135*e,y+1.905+k*.226,center),.014,beam,4)
  # Low narrow banks of lath along the lower courses of the gable.
  for y in [.849,h-.276]:box((x0+.061*e,y,0),.031,.034,4.78,edge)
  for i in [-1,0,1]:
   box((x0+.077*e,.865,2.185*i),.13,.296,.17,beam)
  for slope in (-1,1):
   for j in range(7):
    v0=j*.538/3.89;v1=(j+1)*.538/3.89
    def pt(v):
      return (x0+.169*e,h-.067+2.24*(1.-v)**1.56+.48*(w/(w+2.14))**5*(v+.36),3.89*v*slope)
    rod(pt(v0),pt(v1),.104,bark,6)
  # Rafter tails cast a connecting shadow beneath the curved tiles.
  for j in range(15):
   x=(j/14-.5)*(w+1.64)
   lip=abs(2*x/(w+2.14))**5
   def pt(v):
    return (x,h-.07+2.24*(1.-v)**1.56+.48*lip*(v+.36),3.89*v*e)
   for k in range(3):rod(pt(.63+.119*k),pt(.63+.119*(k+1)),.07,edge,6)
  # The central opening spans the stairs. Paired footings carry the
  # transom without a centre post through the doorway.
  z=e*3.12
  box((0,h+.198,e*2.411),w,.472,.136,clay)
  box((0,h+.394,e*2.494),w+.489,.182,.161,beam)
  box((0,h+.136,e*2.421),w+.175,.111,.199,bark)
  box((0,.704,e*2.469),w,.195,.142,bark)
  for i in [-1,1]:
   for x in [1.169,w*.459]:
    x*=i
    rod((x,.239,z),(x,.823,z),.212,stone[2],10,.929)
    rod((x,.809,z),(x,.872,z),.187,stone[3],10)
    rod((x,.857,z),(x,h+.026,z),.138,pillar,12,.916,True)
    for j in [.877,.919,h-.753]:
     rod((x,j,z),(x,j+.032,z),.144,bark,12)
    for k in [0,1]:
     y=h if k==0 else 3.22
     if k and not tall:break
     for q in range(3):box((x,y-.39+q*.115,z),.321+q*.201,.123,.291+q*.158,edge if q==1 else beam)
     for j in [-1,1]:
      rod((x,y-.682,z),(x+j*.603,y-.191,z),.063,edge,6)
    box((x,1.968+.5*(h-3.28),e*2.48),.172,h-.504,.185,pillar)
  box((0,h-.096,z),w+.62,.223,.216,beam)
  box((0,h-.271,z),w+.496,.096,.252,edge)
  box((0,h-.416,z),w+.292,.064,.187,bark)
  if tall:
   box((0,3.12,e*2.95),w+.83,.185,1.446,edge)
   box((0,3.04,e*3.497),w+.87,.17,.19,bark)
   for i in range(-17,18):
    x=w*i/34
    box((x,3.619,e*3.498),.059,.941,.071,pillar)
    if (i+17)%4==0:box((x,3.609,e*3.498),.113,.99,.11,edge)
   for y in [3.29,3.446,4.0]:box((0,y,e*3.503),w+.243,.068,.094,edge)
   box((0,4.09,e*3.503),w+.3,.114,.162,bark)
   for i in [-1,1]:
    for j in [0,1,2,3]:box((w*.5*i,3.65,e*(3.44-j*.26)),.08,.947,.076,pillar)
    box((w*.5*i,4.09,e*2.957),.116,.114,1.069,beam)
  for high in range(1+tall):
   foot=high*2.38
   # Two framed door leaves and a pair of forged rings. Recess the
   # middle and float the rail above the vertical planks.
   z=e*2.529
   box((0,foot+1.744,z),1.742,2.226,.105,dark)
   box((0,foot+2.87,z),2.057,.217,.239,beam)
   mill.box((0,foot+.679,z),1.934,.123,.274,edge)
   for i in range(-4,4):
    x=(i+.5)*.194
    box((x,foot+1.731,z+e*.096),.191,2.124,.071,cedar[(i+w)%3])
   for i in [-1,1]:
    box((i*.856,foot+1.74,z),.144,2.238,.21,pillar)
    for height in [.879,1.26,2.486,2.678]:
     box((i*.393,foot+height,z+e*.151),.764,.109,.064,edge if height>2. else beam)
    box((i*.041,foot+1.73,z+e*.137),.069,2.012,.048,edge)
    for y in [.89,2.473]:
     box((i*.713,foot+y,z+e*.192),.229,.079,.018,hinge)
     for xa in [.626,.722]:g.knob(i*xa,foot+y,z+e*.204,.022,bronze,.571)
    x=i*.157;y=foot+1.831
    rod((x,y,z+e*.128),(x,y,z+e*.166),.084,hinge,10)
    g.knob(x,y,z+e*.171,.039,bronze)
    g.grid(16,5,lambda t,u:(x+cos(t*tau)*(.068+.01*cos(u*tau)),y-.072+sin(t*tau)*(.068+.01*cos(u*tau)),z+e*(.198+.01*sin(tau*u))),bronze,True,e<0)
    # On the flanking shutters every second grille has a diagonal key.
    a=i*w*.329
    box((a,foot+1.864,e*2.517),1.853,1.43,.12,paper if i<0 else warm)
    for j in [-1,1]:
     box((a+.894*j,foot+1.864,e*2.575),.122,1.599,.161,bark)
     box((a,foot+1.864+j*.729,e*2.575),1.915,.109,.155,beam)
     rod((a+.737*j,foot+1.,e*2.487),(a+.737*j,foot+1.099,e*2.738),.057,bark,5)
    mill.box((a,foot+1.088,e*2.605),2.002,.097,.371,edge)
    for j in range(-4,5):
     box((a+.18*j,foot+1.864,e*2.603),.04,1.381,.041,bark)
    for j in [-2,-1,1,2]:
     box((a,foot+1.864+j*.231,e*2.611),1.688,.042,.052,edge)
    for k in [-1,0,1]:
     for j in [-1,1]:
      for q in [-1,1]:
       rod((a+k*.54+j*.18,foot+1.864,e*2.62),(a+k*.54,foot+1.864+q*.229,e*2.62),.018,edge,4)
    # Hand-ribbed lamps are suspended from the upper beam, clear of the
    # walkable arches. Vary the shape from house to house.
    if high==tall:
     x=w*.312*i;cy=h-.826;zz=3.407*e
     length=.296 if w==7 else .344
     def shape(t):return (.208+.026*(w==10))*(1.-.382*t*t-.076*t**4)
     rod((x,cy+length,zz),(x,h-.082,zz),.012,hinge,6)
     box((x,h-.099,e*3.311),.102,.132,.496,beam)
     g.grid(20,10,lambda u,t:(x+shape(2*t-1)*sin(tau*u),cy+length*(2*t-1),zz+shape(2*t-1)*cos(tau*u)),glow)
     for j in range(-4,5):
      y=cy+j*length/5;r=shape(j/5)+.0037
      g.grid(20,1,lambda u,t:(x+r*sin(tau*u),y+.0066*(t-.5),zz+r*cos(tau*u)),bark)
     for j in [-1,1]:
      y=cy+(length+.008)*j
      rod((x,y-.026,zz),(x,y+.026,zz),.123,bark,12)
      rod((x,y-.005,zz),(x,y+.005,zz),.125,bronze,12)
     y=cy-length-.046
     rod((x,y-.093,zz),(x,y,zz),.009,twine,5)
     rod((x,y-.203,zz),(x,y-.076,zz),.036,glow,8,.55,True)
     g.knob(x,y-.056,zz,.025,bronze)
 if tall:
  base.box((-2,h+1.92,-1),.64,2.45,.56,stone[0])
  base.box((-2,h+3.057,-1),.735,.121,.662,lime)
 # The roof proper and its ridge are retained from the landscape mesh.
 return [g.object(label+' / 木作与夯土'),base.object(label+' / 石砌基座',.013),mill.object(label+' / 窗台门槛',.009)]
# Attach the existing roofs to the authoring file as references.
glb=zlib.decompress((out/'assets'/'valley.z').read_bytes())
n=struct.unpack_from('<I',glb,12)[0]
asset=json.loads(glb[20:n+20])
def access(id):
 item=asset['accessors'][id];bv=asset['bufferViews'][item['bufferView']]
 off=28+n+bv.get('byteOffset',0)+item.get('byteOffset',0)
 fmt={5123:'<u2',5125:'<u4',5126:'<f4'}[item['componentType']]
 size={'SCALAR':1,'VEC3':3}[item['type']]
 assert bv.get('byteStride',size*np.dtype(fmt).itemsize)==size*np.dtype(fmt).itemsize
 return np.frombuffer(glb,fmt,item['count']*size,off).reshape((-1,size))
def reference(index,label):
 top=Build()
 for part in asset['meshes'][7+index]['primitives']:
  name=asset['materials'][part['material']]['name']
  if name not in ('Ridge','Fired tile'):continue
  pts=access(part['attributes']['POSITION'])
  tri=access(part['indices']).reshape((-1,3))
  off=len(top.v)
  top.v.extend(pts.tolist())
  for face in tri.astype(np.int32)+off:top.face(face.tolist(),char)
 return top.object(label+' / 原屋顶')
def vertices(o):
 m=o.data
 m.calc_loop_triangles()
 faces=m.loop_triangles
 n=len(faces)
 coords=np.empty(len(m.vertices)*3,dtype=np.float32)
 m.vertices.foreach_get('co',coords)
 tri=np.empty(n*3,dtype=np.int32)
 faces.foreach_get('vertices',tri)
 vid=np.empty(n*3,dtype=np.int32)
 faces.foreach_get('loops',vid)
 key=np.empty(n,dtype=np.int32);faces.foreach_get('material_index',key)
 xyz=coords.reshape(-1,3)[tri][:,[0,2,1]]*[1,1,-1]
 normals=np.empty(len(m.loops)*3,dtype=np.float32)
 m.corner_normals.foreach_get('vector',normals)
 nor=normals.reshape((-1,3))[vid][:,[0,2,1]]*[1,1,-1]
 palette=np.array([[m['slot'],*m['tone']] for m in mats],dtype=np.uint8)
 shade=palette[np.repeat(key,3)]
 assert np.isfinite(xyz).all() and np.isfinite(nor).all() and np.max(abs(xyz))<10.9
 result=np.zeros((n*3,13),dtype=np.uint8)
 result[:,:6]=np.round(xyz*3000).astype('<i2',order='C').view('u1').reshape(-1,6)
 result[:,6:9]=np.round(nor*127).astype('i1').view('u1')
 result[:,9:]=shade
 return result
payload=bytearray()
for i,(name,w,h) in enumerate([('东篱',7,0),('望溪',8,1),('桑陌',10,0)]):
 parts=build(w,h,name)
 data=np.concatenate([vertices(q) for q in parts])
 payload.extend(struct.pack('<I',len(data)));payload.extend(data.tobytes())
 print(name,len(data)//3,'tris',flush=True)
 parts.append(reference(i,name))
 count=0
 for node in asset['nodes']:
  if node.get('mesh')!=7+i:continue
  x,y,z=node['translation'];angle=2*atan2(node['rotation'][1],node['rotation'][3])
  for q in parts:
   ob=q
   if count:
    ob=q.copy();B.collection.objects.link(ob)
   ob.location=(x,-z,y);ob.rotation_euler.z=angle
  count+=1
 assert count==[5,4,3][i]
(out/'assets'/'cottages.z').write_bytes(zlib.compress(payload,9))
bpy.context.preferences.filepaths.save_version=0
B.render.engine='CYCLES';B.cycles.samples=16
bpy.ops.wm.save_as_mainfile(filepath=str(out/'tools'/'武陵春·村舍.blend'),compress=True)

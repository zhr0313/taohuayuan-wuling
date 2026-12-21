"""Blender 5.1: continuous rock skin from the inside of the passage to
the bank outside. Non-overlapping rows in the walkable corridor."""
from math import *
from pathlib import Path
import struct,zlib
import bpy
from mathutils import Vector,noise
from mathutils.bvhtree import BVHTree
import numpy as np
out=Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='石罅   /   武陵春'
scene.unit_settings.system='METRIC'
def S(a,b,v):
 t=max(0.,min(1.,(v-a)/(b-a)))
 return t*t*(3-2*t)
def path(d):
 return 2.18*sin(.415*d)*(1-S(-6.,0.,d)) if d<0 else 0.
def base(x,d):
 return 13-12.3*S(-2,32,d)+.085*sin(x*.84+d)*cos(.57*d)+S(26,68,abs(x))*(8+4*sin(.22*d+.06*x))+S(4,20,-d)*S(2,13,abs(x))*12
def f(x,y,z,detail=3):
 return noise.fractal(Vector((x*1.07+1.19,y-4.213,z+6.39)),.92,2.074,detail,noise_basis='PERLIN_NEW')
def channel(a,d,r):
 c=cos(a);s=max(0.,sin(a))
 lip=S(-3.38,-.35,d)
 inner=1.-S(.011,.96,r)
 # Offset bulges at different depths; the rock volume does not curve
 # independently at the same heights on the two sides.
 w=(1.38+.115*sin(2*d)+.071*cos(d*3.13))*(1-lip)+lip*(1.048+.067*sin(3.6*d-.2))
 w+=.06*sin(4.*a+d*.88)+.053*sin(a*2.31+1.581*d)
 side=(w+.11*sin(6*a+.31*d)+.13*sin(a*2+1.31*d))*c
 x=path(d)+side+r*c
 y=11.91+(4.33+.15*sin(.691*d)+.104*cos(3.7*a+.72*d)-.322*lip+r)*s**.81
 y-=r*.262*(1.-s)
 t=d-.25*lip*sin(2.2*a)-.141*lip*cos(6.2*a)
 if r>0:
  # Rounded arris turning into a gully. Near the eaves the outer wall
  # continues round the mouth then recedes into the mountain.
  t+=.631*S(.0,1.13,r)-.183*r-.028*r**1.667
  t+=S(.24,7.,r)*(.89*cos(.926*x+.611*y)+.82*sin(.631*x-.26*y)+1.41*f(x*.37,y*.134,12,3))
  t+=S(3,16,r)*(-1.121+3.473*f(x*.157,y*.078,-5,4))
  y+=S(13,45,r)*(.097*r+6.31*f(x*.057,y*.081,3,4))
 # Two intersecting limestone bedding planes; shadows at small ledges.
 k=f(x*.347,t*.353,y*.242,4)
 k2=f(x*.946,t*1.106,y*1.146)
 k3=f(x*3.11,t*2.22,y*3.29)
 strata=y*.716+.184*x-.093*t+.275*k+.077*k2+.052*sin(.653*t)
 cut1=abs(sin(pi*strata))
 cut2=abs(sin(pi*(strata*2.268+sin(.74*x-.46*t)*.25)))
 seam=S(.31,.006,cut1)+.29*S(.157,.004,cut2)
 core=.283*k+.143*k2+.045*k3-.189*seam+.024*sin(7*strata)
 swell=.9+.736*S(1.23,4.89,r)
 fac=.76+S(-3.4,-.9,d)*.062
 shift=core*fac
 x-=c*shift*(.62+inner*.46)
 y-=s*shift*.818
 t+=core*swell*(1-inner)+.068*k2*inner
 if r>.02:t=min(t,1.375+.19*S(4,8,r))
 # Keep the face of the lip out of the player's shoulder space.
 if (d<.18 or r>=0) and d> -20.68 and y<15.26 and y>12.612 and abs(c)>.13:
  safe=.733+.051*cos(d*3.63+a) if d<0 else .718
  dx=x-path(t)
  x=path(t)+copysign(max(safe,abs(dx)),dx)
 occ=min(1,max(.13,.713+.197*k+.104*k2-.417*seam+.113*S(-2,.96,t)+.071*S(.181,3.3,r)))
 return x,t,y,occ
N=167
rows=[(-27.+27.*(1-(1-i/345.)**1.526),0) for i in range(346)]
rows+=[(0.,.012*i+.00223*i*i) for i in range(1,185)]
J=len(rows)
p=[];faces=[];occ=[]
for j,(d,r) in enumerate(rows):
 for i in range(N+1):
   a=pi*i/N
   x,z,y,l=channel(a,d,r)
   p.append((x,z,y));occ.append(l)
   if i and j:
     k=len(p)-1
     faces.append((k-N-2,k-N-1,k,k-1))
me=bpy.data.meshes.new('山石内壁和崖面')
me.from_pydata(p,[],faces)
me.update()
# The inner wall faces the eye moving down the path.
j=(257*N+11);ref=me.polygons[j]
if ref.normal.x>0:me.flip_normals()
me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
ao=me.color_attributes.new(name='Weather',type='FLOAT_COLOR',domain='POINT')
color=np.asarray([[.121*a,.144*a,.127*a,1.] for a in occ],dtype='f')
ao.data.foreach_set('color',color.ravel())
o=bpy.data.objects.new('连山   /   洞内至崖头',me)
scene.collection.objects.link(o)
m=bpy.data.materials.new('湿石');m.use_nodes=True
bs=m.node_tree.nodes.get('Principled BSDF')
attr=m.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Weather'
m.node_tree.links.new(attr.outputs[0],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=.758
me.materials.append(m)
# Raking sunlight and camera for inspection of the shape.
def aim(p,at):
 p.rotation_euler=(Vector(at)-p.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(-.2,-3.0,14.47))
cam=bpy.context.object
cam.data.lens=19;aim(cam,(0,.03,14.48));scene.camera=cam
bpy.ops.object.light_add(type='SUN',location=(-21,17,31))
sun=bpy.context.object;sun.data.energy=2.87;sun.data.angle=.23
aim(sun,(0,0,13))
world=scene.world=bpy.data.worlds.new('天光');world.color=(.381,.447,.516)
bpy.ops.object.select_all(action='DESELECT')
o.select_set(True);bpy.context.view_layer.objects.active=o
# Export inspected object in compact, predictively quantized strips.
me.update()
p=np.asarray(p,dtype='f')
n=np.zeros(p.size,dtype='f')
me.vertices.foreach_get('normal',n)
n=n.reshape(-1,3)
assert np.isfinite(n).all()
q=np.rint(p*5000).astype('<i4')
deltas=np.diff(q.reshape(J,N+1,3),axis=0,prepend=np.zeros((1,N+1,3),dtype='<i4'))
b=struct.pack('<II',N+1,J)+deltas.tobytes()+np.rint(n*127).astype('i1').tobytes()+np.rint(np.asarray(occ)*255).astype('u1').tobytes()
(out/'assets'/'karst.z').write_bytes(zlib.compress(b,7))
print('KARST',len(p),len(faces),len(b),'size',(out/'assets'/'karst.z').stat().st_size)
tree=BVHTree.FromPolygons([Vector(pt) for pt in p],faces,all_triangles=False)
gaps=[]
for d in np.arange(-19,1.97,.08):
 p0=Vector((path(d),d,base(path(d),d)+1.565))
 gaps.append((tree.find_nearest(p0)[3],d))
print('EYE CLEARANCE',min(gaps))
assert min(gaps)[0]>.486
# Calibrate lateral walk limits on the exported rock, sampling from the
# lower shin all the way to crown height. Contract each row by the near
# neighbour rows to account for the finite radius of the player.
import json
margins=[]
for j in range(881):
 d=-19.5+j*.025
 x=path(d)
 pair=[]
 for side in [-1,1]:
  clear=39.
  for y in np.arange(13.16,14.96,.086):
   loc,normal,idx,dist=tree.ray_cast(Vector((x,d,y)),Vector((side,0.,0.)),38.)
   if loc is not None:clear=min(clear,dist)
  pair.append(x+side*clear)
 margins.append(pair)
result=[]
for j,r in enumerate(margins):
 d=-19.5+j*.025
 x=path(d)
 a,b=r
 for k in range(-10,11):
  left,right=margins[max(0,min(len(margins)-1,j+k))]
  margin=sqrt(max(0,.26**2-(k*.025)**2))
  a=max(a,left+margin);b=min(b,right-margin)
 result.extend([round(min(a,x-.136),4),round(max(b,x+.136),4)])
print('MARGINS',min(np.diff(np.asarray(result).reshape(-1,2),axis=1))[0],result[-8:])
(out/'src'/'walk-limits.json').write_text(json.dumps(result,separators=(',',':')))
scene.render.engine='CYCLES'
scene.cycles.samples=9
scene.render.resolution_x=1400;scene.render.resolution_y=960
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'tools'/'武陵春·连山.blend'),compress=True)

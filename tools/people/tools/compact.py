"""Component selection and mesh simplification."""
from pathlib import Path
import numpy as np,fast_simplification,trimesh
def largest(v,f,keep=0):
    mesh=trimesh.Trimesh(vertices=v,faces=f,process=False)
    if keep:
        from scipy.sparse import coo_matrix,csgraph
        graph=coo_matrix((np.ones(f.size,dtype='B'),(f.ravel(),np.roll(f,-1,1).ravel())),shape=(len(v),len(v)))
        n,lab=csgraph.connected_components(graph,directed=False)
        counts=np.bincount(lab)
        good=counts[lab[f[:,0]]] >= min(keep,counts.max())
        print('components',n,'top',np.sort(counts)[::-1][:8],'culled faces',np.sum(~good))
        if not good.all():
            mesh.update_faces(good);mesh.remove_unreferenced_vertices()
    if mesh.volume<0: mesh.invert()
    return mesh
def reduce(m,goal):
    if len(m.faces)<=goal:return m
    v,f=fast_simplification.simplify(np.array(m.vertices,dtype='f'),np.array(m.faces,dtype='i'),target_count=goal,agg=5.5)
    return trimesh.Trimesh(vertices=v,faces=f,process=False)

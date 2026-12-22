# Prépare l'entraînement : images et masques d'apprentissage, 5 panoramas mis de côté pour le contrôle, points initiaux.
import numpy as np,cv2,pycolmap,struct,json,sys,shutil
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor as T
cv2.setNumThreads(1);W=Path('/w');TEST={33,38,43,48,53};F=int(sys.argv[1]) if len(sys.argv)>1 else 2
rec=pycolmap.Reconstruction(W/'sfm/ign');P=W/'train';shutil.rmtree(P,ignore_errors=True)
for d in ('images','masks','sparse/0'): (P/d).mkdir(parents=True)
I=[i for i in rec.images.values() if i.has_pose];num=lambda i:int(Path(i.name).stem);tr=[i for i in I if num(i) not in TEST];te=[i for i in I if num(i) in TEST];S=1400//F;f=S/2
def cp(i):
    n=i.name.replace('/','_');im=cv2.imread(str(W/'sfm/images'/i.name));cv2.imwrite(str(P/'images'/n),cv2.resize(im,(S,S),interpolation=cv2.INTER_AREA),[1,95]);m=cv2.imread(str(W/'sfm/masks'/(i.name+'.png')),0);cv2.imwrite(str(P/'masks'/(Path(n).stem+'.png')),(cv2.resize(m,(S,S),interpolation=cv2.INTER_AREA)>254).astype('u1')*255)
with T(8) as t: list(t.map(cp,tr))
with open(P/'sparse/0/cameras.bin','wb') as h: h.write(struct.pack('<QIiQQdddd',1,1,1,S,S,f,f,S/2,S/2))
def pose(i): c=i.cam_from_world();q=c.rotation.quat;return [q[3],q[0],q[1],q[2],*c.translation]
with open(P/'sparse/0/images.bin','wb') as h:
    h.write(struct.pack('<Q',len(tr)))
    for k,i in enumerate(tr): h.write(struct.pack('<I7dI',k+1,*pose(i),1)+i.name.replace('/','_').encode()+b'\0'+struct.pack('<Q',0))
json.dump([dict(nom=i.name,pano=num(i),M=i.cam_from_world().matrix().tolist()) for i in te],open(W/'test.json','w'))
ids={i.image_id for i in tr};X=[];C=[]
for p in rec.points3D.values():
    if p.error<2 and sum(e.image_id in ids for e in p.track.elements)>=3: X.append(p.xyz);C.append(p.color)
X=np.array(X);C=np.array(C);c=np.array([-3,15,75.]);k=np.linalg.norm(X-c,axis=1)<260;X,C=X[k],C[k];n0=len(X)
# ciel : points lointains colorés par les photos (aucun détail inventé)
g=np.random.default_rng(1);d=g.normal(size=(60000,3));d[:,1]=abs(d[:,1]);d/=np.linalg.norm(d,axis=1)[:,None];Y=c+d*300;col=np.zeros((len(Y),3));ok=np.zeros(len(Y),bool)
for i in tr[::7]:
    M=i.cam_from_world().matrix();q=Y@M[:,:3].T+M[:,3];u=q[:,:2]/q[:,2:]*f+S/2;v=(q[:,2]>1)&(u>2).all(1)&(u<S-3).all(1)&~ok
    im=cv2.imread(str(P/'images'/i.name.replace('/','_')))[...,::-1];uv=u[v].astype(int);cc=im[uv[:,1],uv[:,0]].astype(float);j=np.where(v)[0];s=(cc.mean(1)>135)&(cc[:,2]>=cc[:,0]-8);col[j[s]]=cc[s];ok[j[s]]=True
Y,col=Y[ok][:12000],col[ok][:12000];X=np.vstack([X,Y]);C=np.vstack([C,col])
with open(P/'sparse/0/points3D.bin','wb') as h:
    h.write(struct.pack('<Q',len(X)))
    for k,(x,cc) in enumerate(zip(X,C)): h.write(struct.pack('<Q3d3BdQ',k+1,*x,*[int(v) for v in cc],1.,0))
print('apprentissage',len(tr),'vues ; contrôle',len(te),'vues ; points',n0,'+ ciel',len(Y))

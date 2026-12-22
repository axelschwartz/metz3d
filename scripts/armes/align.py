# Recale la reconstruction : GPS (grossier), puis façades BD TOPO et sol du MNT (fin). Similitude 7 paramètres.
import numpy as np,json,pycolmap,sys
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro
from pathlib import Path
O=Path('/w')/sys.argv[1];rec=max((pycolmap.Reconstruction(p) for p in (O/'sparse').iterdir() if p.is_dir()),key=lambda r:r.num_reg_images());P=json.load(open('/w/pano.json'));G=json.load(open('/w/ign.json'))
C={}
for im in rec.images.values():
    if im.name.startswith('cam00') and im.has_pose: C[int(Path(im.name).stem)]=im.projection_center()
k=sorted(C);A=np.array([C[i] for i in k]);B=np.array([[P[i]['x'],0,P[i]['z']] for i in k]);S=np.array(G['sol']);tS=cKDTree(S[:,[0,2]]);sol=lambda q:S[tS.query(q[:,[0,2]])[1],1]
B[:,1]=sol(B)+2.2
def um(A,B):
    a,b=A-A.mean(0),B-B.mean(0);U,D,V=np.linalg.svd(b.T@a);E=np.diag([1,1,np.sign(np.linalg.det(U@V))]);R=U@E@V;s=np.trace(np.diag(D)@E)/(a**2).sum();return s,R,B.mean(0)-s*R@A.mean(0)
# la trajectoire est presque droite : on ajoute la verticale moyenne des caméras pour lever l'ambiguïté de roulis
up=np.array([rec_im.cam_from_world().rotation.matrix().T@np.array([0,-np.cos(np.radians(12)),-np.sin(np.radians(12))]) for rec_im in rec.images.values() if rec_im.has_pose and rec_im.name.startswith('cam00')]).mean(0);up/=np.linalg.norm(up)
s0=np.linalg.norm(np.diff(B,axis=0),axis=1).sum()/np.linalg.norm(np.diff(A,axis=0),axis=1).sum()
h=8;s,R,t=um(np.vstack([A,A+up*h/s0]),np.vstack([B,B+[0,h,0]]))
r=np.linalg.norm((s*(R@A.T).T+t-B)[:,[0,2]],axis=1);print('caméras',len(k),'échelle',round(s,3),'écart GPS médian',round(np.median(r),2),'m, max',round(r.max(),2))
X=np.array([p.xyz for p in rec.points3D.values() if p.error<1.5 and p.track.length()>=4]);X=s*(R@X.T).T+t
M=np.array(G['murs']);a,b=M[:,:2],M[:,2:];L=((b-a)**2).sum(1);keep=L>.05;a,b,L=a[keep],b[keep],L[keep]
def dm(q):
    d=np.full(len(q),9.)
    for i in range(0,len(q),4000):
        e=q[i:i+4000,None,:]-a;u=np.clip((e*(b-a)).sum(2)/L,0,1);d[i:i+4000]=np.linalg.norm(e-u[...,None]*(b-a),axis=2).min(1)
    return d
c=np.array([5.,0,60.]);near=np.linalg.norm(X[:,[0,2]]-c[[0,2]],axis=1)<75;X=X[near];hs=X[:,1]-sol(X);F=X[(hs>3.5)&(hs<17)];Z=X[(abs(hs)<1)];rng=np.random.default_rng(0);F=F[rng.permutation(len(F))[:2500]];Z=Z[rng.permutation(len(Z))[:1200]];print('points façades',len(F),'sol',len(Z))
def app(p,q): return (q-c)@Ro.from_rotvec(p[:3]).as_matrix().T*np.exp(p[3])+c+p[4:7]
def res(p,sc):
    f=app(p,F);z=app(p,Z);return np.concatenate([np.minimum(dm(f[:,[0,2]]),4)/sc,(z[:,1]-sol(z))/.3*.7])
p=np.zeros(7)
for sc in (2.,.8,.35): p=least_squares(res,p,args=(sc,),loss='soft_l1',x_scale=[.02,.02,.02,.02,1,1,1],diff_step=1e-4,max_nfev=25).x
f=app(p,F);z=app(p,Z);d=dm(f[:,[0,2]]);print('correction rot°',np.degrees(p[:3]).round(2),'échelle',round(np.exp(p[3]),4),'transl',p[4:].round(2));print('façades : médiane',round(np.median(d),2),'m, <0,5 m',round((d<.5).mean()*100),'% ; sol : médiane |écart|',round(np.median(abs(z[:,1]-sol(z))),2),'m')
Rf=Ro.from_rotvec(p[:3]).as_matrix();sf=np.exp(p[3]);s2=sf*s;R2=Rf@R;t2=sf*Rf@(t-c)+c+p[4:7];rec.transform(pycolmap.Sim3d(s2,pycolmap.Rotation3d(R2),t2));q=O/'ign';q.mkdir(exist_ok=True);rec.write(q);Q={i:im.projection_center() for im in rec.images.values() if im.name.startswith('cam00') for i in [int(Path(im.name).stem)]};json.dump({i:v.round(3).tolist() for i,v in sorted(Q.items())},open(O/'cam.json','w'));qq=np.array([Q[i] for i in sorted(Q)]);print('hauteur caméra/sol',np.round(qq[:,1]-sol(qq),2)[::6])

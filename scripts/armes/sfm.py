# Panoramas -> vues rigides -> positions (COLMAP). Repère final : x est, y altitude, z sud, en mètres.
import numpy as np,cv2,pycolmap,json,shutil,sys,time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor as T
cv2.setNumThreads(1);W=Path('/w');O=W/(sys.argv[1] if len(sys.argv)>1 else 'sfm');SEL=slice(*map(int,sys.argv[2].split(':'))) if len(sys.argv)>2 else slice(None);IM=O/'images'
S=1400;f=S/2/np.tan(np.radians(45))
def R(yaw,pitch):
    y,p=np.radians([yaw,pitch]);Ry=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]]);Rx=np.array([[1,0,0],[0,np.cos(p),-np.sin(p)],[0,np.sin(p),np.cos(p)]]);return Ry@Rx
VUES=[(y,12) for y in range(0,360,45)]+[(y,52) for y in range(22,360,90)]  # pitch>0 : vers le haut
u,v=np.meshgrid(np.arange(S)+.5,np.arange(S)+.5);D=np.stack([(u-S/2)/f,(v-S/2)/f,np.ones_like(u)],-1)
MAP=[]
for y,p in VUES:
    d=D@R(y,p).T;d/=np.linalg.norm(d,axis=-1,keepdims=True);MAP.append((((np.arctan2(d[...,0],d[...,2])/(2*np.pi)+.5)*5736-.5).astype('f4'),((np.arcsin(np.clip(d[...,1],-1,1))/np.pi+.5)*2868-.5).astype('f4')))
def cut(pn):
    a=cv2.imread(str(pn));a=cv2.copyMakeBorder(a,0,0,0,4,cv2.BORDER_WRAP)
    for i,(mx,my) in enumerate(MAP):
        q=IM/f'cam{i:02d}';q.mkdir(parents=True,exist_ok=True);im=cv2.remap(a,mx,my,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_WRAP);cv2.imwrite(str(q/(pn.stem+'.jpg')),im,[1,94])
        m=np.where(my>2868*(.5+37/180),0,255).astype('u1');k=O/'masks'/f'cam{i:02d}';k.mkdir(parents=True,exist_ok=True);cv2.imwrite(str(k/(pn.stem+'.jpg.png')),m)
if __name__=='__main__':
    t=time.time()
    if not IM.exists():
        with T(8) as t8: list(t8.map(cut,sorted((W/'pano').glob('*.jpg'))[SEL]))
    print('découpe',round(time.time()-t),flush=True)
    db=O/'db.db'
    if db.exists(): db.unlink()
    ro=pycolmap.ImageReaderOptions();ro.mask_path=str(O/'masks');ro.camera_model='PINHOLE';ro.camera_params=f'{f},{f},{S/2},{S/2}'
    eo=pycolmap.FeatureExtractionOptions();eo.sift.max_num_features=3500;pycolmap.extract_features(db,IM,extraction_options=eo,camera_mode=pycolmap.CameraMode.PER_FOLDER,reader_options=ro);print('sift',round(time.time()-t),flush=True)
    R0=R(*VUES[0]);cams=[]
    for i,vv in enumerate(VUES):
        c=pycolmap.RigConfigCamera(ref_sensor=i==0,image_prefix=f'cam{i:02d}/')
        if i: c.cam_from_rig=pycolmap.Rigid3d(pycolmap.Rotation3d(R(*vv).T@R0),np.zeros(3))
        cams.append(c)
    d=pycolmap.Database.open(db);pycolmap.apply_rig_config([pycolmap.RigConfig(cameras=cams)],d);d.close()
    # paires utiles : vues dont les axes sont à moins de 50 degrés, panoramas voisins (1 à 4) puis à 7 et 12
    ax=[R(*vv)@np.array([0,0,1.]) for vv in VUES];N=sorted(p.name for p in (IM/'cam00').iterdir());L=[]
    for i in range(len(N)):
        for g in (1,2,3,4,7,12):
            if i+g<len(N): L+=[f'cam{p:02d}/{N[i]} cam{q:02d}/{N[i+g]}' for p in range(len(VUES)) for q in range(len(VUES)) if ax[p]@ax[q]>np.cos(np.radians(12 if g>4 else 50))]
    (O/'paires.txt').write_text('\n'.join(L));print(len(L),'paires',flush=True)
    pycolmap.match_image_pairs(db,pairing_options=pycolmap.ImportedPairingOptions(match_list_path=str(O/'paires.txt')));print('appariement',round(time.time()-t),flush=True)
    op=pycolmap.IncrementalPipelineOptions();op.ba_refine_sensor_from_rig=False;op.ba_refine_focal_length=False;op.ba_refine_principal_point=False;op.ba_refine_extra_params=False
    r=pycolmap.incremental_mapping(db,IM,O/'sparse',op)
    for k,x in r.items(): print(k,x.summary())
    print('total',round(time.time()-t))

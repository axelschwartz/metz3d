import sys,json,numpy as np,cv2,torch,lpips
from skimage.metrics import structural_similarity as ssim
from pathlib import Path
W=Path('/w');R=W/sys.argv[1];net=lpips.LPIPS(net='alex',verbose=False);out=[];dirs={'cam00':0,'cam02':90,'cam04':180,'cam06':270};plan=[]
tt=lambda a:torch.from_numpy(a[...,::-1].copy()).permute(2,0,1)[None].float()/127.5-1
for f in sorted(R.glob('cam*.png')):
    c,n=f.stem.split('_');g=cv2.resize(cv2.imread(str(W/'sfm/images'/c/(n+'.jpg'))),(700,700),interpolation=cv2.INTER_AREA);m=cv2.resize(cv2.imread(str(W/'sfm/masks'/c/(n+'.jpg.png')),0),(700,700))>254;r=cv2.imread(str(f))[:,:,:3];r2=r.copy();r2[~m]=g[~m]
    e=((g.astype(float)-r)**2)[m].mean();_,s=ssim(g,r2,channel_axis=2,full=True);
    with torch.no_grad(): l=net(tt(g),tt(r2)).item()
    out.append(dict(vue=f.stem,psnr=round(10*np.log10(255**2/e),2),ssim=round(float(s.mean(2)[m].mean()),3),lpips=round(l,3)));plan.append(np.hstack([g,r2]))
json.dump(out,open(R/'mesures.json','w'),indent=1)
for o in out: print(o)
print('MOYENNE',{k:round(float(np.mean([o[k] for o in out])),3) for k in ('psnr','ssim','lpips')})
h=[np.hstack(plan[i:i+2]) for i in range(0,len(plan)-1,2)];cv2.imwrite(str(R/'planche.jpg'),cv2.resize(np.vstack(h),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),[1,85])

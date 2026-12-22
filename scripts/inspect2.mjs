import fs from 'node:fs'; import sharp from 'sharp'; import proj4 from 'proj4'; import { ORIGIN, l93 } from './config.mjs';
const S='/tmp/claude-0/s/256618947898/scratchpad/';
proj4.defs('L','+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs');
const P=(p)=>{const c=proj4('EPSG:4326','L',[p.lon,p.lat]);return[c[0]-ORIGIN.E,c[1]-ORIGIN.N]};
const o=JSON.parse(fs.readFileSync('data/raw/osm.json')).elements;
const M={cath:[-15,15,50],temple:[-272,50,40],opera:[-226,174,60],porte:[710,-246,45],louis:[235,-410,110]};
const cen=e=>{const b=e.bounds;return b?P({lon:(b.minlon+b.maxlon)/2,lat:(b.minlat+b.maxlat)/2}):e.lat?P(e):null};
for(const[n,[x,y,r]]of Object.entries(M)){const a=o.filter(e=>(e.tags?.['building:part']||e.tags?.building)&&cen(e)&&Math.hypot(cen(e)[0]-x,cen(e)[1]-y)<r);
 console.log('==',n,a.length,'parts, avec height',a.filter(e=>e.tags.height).length);
 if(n!='louis')for(const e of a.slice(0,45)){const t={...e.tags};console.log(e.type[0]+e.id,cen(e).map(v=>v.toFixed(0)).join(),(e.geometry?.length||'rel'),['height','min_height','building:levels','roof:shape','roof:height','roof:colour','building:colour','building:material','name'].filter(k=>t[k]).map(k=>k+'='+t[k]).join(' '))}}
for(const e of o.filter(e=>e.tags?.man_made=='bridge'))console.log('pont',e.id,cen(e).map(v=>v.toFixed(0)).join(),e.tags.name||'');
for(const f of JSON.parse(fs.readFileSync('data/raw/surface_hydrographique.json')).features){const r=f.geometry.coordinates[0][0];const X=r.map(p=>p[0]-ORIGIN.E),Y=r.map(p=>p[1]-ORIGIN.N);console.log('eau',f.properties.nature,f.properties.position_par_rapport_au_sol,'E',Math.min(...X)|0,Math.max(...X)|0,'N',Math.min(...Y)|0,Math.max(...Y)|0,'z',Math.min(...r.map(p=>p[2])),Math.max(...r.map(p=>p[2])),'trous',f.geometry.coordinates[0].length-1)}
// vignettes MNS + ortho
const W=3700,q=fs.readFileSync('data/raw/mns.bil'),s=new Float32Array(q.buffer.slice(q.byteOffset,q.byteOffset+q.length));
const ims=[];let k=0;for(const[n,[x,y,r]]of Object.entries(M)){if(n=='louis')continue;const N=r*4;const col=((x-r)+750)*2|0,row=(615-(y+r))*2|0;let lo=1e9,hi=-1e9;const v=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const h=s[(row+j)*W+col+i];v.push(h);lo=Math.min(lo,h);hi=Math.max(hi,h)}
console.log(n,'mns',lo.toFixed(1),hi.toFixed(1),'px',N);
ims.push({input:await sharp(Buffer.from(v.map(h=>(h-lo)/(hi-lo)*255)),{raw:{width:N,height:N,channels:1}}).resize(480,480,{kernel:'nearest'}).png().toBuffer(),left:k*490,top:0});
const bb=[ORIGIN.E+x-r,ORIGIN.N+y-r,ORIGIN.E+x+r,ORIGIN.N+y+r];const im=Buffer.from(await(await fetch('https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=EPSG:2154&BBOX='+bb+'&WIDTH=480&HEIGHT=480&FORMAT=image/png')).arrayBuffer());ims.push({input:im,left:k*490,top:490});k++}
await sharp({create:{width:1960,height:970,channels:3,background:'#fff'}}).composite(ims).png().toFile(S+'mon.png');

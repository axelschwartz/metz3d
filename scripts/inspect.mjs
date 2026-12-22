import fs from 'node:fs'; import sharp from 'sharp'; import { ORIGIN, ZONE, l93 } from './config.mjs';
const S='/tmp/claude-0/s/256618947898/scratchpad/';
const J=n=>JSON.parse(fs.readFileSync('data/raw/'+n+'.json')).features;
const tally=(a,k)=>{const o={};for(const f of a){const v=typeof k=='function'?k(f):f.properties[k];o[v]=(o[v]||0)+1}return Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,14).map(x=>x.join(':')).join('  ')};
const b=l93(0), loc=c=>[c[0]-ORIGIN.E,c[1]-ORIGIN.N];
const bat=J('batiment').filter(f=>{const c=f.geometry.coordinates[0][0][0];return c[0]>b.minE&&c[0]<b.maxE&&c[1]>b.minN&&c[1]<b.maxN});
console.log('bat zone',bat.length,'| nature',tally(bat,'nature'));
for(const k of ['hauteur','altitude_minimale_sol','altitude_maximale_toit','altitude_minimale_toit','materiaux_de_la_toiture','materiaux_des_murs','date_d_apparition','nombre_d_etages'])console.log(k,'nuls',bat.filter(f=>f.properties[k]==null).length);
console.log('toiture',tally(bat,'materiaux_de_la_toiture'));console.log('etat',tally(bat,'etat_de_l_objet'),'legere',tally(bat,'construction_legere'));
for(const [n,x,y] of [['cath',-6,12],['temple',-272,62],['opera',-217,179],['porte',719,-246]]){
 for(const f of J('batiment')){for(const p of f.geometry.coordinates){const r=p[0].map(loc);let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!=(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;if(c)console.log(n,f.properties.cleabs,f.properties.nature,f.properties.hauteur,'pts',r.length,'E',Math.min(...r.map(q=>q[0])).toFixed(0),Math.max(...r.map(q=>q[0])).toFixed(0),'N',Math.min(...r.map(q=>q[1])).toFixed(0),Math.max(...r.map(q=>q[1])).toFixed(0))}}}
const wat=J('surface_hydrographique');console.log('eau',tally(wat,'nature'),'z',wat.map(f=>f.geometry.coordinates[0][0][0][2]).join(' '));
console.log('veg',tally(J('zone_de_vegetation'),'nature'));console.log('csurf',tally(J('construction_surfacique'),'nature'));console.log('clin',tally(J('construction_lineaire'),'nature'));
const rt=J('troncon_de_route');console.log('route',Object.keys(rt[0].properties).join(','));console.log(tally(rt,'nature'),'| pos_sol',tally(rt,'position_par_rapport_au_sol'));
const o=JSON.parse(fs.readFileSync('data/raw/osm.json')).elements;
for(const k of ['highway','natural','water','leisure','landuse','barrier','man_made','amenity','historic','building:part','bridge'])console.log('osm',k,tally(o.filter(e=>e.tags?.[k]),e=>e.tags[k]));
const f32=n=>{const q=fs.readFileSync('data/raw/'+n);return new Float32Array(q.buffer.slice(q.byteOffset,q.byteOffset+q.length))};
const W=1850,H=1475,g=f32('mnt.bil'),s=f32('mns.bil');let mn=1e9,mx=-1e9,nd=0;for(const v of g){if(v<100||v>400){nd++;continue}mn=Math.min(mn,v);mx=Math.max(mx,v)}console.log('mnt',mn,mx,'nodata',nd,'mns nodata',s.filter(v=>v<100||v>400).length);
const px=Buffer.alloc(W*2*H*2);for(let i=0;i<px.length;i++)px[i]=Math.max(0,Math.min(255,(s[i]-160)*2.6));
await sharp(px,{raw:{width:W*2,height:H*2,channels:1}}).resize(1500).png().toFile(S+'mns.png');
await sharp('data/raw/ortho_large.jpg').resize(1500).jpeg().toFile(S+'ortho.jpg');

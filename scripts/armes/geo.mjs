// Exporte murs BD TOPO et altitudes du sol (MNT) autour de la place, repère du jeu
import fs from 'fs';const {layer,polys,mnt,area}=await import('../lib/geo.mjs');const M=[],S=[];
for(const f of layer('batiment'))for(const p of polys(f)){const r=p[0].map(q=>[q[0],-q[1]]);if(Math.abs(area(p[0]))<12||!r.some(q=>q[0]>-110&&q[0]<130&&q[1]>-75&&q[1]<150))continue;for(let i=1;i<r.length;i++)M.push([...r[i-1],...r[i]])}
for(let x=-70;x<=80;x+=2)for(let z=-30;z<=130;z+=2)S.push([x,+(mnt.get(x,-z)-165).toFixed(3),z]);fs.writeFileSync('ign.json',JSON.stringify({murs:M,sol:S}));console.log(M.length,S.length)

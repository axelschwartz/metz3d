import {waterMP,PolyIndex,mnt,mns} from './lib/geo.mjs';
const w=waterMP(),ix=new PolyIndex();w.forEach(p=>ix.add(p));console.log('polygones eau',w.length);
for(let n=590;n>-860;n-=50){let s=String(n).padStart(5)+' ';for(let e=-725;e<1100;e+=50){const v=[];for(let i=-24;i<25;i+=2)for(let j=-24;j<25;j+=2)if(ix.hit(e+i,n+j))v.push(mnt.near(e+i,n+j));v.sort((a,b)=>a-b);s+=v.length>15?v[v.length*.3|0].toFixed(1).slice(1)+' ':'  .  '}console.log(s)}

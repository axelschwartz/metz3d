import { Color, DoubleSide, MeshLambertMaterial, ShaderMaterial, UniformsLib, UniformsUtils, type Texture } from 'three';
import { env } from './env';
const HASH = /* glsl */`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float box(vec2 p,vec2 c,vec2 h,vec2 w){vec2 d=h-abs(p-c);vec2 s=smoothstep(-w*.5,w*.5,d);return s.x*s.y;}`;
type Shader = Parameters<MeshLambertMaterial['onBeforeCompile']>[0];
function patch(m: MeshLambertMaterial, vHead: string, vBody: string, fHead: string, fBody: string, emi = '') {
  m.onBeforeCompile = (s: Shader) => { Object.assign(s.uniforms, env);
    s.vertexShader = vHead + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vBody);
    s.fragmentShader = 'uniform float uTime,uNight;uniform vec3 uHorizon;\n' + HASH + fHead + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + fBody).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emi); };
  m.customProgramCacheKey = () => fBody.length + ':' + vBody.length + ':' + emi.length + fBody.slice(0, 60); return m; }
// Décors de monuments : 6 porte en arc, 7 baie gothique, 8 rose, 9 baie plein cintre. Hors du tracé, le fragment est rejeté.
const MON = /* glsl */`
    if(st>5.5){ float cx=p.x-L*.5,ax=abs(cx),hw=L*.5; vec3 fr2=vF.w>6.5?diffuseColor.rgb*1.02:diffuseColor.rgb; float aa=max(w.x,w.y);
      if(st>7.5&&st<8.5){ vec2 q=vec2(cx,p.y-H*.5)/hw; float r=length(q),a=atan(q.y,q.x); if(r>1.)discard; float e=aa/hw; float rim=smoothstep(.88-e,.88,r)+smoothstep(.30-e,.30,r)*(1.-smoothstep(.35,.35+e,r)); float sp=abs(fract(a/6.2832*12.)-.5)/12.*6.2832*r; float ring2=smoothstep(.035+e,.035,abs(r-.64)); float t=clamp(rim+smoothstep(.03+e,.03,sp)*step(.33,r)+ring2,0.,1.);
        vec3 g=mix(vec3(.10,.14,.34),vec3(.42,.12,.16),step(.5,h1(floor(vec2(a*3.8197,r*5.))))); g=mix(g,vec3(.62,.45,.16),step(.8,h1(floor(vec2(a*3.8197+9.,r*5.))))); base=mix(g,fr2,t); gEmi=g*(1.-t)*uNight*.75; }
      else { bool goth=st>6.5&&st<7.5; float rise=goth?hw*1.55:hw; float ys=H-rise; float lim=p.y<ys?hw:goth?hw*(1.-pow(clamp((p.y-ys)/rise,0.,1.),1.65)):sqrt(max(0.,hw*hw-(p.y-ys)*(p.y-ys))); if(ax>lim)discard; float ed=goth?lim-ax:hw-length(vec2(cx,max(0.,p.y-ys))); float bw=st<6.5?min(.45,hw*.22):.20; float t=smoothstep(bw+aa,bw,ed); t=max(t,goth||st>8.5?smoothstep(.18+aa,.18,p.y):0.);
        if(st<6.5){ vec3 dk=mix(vec3(.17,.12,.09),vec3(.30,.20,.13),step(.12,fract(cx*2.2))*.7*(1.-far)); dk*=1.-.55*smoothstep(ys,H,p.y); base=mix(dk,fr2*(1.-.18*step(.5,fract(ed/.22))*(1.-far)),t); }
        else { if(goth){ float n=max(2.,floor(L/1.5+.5)),lw=L/n; float mx=abs(fract(p.x/lw)-.5)*lw; float m=smoothstep(lw*.5-.09-aa,lw*.5-.09,mx)*step(p.y,ys+rise*.35); float yh=ys-.2; float lx=(fract(p.x/lw)-.5)*lw; float dh=length(vec2(lx,max(0.,p.y-yh)))-lw*.42; m=max(m,step(yh,p.y)*smoothstep(.10+aa,.10,abs(dh))*step(p.y,yh+lw)); float R=hw*.42; float o=length(vec2(cx,p.y-ys-rise*.38)); m=max(m,smoothstep(.10+aa,.10,abs(o-R)));
            float k=max(smoothstep(.05+aa,.05,abs(fract(p.y/H*4.)-.5)*H/4.-H/8.+.05),0.); t=max(t,max(m,k*.0)); }
          vec2 c=floor(p*vec2(2.6,1.9)); float r=h1(c),r2=h1(c+7.3); vec3 g=goth?mix(vec3(.10,.17,.42),r2<.5?vec3(.50,.13,.14):vec3(.62,.46,.15),step(.55,r)):mix(vec3(.12,.15,.20),vec3(.28,.30,.30),r); g=mix(g*(.8+.5*r2),goth?vec3(.24,.21,.30):vec3(.17,.20,.23),far); base=mix(g,fr2,t); gEmi=(goth?g*.75:vec3(1.,.66,.32)*.35)*(1.-t)*uNight; } } }`;
// Façades et toits procéduraux. aF = (longueur du mur, hauteur, graine, style)
const facade = (mon: boolean) => patch(new MeshLambertMaterial({ vertexColors: true }),
  'attribute vec4 _facade;flat varying vec4 vF;varying vec2 vU;', 'vF=_facade;vU=uv;', 'flat varying vec4 vF;varying vec2 vU;vec3 gEmi=vec3(0.);', /* glsl */`
  { float st=vF.w; vec2 w=fwidth(vU)+1e-4; float far=smoothstep(.12,.5,max(w.x,w.y)); vec3 base=diffuseColor.rgb;
  if(st>9.5){ // toits
    if(st<10.5){ float r=fract(vU.y/.33); base*=mix(1.-.22*smoothstep(.72,1.,r)*(1.-far)+.08*(h1(floor(vec2(vU.x/.24+.5*floor(vU.y/.33),vU.y/.33)))-.5)*(1.-far),.95,far); base*=.92+.16*vn(vU*.35+vF.z*50.); }
    else if(st<11.5){ float r=fract(vU.y/.25); base*=1.-(1.-far)*(.16*smoothstep(.8,1.,r)-.10*(h1(floor(vec2(vU.x/.22+.5*floor(vU.y/.25),vU.y/.25)))-.5)); }
    else { float r=abs(fract(vU.x/.6)-.5); if(vF.x>.05) base*=1.-.14*(1.-far)*smoothstep(.44,.5,r); base*=.94+.12*vn(vU*.5); }
  } else {
    float L=vF.x,H=vF.y,sd=vF.z; vec2 p=vU;
    // appareil de pierre
    if((st>.5&&st<1.5)||st>3.5&&st<4.5||st<.5){ float row=floor(p.y/.36); vec2 q=vec2(p.x/.8+.5*mod(row,2.),p.y/.36); vec2 f=fract(q); vec2 jw=w/vec2(.8,.36);
      float j=max(smoothstep(.5-.018-jw.x,.5,abs(f.x-.5)),smoothstep(.5-.03-jw.y,.5,abs(f.y-.5))); base*=mix(1.-.13*j+.10*(h1(floor(q)+sd*31.)-.5),1.,far); }
    base*=.93+.12*vn(p*vec2(.35,.5)+sd*40.); base*=mix(.80,1.,smoothstep(-.4,1.6,p.y)); // salissures basses
    vec3 trim=mix(base*1.13,vec3(.93,.87,.74),.35);
    if(st>.5&&st<3.5&&L>1.7&&H>2.6){
      bool mod3=st>2.5; float g=mod3?3.:3.7; float n=max(0.,floor((H-g-.1)/(mod3?2.85:3.25))); float fh=n>0.?(H-g-.25)/n:3.; float bw=mod3?3.:2.35+sd*.9; float nb=max(1.,floor((L-.3)/bw)); float cw=L/nb;
      float ix=floor(p.x/cw),x=p.x-(ix+.5)*cw; float gl=0.,fr=0.,sh=0.,sha=0.,door=0.; float id;
      if(p.y<g||n<1.){ id=h1(vec2(ix,sd*91.)); float shop=step(.45,sd)*step(L,30.)*step(4.,L); float dr=step(id,.3);
        vec2 c=vec2(0.,dr>.5?1.15:shop>.5?1.45:1.75),h=vec2(dr>.5?.62:shop>.5?min(cw*.42,1.25):.55,dr>.5?1.35:shop>.5?1.25:.8); if(H<3.3)h.y*=.7;
        fr=box(vec2(x,p.y),c,h+.17,w); float b=box(vec2(x,p.y),c,h,w); door=b*dr*(1.-shop*.5); gl=b-door; sha=b*smoothstep(c.y+h.y-.35,c.y+h.y,p.y)*.5; }
      else { float fy=floor((p.y-g)/fh),y=p.y-g-fy*fh; id=h1(vec2(ix+fy*17.,sd*91.)); float top=step(n-1.5,fy); vec2 c=vec2(0.,fh*.47),h=mod3?vec2(.8,.68):vec2(.52,mix(.95,.78,top)); h=min(h,vec2(cw*.36,fh*.36));
        fr=box(vec2(x,y),c,h+(mod3?.07:.16),w); gl=box(vec2(x,y),c,h,w); sha=gl*smoothstep(c.y+h.y-.3,c.y+h.y,y)*.55;
        if(!mod3&&fract(sd*13.)>.5){ sh=box(vec2(abs(x),y),vec2(h.x+.42,c.y),vec2(.27,h.y),w); }
        float band=smoothstep(.09+w.y,.09,abs(y-.02))*step(fract(sd*7.),.6); base=mix(base,trim,band*(1.-far)); }
      vec3 gc=mix(vec3(.13,.16,.19),uHorizon*.55,.35+.3*id); float mull=max(smoothstep(.035+w.x,.035,abs(x)),0.); gc=mix(gc,vec3(.82,.80,.75),mull*(1.-far)*(mod3?0.:1.)); gc*=1.-sha;
      vec3 shc=fract(sd*29.)<.33?vec3(.42,.50,.47):fract(sd*29.)<.66?vec3(.62,.58,.50):vec3(.42,.28,.22);
      base=mix(base,trim,fr); base=mix(base,shc*(.9+.1*step(.5,fract(p.y/.09))),sh); base=mix(base,mix(shc*.8,vec3(.25,.18,.13),.4),door); base=mix(base,gc,gl);
      float on=step(1.-.42*uNight,h1(vec2(id*77.,sd*13.))); gEmi=mix(vec3(1.,.50,.16),vec3(1.,.68,.34),fract(id*9.))*gl*on*uNight*(1.-mull*.7)*.5;
      base=mix(base,trim,smoothstep(H-.38-w.y,H-.38,p.y)*(1.-smoothstep(H+.1,H+.2,p.y))); }
    else if(st>3.5&&st<4.5&&L>3.&&H>6.){ float nb=max(1.,floor(L/4.6)),cw=L/nb,x=p.x-(floor(p.x/cw)+.5)*cw; float y0=H*.28,y1=H*.68,hw=min(.75,cw*.25); float ar=y1+hw*1.6*(1.-pow(abs(x)/hw,1.4)); float in1=smoothstep(w.x,-w.x,abs(x)-hw)*step(y0,p.y)*smoothstep(-w.y,w.y,ar-p.y);
      float ar2=y1+(hw+.22)*1.6*(1.-pow(abs(x)/(hw+.22),1.4)); float o1=smoothstep(w.x,-w.x,abs(x)-hw-.22)*step(y0-.25,p.y)*smoothstep(-w.y,w.y,ar2-p.y); base=mix(base,trim,o1); vec3 g=mix(vec3(.16,.18,.24),vec3(.30,.22,.28),h1(floor(p*3.))); base=mix(base,g,in1); gEmi=vec3(1.,.6,.3)*in1*uNight*.25; }
  ${mon ? MON : ''} } diffuseColor.rgb=base; }`, 'totalEmissiveRadiance+=gEmi;');
export const buildingMat = facade(false), monumentMat = facade(true); buildingMat.side = monumentMat.side = DoubleSide; monumentMat.polygonOffset = false;
export const quayMat = patch(new MeshLambertMaterial({ color: 0xb9a37c, side: DoubleSide }), 'varying vec2 vU;', 'vU=uv;', 'varying vec2 vU;', /* glsl */`{ float far=smoothstep(.1,.4,fwidth(vU.x)+fwidth(vU.y)); float row=floor(vU.y/.5); vec2 q=vec2(vU.x/1.1+.5*mod(row,2.),vU.y/.5),f=fract(q); float j=max(smoothstep(.46,.5,abs(f.x-.5)),smoothstep(.44,.5,abs(f.y-.5)));
  diffuseColor.rgb*=mix(1.-.22*j+.16*(h1(floor(q))-.5),.95,far)*mix(.55,1.,smoothstep(1.4,2.6,vU.y)); }`);
export function groundMat(map: Texture) { const m = patch(new MeshLambertMaterial({ map }), 'varying vec3 vW;', 'vW=(modelMatrix*vec4(transformed,1.)).xyz;', 'varying vec3 vW;', /* glsl */`{ float d=1.-smoothstep(15.,60.,length(vW-cameraPosition)); vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.18); c=mix(c,c*c*(3.-2.*c),.25)*1.12;
  float nz=vn(vW.xz*3.)*.5+vn(vW.xz*11.)*.5; c*=1.+(nz-.5)*.30*d; diffuseColor.rgb=c; }`); return m; }
export const waterMat = new ShaderMaterial({ fog: true, uniforms: { ...UniformsUtils.clone(UniformsLib.fog), ...env, uDeep: { value: new Color(.055, .13, .125) } },
  vertexShader: /* glsl */`varying vec3 vW;
#include <fog_pars_vertex>
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: /* glsl */`uniform float uTime,uNight;uniform vec3 uSun,uSunCol,uZenith,uHorizon,uDeep;varying vec3 vW;
#include <fog_pars_fragment>
${HASH}
float wv(vec2 p){return vn(p*.55+vec2(uTime*.22,uTime*.35))*.55+vn(p*1.7-vec2(uTime*.5,-uTime*.3))*.3+vn(p*4.3+uTime*.6)*.15;}
void main(){vec3 V=cameraPosition-vW;float D=length(V);V/=D;float e=.18+D*.004;vec2 p=vW.xz;float h=wv(p);vec2 g=vec2(wv(p+vec2(e,0.))-h,wv(p+vec2(0.,e))-h)/e;float a=.30/(1.+D*.012);vec3 N=normalize(vec3(-g.x*a,1.,-g.y*a));
float F=.04+.96*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=mix(uHorizon,uZenith,pow(clamp(R.y,0.,1.),.55))*.85;vec3 c=mix(uDeep*(1.15-.9*uNight)+vec3(.02,.05,.035)*(h-.4)*(1.-uNight),sky,clamp(F+.10,0.,1.));
c+=uSunCol*pow(max(dot(R,normalize(uSun)),0.),260.)*1.6*step(0.,uSun.y);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
export const hedgeMat = patch(new MeshLambertMaterial({ color: 0x5f7d3c, side: DoubleSide }), 'varying vec3 vW;', 'vW=(modelMatrix*vec4(transformed,1.)).xyz;', 'varying vec3 vW;', 'diffuseColor.rgb*=.7+.6*vn(vW.xz*7.+vW.y*9.);');

/* Damage to the light-sensitive area. Everything here changes real bytes of the picture.
   A stone scratches a hairline into it, a flame leaves wells glowing. */
const Cut=(function(){
 const H=DataEngine.hash,h=(s,k)=>H(((s|0)+Math.imul(k+1,0x9e3779b1))|0),cl=v=>v<0?0:v>255?255:v;
 /* smooth noise, 0 to 1 */
 const nz=(s,x)=>{const i=Math.floor(x),t=x-i,u=t*t*(3-2*t);return h(s,i)*(1-u)+h(s,i+1)*u;};
 /* the hand draws curves, not corners */
 const curve=p=>{if(p.length<3)return p;const o=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],n=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/5));for(let k=0;k<n;k++){const t=k/n,q=t*t,r=q*t;o.push([0,1].map(e=>.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*q+(3*b[e]-a[e]-3*c[e]+d[e])*r)));}}o.push(p[p.length-1]);return o;};
 /* the path of the hand in pixels, a step every .6 of a pixel. A new exposure moves it a little */
 function path(m,seed,w,H0){const s=(m.seed^seed)|0,j=seed?1:0,ox=(h(s,1)-.5)*.012*j,oy=(h(s,2)-.5)*.012*j;let p=m.pts.map(q=>[(q[0]+ox)*w,(q[1]+oy)*H0]);
  if(p.length===1)p.push([p[0][0]+w*.004,p[0][1]-H0*.004]);p=curve(p);const o=[];let L=0;for(let i=1;i<p.length;i++){const [ax,ay]=p[i-1],[bx,by]=p[i],d=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(d/.6));for(let k=i>1?1:0;k<=n;k++)o.push([ax+(bx-ax)*k/n,ay+(by-ay)*k/n,L+d*k/n,(by-ay)/(d||1),(ax-bx)/(d||1)]);L+=d;}return {o,L,s};}
 /* what the stone does to each well. dead: how much charge is left, 1 is whole. lit: charge that spilled over the rim.
    One main groove that breathes with the pressure of the hand, a finer one beside it that comes and goes, and dust */
 function wells({o,L,s},w,H0,k){const dead=new Float32Array(w*H0).fill(1),lit=new Float32Array(w*H0),at=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<w&&y<H0?y*w+x:-1;},kill=(x,y,f)=>{const i=at(x,y);if(i>=0&&dead[i]>f)dead[i]=f;},glow=(x,y,f)=>{const i=at(x,y);if(i>=0&&lit[i]<f)lit[i]=f;};
  o.forEach(([x,y,l,nx,ny],n)=>{const end=Math.min(1,l/(26*k)+.12,(L-l)/(40*k)+.05),pr=(.25+.75*nz(s+31,l/(46*k)))*end,r=pr*1.25*k;if(pr<.13&&L>30*k)return;
   for(let q=-r;q<=r;q+=.5)kill(x+nx*q,y+ny*q,.05+.35*h(s,n*3+1));
   const e=r+.9;if(nz(s+37,l/(12*k))>.35)glow(x+nx*e,y+ny*e,.25+.6*pr);
   const tw=nz(s+43,l/(60*k));if(tw>.5){const d=(2.6+2.2*nz(s+47,l/(80*k)))*k;if(h(s,(l/(2.5*k)|0)+900)>.22)kill(x-nx*d,y-ny*d,.3+.4*h(s,n+77));}
   if(h(s,n+4000)<.05*pr){const d=(h(s,n+5000)-.5)*20*k;(h(s,n+6000)>.5?kill:glow)(x+nx*d,y+ny*d,.4);}});
  return {dead,lit};}
 /* the lowest cut well of every column: all charge above has to pass it on its way down */
 function columns({o},w,H0){const y=new Int32Array(w).fill(-1),l=new Float32Array(w);o.forEach(q=>{const x=Math.round(q[0]),v=Math.round(q[1]);if(x>=0&&x<w&&v>=0&&v<H0&&y[x]<v){y[x]=v;l[x]=q[2];}});return {y,l};}
 /* force(x, l): how strongly a column is torn. 0 leaves it alone */
 function streaks(src,out,w,H0,s,c,force,k){for(let x=0;x<w;x++){const y0=c.y[x];if(y0<0)continue;const F=force(x,c.l[x]);if(F<=0)continue;
   const u=x/k,r=nz(s+61,u/7)*.55+nz(s+67,u/2.2)*.45,L=Math.round(H0*(.05+1.05*r*r)*(.45+.55*F)),fine=.72+.28*h(s,x+5000),q=(Math.min(H0-1,y0+1)*w+x)*3,g=.5+nz(s+71,u/11)*.95,ch=nz(s+73,u/17),down=h(s,(u/5|0)+8000)>.93;
   for(let d=0;d<L;d++){const y=down?y0+d:y0-d;if(y<0||y>=H0)break;const i=(y*w+x)*3,t=d/L,f=F*fine*(1-t*t*t)*(h(s,x*13+(d/(9*k)|0))<.04?.35:1);for(let e=0;e<3;e++){const to=cl(src[q+e]*(ch>.72&&e===(s&1?0:2)?g*1.5:g));out[i+e]=out[i+e]+(to-out[i+e])*f;}}}}
 function blade(p,m,seed){const w=p.width,H0=p.height,src=p.bytes,out=new Uint8ClampedArray(src),P=path(m,seed,w,H0),s=P.s,k=w/900,c=columns(P,w,H0);
  /* a hairline. Here and there, by chance, a column loses a little of its charge */
  const tear=l=>Math.max(0,Math.min(1,(nz(s+17,l/(30*k))-.70)*4));
  streaks(src,out,w,H0,s,c,(x,l)=>{const t=tear(l);return t>.02?.08+.34*t:nz(s+19,x/(5*k))>.6?.06+.08*h(s,x+3000):0;},k);
  const {dead,lit}=wells(P,w,H0,k);for(let i=0,j=0;i<dead.length;i++,j+=3){const f=dead[i],g=lit[i];if(f<1){out[j]*=f;out[j+1]*=f;out[j+2]*=f;}else if(g){out[j]+=(255-out[j])*g;out[j+1]+=(248-out[j+1])*g;out[j+2]+=(235-out[j+2])*g;}}
  return {...p,bytes:new Uint8Array(out.buffer)};}
 /* heat: wells that glow by themselves, brightest where the flame was, fading outwards */
 function flame(p,m,seed){const w=p.width,H0=p.height,out=new Uint8ClampedArray(p.bytes),P=path(m,seed,w,H0),s=P.s,k=w/900,R=(9+26*(m.hot||0))*k,G=new Float32Array(w*H0),r=Math.ceil(R*3.4);let last=-1e9;
  P.o.forEach(([x,y,l],n)=>{if(l-last<R*.28&&n!==P.o.length-1)return;last=l;const q=R*(.8+.7*nz(s+41,l/(R*1.6))),X=Math.round(x),Y=Math.round(y);for(let b=-r;b<=r;b++){const yy=Y+b;if(yy<0||yy>=H0)continue;for(let a=-r;a<=r;a++){const xx=X+a;if(xx<0||xx>=w)continue;const g=Math.exp(-((xx-x)**2+(yy-y)**2)/(q*q));if(g>G[yy*w+xx])G[yy*w+xx]=g;}}});
  for(let i=0,j=0;i<G.length;i++,j+=3){const g=G[i];if(g<.004)continue;const a=h(s,i),b=h(s,i+7777777),soft=g*70+g*g*g*190,hot=a<Math.pow(g,.8)*.42?(50+205*b)*Math.min(1,Math.sqrt(g)*1.15):0,one=b>.55&&g<.5?(i%3):-1;
   out[j]+=soft*1.25+(one<0||one===0?hot*1.1:hot*.15);out[j+1]+=soft*.8+(one<0||one===1?hot*.82:hot*.12);out[j+2]+=soft*.42+(one<0||one===2?hot*.6:hot*.1);}
  return {...p,bytes:new Uint8Array(out.buffer)};}
 return {run:(p,m,seed)=>(m.k==='leak'?flame:blade)(p,m,seed)};
})();window.Cut=Cut;

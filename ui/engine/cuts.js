/* Damage to the light-sensitive area. Everything here changes real bytes of the picture.
   A stone scratches a hairline into it, a flame makes wells leak.
   Neither adds anything: what you see is the charge of the picture itself, in the wrong place. It must never look painted on. */
const Cut=(function(){
 const H=Bytes.hash,h=(s,k)=>H(((s|0)+Math.imul(k+1,0x9e3779b1))|0),cl=v=>v<0?0:v>255?255:v;
 /* smooth noise, 0 to 1 */
 const nz=(s,x)=>{const i=Math.floor(x),t=x-i,u=t*t*(3-2*t);return h(s,i)*(1-u)+h(s,i+1)*u;};
 /* the hand draws curves, not corners */
 const curve=p=>{if(p.length<3)return p;const o=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],n=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/5));for(let k=0;k<n;k++){const t=k/n,q=t*t,r=q*t;o.push([0,1].map(e=>.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*q+(3*b[e]-a[e]-3*c[e]+d[e])*r)));}}o.push(p[p.length-1]);return o;};
 /* the path of the hand in pixels, a step every .6 of a pixel. A new exposure moves it a little */
 function path(m,seed,w,H0){const s=(m.seed^seed)|0,j=seed?1:0,ox=(h(s,1)-.5)*.012*j,oy=(h(s,2)-.5)*.012*j;let p=m.pts.map(q=>[(q[0]+ox)*w,(q[1]+oy)*H0]);
  if(p.length===1)p.push([p[0][0]+w*.004,p[0][1]-H0*.004]);p=curve(p);const o=[];let L=0;for(let i=1;i<p.length;i++){const [ax,ay]=p[i-1],[bx,by]=p[i],d=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(d/.6));for(let k=i>1?1:0;k<=n;k++)o.push([ax+(bx-ax)*k/n,ay+(by-ay)*k/n,L+d*k/n,(by-ay)/(d||1),(ax-bx)/(d||1)]);L+=d;}return {o,L,s};}
 /* what the stone does to each well: how much of its own charge is left, 1 is whole. Only a hairline, broken wherever the hand was light.
    Nothing is added, so there is no line where the picture has nothing to lose */
 function wells({o,L,s},w,H0,k){const left=new Map(),kill=(x,y,f)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<w&&y<H0&&(left.get(y*w+x)??1)>f)left.set(y*w+x,Math.fround(f));};
  o.forEach(([x,y,l,nx,ny],n)=>{const end=Math.min(1,l/(26*k)+.12,(L-l)/(40*k)+.05),pr=nz(s+31,l/(30*k))*end;if(pr<.42&&L>30*k)return;const r=pr*.55*k;
   for(let q=-r;q<=r;q+=.5)kill(x+nx*q,y+ny*q,.66+.3*h(s,(l/(1.5*k)|0)+100));});
  return left;}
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
  const left=wells(P,w,H0,k);for(const [i,f] of left){const j=i*3;out[j]*=f;out[j+1]*=f;out[j+2]*=f;}
  return {...p,bytes:new Uint8Array(out.buffer)};}
 /* heat: warm wells can't hold their charge. It runs down the column into the wells below, bright charge further than dark.
    Every column leaks in its own way. Heat from before (without deep) only warms them, so older pictures stay as they were. No light is added, all that shows is what the picture had there */
 function flame(p,m,seed){const w=p.width,H0=p.height,src=p.bytes,out=new Uint8Array(src),P=path(m,seed,w,H0),s=P.s,k=w/900,deep=!!m.deep,R=(deep?15+38*(m.hot||0):9+26*(m.hot||0))*k,G=new Float32Array(w*H0),top=new Int32Array(w).fill(H0),r=Math.ceil(R*2.2);let last=-1e9;
  P.o.forEach(([x,y,l],n)=>{if(l-last<R*.28&&n!==P.o.length-1)return;last=l;const q=R*(.7+.6*nz(s+41,l/(R*1.6))),X=Math.round(x),Y=Math.round(y);for(let yy=Math.max(0,Y-r),e=Math.min(H0-1,Y+r);yy<=e;yy++){const D=3*q*q-(yy-y)**2;if(D<0)continue;const z=Math.sqrt(D)+1;for(let xx=Math.max(0,X-r,Math.floor(x-z)),e=Math.min(w-1,X+r,Math.ceil(x+z));xx<=e;xx++){const g=Math.exp(-((xx-x)**2+(yy-y)**2)/(q*q));if(g>G[yy*w+xx])G[yy*w+xx]=g;if(g>.049&&top[xx]>yy)top[xx]=yy;}}});
  for(let x=0;x<w;x++){const y0=top[x];if(y0===H0)continue;const u=x/k,own0=nz(s+61,u/5)*.6+h(s,(u|0)+3000)*.4,own=deep?.5+.5*own0:.25+.75*own0,len=(deep?30+330*own0*own0:8+70*own*own)*k,fade=Math.exp(-1/len),slow=1-Math.exp(-1/(len*.6)),fast=1-Math.exp(-1/(2.5*k));let t=0,c0=0,c1=0,c2=0;if(y0){const j=((y0-1)*w+x)*3;c0=src[j];c1=src[j+1];c2=src[j+2];}
   for(let y=y0,i=y0*w+x;y<H0;y++,i+=w){const g=G[i],j=i*3,a=src[j],b=src[j+1],c=src[j+2];t=Math.max(g>.05?Math.min(1,g*1.3)*own:0,t*fade);if(t<.02){c0=a;c1=b;c2=c;continue;}
    const v=a+b+c>c0+c1+c2?fast:slow;c0+=(a-c0)*v;c1+=(b-c1)*v;c2+=(c-c2)*v;out[j]=a+(c0-a)*t;out[j+1]=b+(c1-b)*t;out[j+2]=c+(c2-c)*t;
    /* where the flame was, the wells are burnt. Some columns lose nearly all, others little, so the edge is ragged and the picture stays readable */if(deep){const lose=h(s,(u|0)+7000)*.6+nz(s+83,u/4)*.4,edge=.75-.6*lose;if(g>edge){const q=1-Math.min(1,(g-edge)*5)*(.15+.8*lose);out[j]*=q;out[j+1]*=q;out[j+2]*=q;}}}}
  return {...p,bytes:out};}
 return {run:(p,m,seed)=>(m.k==='leak'?flame:blade)(p,m,seed)};
})();

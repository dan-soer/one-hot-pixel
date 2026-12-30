/* How damage looks. Pure functions: data in, SVG text out.
   Rules: the material changes first (a groove, a hole, a torn end), red only shows where it was opened, and only a little.
   What is loose is plain yellow. Nothing moves.
   No filters, no blur, no clip paths, no ids. Units are those of the near drawings (600 x 400). */
const Dmg=(function(){
 const H=(s,k)=>Bytes.hash(((s|0)+Math.imul(k+1,0x9e3779b1))|0),f=v=>(Math.round(v*10)/10)+'',cl=(n,a,b)=>Math.max(a,Math.min(b,n));
 const P=(c,d)=>`<path class="${c}" d="${d}"/>`;
 /* even steps along a stroke; the given points stay on it */
 function walk(p,step){const o=[p[0]];for(let i=1;i<p.length;i++){const [ax,ay]=p[i-1],[bx,by]=p[i],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/step));for(let j=1;j<=n;j++)o.push([ax+(bx-ax)*j/n,ay+(by-ay)*j/n]);}return o;}
 const lens=p=>{const l=[0];for(let i=1;i<p.length;i++)l.push(l[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return l;};
 /* a closed shape of changing width around a line. wl, wr: width to the left and right at point i */
 function ribbon(p,wl,wr,dx=0,dy=0){const a=[],b=[],n=p.length;for(let i=0;i<n;i++){const u=p[Math.max(0,i-1)],v=p[Math.min(n-1,i+1)];let x=v[0]-u[0],y=v[1]-u[1];const l=Math.hypot(x,y)||1;x/=l;y/=l;a.push(f(p[i][0]-y*wl(i)+dx)+' '+f(p[i][1]+x*wl(i)+dy));b.push(f(p[i][0]+y*wr(i)+dx)+' '+f(p[i][1]-x*wr(i)+dy));}return 'M'+a.join('L')+'L'+b.reverse().join('L')+'Z';}
 const ribbonEdge=(p,w)=>p.map((q,i)=>{const u=p[Math.max(0,i-1)],v=p[Math.min(p.length-1,i+1)],l=Math.hypot(v[0]-u[0],v[1]-u[1])||1;return [q[0]+(v[1]-u[1])/l*w(i),q[1]-(v[0]-u[0])/l*w(i)];});
 const line=p=>'M'+p.map(q=>f(q[0])+' '+f(q[1])).join('L');
 const blob=(x,y,r,s,n=9,a=.35)=>{let d='';for(let i=0;i<n;i++){const t=i/n*6.283,q=r*(1-a+a*2*H(s,i));d+=(i?'L':'M')+f(x+Math.cos(t)*q)+' '+f(y+Math.sin(t)*q);}return d+'Z';};
 /* the same, rounded: for molten things */
 const melt=(x,y,r,s,n=9,a=.35)=>{const p=Array.from({length:n},(_,i)=>{const t=i/n*6.283,q=r*(1-a+a*2*H(s,i));return [x+Math.cos(t)*q,y+Math.sin(t)*q];}),m=i=>{const a=p[i%n],b=p[(i+1)%n];return f((a[0]+b[0])/2)+' '+f((a[1]+b[1])/2);};return 'M'+m(n-1)+p.map((q,i)=>`Q${f(q[0])} ${f(q[1])} ${m(i)}`).join('')+'Z';};
 const dot=(x,y,r)=>`M${f(x-r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2*r)} 0Z`;
 const tri=(x,y,r,s)=>{const t=H(s,1)*6.283;return `M${f(x+Math.cos(t)*r)} ${f(y+Math.sin(t)*r)}L${f(x+Math.cos(t+2)*r*.7)} ${f(y+Math.sin(t+2)*r*.7)}L${f(x+Math.cos(t+3.7)*r*.9)} ${f(y+Math.sin(t+3.7)*r*.9)}Z`;};

 /* ---------- the sensor. Everything done to it is done to cells: knocked out (black), burned until they stay lit
    (white), with a few raw edges in red. One grid for all marks, so a tap and a scratch belong together.
    Cells are 1/72 of the width; from across the bench they are bigger, so they can still be told apart */
 const AX=96,AY=84,AW=300,AH=200,cell0=far=>far?15:AW/72;
 function grid(far){const g=cell0(far),on=new Map(),put=(c,r,k)=>{if(c>=0&&r>=0&&c*g<AW-.01&&r*g<AH-.01)on.set(c+','+r,k);};
  return {g,put,has:(c,r)=>on.has(c+','+r),at:(x,y)=>[cl(Math.floor((x-AX)/g),0,Math.round(AW/g)-1),cl(Math.floor((y-AY)/g),0,Math.ceil(AH/g)-1)],
   svg(){const d={};on.forEach((k,p)=>{const [c,r]=p.split(',').map(Number);d[k]=(d[k]||'')+box(AX+c*g,AY+r*g,g);});return ['pit','yel','lit','red'].map(k=>d[k]?P('d-'+k,d[k]):'').join('');}};}
 const box=(x,y,g)=>{const w=f(g*.86);return `M${f(x)} ${f(y)}h${w}v${w}h-${w}Z`;};
 const disc=(G,c,r,R,k)=>{const n=Math.ceil(R);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)if(a*a+b*b<=R*R)G.put(c+a,r+b,k);};
 /* needle, drawn along: cells knocked out, and the columns above them that can no longer empty */
 function scratch(p,s,far){const G=grid(far),g=G.g,q=walk(p,g*.6),on=new Set(),top={};q.forEach(([x,y],i)=>{const [c,r]=G.at(x,y);on.add(c+','+r);if(!far&&H(s,i)>.7)on.add((c+(H(s,i+500)>.5?1:-1))+','+r);if(top[c]===undefined||top[c]>r)top[c]=r;});
  let v='',i=0;on.forEach(k=>{const [c,r]=k.split(',').map(Number);G.put(c,r,H(s,i+++900)>.8?'red':'pit');});
  if(!far)for(const c in top){const r=H(s,+c*3+40),y=AY+top[c]*g;v+=`M${f(AX+(+c+.43)*g)} ${f(y)}V${f(Math.max(AY,y-AH*(.1+.9*r*r)))}`;}
  return (v?P('d-col',v):'')+G.svg();}
 /* iron, drawn along: cells of every size between burned out and still glowing */
 function burn(p,s,far){const g=cell0(far),q=walk(p,g*.6),on=new Set();q.forEach(([x,y],i)=>{const c=Math.floor((x-AX)/g),r=Math.floor((y-AY)/g);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(!a&&!b||(!far&&H(s,i*9+a*3+b)>.45))on.add((c+a)+','+(r+b));});let a='',b='',i=0;on.forEach(k=>{const [c,r]=k.split(',').map(Number),z=H(s,i+++700),e=g*(.45+.41*z),o=(g*.86-e)/2,x=AX+c*g+o,y=AY+r*g+o;if(c<0||r<0||x>AX+AW-1||y>AY+AH-1)return;const d=box(x,y,e/.86);if(z>.55)a+=d;else b+=d;});return P('d-lit',a)+P('d-red',b);}
 const spot={
  /* needle, tapped: one cell and what broke off around it */
  dead(x,y,s,far){const G=grid(far),[c,r]=G.at(x,y);[[0,1],[1,0],[0,-1],[-1,0]].forEach(([a,b],i)=>{if(!far||H(s,i)>.45)G.put(c+a,r+b,'pit');});if(!far){[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b],i)=>{if(H(s,i+4)>.5)G.put(c+a,r+b,'pit');});for(let i=0;i<3;i++){const a=H(s,i+10)*6.283;G.put(c+Math.round(Math.cos(a)*2.4),r+Math.round(Math.sin(a)*2.4),'pit');}}G.put(c,r,'red');return G.svg();},
  /* iron, touched: one cell that stays lit, in a burned frame */
  stuck(x,y,s,far){const G=grid(far),[c,r]=G.at(x,y);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(!far||!a||!b)G.put(c+a,r+b,'pit');if(!far)for(let i=0;i<4;i++){const h=H(s,i)*4|0;G.put(c+[2,-2,0,0][i]+(i>1?h%3-1:0),r+[0,0,2,-2][i]+(i<2?h%3-1:0),H(s,i+9)>.4?'red':'pit');}G.put(c,r,'lit');return G.svg();},
  /* iron, held: the cells overflow, and the charge runs along their columns, thinning out */
  bloom(x,y,s,far){const G=grid(far),[c,r]=G.at(x,y),R=far?1:2,L=far?3:13;
   disc(G,c,r,R+1.7,'pit');if(!far)for(let i=0;i<9;i++){const a=i*.7+H(s,i)*.6;G.put(c+Math.round(Math.cos(a)*(R+2.2)),r+Math.round(Math.sin(a)*(R+2.2)),i%3?'pit':'red');}
   for(let a=-R;a<=R;a++)for(const d of [-1,1]){const l=L*(.45+.55*H(s,a*2+d+20))*(1-Math.abs(a)/(R+1)*.6);for(let k=1;k<=l;k++)if(k<=R||H(s,a*50+k*d+300)>k/l*.75)G.put(c+a,r+d*k,'lit');}
   disc(G,c,r,R+.4,'lit');return G.svg();},
  /* a piece of the colour filter gone: the bare mosaic underneath, torn along a stair */
  cfa(x,y,s,far){const G=grid(far),[c,r]=G.at(x,y),R=far?1:4;for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){const e=a+R-(b+R)+(far?0:Math.round((H(s,a+30)-.5)*2));if(e<-R)continue;G.put(c+a,r+b,e<-R+1?'red':(a+b)&1?'pit':(a&1)?'lit':'yel');}return G.svg();}
 };

 /* ---------- things made of metal */
 /* loose: the same line in yellow */
 const loose=d=>P('d-ly0',d)+P('d-ly',d);
 /* bond wire. k: 1 snapped, 2 loose, swap: soldered to the wrong pad */
 function wire(y1,y2,k,s,swap,[g0,g1]=[.3,.72]){const e=409,z=538;
  if(k===1){const e1=(u,v)=>{const [a,b]=bwAt(y1,y2,u),[c,d]=bwAt(y1,y2,v);return [a,b,Math.atan2(b-d,a-c)];};return P('w',bwPart(y1,y2,0,g0)+bwPart(y1,y2,g1,1))+cutEnds([e1(g0,g0-.03),e1(g1,g1+.03)],.85);}
  if(k===2)return loose(`M${e} ${y1}C445 ${y1-5} 495 ${y2-26} ${z} ${y2}`);
  return P('w',`M${e} ${y1}C445 ${y1-5} 495 ${y2-26} ${z} ${y2}`);}
 /* the same from across the bench, in the 120 x 80 drawing */
 const farWire=(y1,y2,c,swap)=>c===1?P('a-line',`M82 ${y1}q6-1 7-4M107 ${y2}q-5-2-7 1`)+P('d-redl',`M89 ${y1-4}l4.5-2.400M89 ${y1-4}l4.5 1.600M100 ${y2+1}l-4.500-1.800M100 ${y2+1}l-4 2.600`):c===2?loose(`M82 ${y1}C89 ${y1-1} 99 ${y2-5} 107 ${y2}`):P('a-line',`M82 ${y1}C89 ${y1-1} 99 ${y2-5} 107 ${y2}`);
 /* conductor on a board */
 function track(y,cut,lo,s,y1=y){
  /* plugged in elsewhere: it leaves on one row and arrives on another */
  if(y1!==y){const a=Math.atan2(y-y1,190),c=Math.cos(a)*16,e=Math.sin(a)*16,m=(y+y1)/2,A=`M70 ${y1}H170L`,Z=`L360 ${y}H530`,all=A.slice(0,-1)+Z,d=cut?`${A}${f(265-c)} ${f(m-e)}M${f(265+c)} ${f(m+e)}${Z}`:all;
   return `<path class="wh0" d="${all}"/>`+(lo?loose(d):['trc','tr'].map(k=>P(k,d)).join(''))+(cut?cutEnds([[265-c,m-e,a],[265+c,m+e,a+Math.PI]],1.05):'');}
  if(cut)return ['trc','tr'].map(c=>P(c,`M70 ${y}H284M316 ${y}H530`)).join('')+cutEnds([[284,y,0],[316,y,Math.PI]],1.05);
  if(lo)return loose(`M70 ${y}H530`);
  return ['trc','tr'].map(c=>P(c,`M70 ${y}H530`)).join('');}
 /* a wire soldered across. ys: lines it passes on the way and must hop over */
 function bodge(x,y1,y2,ys,s,far){const a=Math.min(y1,y2),b=Math.max(y1,y2),r=far?9:6;let d=`M${x} ${a}`;ys.filter(y=>y>a+1&&y<b-1).sort((p,q)=>p-q).forEach(y=>d+=`V${y-r}a${r} ${r} 0 0 1 0 ${2*r}`);d+=`V${b}`;const R=far?10:7;return P('d-w0',d)+P('d-w1',d)+P('d-sol',dot(x,a,R)+dot(x,b,R));}
 /* a wire soldered between two clusters */
 function jumper(a,b,c,d,s,far,cross){const q=`M${a} ${b}Q${f((a+c)/2+(b===d?0:26))} ${f((b+d)/2-40)} ${c} ${d}`,R=far?10:6;return P('d-w0',q)+P('d-w1',q)+P('d-sol',dot(a,b,R)+dot(c,d,R));}
 /* a yellow link that snapped: what is left at both ends */
 const snapped=([a,b],[c,d])=>{const m=t=>f(a+(c-a)*t)+' '+f(b+(d-b)*t),l=`M${m(0)}L${m(.42)}M${m(.6)}L${m(1)}`,h=b===d;return P('a-sigc',l)+P('a-sig',l)+P('d-redl',[.42,.6].map(t=>{const x=a+(c-a)*t,y=b+(d-b)*t;return h?`M${f(x-2)} ${y-5}l4 4-4 3 3 4`:`M${x-5} ${f(y-2)}l4 4 3-4 4 3`;}).join(''));};

 /* ---------- cracks in a chip. One blow, and with every level one more crack runs out from it, wide where it starts and
    gone where it ends. At the third a splinter falls out, and its raw edge is the only red */
 function cracks([x,y,w,h],level,s,i,far){const n=Math.min(level,3),z=s+i*97,H0=h-24,c=[x+w*(.34+.32*H(z,1)),y+H0*(.36+.28*H(z,2))],x0=x+2,x1=x+w-2,y0=y+2,y1=y+H0,t0=H(z,3)*6.283;let open='',fine='',red='';
  const run=(a,t,L,k,N=4)=>{const o=[a];let [u,v]=a,q=t;for(let j=0;j<N;j++){const e=L/N*(.75+.5*H(z,k*9+j+20));u+=Math.cos(q)*e;v+=Math.sin(q)*e;if(u<x0||u>x1||v<y0||v>y1){o.push([cl(u,x0,x1),cl(v,y0,y1)]);break;}o.push([u,v]);q=t+(j%2?-1:1)*(.18+.3*H(z,k*9+j+60));}return o;},
   taper=(q,a)=>{/* it starts in a point, opens and closes again */const v=k=>a*Math.sin(Math.PI*Math.min(1,.12+.88*k/(q.length-1)))+.15;return ribbon(q,v,v);},turn=[0,2.35,4.3],size=Math.min(w,H0),rays=[];
  for(let j=0;j<n;j++){const t=t0+turn[j]+(H(z,j+10)-.5)*.5,q=run(c,t,size*(far?.95:.62+.3*H(z,j+14)),j);rays.push(q);open+=taper(q,far?6.5:1.5);if(!far&&q.length>3)fine+=line(run(q[1+(j&1)],t+(H(z,j+17)>.5?.7:-.7),size*.24,j+4,2));}
  if(n===3){const at=(q,k)=>[c[0]+(q[1][0]-c[0])*k,c[1]+(q[1][1]-c[1])*k],A=at(rays[0],.8),B=at(rays[1],.7);open+=`M${f(c[0])} ${f(c[1])}L${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}Z`;red=line([A,B]);}
  return n?(fine?P('d-hair',fine):'')+P('d-void',open)+(red?P('d-raw',red):''):'';}
 /* a pin that wobbles: yellow, and more of it the worse it is */
 const pin=(cx,cy,r,level)=>level?P('d-pin',dot(cx,cy,r*[.55,.78,1][Math.min(level,3)-1])):'';

 /* ---------- flash cells. x,y,w,h: the cell */
 const cell={
  bad(x,y,w,h,s,far){const a=x+w/2,b=y+h/2,r=far?8:4;let t='';if(!far)for(let i=0;i<3;i++){const q=i*2.1+H(s,i)*1.2,l=7+H(s,i+5)*3.500,k=q+(H(s,i+8)-.5);t+=`M${f(a)} ${f(b)}L${f(a+Math.cos(q)*l*.6)} ${f(b+Math.sin(q)*l*.6)}L${f(a+Math.cos(q)*l*.6+Math.cos(k)*l*.45)} ${f(b+Math.sin(q)*l*.6+Math.sin(k)*l*.45)}`;}return (t?P('d-crk',t):'')+P('d-burr',blob(a,b,r*1.35,s,8,.2))+P('d-red',melt(a,b,r*.82,s+1,8,.1));},
  wear(x,y,w,h,s,far){let d='';const n=far?2:3;for(let i=0;i<n;i++){const o=6+(i+.4)*(h-8)/n,a=w*.12+H(s,i)*w*.2,b=w*(.66+H(s,i+9)*.22);d+=`M${f(x+a)} ${f(y+o)}L${f(x+b)} ${f(y+o-3)}`;}return P(far?'d-rub d-fat':'d-rub',d);},
  erase(x,y,w,h,s,far){return P('d-blank',`M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`)+P('d-redc',`M${f(x+w)} ${f(y+h-(far?13:7))}v${far?13:7}h${far?-13:-7}Z`);},
  /* worn down twice */
  leak(x,y,w,h,s,far){let d='';const n=far?4:6;for(let i=0;i<n;i++){const o=4+(i+.4)*(h-5)/n;d+=`M${f(x+w*.08)} ${f(y+o)}L${f(x+w*.92)} ${f(y+o-3)}`;}return P(far?'d-rub d-fat':'d-rub',d)+P('d-redc',`M${f(x+w)} ${f(y+h-(far?13:7))}v${far?13:7}h${far?-13:-7}Z`);}
 };
 /* a full picture torn out of the film: scraps left under its corners */
 const torn=(x,y,w,s)=>{const k=w/52,q=l=>l.map(([a,b])=>`l${f(a*k)} ${f(b*k)}`).join(''),A=[[-5,6],[-4,-3],[-5,6],[-4,-2],[-5,8],[-5,1],[-2,7]],B=[[4,-5],[5,2],[4,-7],[5,1],[3,-6]];return P('d-bedf',`M${x} ${y}h${w}v${w}h${-w}Z`)+P('d-scrap',`M${x} ${y}h${f(32*k)}${q(A)}L${x} ${f(y+27*k)}ZM${x+w} ${y+w}h${f(-24*k)}${q(B)}L${x+w} ${f(y+w-17*k)}Z`)+P('d-redl',`M${f(x+32*k)} ${y}${q(A)}M${f(x+w-24*k)} ${y+w}${q(B)}`);};

 /* ---------- anything that is cut: a clean black end cap with red strands standing out of it, the same for
    cables, bond wires and bit lines. An end is [x, y, the angle it points in]; q: its weight */
 function fray([x,y,a],q){let d='';[-.45,.35].forEach((k,i)=>{const r=(7+i*1.4)*q,b=a+k,c=b+(k<0?-.5:.5),o=(i-.5)*2.2*q,sx=x-Math.sin(a)*o,sy=y+Math.cos(a)*o,mx=sx+Math.cos(a)*r*.5,my=sy+Math.sin(a)*r*.5;d+=`M${f(sx)} ${f(sy)}Q${f(mx)} ${f(my)} ${f(mx+Math.cos(c)*r*.6)} ${f(my+Math.sin(c)*r*.6)}`;});const u=-Math.sin(a)*4*q,v=Math.cos(a)*4*q;return {d,face:`M${f(x-u)} ${f(y-v)}L${f(x+u)} ${f(y+v)}`};}
 const strands=(l,q)=>{const e=l.map(p=>fray(p,q)),d=e.map(k=>k.d).join('');return P('d-str0',d)+P('d-str1',d)+P('d-face',e.map(k=>k.face).join(''));};
 const cutEnds=(l,q)=>`<g style="--q:${q}">${strands(l,q)}</g>`;
 /* a picture cable from an older camera that was cut: its two halves and their ends */
 function cable(path,q=1){const L=path.getTotalLength(),g=Math.min(13*q,L*.2),at=l=>path.getPointAtLength(l),part=(a,b)=>{let d='';for(let i=0;i<=90;i++){const p=at(a+(b-a)*i/90);d+=(i?'L':'M')+f(p.x)+' '+f(p.y);}return d;},end=(l,dir)=>{const p=at(l),o=at(l-dir*4);return [p.x,p.y,Math.atan2(p.y-o.y,p.x-o.x)];};
  return {d:part(0,L/2-g)+part(L/2+g,L),ends:strands([end(L/2-g,1),end(L/2+g,-1)],q)};}

 /* ---------- the trace while the hand is still down: the same cells, in the same place, so nothing jumps on release */
 const trace={
  drag:(p,s,tool)=>p.length<2?'':(tool==='iron'?burn:scratch)(p,s),
  /* the iron is held still: more and more cells go, at 450 ms they overflow */
  hold(x,y,ms,s){const k=cl(ms/450,0,1);if(k>=1)return spot.bloom(x,y,s);const G=grid(),[c,r]=G.at(x,y);disc(G,c,r,1+k*2.4,'pit');disc(G,c,r,k*1.6,'red');G.put(c,r,'lit');return G.svg();}
 };
 /* marks on the sensor seen from across the bench: a hairline and a soft stroke, no square pixels */
 const sensorMark=(m,seed,X,Y)=>{const p=m.pts.map(q=>[X(q[0]),Y(q[1])]),l='M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+(p.length<2?'l3-2':'');
 if(m.k==='leak')return [[34,.18],[20,.35],[8,1]].map(([w,o])=>`<path class="d-hot" d="${l}" style="stroke-width:${w}px;opacity:${o};vector-effect:none"/>`).join('');
 return `<path d="${l}" style="fill:none;stroke:#111;stroke-width:4px;stroke-linejoin:round;vector-effect:none"/>`;};

 return {scratch,burn,spot,loose,wire,farWire,track,bodge,jumper,snapped,cracks,pin,cell,torn,cable,trace,sensorMark,dot,cutEnds};
})();

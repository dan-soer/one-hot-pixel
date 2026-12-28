/* How damage looks. Pure functions: data in, SVG text out (or, for the Damage view, a canvas).
   Rules: the material changes first (a groove, a hole, a torn end), red only shows where it was opened.
   Live defects are never red: they are drawn at two places at once and tremble.
   No filters, no blur, no clip paths, no ids. Units are those of the near drawings (600 x 400). */
const Dmg=(function(){
 const H=(s,k)=>DataEngine.hash(((s|0)+Math.imul(k+1,0x9e3779b1))|0),f=v=>(Math.round(v*10)/10)+'',cl=(n,a,b)=>Math.max(a,Math.min(b,n));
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
 /* a contact strip broken in two: a few contacts missing, the ones beside them torn */
 function strip(x,y,vert,s,far){const g=cell0(far),n=far?1:2,m=far?1:3,put=(a,b)=>vert?box(x+a*g-g*.43,y+b*g-g*.43,g):box(x+b*g-g*.43,y+a*g-g*.43,g);let gap='',red='',pit='';
  gap=vert?`M${f(x-(n+.6)*g)} ${f(y-(m-.4)*g)}h${f((2*n+1.2)*g)}v${f((2*m-.8)*g)}h${f(-(2*n+1.2)*g)}Z`:`M${f(x-(m-.4)*g)} ${f(y-(n+.6)*g)}h${f((2*m-.8)*g)}v${f((2*n+1.2)*g)}h${f(-(2*m-.8)*g)}Z`;
  for(let a=-n;a<=n;a++)for(const d of [-1,1]){const k=H(s,a*3+d+40);red+=k>.35?put(a,d*m):'';pit+=k<=.35?put(a,d*m):k>.75&&!far?put(a,d*(m-1)):'';}return P('d-gap',gap)+P('d-ink',pit)+P('d-red',red);}

 /* ---------- things made of metal */
 const wob=(d,n=1,c='d-gh')=>`<g class="d-tr">${P(c,d)}</g>`;
 /* bond wire. k: 1 snapped, 2 lifted off its pad, swap: soldered to the wrong pad */
 function wire(y1,y2,k,s,swap,[g0,g1]=[.3,.72]){const e=409,z=538;
  if(k===1){const [ax,ay]=bwAt(y1,y2,g0),[bx,by]=bwAt(y1,y2,g1);return P('w',bwPart(y1,y2,0,g0)+`q9-3 9-11t-8-9`)+P('w',`M${f(bx)} ${f(by)}`+bwPart(y1,y2,g1,1).slice(1).replace(/^[^L]*/,'')+`M${f(bx)} ${f(by)}q-9-4-14 4t5 12`)+P('d-red',dot(ax+1,ay-20,3.2)+dot(bx-9,by+16,3.2));}
  if(k===2){const d=o=>`M${e} ${y1}C445 ${y1-5} 490 ${f(y2-34-o)} ${z-2} ${f(y2-15-o)}`;return `<g class="d-tr"><path class="d-gh" d="${d(8)}"/></g><g class="d-tr d-tr2"><path class="d-gh" d="${d(-6)}"/></g>`+P('w',d(0))+P('d-arc',`M${z+9} ${y2-24}q5 6 1 13M${z+15} ${y2-28}q8 10 2 21`);}
  return P('w',`M${e} ${y1}C445 ${y1-5} 495 ${y2-26} ${z} ${y2}`)+(swap?P('d-sol',melt(z,y2,13,s,11,.14))+P('d-red',melt(z,y2,9,s+1,9,.14)):'');}
 /* the same from across the bench, in the 120 x 80 drawing */
 const farWire=(y1,y2,c,swap)=>c===1?P('a-line',`M82 ${y1}q6-1 7-5M107 ${y2}q-5-2-8 2`)+P('d-red',dot(89.5,y1-5.5,2.4)+dot(98.6,y2+2.4,2.4)):c===2?P('a-line',`M82 ${y1}C89 ${y1-1} 98 ${y2-8} 106 ${y2-4}`)+`<g class="d-tr">${P('d-gh',`M82 ${y1}C89 ${y1-2} 98 ${y2-14} 106 ${y2-10}`)}</g>`:P('a-line',`M82 ${y1}C89 ${y1-1} 99 ${y2-5} 107 ${y2}`)+(swap?P('d-sol',dot(107.5,y2,3))+P('d-red',dot(107.5,y2,1.7)):'');
 /* conductor on a board. cut: one knife slot through track and board; neighbours join up into one slash */
 const slotX=y=>300-(y-180)*.28;
 function track(y,cut,loose,s){const a=slotX(y);
  if(cut)return ['trc','tr'].map(c=>P(c,`M70 ${y}H${f(a-7)}M${f(a+7)} ${y}H530`)).join('')+P('d-gap',`M${f(a+12)} ${y-19.6}L${f(a+1)} ${y+19.6}L${f(a-12)} ${y+19.6}L${f(a-1)} ${y-19.6}Z`)+P('d-edge',`M${f(a-1)} ${y-19.6}L${f(a-12)} ${y+19.6}M${f(a+12)} ${y-19.6}L${f(a+1)} ${y+19.6}`)+P('d-red',`M${f(a-5.6)} ${y-4}L${f(a-10-H(s,1)*3)} ${y-4}L${f(a-12.500)} ${y+4}L${f(a-7.8)} ${y+4}ZM${f(a+7.8)} ${y-4}L${f(a+12)} ${y-4}L${f(a+9+H(s,2)*3)} ${y+4}L${f(a+5.6)} ${y+4}Z`)+P('d-tongue',`M${f(a+10)} ${y-4}q8-3 10-12l5 2q-2 9-8 10`);
  if(loose){const d=h=>`M70 ${y}H232C262 ${y} 268 ${y-h} 300 ${y-h}S338 ${y} 368 ${y}H530`;return `<g class="d-tr"><path class="d-gh" d="M232 ${y}C262 ${y} 268 ${y-19} 300 ${y-19}S338 ${y} 368 ${y}"/></g>`+P('d-bed',`M236 ${y+3}H364`)+P('trc',d(11))+P('tr',d(11));}
  return ['trc','tr'].map(c=>P(c,`M70 ${y}H530`)).join('');}
 /* a wire soldered across. ys: lines it passes on the way and must hop over */
 function bodge(x,y1,y2,ys,s,far){const a=Math.min(y1,y2),b=Math.max(y1,y2),r=far?9:6;let d=`M${x} ${a}`;ys.filter(y=>y>a+1&&y<b-1).sort((p,q)=>p-q).forEach(y=>d+=`V${y-r}a${r} ${r} 0 0 1 0 ${2*r}`);d+=`V${b}`;const R=far?17:11;return P('d-w0',d)+P('d-w1',d)+P('d-sol',melt(x,a,R,s,11,.12)+melt(x,b,R,s+5,11,.12))+P('d-red',dot(x,a,R*.42)+dot(x,b,R*.42));}
 /* a wire soldered between two clusters */
 function jumper(a,b,c,d,s,far,cross){const q=`M${a} ${b}Q${f((a+c)/2+(b===d?0:26))} ${f((b+d)/2-40)} ${c} ${d}`,R=far?15:8;return P('d-w0',q)+P('d-w1',q)+P('d-sol',melt(a,b,R,s,10,.14)+melt(c,d,R*1.15,s+5,10,.14))+P('d-red',dot(a,b,R*.4)+dot(c,d,R*.55));}
 /* a yellow link that snapped: what is left at both ends */
 const snapped=([a,b],[c,d])=>{const m=t=>f(a+(c-a)*t)+' '+f(b+(d-b)*t),l=`M${m(0)}L${m(.42)}M${m(.6)}L${m(1)}`,h=b===d;return P('a-sigc',l)+P('a-sig',l)+P('d-redl',[.42,.6].map(t=>{const x=a+(c-a)*t,y=b+(d-b)*t;return h?`M${f(x-2)} ${y-5}l4 4-4 3 3 4`:`M${x-5} ${f(y-2)}l4 4 3-4 4 3`;}).join(''));};

 /* ---------- cracks in a chip: the drawing splits open, red inside. One hit per level, hits join up */
 function hits(x,y,w,h,level,s,i){return Array.from({length:level},(_,j)=>[x+30+(w-48)*DataEngine.hash(s+i*31+j*7),y+18+(h-54)*DataEngine.hash(s+i*17+j*3)]);}
  function cracks([x,y,w,h],level,s,i,far){const pt=hits(x,y,w,h,Math.min(level,far?3:9),s,i),sc=Math.min(1,w/130)*(far?1.6:1),W=far?4.5:1.25,G=far?5:2;let gap='',run='',hole='',red='';const inn=q=>[cl(q[0],x+3,x+w-3),cl(q[1],y+3,y+h-22)];
  /* fired ceramic: every blow knocks out one angular flake (red) and sends a few straight, kinked hairlines out of it; neighbouring blows share one */
  const arm=(q,a,b)=>{const n=q.length-1,r=k=>a+(b-a)*k/n;gap+=ribbon(q,k=>r(k)+G,k=>r(k)+G);run+=ribbon(q,r,r);};
  pt.forEach(([a,b],j)=>{const z=s+i*97+j*13,t0=H(z,0)*6.283,R=(far?13:6.5)*(.6+.4*sc);
   [0,2.7,4.4].forEach((o,k)=>{if(far&&k===2)return;let t=t0+o+(H(z,k+1)-.5)*.6,L=(k===2?22:32+H(z,k+10)*26)*sc,q=[[a,b]];for(let m=0;m<3;m++){const u=q[m],e=L*[.45,.2,.35][m];q.push(inn([u[0]+Math.cos(t)*e,u[1]+Math.sin(t)*e]));t+=(m?-1:1)*(H(z,k+20)>.5?1:-1)*(.5+H(z,k+30)*.35);}arm(q,W,.15);
    if(!far&&k<2){const o2=q[2],g=t+(H(z,k+40)>.5?.9:-.9);arm([o2,inn([o2[0]+Math.cos(g)*L*.3,o2[1]+Math.sin(g)*L*.3])],W*.5,.1);}});
   if(j){const [c,d]=pt[j-1],l=Math.hypot(c-a,d-b)||1,q=[[a,b]];[.35,.5,.8].forEach((m,k)=>{const o=(k%2?1:-1)*(3+H(z,k+70)*6);q.push(inn([a+(c-a)*m-(d-b)/l*o,b+(d-b)*m+(c-a)/l*o]));});q.push([c,d]);arm(q,W*.7,W*.7);}
   const p=Array.from({length:6},(_,k)=>{const t=k*1.047+H(z,k+80)*.7,r=R*(.65+H(z,k+90)*.6);return [a+Math.cos(t)*r,b+Math.sin(t)*r];}),poly=(m,X,Y)=>'M'+p.map(q=>`${f(a+(q[0]-a)*m+X)} ${f(b+(q[1]-b)*m+Y)}`).join('L')+'Z';
   hole+=poly(1.3,0,0);red+=poly(.86,0,0);});
  return pt.length?P('d-gap',gap)+P('d-burr',run)+P('d-hole2',hole)+P('d-red',red):'';}
 /* a pin whose joint has gone: it sits in several places at once, one ghost per level */
 function pin(cx,cy,r,level,far){let s='';for(let i=0;i<Math.min(level,5);i++){const a=i*2.4+.6,o=r*(.45+i*.16);s+=`<g class="d-tr${i%2?' d-tr2':''}">${P('d-gh',dot(cx+Math.cos(a)*o,cy+Math.sin(a)*o,r))}</g>`;}return s;}

 /* ---------- flash cells. x,y,w,h: the cell */
 const cell={
  bad(x,y,w,h,s,far){const a=x+w/2,b=y+h/2,r=far?8:4;let t='';if(!far)for(let i=0;i<3;i++){const q=i*2.1+H(s,i)*1.2,l=7+H(s,i+5)*3.500,k=q+(H(s,i+8)-.5);t+=`M${f(a)} ${f(b)}L${f(a+Math.cos(q)*l*.6)} ${f(b+Math.sin(q)*l*.6)}L${f(a+Math.cos(q)*l*.6+Math.cos(k)*l*.45)} ${f(b+Math.sin(q)*l*.6+Math.sin(k)*l*.45)}`;}return (t?P('d-crk',t):'')+P('d-burr',blob(a,b,r*1.35,s,8,.2))+P('d-red',melt(a,b,r*.82,s+1,8,.1));},
  wear(x,y,w,h,s,far){let d='',e='';const n=far?3:7;for(let i=0;i<n;i++){const o=4+(i+.4)*(h-5)/n,a=w*.08+H(s,i)*w*.3,b=w*(.6+H(s,i+9)*.32),l=`M${f(x+a)} ${f(y+o)}L${f(x+b)} ${f(y+o-3)}`;if(far||i%3===1)e+=l;else d+=l;}return (d?P('d-crk',d):'')+P(far?'d-scuff d-fat':'d-scuff',e);},
  erase(x,y,w,h,s,far){return P('d-blank',`M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`)+P('d-redc',`M${f(x+w)} ${f(y+h-(far?13:7))}v${far?13:7}h${far?-13:-7}Z`);},
  leak(x,y,w,h,s,far){const t=y+h*(.5+H(s,1)*.2),c=x+w*(.35+H(s,2)*.3);return P('d-red',`M${f(x+1)} ${f(t)}q${f(w*.25)} ${far?-5:-3} ${f(w/2-1)} 0t${f(w/2-1)} 0V${f(y+h-1)}H${f(c+3)}q0 ${far?9:6}-3 ${far?9:6}t-3 ${far?-9:-6}H${f(x+1)}Z`);}
 };
 /* a full picture torn out of the film: scraps left under its corners */
 const torn=(x,y,w,s)=>{const k=w/52,q=l=>l.map(([a,b])=>`l${f(a*k)} ${f(b*k)}`).join(''),A=[[-5,6],[-4,-3],[-5,6],[-4,-2],[-5,8],[-5,1],[-2,7]],B=[[4,-5],[5,2],[4,-7],[5,1],[3,-6]];return P('d-bedf',`M${x} ${y}h${w}v${w}h${-w}Z`)+P('d-scrap',`M${x} ${y}h${f(32*k)}${q(A)}L${x} ${f(y+27*k)}ZM${x+w} ${y+w}h${f(-24*k)}${q(B)}L${x+w} ${f(y+w-17*k)}Z`)+P('d-redl',`M${f(x+32*k)} ${y}${q(A)}M${f(x+w-24*k)} ${y+w}${q(B)}`);};

 /* ---------- cable on the bench. Gives the two halves and the frayed ends; q: cable weight as --q */
 function cable(path,q=1){const L=path.getTotalLength(),g=Math.min(13*q,L*.2),at=l=>path.getPointAtLength(l),part=(a,b)=>{let d='';for(let i=0;i<=20;i++){const p=at(a+(b-a)*i/20);d+=(i?'L':'M')+f(p.x)+' '+f(p.y);}return d;};
  const end=(l,dir,s)=>{const p=at(l),o=at(l-dir*4),a=Math.atan2(p.y-o.y,p.x-o.x);let d='',t='';[-.75,-.1,.6].forEach((k,i)=>{const r=(8+i*1.6)*q,b=a+k,c=b+(k<0?-.5:.5),sx=p.x-Math.sin(a)*(i-1)*1.900*q,sy=p.y+Math.cos(a)*(i-1)*1.900*q,mx=sx+Math.cos(a)*r*.5,my=sy+Math.sin(a)*r*.5,ex=mx+Math.cos(c)*r*.6,ey=my+Math.sin(c)*r*.6;d+=`M${f(sx)} ${f(sy)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`;t+=dot(ex,ey,1.5*q);});const n=[-Math.sin(a)*4*q,Math.cos(a)*4*q];return {d,t,face:`M${f(p.x-n[0])} ${f(p.y-n[1])}L${f(p.x+n[0])} ${f(p.y+n[1])}`};};
  const A=end(L/2-g,1),B=end(L/2+g,-1);return {d:part(0,L/2-g)+part(L/2+g,L),ends:P('d-str0',A.d+B.d)+P('d-str1',A.d+B.d)+P('d-face',A.face+B.face)};}

 /* ---------- the trace while the hand is still down: the same cells, in the same place, so nothing jumps on release */
 const trace={
  drag:(p,s,tool)=>p.length<2?'':(tool==='iron'?burn:scratch)(p,s),
  /* the iron is held still: more and more cells go, at 450 ms they overflow */
  hold(x,y,ms,s){const k=cl(ms/450,0,1);if(k>=1)return spot.bloom(x,y,s);const G=grid(),[c,r]=G.at(x,y);disc(G,c,r,1+k*2.4,'pit');disc(G,c,r,k*1.6,'red');G.put(c,r,'lit');return G.svg();}
 };
 function sensorMark(m,seed,X,Y,far=0){const s=(m.seed^seed)|0;if(m.pts){const p=Pipe.strokePts(m,seed).map(k=>[cl(X(k[0]),96,396),cl(Y(k[1]),84,284)]);return (m.k==='leak'?burn:scratch)(p,s,far)+(far?'':P('d-hit',line(p)));}
  if(m.k==='clock')return strip(81,Y(m.y),1,s,far);if(m.k==='readout'||m.k==='residue')return strip(X(m.x),m.k==='readout'?300:68.5,0,s,far);const [u,v]=Pipe.spot(m,seed);return (spot[m.k]||spot.dead)(cl(X(u),96,396),cl(Y(v),84,284),s,far);}

 /* ---------- the Damage view. a, b: packets before and after; returns how much changed */
 function diff(a,b){return b.kind==='file'||a.kind==='file'||a.width!==b.width||a.height!==b.height;}
 const COL={dark:{p:[17,17,17],k:[244,244,244]},light:{p:[255,255,255],k:[17,17,17]}};
 function counts(a,b,cells){const N=Math.max(a.bytes.length,b.bytes.length),o=new Float32Array(cells);let n=0;for(let i=0;i<cells;i++){const s=Math.floor(i*N/cells),e=Math.max(s+1,Math.floor((i+1)*N/cells));let d=0;for(let k=s;k<e;k++)if(a.bytes[k]!==b.bytes[k])d++;n+=d;o[i]=d/(e-s);}let c=0;for(let k=0;k<N;k++)if(a.bytes[k]!==b.bytes[k])c++;return {o,cnt:c,N};}
 const view={
  /* A: the print from the sensor. Ink on yellow; the damage is burned out of it: red where a little changed, white where nothing is left */
  A(c,a,b){const x=c.getContext('2d');if(diff(a,b))return cells(c,a,b);const N=b.width*b.height,im=new ImageData(b.width,b.height),d=im.data;let cnt=0;for(let i=0;i<N;i++){const j=3*i,p=a.bytes,q=b.bytes,e=Math.abs(p[j]-q[j])+Math.abs(p[j+1]-q[j+1])+Math.abs(p[j+2]-q[j+2]),v=Math.min(1,Math.pow((p[j]*.3+p[j+1]*.59+p[j+2]*.11)/255,.72)*1.1);let r=(30+225*v)*.62,g=(22+166*v)*.62,l=6;if(e){cnt++;const t=Math.min(1,e/330);if(t<.5){const k=.2+t*1.6;r=r*(1-k)+230*k;g=g*(1-k)+56*k;l=l*(1-k)+37*k;}else{const k=(t-.5)*2;r=230+25*k;g=56+199*k;l=37+218*k;}}const o=4*i;d[o]=r;d[o+1]=g;d[o+2]=l;d[o+3]=255;}c.width=b.width;c.height=b.height;x.putImageData(im,0,0);return {cnt,N,unit:'pixels'};},
  /* C: relief: one line per strip of the picture, pushed up by how much changed there. The picture itself lies
     underneath as a faint print, in register with the lines, so you can see where in it a peak stands */
  C(c,a,b,th){const f0=diff(a,b),C=COL[th]||COL.dark,R=f0?40:58,M=300,W=900,Hh=600,top=40,st=(Hh-top-8)/R,g=new Float32Array(R*M);let cnt=0,N;const print=cv(M,f0?R:200),pi=print.getContext('2d'),im=pi.createImageData(print.width,print.height),d=im.data,ink=(o,v)=>{for(let k=0;k<3;k++)d[o+k]=C.p[k]+(C.k[k]-C.p[k])*v;d[o+3]=255;};
   if(f0){const r=counts(a,b,R*M);g.set(r.o);cnt=r.cnt;N=r.N;for(let i=0;i<R*M;i++)ink(4*i,(b.bytes[Math.floor(i*N/(R*M))]||0)/255*.2);}
   else{const w=b.width,h=b.height,p=a.bytes,q=b.bytes,n=new Uint16Array(R*M),col=new Uint16Array(w);N=w*h;for(let x=0;x<w;x++)col[x]=x*M/w|0;
    for(let y=0,j=0;y<h;y++){const r=(y*R/h|0)*M;for(let x=0;x<w;x++,j+=3){const e=Math.abs(p[j]-q[j])+Math.abs(p[j+1]-q[j+1])+Math.abs(p[j+2]-q[j+2]),z=r+col[x];n[z]++;if(e){cnt++;g[z]+=e/380;}}}for(let i=0;i<g.length;i++)g[i]/=n[i]||1;
    for(let y=0;y<200;y++)for(let x=0;x<M;x++){const j=3*((y*h/200|0)*w+(x*w/M|0));ink(4*(y*M+x),(p[j]*.3+p[j+1]*.59+p[j+2]*.11)/255*(th==='light'?-.34:.34)+(th==='light'?.36:0));}}
   pi.putImageData(im,0,0);
   c.width=W;c.height=Hh;const x=c.getContext('2d'),under=cv(W,Hh),u=under.getContext('2d');u.fillStyle=`rgb(${C.p})`;u.fillRect(0,0,W,Hh);u.imageSmoothingEnabled=!f0;u.drawImage(print,0,top+st*.3,W,Hh-top-8);x.drawImage(under,0,0);
   /* a peak hides the lines behind it, but not the print */
   const fill=x.createPattern(under,'no-repeat');x.lineJoin='round';
   for(let r=0;r<R;r++){const y0=top+(r+.8)*st,Y=i=>y0-Math.min(1,g[r*M+i])*st*3.6;let hot=0;for(let i=0;i<M;i++)if(g[r*M+i]>.02)hot=1;
    x.beginPath();x.moveTo(0,y0);if(hot)for(let i=0;i<M;i++)x.lineTo((i+.5)*W/M,Y(i));x.lineTo(W,y0);if(hot){x.fillStyle=fill;x.fill();}x.lineWidth=1.1;x.strokeStyle=`rgba(${C.k},.5)`;x.stroke();if(!hot)continue;
    x.beginPath();let on=0;for(let i=0;i<M;i++){if(g[r*M+i]>.02){x[on?'lineTo':'moveTo']((i+.5)*W/M,Y(i));on=1;}else on=0;}x.lineWidth=2;x.strokeStyle='#e63825';x.stroke();}
   return {cnt,N,unit:f0?'file bytes':'pixels'};}
 };
 /* the file laid out as the cells of the flash chip, same order, same count */
 function cells(c,a,b){const FC=28,FR=13,sx=6,sy=6,{o,cnt,N}=counts(a,b,FC*FR*sx*sy),W=c.width=952,Hh=c.height=624,x=c.getContext('2d'),cw=W/FC,ch=Hh/FR;x.fillStyle='#111';x.fillRect(0,0,W,Hh);const pw=(cw-6)/sx,ph=(ch-8)/sy;for(let i=0;i<FC*FR;i++){const X=(i%FC)*cw+2,Y=Math.floor(i/FC)*ch+2;x.fillStyle=i<2?'#ffbc00':'#7d5d00';x.fillRect(X,Y,cw-3,ch-3);for(let k=0;k<sx*sy;k++){const v=o[i*sx*sy+k];if(!v)continue;x.fillStyle=v>.6?'#fff':'#e63825';x.fillRect(X+1.500+(k%sx)*pw,Y+2.5+Math.floor(k/sx)*ph,pw+.3,ph+.3);}}return {cnt,N,unit:'file bytes'};}
 const cv=(w,h)=>new OffscreenCanvas(w,h);
 return {scratch,burn,spot,strip,wire,farWire,track,bodge,jumper,snapped,cracks,pin,cell,torn,cable,trace,sensorMark,view,slotX,dot};
})();

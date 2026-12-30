/* How damage looks. Pure functions: data in, SVG text out.
   Rules: the material changes first (a groove, a hole, a torn end), red only shows where it was opened, and only a little.
   What is loose is plain yellow. Nothing moves.
   No filters, no blur, no clip paths, no ids. Units are those of the near drawings (600 x 400). */
const Dmg=(function(){
 const H=(s,k)=>Bytes.hash(((s|0)+Math.imul(k+1,0x9e3779b1))|0),f=v=>(Math.round(v*10)/10)+'',cl=(n,a,b)=>Math.max(a,Math.min(b,n));
 const P=(c,d)=>`<path class="${c}" d="${d}"/>`;
 /* a closed shape of changing width around a line. wl, wr: width to the left and right at point i */
 function ribbon(p,wl,wr,dx=0,dy=0){const a=[],b=[],n=p.length;for(let i=0;i<n;i++){const u=p[Math.max(0,i-1)],v=p[Math.min(n-1,i+1)];let x=v[0]-u[0],y=v[1]-u[1];const l=Math.hypot(x,y)||1;x/=l;y/=l;a.push(f(p[i][0]-y*wl(i)+dx)+' '+f(p[i][1]+x*wl(i)+dy));b.push(f(p[i][0]+y*wr(i)+dx)+' '+f(p[i][1]-x*wr(i)+dy));}return 'M'+a.join('L')+'L'+b.reverse().join('L')+'Z';}
 const line=p=>'M'+p.map(q=>f(q[0])+' '+f(q[1])).join('L');
 const dot=(x,y,r)=>`M${f(x-r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2*r)} 0Z`;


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

 /* a full picture torn out of the film: scraps left under its corners */
 const torn=(x,y,w,s)=>{const k=w/52,q=l=>l.map(([a,b])=>`l${f(a*k)} ${f(b*k)}`).join(''),A=[[-5,6],[-4,-3],[-5,6],[-4,-2],[-5,8],[-5,1],[-2,7]],B=[[4,-5],[5,2],[4,-7],[5,1],[3,-6]];return P('d-bedf',`M${x} ${y}h${w}v${w}h${-w}Z`)+P('d-scrap',`M${x} ${y}h${f(32*k)}${q(A)}L${x} ${f(y+27*k)}ZM${x+w} ${y+w}h${f(-24*k)}${q(B)}L${x+w} ${f(y+w-17*k)}Z`)+P('d-redl',`M${f(x+32*k)} ${y}${q(A)}M${f(x+w-24*k)} ${y+w}${q(B)}`);};

 /* ---------- anything that is cut: a clean black end cap with red strands standing out of it, the same for
    cables, bond wires and bit lines. An end is [x, y, the angle it points in]; q: its weight */
 function fray([x,y,a],q){let d='';[-.45,.35].forEach((k,i)=>{const r=(7+i*1.4)*q,b=a+k,c=b+(k<0?-.5:.5),o=(i-.5)*2.2*q,sx=x-Math.sin(a)*o,sy=y+Math.cos(a)*o,mx=sx+Math.cos(a)*r*.5,my=sy+Math.sin(a)*r*.5;d+=`M${f(sx)} ${f(sy)}Q${f(mx)} ${f(my)} ${f(mx+Math.cos(c)*r*.6)} ${f(my+Math.sin(c)*r*.6)}`;});const u=-Math.sin(a)*4*q,v=Math.cos(a)*4*q;return {d,face:`M${f(x-u)} ${f(y-v)}L${f(x+u)} ${f(y+v)}`};}
 const strands=(l,q)=>{const e=l.map(p=>fray(p,q)),d=e.map(k=>k.d).join('');return P('d-str0',d)+P('d-str1',d)+P('d-face',e.map(k=>k.face).join(''));};
 const cutEnds=(l,q)=>`<g style="--q:${q}">${strands(l,q)}</g>`;

 /* marks on the sensor seen from across the bench: a hairline and a soft stroke, no square pixels */
 const sensorMark=(m,seed,X,Y)=>{const p=m.pts.map(q=>[X(q[0]),Y(q[1])]),l='M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+(p.length<2?'l3-2':'');
 if(m.k==='leak')return [[34,.18],[20,.35],[8,1]].map(([w,o])=>`<path class="d-hot" d="${l}" style="stroke-width:${w}px;opacity:${o};vector-effect:none"/>`).join('');
 return `<path d="${l}" style="fill:none;stroke:#111;stroke-width:4px;stroke-linejoin:round;vector-effect:none"/>`;};

 return {loose,wire,farWire,track,bodge,jumper,snapped,cracks,pin,torn,sensorMark,dot,cutEnds};
})();

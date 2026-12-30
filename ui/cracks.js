/* The damage look of all 16 parts. The thing itself breaks: straight fractures run from edge to edge, the pieces part, and the drawing on
   them breaks with them. Pure: data in, SVG text out. The same spot, seed and step always break the same way, a further step only adds to it.
   Where a spot sits is read out of the drawing (SPOTS below: a data-h group, or the largest screen), so a redrawn part needs no new numbers.

   Crack.open(part, drawing, state, opts)   an opened part with its damage
     drawing  inside of NAME-open.svg          state  {spot: step}, steps as in Crack.spots
     opts     seeds {spot: number}, marks (sensor), still: true for a picture without anything to click, only: which spots can break, ends: Dmg.cutEnds of the app, for cut lines
   Crack.spots(part, drawing)               [{key, name, steps, ...}]
   Crack.small(part, drawing, damaged)      a small part. Damaged, a small chip is broken off a corner, always the same one
   Crack.stone(points, seed), Crack.heat(points, seed)   marks on the sensor: a stroke, or one point for a short click
   What is broken is really cut out of the drawing, never painted over: the bench behind it can have any colour or be see-through */
const Crack=(function(){
 const H=(s,k)=>{let n=((s|0)+Math.imul(k+1,0x9e3779b1))|0;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296;};
 const f=v=>+v.toFixed(2),D=(p,z)=>'M'+p.map(q=>f(q[0])+' '+f(q[1])).join('L')+(z?'Z':'');
 const box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],disc=(x,y,r,n=48)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i/n*2*Math.PI),y+r*Math.sin(i/n*2*Math.PI)]);
 const area=p=>Math.abs(p.reduce((a,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-u*y;},0)/2);
 const mid=p=>{let a=0,x=0,y=0;p.forEach(([q,r],i)=>{const [u,v]=p[(i+1)%p.length],c=q*v-u*r;a+=c;x+=(q+u)*c;y+=(r+v)*c;});return [x/3/a,y/3/a];};
 const inside=(p,[x,y])=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[u,v]=p[j];if(b>y!==v>y&&x<(u-a)*(y-b)/(v-b)+a)c=!c;}return c;};
 /* where a ray first meets the outline: {i: edge, p: point, t: distance} */
 const hit=(p,[x,y],a)=>{const c=Math.cos(a),s=Math.sin(a);let b=null;p.forEach(([u,v],i)=>{const [m,n]=p[(i+1)%p.length],ex=m-u,ey=n-v,d=c*ey-s*ex;if(Math.abs(d)<1e-9)return;const t=((u-x)*ey-(v-y)*ex)/d,k=((u-x)*s-(v-y)*c)/d;if(t>.01&&k>=0&&k<=1&&(!b||t<b.t))b={i,p:[x+c*t,y+s*t],t};});return b;};
 /* cuts an outline in two along a line from edge a to edge b */
 function cut(p,a,b,line){const n=p.length,go=(i,j,A,B)=>{const o=[A];let k=i;do{k=(k+1)%n;o.push(p[k]);}while(k!==j);o.push(B);return o;};
  if(a.i===b.i)return null;const L=line.slice(1,-1);return [go(a.i,b.i,a.p,b.p).concat(L.slice().reverse()),go(b.i,a.i,b.p,a.p).concat(L)];}
 /* a brittle fracture: long and straight, with one or two small kinks */
 const kink=(A,B,s,k)=>{const n=[-(B[1]-A[1]),B[0]-A[0]],o=[A],u=.22+.2*H(s,k),v=.58+.24*H(s,k+1),j=(H(s,k+2)-.5)*.15;[[u,j],[v,-j*(.4+H(s,k+3)*.7)]].forEach(([t,w])=>o.push([A[0]+(B[0]-A[0])*t+n[0]*w,A[1]+(B[1]-A[1])*t+n[1]*w]));o.push(B);return o;};
 /* looks through a few fractures and takes the one whose smaller side comes closest to the wanted share */
 /* a fracture goes round a word, never through it. A point of a word is [x, y, which word] */
 const torn=(p,w)=>{const on={};return w.some(z=>{const i=inside(p,z),k=on[z[2]];on[z[2]]=i;return k!=null&&k!==i;});};
 function split(p,starts,want,s,k,short,keep=[],word=keep){word=word.filter(z=>inside(p,z));let best=null;const all=area(p);for(let q=0;q<240;q++){const c=starts[Math.floor(H(s,k+q*7)*starts.length)],a=H(s,k+q*7+1)*6.283;let A,B;
   if(c.edge){A=c.edge(p);B=hit(p,[A.p[0]+Math.cos(a)*.05,A.p[1]+Math.sin(a)*.05],a);if(!inside(p,[A.p[0]+Math.cos(a)*.6,A.p[1]+Math.sin(a)*.6]))continue;}else{A=hit(p,c,a);B=hit(p,c,a+Math.PI);}
   if(!A||!B||A.i===B.i)continue;const line=kink(A.p,B.p,s,k+q*7+2);
   const ok=line.every((r,i)=>{if(!i)return true;const m=line[i-1];return [.25,.5,.75].every(t=>inside(p,[m[0]+(r[0]-m[0])*t,m[1]+(r[1]-m[1])*t]));});if(!ok)continue;
   const two=cut(p,A,B,line);if(!two)continue;const m=Math.min(area(two[0]),area(two[1]))/all,least=area(two[0])<area(two[1])?two[0]:two[1],len=Math.hypot(A.p[0]-B.p[0],A.p[1]-B.p[1]),e=Math.abs(m-want)+.16*Math.max(0,len/short-1)+(c.edge?0:.1*H(s,k+q*7+6))+(keep.some(z=>inside(least,z))?1:0)+(torn(two[0],word)?1:0);if(!best||e<best.e)best={e,two,line};}
  return best;}
 /* a place in the middle of an earlier fracture, from where the next one runs */
 const on=(l,t)=>{const i=Math.min(l.length-2,Math.floor(t*(l.length-1))),u=t*(l.length-1)-i,P=[l[i][0]+(l[i+1][0]-l[i][0])*u,l[i][1]+(l[i+1][1]-l[i][1])*u];return {edge:p=>{let b=null;p.forEach(([x,y],k)=>{const [m,n]=p[(k+1)%p.length],ex=m-x,ey=n-y,L=ex*ex+ey*ey||1,t=Math.max(0,Math.min(1,((P[0]-x)*ex+(P[1]-y)*ey)/L)),q=[x+ex*t,y+ey*t],d=Math.hypot(q[0]-P[0],q[1]-P[1]);if(!b||d<b.d)b={i:k,p:q,d};});return b;}};};
 /* {pieces: [{p, gone}], lines: [fracture, ...]} */
 function plan(shape,level,s,keep=[]){const xs=shape.map(q=>q[0]),ys=shape.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,c=[x+w*(.4+.2*H(s,1)),y+h*(.4+.2*H(s,2))],short=Math.min(w,h);let P=[{p:shape}],lines=[];
  if(level>0){const a=split(shape,[c],.42,s,10,short,[],keep);if(a){P=a.two.map(p=>({p}));lines.push(a.line);}}
  if(level>1&&lines[0]){P.sort((a,b)=>area(b.p)-area(a.p));const a=split(P[0].p,[.35,.5,.65].map(t=>on(lines[0],t)),.4,s,900,short,[],keep);if(a){P=[...a.two.map(p=>({p})),P[1]];lines.push(a.line);}}
  if(level>2&&lines[1]){P.sort((a,b)=>area(b.p)-area(a.p));const T=area(shape);let b=null;P.forEach((q,i)=>{const a=split(q.p,lines.flatMap(l=>[.2,.4,.6,.8].map(t=>on(l,t))),.12*T/area(q.p),s,1800+i*500,short,keep);if(a&&(!b||a.e<b.a.e))b={a,i};});
   if(b){const [u,v]=b.a.two.sort((m,n)=>area(n)-area(m));P=P.filter((_,i)=>i!==b.i).concat({p:u,raw:b.a.line},{p:v,gone:true});lines.push(b.a.line);}}
  return {pieces:P,lines,c:[x+w/2,y+h/2],size:Math.min(w,h)};}
 /* the same piece of glass always breaks the same way, so it is worked out only once */
 const known=new Map(),planned=(shape,level,s,keep=[])=>{const k=D(shape)+level+' '+s+' '+keep.join();let v=known.get(k);if(!v){if(known.size>1500)known.clear();known.set(k,v=plan(shape,level,s,keep));}return v;};
 /* ---------- a piece carries only what lies on it. Every leaf of the drawing gets the box it needs, generously; whatever is turned, masked or not understood stays */
 function reach(d){let x=0,y=0,X=1e9,Y=1e9,U=-1e9,V=-1e9,sx=0,sy=0;const at=(a,b)=>{X=Math.min(X,a);Y=Math.min(Y,b);U=Math.max(U,a);V=Math.max(V,b);};
  for(const m of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)){const c=m[1],C=c.toUpperCase(),n=(m[2].match(/-?(?:\d*\.\d+|\d+\.?)/g)||[]).map(Number),r=c!==C,step={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0}[C];if(step===undefined)return null;if(C==='Z'){x=sx;y=sy;continue;}
   if(n.length%step)return null;/* numbers written without a gap */
   for(let i=0;i<n.length;i+=step){const ox=r?x:0,oy=r?y:0;if(C==='H'){x=ox+n[i];at(x,y);}else if(C==='V'){y=oy+n[i];at(x,y);}else if(C==='A'){const R=2*Math.max(n[i],n[i+1]);at(x-R,y-R);at(x+R,y+R);x=ox+n[i+5];y=oy+n[i+6];at(x-R,y-R);at(x+R,y+R);}
    else{for(let k=0;k<step;k+=2)at(ox+n[i+k],oy+n[i+k+1]);x=ox+n[i+step-2];y=oy+n[i+step-1];if(C==='M'&&!i){sx=x;sy=y;}}}}
  return [X,Y,U,V];}
 const DOTS=/^(?:M-?[\d.]+ -?[\d.]+h3v3h-3z)+$/;
 let leavesOf='',leavesAre=null;
 function leaves(t){if(t===leavesOf)return leavesAre;const l=[],st=[[0,0,0]];
  for(const m of t.matchAll(/<text[^>]*>[^<]*<\/text>|<\/\w+>|<[^>]*>|[^<]+/g)){const q=m[0],[a,b,fix]=st[st.length-1];if(q.startsWith('</')){st.pop();l.push([q]);continue;}
   const tr=(q.match(/ transform="([^"]*)"/)||[])[1],mv=tr&&tr.match(/^translate\((-?[\d.]+)[ ,]+(-?[\d.]+)\)$/);
   if(/^<\w+[^>]*[^/]>$|^<g>$/.test(q)&&!q.startsWith('<text')){st.push([a+(mv?+mv[1]:0),b+(mv?+mv[2]:0),fix||tr&&!mv||!/^<g[ >]/.test(q)||/ (mask|clip-path|filter)=/.test(q)]);l.push([q]);continue;}
   if(fix||tr||!q.startsWith('<')){l.push([q]);continue;}
   let r=null;if(/^<(rect|image)/.test(q)){const x=num(q,'x'),y=num(q,'y');r=[x,y,x+num(q,'width'),y+num(q,'height')];}else if(q.startsWith('<circle')){const x=num(q,'cx'),y=num(q,'cy'),k=num(q,'r');r=[x-k,y-k,x+k,y+k];}
   else if(q.startsWith('<text')){const x=num(q,'x'),y=num(q,'y'),w=q.replace(/<[^>]*>/g,'').length*13;r=[x-w,y-22,x+w,y+10];}
   else if(q.startsWith('<path')){const d=(q.match(/ d="([^"]*)"/)||[])[1]||'';if(DOTS.test(d)){l.push([q,null,d.match(/M[^M]+/g).map(z=>{const [,x,y]=z.match(/M(-?[\d.]+) (-?[\d.]+)/);return [z,+x+a,+y+b];}),d]);continue;}r=d&&reach(d);}
   l.push(r?[q,[r[0]+a-4,r[1]+b-4,r[2]+a+4,r[3]+b+4]]:[q]);}
  leavesOf=t;return leavesAre=l;}
 function under(t,p){const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),X=Math.max(...xs),Y=Math.max(...ys);let o='';
  for(const [q,r,dots,d] of leaves(t)){if(dots){const k=dots.filter(z=>z[1]<X+4&&z[1]>x-7&&z[2]<Y+4&&z[2]>y-7);if(k.length)o+=q.replace(d,k.map(z=>z[0]).join(''));}else if(!r||r[0]<X&&r[2]>x&&r[1]<Y&&r[3]>y)o+=q;}
  for(let a='';a!==o;){a=o;o=o.replace(/<g[^>]*><\/g>/g,'');}return o;}
 let uid=0;
 /* a bare line that snapped: its ends hang apart */
 function snap(a){const {shape,content,level,line}=a;const xs=shape.map(q=>q[0]),ys=shape.map(q=>q[1]),x=Math.min(...xs),X=Math.max(...xs),y=Math.min(...ys)-9,Y=Math.max(...ys)+9,C=line.slice(0,Math.min(level,2)).sort((a,b)=>a-b),k=[0,3,4,4.5][level],gap=[0,3,4,5][level];let o='';
  const E=[x-9,...C,X+9];for(let i=0;i<E.length-1;i++){if(level===3&&i===1)continue;const id='ck'+(++uid),l=i?4:0,q=i<E.length-2?4:0;/* slanted ends */o+=`<g transform="translate(0 ${f(i===1&&level<3?k:i?-k:0)})"><clipPath id="${id}"><path d="M${f(E[i]+(i?gap:0)+l)} ${y}L${f(E[i+1]-(q?gap:0)+q)} ${y}L${f(E[i+1]-(q?gap:0)-q)} ${Y}L${f(E[i]+(i?gap:0)-l)} ${Y}Z"/></clipPath><g clip-path="url(#${id})">${content}</g>${level===3?`<path class="ck-raw" d="${(a.ends||[]).map(v=>{const x=i?E[i]+gap:E[i+1]-gap;return `M${f(x-1.5)} ${v-4.5}l3 9`;}).join('')}"/>`:''}</g>`;}
  return `<g class="ck">${o}</g>`;}
 function svg(a){const {shape,content,level,seed=1}=a;if(!level)return '';if(a.line)return snap(a);
  const q=planned(shape,level,seed,a.keep),plain=(content.match(/^<g[^>]*><rect class="(\w+)"[^>]*\/><\/g>$/)||[])[1],amt=Math.min(6,Math.max(1.5,q.size*[0,.02,.032,.045][level])),turn=[0,.5,1,1.5][level];
  let o='';
  q.pieces.forEach((e,i)=>{if(e.gone)return;const m=mid(e.p),d=[m[0]-q.c[0],m[1]-q.c[1]],L=Math.hypot(...d)||1,id='ck'+(++uid),r=turn*(H(seed,300+i)>.5?1:-1)*(.5+.5*H(seed,320+i));
   o+=`<g transform="translate(${f(d[0]/L*amt)} ${f(d[1]/L*amt)}) rotate(${f(r)} ${f(m[0])} ${f(m[1])})">${plain?`<path class="${plain}" style="stroke:none" d="${D(e.p,1)}"/>`:`<clipPath id="${id}"><path d="${D(e.p,1)}"/></clipPath><g clip-path="url(#${id})">${under(content,e.p)}</g>`}<path class="ck-edge" d="${D(e.p,1)}"/>${e.raw?`<path class="ck-raw" d="${D(e.raw)}"/>`:''}</g>`;});
  return `<g class="ck">${o}</g>`;}
 /* ---------- where the spots are ---------- */
 const num=(t,k)=>+((t.match(new RegExp('[ "]'+k+'="(-?[\\d.]+)"'))||[])[1]||0);
 const group=(d,h)=>{const i=d.indexOf(`<g data-h="${h}">`);if(i<0)return '';let k=i,n=0;const re=/<g[ >]|<\/g>/g;re.lastIndex=i;for(let m;m=re.exec(d);){n+=m[0]==='</g>'?-1:1;if(!n){k=re.lastIndex;break;}}return d.slice(i,k);};
 const shift=d=>{const m=d.match(/^<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)">/);return m?[+m[1],+m[2]]:[0,0];};
 const faces=t=>(t.match(/<rect[^>]*>|<circle[^>]*>/g)||[]).map(m=>{const r=num(m,'r'),c=m.startsWith('<c');return {c,cls:(m.match(/class="(\w+)/)||[])[1],x:c?num(m,'cx'):num(m,'x'),y:c?num(m,'cy'):num(m,'y'),w:c?2*r:num(m,'width'),h:c?2*r:num(m,'height')};}).sort((a,b)=>b.w*b.h-a.w*a.h);
 const outline=(q,[a,b])=>q.c?disc(q.x+a,q.y+b,q.w/2):box(q.x+a,q.y+b,q.w,q.h);
 /* points along every word that stands on a shape */
 const words=(d,p,[a,b])=>[...d.matchAll(/<text class="([^"]*)"[^>]*?>([^<]*)</g)].flatMap((m,g)=>{const n=m[2].replace(/&\w+;/g,'&').length,w=n*7.2,x=num(m[0],'x')+a-(/ m/.test(m[1])?w/2:/ e/.test(m[1])?w:0),y=num(m[0],'y')+b-4;return Array.from({length:n+1},(_,i)=>[x+i*7.2,y,g]);}).filter(z=>inside(p,z));
 /* h: data-h of the spot. screen: the n-th largest screen that is in no such group. cls: which face of the group. steps: 3 unless said */
 const SPOTS={sensor:[],clock:[['crystal','Crystal'],['sync','Sync line']],adc:[['hold','Sample & hold'],['reference','Reference pin']],bus:[],processor:[['chroma','Chroma']],
  video:[['A','Picture A',{at:[3]}],['B','Picture B',{at:[3]}]],buffer:[['residual','Old charge'],['overflow','Address wrap',{line:[195,279]}],['write','Write pin',{cls:'y'}]],
  flash:[['address','Address pins',{pins:1}],['write','Write pin',{cls:'y'}]],fat:[],osc:[['screen','Screen',{screen:0}]],delay:[['screen','Screen',{screen:0}]],filter:[['screen','Screen',{screen:0}]],
  distortion:[['screen','Screen',{screen:0}]],bitcrusher:[['screen','Screen',{screen:0}],['steps','Steps',{screen:1}]],sampler:[['screen','Wave',{screen:0}]],mixer:[['yours','Yours'],['next','Next']]};
 /* handles that stay whole and usable on a broken screen */
 const HANDLES={filter:/^band/,sampler:/^(from|to)$/,distortion:/^drive$/,buffer:/^overflow$/};
 /* cells and blocks: many alike. A cell is worn, worn twice, pierced, empty. A block is hit once */
 const MANY={flash:[/<g data-h="(cell\d+)">/g,'Cell',[1,2,3,'empty']],fat:[/<g data-h="(clu\d+)">/g,'Cluster',[2]]};
 const LINES={bus:/<g data-h="(line\d)">/g,sensor:/<g data-h="(wire\w+)">/g};
 function spots(part,d){const o=shift(d),l=[];
  (SPOTS[part]||[]).forEach(([key,name,q={}])=>{const at=q.at||[1,2,3];let items;
   if(q.pins){const p=faces(d.replace(/<g data-h[\s\S]*/,'')).filter(e=>e.cls==='i').sort((a,b)=>a.y-b.y).filter((_,i)=>i%2===0);items=[[p[1],[1,1,3]],[p[3],[0,1,1]],[p[2],[0,0,1]]].filter(e=>e[0]).map(([e,at])=>({shape:outline(e,o),at}));}
   else if(q.line){const g=group(d,key),y=+(g.match(/M38 (\d+)H562/)||[])[1],u=(g.match(/M(\d+) \d+V(\d+)H38V\d+/)||[]);if(!y||!u[2])return;items=[{shape:box(26,u[2]-8,542,y-u[2]+20),line:q.line,ends:[+u[2],y],bold:`M38 ${y}H562`+u[0],at}];}
   else{let e;if(q.screen!=null){let bare=d;for(const m of d.matchAll(/<g data-h="[^"]+">/g))bare=bare.replace(group(d,m[0].slice(11,-2)),'');e=faces(bare).filter(e=>e.cls==='s'&&!e.c)[q.screen];}else{const f=faces(group(d,key));e=f.find(e=>e.cls===(q.cls||'s'));}
    if(!e)return;const shape=outline(e,o);items=[{shape,keep:words(d,shape,o),at}];}
   l.push({key,name,steps:at.length,items});});
  const m=MANY[part];if(m)for(const k of d.matchAll(m[0])){const g=group(d,k[1]),e=faces(g)[0];l.push({key:k[1],name:m[1]+' '+(+k[1].match(/\d+/)[0]+1),steps:m[2].length,many:1,items:[{shape:outline(e,o),at:m[2],own:g}]});}
  if(LINES[part])for(const k of d.matchAll(LINES[part]))l.push({key:k[1],name:(part==='bus'?'Line ':'Wire ')+k[1].slice(4),steps:2,wire:1});
  return l;}
 /* ---------- an opened part ---------- */
 const wider=(p,g=1.4)=>{const a=p.map(q=>q[0]),b=p.map(q=>q[1]),x=Math.min(...a),y=Math.min(...b),w=Math.max(...a)-x,h=Math.max(...b)-y,u=x+w/2,v=y+h/2;return p.map(([q,r])=>[u+(q-u)*(1+2*g/w),v+(r-v)*(1+2*g/h)]);};
 const hash=t=>[...t].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619),2166136261)>>>0;
 const without=(d,holes)=>{const id='ck'+(++uid);return `<clipPath id="${id}"><path clip-rule="evenodd" d="M-60 -60H700V460H-60Z${holes.join('')}"/></clipPath><g clip-path="url(#${id})">${d}</g>`;};
 /* the pieces show the drawing once more, but only the drawing below them has controls */
 const deaf=t=>t.replace(/<g data-h="[^"]+">/g,'<g>');
 function open(part,drawing,state={},{seeds={},marks=[],still,ends,only}={}){let d=drawing,over='';
  if(HANDLES[part]&&Object.values(state).some(Boolean))for(const m of [...d.matchAll(/<g data-h="([^"]+)">/g)])if(HANDLES[part].test(m[1])){const g=group(d,m[1]),i=g.indexOf('<rect');if(!g||i<0||over.includes(g.slice(i)))continue;over+=`<g data-h="${m[1]}">`+g.slice(i);d=d.replace(g,g.slice(0,i)+'</g>');}
  const [ox,oy]=shift(drawing);if(ox||oy)over=over&&`<g transform="translate(${ox} ${oy})">${over}</g>`;
  const list=spots(part,drawing).filter(s=>!only||only(s.key)),holes=[];let top='';
  list.forEach(s=>{const n=Math.min(state[s.key]||0,s.steps),tag=(c,hit)=>still?`<g>${c}</g>`:`<g class="ck-spot" data-spot="${s.key}" tabindex="${s.many?-1:0}" role="button" aria-label="${s.name}, step ${n} of ${s.steps}">${c}${hit}</g>`;
   if(s.wire){const g=group(drawing,s.key),m=g.match(/<path class="y?l" d="([^"]+)"\/>/);if(!m)return;const q=m[1].match(/-?[\d.]+/g).map(Number),bus=part==='bus',/* on a bent wire the break lies near its source, clear of the socket in the middle */on=t=>[0,1].map(i=>(1-t)**3*q[i]+3*t*(1-t)**2*q[i+2]+3*t*t*(1-t)*q[i+4]+t**3*q[i+6]),A=bus?[134,q[1]]:on(.17),B=bus?[166,q[1]]:on(.36),slope=Math.atan2(B[1]-A[1],B[0]-A[0]),h=bus?13:10;let c='';
    /* cut: a gap with frayed ends. Loose: one end has slipped out and hangs beside the other */
    if(n){const id='ck'+(++uid);d=d.replace(m[0],`<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="380"><path d="M0 0H600V380H0Z${D([[A[0],A[1]-60],[B[0],B[1]-60],[B[0],B[1]+60],[A[0],A[1]+60]],1)}" style="fill:#fff;stroke:none;fill-rule:evenodd"/></mask><g mask="url(#${id})">${m[0]}</g>`);if(n===2)c=`<path class="l" d="${D([B,[A[0]+5,A[1]+h]])}"/><path class="ck-raw" d="${D([[A[0]+9,A[1]+h+(B[1]-A[1]-h)*4/(B[0]-A[0]-5)],[A[0]+5,A[1]+h]])}"/>`;else if(ends)c=ends([[...A,slope],[...B,slope+Math.PI]],bus?1.05:.85);}
    top+=tag(c+`<path class="ck-bold" d="${m[1]}"/>`,`<path class="ck-line" d="${m[1]}"/>`+(bus?`<path class="ck-line wide" d="${m[1].replace(/L/g,'M')}"/>`:''));return;}
   let c='';s.items.forEach((e,i)=>{const level=n?e.at[n-1]:0,b=e.bold?`<path class="ck-bold" d="${e.bold}"/>`:'';if(!level){c+=b||`<path class="ck-bold" d="${D(e.shape,1)}"/>`;return;}
    holes.push(D(e.line?e.shape:wider(e.shape),1));if(level==='empty'){c+=`<path class="ck-empty" d="${D(e.shape,1)}"/><path class="ck-bold" d="${D(e.shape,1)}"/>`;return;}
    c+=svg({...e,content:deaf(e.own||d)+(e.own?'':b),level,seed:(seeds[s.key]??SEED[part+'.'+s.key]??hash(part+s.key))+i*31});});
   top+=tag(c,`<path class="ck-hit" d="${s.items.map(e=>D(e.shape,1)).join('')}"/>`);});
  marks.map((m,i)=>[m,i]).sort(([a],[b])=>(b.k==='heat')-(a.k==='heat')).forEach(([m,i])=>{const q=(m.k==='heat'?heat:stone)(m.pts,m.seed);holes.push(q.hole);top+=`<g class="ck-mark" data-mark="${i}">${q.svg}</g>`;});
  /* a mask, so that holes may touch */
  let b=d;  if(holes.length){const id='ck'+(++uid);b=`<mask id="${id}" maskUnits="userSpaceOnUse" x="-60" y="-60" width="760" height="520"><path d="M-60 -60H700V460H-60Z" style="fill:#fff;stroke:none"/><path d="${holes.join('')}" style="fill:#000;stroke:none"/></mask><g mask="url(#${id})">${d}</g>`;}
  return b+top+over;}
 /* ---------- the sensor ---------- */
 const FIELD=[97,85,395,283],hold=([x,y])=>[Math.max(FIELD[0],Math.min(FIELD[2],x)),Math.max(FIELD[1],Math.min(FIELD[3],y))];
 /* stone: the surface breaks along the stroke. A short click knocks out a splinter */
 function stone(pts,seed){pts=pts.map(hold);const len=pts.reduce((a,p,i)=>i?a+Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0,0);
  if(len<8){const [x,y]=pts[0],a=H(seed,1)*6.28,p=[0,1.9,3.6,4.9].map((t,i)=>hold([x+Math.cos(a+t)*(8+6*H(seed,i+2)),y+Math.sin(a+t)*(8+6*H(seed,i+2))]));return {hole:D(p,1),svg:`<path class="ck-edge" d="${D(p,1)}"/><path class="ck-raw" d="${D(p.slice(0,3))}"/>`};}
  const l=[pts[0]];let run=0,want=20+16*H(seed,40);pts.forEach((p,i)=>{if(!i)return;run+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]);if(run>=want&&i<pts.length-1){const k=l.length;l.push(hold([p[0]+(H(seed,60+k)-.5)*7,p[1]+(H(seed,90+k)-.5)*7]));run=0;want=20+20*H(seed,41+k);}});l.push(pts[pts.length-1]);
  const side=k=>l.map((p,i)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,w=i&&i<l.length-1?k*2.2:0;return [p[0]-(b[1]-a[1])/L*w,p[1]+(b[0]-a[0])/L*w];});
  if(l.length===2)l.splice(1,0,[(l[0][0]+l[1][0])/2+2,(l[0][1]+l[1][1])/2-2]);const p=side(1).concat(side(-1).slice(1,-1).reverse());return {hole:D(p,1),svg:`<path class="ck-edge" d="${D(p,1)}"/><path class="ck-hit" d="${D(l)}" style="stroke:transparent;stroke-width:14;fill:none"/>`};}
 /* heat: the wells lose their charge and it runs down the column. Dots stay on the grid of the sensor. hot: how long the flame was held, 0 to 1 */
 function heat(pts,seed,hot=.3){const N=Math.round(1+2.6*hot);/* a fast hand leaves gaps, the wells between them are hit too */pts=pts.flatMap((p,i)=>{if(!i)return [p];const a=pts[i-1],k=Math.max(1,Math.ceil(Math.hypot(p[0]-a[0],p[1]-a[1])/4));return Array.from({length:k},(_,j)=>[a[0]+(p[0]-a[0])*(j+1)/k,a[1]+(p[1]-a[1])*(j+1)/k]);});const [gx,gy]=[99.5,87.5],col={};pts.map(hold).forEach(([x,y])=>{for(let c=-N;c<=N;c++){const i=Math.round((x-gx)/5)+c,h=Math.sqrt((N+.5)**2-c*c)*4,a=Math.round((y-h-gy)/5),b=Math.round((y+h-gy)/5);if(i<0||i>58)return;const q=col[i]||(col[i]=[99,-9]);q[0]=Math.max(0,Math.min(q[0],a));q[1]=Math.min(38,Math.max(q[1],b));}});
  let bg='',dots='';Object.entries(col).forEach(([i,[a,b]])=>{const x=gx+i*5,end=Math.min(38,b+Math.floor(H(seed,+i)*H(seed,+i+99)*(12+16*hot))),y=gy+a*5,y2=gy+end*5;bg+=`M${x-1} ${y-1}h5V${y2+4}h-5Z`;for(let k=b;k<=end;k++)dots+=`M${x} ${gy+k*5}h3v3h-3z`;});
  return {hole:'',svg:`<path style="fill:var(--w);stroke:none" d="${bg}"/><path class="yd" d="${dots}"/>`};}
 /* per part: the break, the way round outside it: all of this is cut away, the outline of the chip, how far it moved, pins that go with it */
 const MARK={clock:['M12 24L16.5 20L18.5 13L24 10.5L29 5','V3H10V24Z','H28Q12 5 12 21Z',-2,-2],adc:['M87.5 72L90 68.5L94 67.5L95 62L98 61.5','H104V78.5H87.5Z','V72Z',2,2],
  buffer:['M109.5 15L111.5 18.5L114 20L116 24.5','H118V13H109.5Z','V15Z',2,-2],processor:['M92.6 9L93 14L97 16.5L100 21.5','H102V7H92.6Z','V9Z',2,-2]};
 /* the other small parts: a corner [x, y, right 1 or left -1, bottom 1 or top -1], how much of it, its rounding, which break, its face */
 const BREAK=[[[.05,.42],[.6,.62]],[[.3,.38],[.68,.55]],[[.24,.45],[.42,.5],[.6,.92]]];
 const CORNER={sensor:[116.6,5,1,-1,10,10,0,1],bus:[3,2,-1,-1,7.5,8,.6,1,'s'],video:[117,75,1,1,10,11,0,0],flash:[112,10,1,-1,10,10,0,0],fat:[116,5,1,-1,10,11,2,1],osc:[112,8,1,-1,11,12,1.8,0],delay:[6,13,-1,-1,12,11,1.8,2],
  filter:[112,66,1,1,9,11,.8,1],distortion:[8,11,-1,-1,11,10,.8,0],bitcrusher:[116,6,1,-1,13,14,5.2,2],sampler:[6,75,-1,1,9,11,1.8,1],mixer:[114,76,1,1,13,12,1.8,0]};
 Object.entries(CORNER).forEach(([part,[x,y,u,v,w,h,r,b,cls]])=>{const e=D([[x-u*w,y],...BREAK[b].map(([a,c])=>[x-u*w*(1-a),y-v*h*c]),[x,y-v*h]]);MARK[part]=[e,`V${y+3*v}H${x-u*w}Z`.replace(/^V/,`H${x+3*u}V`),r?`V${f(y-v*r)}Q${x} ${y} ${f(x-u*r)} ${y}Z`:`V${y}Z`,2*u,2*v,0,cls];});
 function small(part,drawing,damaged){const m=damaged&&MARK[part];if(!m)return drawing;const [e,off,rim,x,y,,cls]=m;return without(drawing,[e+off])+`<path class="l" d="${e}"/><path class="${cls||'b'}" transform="translate(${x} ${y})" d="${e+rim}"/>`;}
 const SEED={'clock.crystal':222,'clock.sync':98,'adc.hold':129,'buffer.residual':253,'buffer.overflow':1,'processor.chroma':191};
 return {svg,open,spots,small,stone,heat,box,disc,plan};
})();

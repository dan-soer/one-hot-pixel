/* The 16 parts as they were drawn, brought to life. drawings.js holds the drawings, cracks.js breaks them; here every group of a drawing
   gets what it shows now and what the hand can do with it. Parts of older projects with something the drawings no longer have keep the
   drawings of open.js, see fresh() in parts.js. Units as in the drawings: 600 × 380. */
const Drawn=(function(){
 const f=v=>Math.round(v*100)/100,t=(x,y,s,c='m')=>`<text class="t ${c}" x="${f(x)}" y="${f(y)}">${esc(s)}</text>`,r=(c,x,y,w,h,rx=0)=>`<rect class="${c}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}"/>`,p=(c,d)=>`<path class="${c}" d="${d}"/>`;
 /* where things are */
 const lineAt=i=>34+44*i,padAt=i=>104+50*[0,1,2,2,3][i],outAt=i=>104+50*i,COLS=13,ROWS=8,CELLS=COLS*ROWS,
  cluAt=i=>{const w=Math.floor(i/10),c=w%2?9-i%10:i%10;return [91+46.2*c,95+42*w];},bAt=i=>[183.4+46.2*i,265],FILEB=8;
 const SOCKS={clock:{frequency:[288,80,300],phase:[414,80,426]},adc:{gain:[126,274,138],black:[258,274,270],bits:[390,274,402]},buffer:{write:[526,305,498]},processor:{color:[516,129,494]},video:{motion:[98,281,110]},osc:{frequency:[372,112,392],phase:[346,264],amplitude:[414,264,422],b:[70,292]}};
 function socket(n,k){const T=n.type;if(T==='bus'){const w=7-k.slice(3);return {at:[500-19*w,lineAt(w)]};}
  if(T==='sensor'){const i=WIRES.indexOf(k),W=n.p.wires;return {at:[466,(padAt(W?W.routes[i]:WIRED[i])+outAt(i))/2-19.5]};}
  const q=SOCKS[T][k];return {at:q.slice(0,2),to:q[2]&&[q[2],q[1]]};}
 const WIRES=['wireR','wireG','wireB','wireADDR'];
 /* dots on the grid of the drawings, wherever has() says so */
 const dots=(x,y,w,h,has,dense)=>{let d='';for(let j=0;j*5+3<=h;j++)for(let i=0,s=dense?5:10,o=dense?0:j%2*5;o+i*s+3<=w;i++){const X=x+o+i*s,Y=y+j*5;if(has(X+1.5,Y+1.5))d+=`M${f(X)} ${f(Y)}h3v3h-3z`;}return d;};
 /* ---------- the screens of the synth parts show the picture that comes in, in red, green and blue.
    The columns take turns, as the bytes do. Sorted by the switch, first all red comes, then all green, then all blue.
    A file has no colours: there the drawing with its example stays */
 const COL=['#e8604f','#46b862','#5b86f0'],memo=new WeakMap(),once=(p,k,f)=>{let m=memo.get(p);if(!m)memo.set(p,m={});return m[k]??=f();};
 let from=()=>null;const comes=n=>{const s=from(n.id),p=s&&s.before;return p&&p.kind==='rgb'&&p.width&&p.bytes?p:null;};
 const sorted=n=>n.p.order==='planar',lane=(n,u,i)=>sorted(n)?[Math.min(2,u*3|0),u*3%1]:[i%3,u];
 /* dots like above, each column in its colour */
 function rgb(n,x,y,w,h,has,dense){const d=['','',''],N=Math.floor((w-3)/5)+1;for(let j=0;j*5+3<=h;j++)for(let i=dense?0:j%2;i<N;i+=dense?1:2){const X=x+i*5,Y=y+j*5,[c,u]=lane(n,(i+.5)/N,i);if(has(c,u,X+1.5,Y+1.5))d[c]+=`M${f(X)} ${f(Y)}h3v3h-3z`;}return d.map((q,c)=>q&&`<path style="fill:${COL[c]};stroke:none" d="${q}"/>`).join('');}
 /* one line for each colour. go(c, u): the height at u of the way */
 const lines=(n,x,w,go,step=2)=>COL.map((col,c)=>{const a=sorted(n)?c/3:0,b=sorted(n)?(c+1)/3:1;let d='';for(let X=a*w;X<=b*w;X+=step)d+=(d?'L':'M')+f(x+X)+' '+f(go(c,(X/w-a)/(b-a)));return `<path style="fill:none;stroke:${col};stroke-width:1.3px;stroke-linejoin:round" d="${d}"/>`;}).join('');
 /* a few rows from the middle of the picture, 0 to 1 */
 const line=(p,c,u)=>{const N=96,l=once(p,'line',()=>COL.map((_,c)=>Array.from({length:N},(_,i)=>{const W=p.width,a=Math.floor(i/N*W),b=Math.max(a+1,Math.floor((i+1)/N*W)),y0=Math.floor(p.height*.55);let q=0,k=0;for(let y=y0;y<Math.min(p.height,y0+4);y++)for(let x=a;x<b;x++){q+=p.bytes[(y*W+x)*3+c];k++;}return k?q/k/255:0;})))[c],t=Math.max(0,Math.min(N-1.001,u*(N-1))),i=t|0;return l[i]+(l[i+1]-l[i])*(t-i);};
 /* how bright each colour is, from the first byte to the last */
 const bright=(p,c,u)=>{const N=99,l=once(p,'bright',()=>{const all=p.width*p.height,q=COL.map((_,c)=>Array.from({length:N},(_,i)=>{const a=Math.floor(i/N*all),b=Math.floor((i+1)/N*all),st=Math.max(1,(b-a)/200|0);let s=0,k=0;for(let j=a;j<b;j+=st){s+=p.bytes[j*3+c];k++;}return k?s/k:0;})),top=Math.max(8,...q.flat());return q.map(r=>r.map(v=>v/top));});return l[c][Math.max(0,Math.min(N-1,u*N|0))];};
 /* how much each colour has in each of the nine ranges of the filter, compared to the strongest */
 const share=(p,c,t)=>{const l=once(p,'share',()=>{const all=p.width*p.height,n=Math.min(4096,all),o=Math.min(all-n,Math.floor(p.height*.5)*p.width),e=COL.map((_,c)=>{const s=new Float64Array(n+1);for(let i=0;i<n;i++)s[i+1]=s[i]+p.bytes[(o+i)*3+c];return Array.from({length:9},(_,b)=>{const a=Math.max(1,2**(7-b)),w=b===8?1:a*2;let q=0,k=0;for(let i=0;i+a+w<n;i+=Math.max(1,a>>1)){q+=Math.abs((s[i+a]-s[i])/a-(s[i+a+w]-s[i+(b===8?a:0)])/w);k++;}return k?q/k:0;});});return e.map(r=>r.map((v,b)=>.12+.88*v/Math.max(.01,...e.map(q=>q[b]))));})[c],i=Math.min(7,Math.max(0,t|0)),v=Math.max(0,Math.min(8,t))-i;return l[i]+(l[i+1]-l[i])*v;};
 /* the picture itself, 21 x 8 dots for one colour */
 const print8=(p,c)=>once(p,'print'+c,()=>Array.from({length:168},(_,i)=>{const x0=(i%21)/21*p.width,y0=(i/21|0)/8*p.height,w=p.width/21,h=p.height/8;let q=0;for(let k=0;k<36;k++)q+=p.bytes[(Math.floor(y0+((k/6|0)+.5)/6*h)*p.width+Math.floor(x0+(k%6+.5)/6*w))*3+c];return q/36/255;}));
 const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],few=(n,v)=>{const A=2**val(n,'bits')/2;return Math.max(-1,Math.min(1,Math.round(v*A)/A));},stairs=n=>Math.max(4,Math.round(30-26*Math.log(val(n,'step'))/Math.log(90)));
 const bend=(n,v)=>n.p.clip==='hard'?Math.max(-1,Math.min(1,v)):((v+1)%2+2)%2-1;
 const ENV={
  waveform:(n,p)=>sound(n,p),
  delay:(n,p)=>{const ms=val(n,'ms'),F=val(n,'feedback')/100,step=12+80*ms/200,w=Math.min(28,step-4),m=COL.map((_,c)=>{let q=0;for(let i=0;i<24;i++)q+=line(p,c,i/23);return q/24;}),top=Math.max(.05,...m);let s='';
   for(let i=0;i<6;i++){const x=76+step*i,h=Math.max(4,108*F**i);if(i>1&&x+w>314)break;s+=rgb(n,x+2.500,192.500-h,w-3,h-5,(c,u,X,Y)=>Y>190-h*m[c]/top,i<2);}return s;},
  filter:(n,p)=>{const h=(t)=>{const i=Math.min(7,Math.floor(t)),a=val(n,'b'+i);return a+(val(n,'b'+(i+1))-a)*(t-i);};const d=['','',''];/* sideways stand the ranges here, so the colours always take turns */
   for(let j=0;j*5+3<=116;j++)for(let i=j%2;i*5+3<=386;i+=2){const X=108.500+i*5,Y=90.500+j*5,t=clamp((X+1.5-124)/44,0,8),c=i%3;if(Y+1.5>204.700-1.19*h(t)*share(p,c,t))d[c]+=`M${f(X)} ${f(Y)}h3v3h-3z`;}return d.map((q,c)=>`<path style="fill:${COL[c]};stroke:none" d="${q}"/>`).join('');},
  distortion:(n,p)=>{const q=val(n,'drive')/100,L=78/Math.sqrt(q),y=(c,u)=>164-L*bend(n,(line(p,c,u)*2-1)*q);return lines(n,72,266,y,1);},
  bitcrusher:(n,p)=>{const N=stairs(n),K=sorted(n)?Math.max(2,Math.ceil(N/3)):N,v=(c,u)=>line(p,c,u)*2-1;let s=lines(n,124,262,(c,u)=>75.5-27*v(c,u))+lines(n,124,262,(c,u)=>150.5-27*few(n,v(c,Math.min(K-1,Math.floor(u*K))/Math.max(1,K-1))),1);
   for(let c=0;c<3;c++){const l=print8(p,c),y=[46.5,96.5,144.5][c];let d='';for(let i=0;i<168;i++){const a=i%21,b=i/21|0;if((BAYER[b%4*4+a%4]+.5)/16<.5+few(n,l[i]*2-1)/2)d+=`M${418.5+a*5} ${y+b*5}h3v3h-3z`;}s+=`<path style="fill:${COL[c]};stroke:none" d="${d}"/>`;}return s;}};
 const env=n=>{const p=comes(n);return p&&ENV[n.type]?ENV[n.type](n,p):'';},envG=n=>`<g class="env" pointer-events="none">${env(n)}</g>`;
 const val=(n,k)=>(n.p.d||{})[k]??dial(n.type,k)[4],dial=(T,k)=>PARTS[T].dials.find(q=>q[0]===k);
 /* a dial: [what the group is, what is in it]. All of them look alike and read the same way */
 const turnTo=(K,v)=>(-135+270*clamp((v-K[2])/(K[3]-K[2]),0,1))*Math.PI/180;
 function knob(n,k,x,y,o={}){const K=dial(n.type,k),v=val(n,k),a=turnTo(K,v),s=Math.sin(a),c=-Math.cos(a),side=o.side;
  return [slider(n,K,'knob',o.idle?'idle':''),(side?r('pad0',x-34,y-32,112,64):r('pad0',x-36,y-34,72,100))+p('h',`M${f(x-21.2)} ${f(y+21.2)}A30 30 0 1 1 ${f(x+21.2)} ${f(y+21.2)}`)+`<circle class="s" cx="${x}" cy="${y}" r="22"/>`+p('l ptr2',`M${f(x+s*7.7)} ${f(y+c*7.7)}L${f(x+s*21.1)} ${f(y+c*21.1)}`)+(side?t(x+42,y-2,K[1],'')+t(x+42,y+14,dialCap(K,v),''):t(x,y+45,K[1])+t(x,y+61,dialCap(K,v))),o.tip||k];}
 const fader=(n,k,kind,body,tip)=>[slider(n,dial(n.type,k),kind),body,tip||k];
 const push=(h,extra,label,on)=>`data-h="${h}" ${extra} class="opt hot${on?' on':''}" tabindex="0" role="button" aria-pressed="${!!on}" aria-label="${esc(label)}"`;
 /* a key as it was drawn, lit or not */
 const lit=on=>s=>s.replace(/class="[sy]"/,`class="${on?'y':'s'}"`).replace(/class="d?l"/,`class="${on?'dl':'l'}"`).replace(/ style="fill:var\(--d\)"/,'').replace(/<text /,on?'<text style="fill:var(--d)" ':'<text ');
 /* a slide switch: its knob stands on the side that is chosen, the other word steps back */
 const slide=on=>s=>{let i=0;return r('pad0',+s.match(/x="([\d.]+)"/)[1]-76,+s.match(/y="([\d.]+)"/)[1]-5,200,32)+s.replace(/(<circle class="b" cx=")([\d.]+)/,(m,a)=>a+(+s.match(/x="([\d.]+)"/)[1]+(on?37:11))).replace(/class="t( e)?"/g,(m,e)=>`class="t${e||''}${(i++?1:0)===(on?1:0)?'':' off'}"`);};
 const flip=(h,on,label)=>`data-h="${h}" class="hot switch${h==='order'?' order':''}" tabindex="0" role="switch" aria-checked="${!!on}" aria-label="${label}"`;
 const order=n=>{const on=n.p.order==='planar';return [flip('order',on,'RGB switch'),slide(on),'rgb'];};
 const img=(s,x,y,w,h)=>`<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" class="ith" data-s="${s}"/>`;
 const lead=n=>socketsOf(n).filter(k=>inUse(n,k)).map(k=>{const q=socket(n,k);return q.to?p('l',`M${q.at.join(' ')}L${q.to.join(' ')}`):'';}).join('');

 /* ---------- what every group shows and does: {group: [attributes, content or how it changes, spot in tips.js]}.
    under: more of the drawing, before it breaks. over: things on top, which never break */
 const LIVE={
  clock:n=>{/* the beat as it is set: 100 % and 0° are the drawing */const P=1e4/val(n,'frequency'),s=val(n,'phase')/360*P,up=x=>(((x-150+s)%P+P)%P)<P/2,y=x=>up(x)?176:246,l=[];let d='M112 '+y(112.01);for(let k=Math.ceil((112-150+s)/P*2);;k++){const x=150-s+k*P/2;if(x>=488)break;if(x<=112)continue;d+=`H${f(x)}V${y(x+.01)}`;}
   const at=(v,x)=>v.replace(/cy="[\d.]+"/,`cy="${y(x)}"`);let dd='';for(let x=150-s+Math.floor((112-150+s)/P)*P;x<488;x+=P){const a=Math.max(x,112),b=Math.min(x+P/2,488);if(b-a>16)dd+=dots(a+8.500,184.500,b-a-14,58,()=>1);}
   return {g:{sync:['',v=>{const c=v.match(/<circle[^>]*>/g);return v.match(/<rect[^>]*>/)[0]+p('yd',dd)+p('yl',d+'H488')+at(c[0],112.01)+at(c[1],487.99);}],frequency:knob(n,'frequency',330,80),phase:knob(n,'phase',456,80)}};},
  adc:n=>{const b=val(n,'bits'),g=val(n,'gain')/100,k=val(n,'black')/255,N=[2,2,4,8,16,20,24,28,32][b]||32,h=Array.from({length:N},(_,i)=>f(222-128*clamp((i+1)/N*g+k,0,1))),top=x=>h[clamp(Math.floor((x-120)/224*N),0,N-1)];return {g:{gain:knob(n,'gain',168,274),black:knob(n,'black',300,274),bits:knob(n,'bits',432,274)},
   /* the more steps, the finer the stairs, as far as they can be drawn */
   over:`<rect class="pad0" data-tip="steps" x="108" y="48" width="250" height="186"/>`,base:d=>{let s='M120 222';h.forEach((y,i)=>s+=`V${y}H${120+(i+1)*224/N}`);return d.replace(/<path class="yd"[^>]*>/,p('yd',dots(125.500,101.500,218,116,(x,y)=>y>top(x)+6))).replace(/<path class="l" d="M120 222[^>]*>/,p('l',s+'V222Z'));}};},
  buffer:()=>({g:{}}),
  processor:n=>{const g={},q=n.p.quant||[],m=n.p.matrix||[],num=(name,k,i,x,y,w,h,v,re,ty,label,first)=>{const c=k==='quant'&&i<64?Math.max(1,Math.round(Math.log2(v)-1)):0;let d='';for(let a=0;a<c;a++)d+=`M${x+6.5+a*5} ${y+h-16}h3v3h-3zM${x+6.5+a*5} ${y+h-11}h3v3h-3z`;
    g[name]=[`data-h="num" data-k="${k}" data-i="${i}" class="num hot${re?' re':''}" tabindex="${first?0:-1}" role="spinbutton" aria-label="${label}" aria-valuenow="${v}"`,r('s',x,y,w,h,2)+(d?p('yd',d):'')+p('stick',`M${x+w} ${y+h-9}v9h-9Z`)+t(x+w/2,ty,v),name];};
   for(let i=0;i<16;i++){const j=(i>>2)*8+i%4;num('q'+i,'quant',j,104+i%4*55,74+(i>>2)*65.5,51,61.5,q[j]??qdef(j),q[j]!=null,104+(i>>2)*65.5,`Rounding ${i%4+1}, ${(i>>2)+1}`,!i);}
   num('chromaq','quant',64,268,37,52,26,q[64]??qdef(64),q[64]!=null,54,'Rounding of the colours',1);
   for(let i=0;i<9;i++){const w=Math.floor(i/3),c=i%3;num('m'+w+c,'matrix',i,366+44*c,74+38*w,40,34,m[i]??(i%4?0:100),m[i]!=null,96+38*w,`Colour matrix row ${w+1} column ${c+1}`,!i);g['m'+w+c][2]='m'+i;}
   return {g};},
  bus:n=>{const g={},P=n.p,L=P.lines||{cut:[]},lo=P.loose||[],F=feedOf(P);let over='';for(let w=0;w<8;w++){const b=7-w,y=lineAt(w),y1=lineAt(7-F[b]),v=(P.d||{})['lag'+b]||0,sig=inUse(n,'bit'+b),on=L.cut.includes(b)||lo.includes(b);let d=`M84 ${y1}`,x='';
    if(y1!==y)d+=`H168L210 ${y}`;
    if(v&&!on){const q=f(6+16*v/120);d+=`H212L226 ${y+q}H336L350 ${y}`;x=t(281,y+q-6,dialCap(dial('bus','lag'+b),v));}
    else if(sig&&y1===y&&!on){d+=`H211V${y-15}H239V${y+15}H267V${y-15}H295V${y+15}H323V${y-15}H351V${y}`;for(let i=0;i<5;i++)x+=p('yd',dots(213.500+28*i,i%2?y+3.5:y-11.5,24,11,()=>1,1));}
    g['line'+b]=[`class="bit" data-w="${b}"`,s=>x+p(sig?'yl':'l',d+'H516')+s.slice(s.indexOf('<circle')),'line'+b];
    over+=`<circle data-h="pinL" data-b="${b}" class="grip hot" cx="66" cy="${y}" r="15"/><circle data-h="pin" data-b="${b}" class="grip hot" cx="534" cy="${y}" r="15"/>`;}
   return {g,over};},
  sensor:n=>{const g={area:['data-h="area"',`<rect class="s areahit" x="${AR.x}" y="${AR.y}" width="${AR.w}" height="${AR.h}" role="img" aria-label="Light-sensitive area, drag a tool over it"/>`,'area']},W=n.p.wires||{routes:WIRED,cut:[0,0,0,0]};let over='';
   WIRES.forEach((k,i)=>{const s=W.routes[i],a=padAt(s),b=outAt(i);g[k]=[`class="bw" data-w="${i}"`,q=>p('l',`M406 ${a}C440 ${a-26} 492 ${b-26} 526 ${b}`)+q.slice(q.indexOf('<rect'),q.indexOf('<text'))+(s===WIRED[i]?t(526,b+24,DST[i]):t(546,b+24,SRC[s]+' → '+DST[i],'e')),k];
    over+=`<g data-h="src" data-i="${WIRED[i]}" class="hot" aria-label="Source ${DST[i]}. Pull it to an output">${r('pad0',392,outAt(i)-14,28,28)}</g><circle data-h="wend" data-i="${i}" class="grip wend hot" cx="526" cy="${b}" r="13" tabindex="0" role="button" aria-label="${DST[i]} out, fed by ${SRC[s]}"/>`;});
   /* how many pixels, how many pictures a second */
   const m=sensorSize(),[v,top]=readAt(n,'res'),px=k=>Math.max(1,Math.round(m[k]*v/top)),read=(k,x,w,c,s,label)=>`<g data-h="read" data-k="${k}" data-tip="${k}" class="read hot${n.p[k]&&readAt(n,k)[0]<readAt(n,k)[1]?' re':''}" tabindex="0" role="slider" aria-label="${label}" aria-valuetext="${s}">${r('pad0',x,306,w,20)}${t(c?x+w-6:x+6,320,s,c)}</g>`;
   over+=read('res',70,130,'',px('w')+' × '+px('h'),'Resolution')+(stills()?'':read('fps',342,80,'e',readAt(n,'fps')[0]+' fps','Frame rate'));
   return {g,over};},
  video:n=>{const still=stills(),m=v=>v?s=>s:'',g={pull:knob(n,'pull',140,281,{idle:still&&!val(n,'passes')}),residual:knob(n,'residual',300,281,{idle:still})},K=dial('video','passes'),v=val(n,'passes');
   if(!still){g.passes=g.A=g.B=null;for(let i=0;i<8;i++)g['mv'+i]=null;return {g,base:d=>d.replace(/<path class="l" d="M277 103[^>]*>/,'').replace(/<rect class="s" x="45" y="189"[^>]*>/,''),over:`<g class="film" transform="translate(18.850 14.450) scale(.934)">${filmSVG(n)}</g>`};}
   g.passes=knob(n,'passes',460,281);for(const [k,x,s] of [['A',45,'a'],['B',345,'b']])g[k]=['class="shows"',q=>s==='b'&&!n.p.b?q:r('s',x,35,210,136,2)+img(s,x+3,38,204,130)+r('s',x+5,40,22,21)+t(x+16,55,k),k];
   let a=r('pad0',45,189,510,42);for(let i=0;i<16;i++)a+=p(i<v?'yl':'l',`M${57+31.875*i} 201l9 9l-9 9`);for(let i=1;i<8;i++)g['mv'+i]=null;g.mv0=[slider(n,K,'arrows'),a,'passes'];return {g};},
  flash:n=>{const g={};for(let i=0;i<CELLS;i++)g['cell'+i]=['',v=>v.replace(/<path class="yd"[^>]*>/,''),'cell'];for(const [k,name] of [['bad','Pierce'],['wear','Wear Down'],['erase','Erase']])g[k]=[push('tool',`data-v="${k}"`,name,ui.tool===k),lit(ui.tool===k),'tool:'+{bad:'P',wear:'W',erase:'E'}[k]];return {g};},
  fat:n=>{const g={},L=n.p.links||[],N=40,end=Math.max(1,Math.ceil((n.p.d.size??100)/100*N)),to=new Map(L.map(l=>[Math.floor(l.x*N),l])),sq=([x,y])=>r('i',x-4,y-4,8,8);let d='',over='';
   for(let i=0;i<end-1;i++){if(to.has(i))continue;const a=cluAt(i),b=cluAt(i+1);d+=`M${f(a[0])} ${a[1]}L${f(b[0])} ${b[1]}`;}
   for(const [i,l] of to){const a=cluAt(i),b=l.k==='cross'?bAt(Math.min(FILEB-1,Math.floor(l.to*FILEB))):cluAt(Math.min(N-1,Math.floor(l.to*N))),v=b[1]-a[1],h=Math.abs(v)<9?-34:0;d+=`M${f(a[0])} ${a[1]}C${f(a[0]+24)} ${f(a[1]+v*.35+h)} ${f(b[0]-24)} ${f(b[1]-v*.35+h)} ${f(b[0])} ${b[1]}`;over+=sq(b);}
   for(let i=0;i<N;i++){const [x,y]=cluAt(i);g['clu'+i]=[`class="clu${i>=end?' past':''}"`,i?null:s=>s,'clu'+i];if(i&&i<end)over+=sq([x,y]);}
   for(let i=0;i<FILEB;i++)g['b'+i]=['class="club"',s=>s,'b'+i];
   const [ex,ey]=cluAt(end-1),K=dial('fat','size');g.eof=null;
   return {g,keep:1,over:`<g pointer-events="none">${p('yl',d)}${over}</g><g ${slider(n,K,'flag')} data-tip="eof">${r('b',ex-17,ey-17,34,34,2)}${end>1?p('yl',`M${f(ex+(cluAt(end-2)[0]-ex)*.37)} ${f(ey+(cluAt(end-2)[1]-ey)*.4)}L${f(ex)} ${ey}`):''}${r('i',ex-7,ey-7,14,14)}</g>`};},
  osc:n=>{const T=waveOf(n.id),g={},w=n.p.wave||'sine',B=inUse(n,'b'),K=dial('osc','freq'),v=val(n,'freq'),at=X=>T?Sig.at(T,(X-52)/276):0;
   g.signal=['class="sigs"',(v<=16?p('yd',dots(54.300,58.500,272,123,(x,y)=>{const e=119-at(x)*64.200;return y>Math.min(119,e)+4&&y<Math.max(119,e)-4;})):'')+p('yl',Sig.trace(T,52,46,276,146,138)),'signal'];
   PARTS.osc.opts[1].forEach((o,i)=>g['wave'+i]=[push('opt',`data-v="${o}"`,optName(o),o===w),lit(o===w),'wave'+i]);
   ['×','+','AM','gate','XOR'].forEach((o,i)=>{const on=o===(n.p.join||'×');g['mode'+i]=[push('join',`data-v="${o}"`,o,on).replace('opt hot','opt hot'+(B?'':' idle')),lit(on&&B),'mode'+i];});
   g.b=['class="jack"',s=>s,'b'];
   g.freq=[slider(n,K,'knob'),s=>r('pad0',396,56,112,162)+s.replace(/(<path class="y" )/,`$1transform="rotate(${f(turnTo(K,v)*180/Math.PI+45)} 452 112)" `).replace(/>[^<>]*Hz</,`>${dialCap(K,v)}<`),'freq'];
   g.phase=knob(n,'phase',376,264);g.level=knob(n,'level',452,264);g.swing=stills()?null:knob(n,'swing',528,264);return {g};},
  delay:n=>{const g={},ms=val(n,'ms'),F=val(n,'feedback')/100,step=12+80*ms/200,w=Math.min(28,step-4),K=dial('delay','ms');
   for(let i=0;i<6;i++){const x=76+step*i,h=Math.max(4,108*F**i);const real=comes(n),c=[(i===1?r('pad0',x-7,74,w+14,122):'')+(i===1&&real?r('s',x,190-h,w,h,1).replace('/>',' style="stroke:var(--y);stroke-width:2.200px"/>'):r('s',x,190-h,w,h,1))+(real?'':p(i===1?'yd':i?'sh':'i',dots(x+2.500,192.500-h,w-3,h-5,()=>1,i<2)))];
    if(i===1)g.time=[slider(n,K,'bar'),c[0],'time'];else g['echo'+i]=x+w>314?null:['class="shows"',c[0],'echo'+i];}
   g.fb=knob(n,'feedback',378,112,{tip:'fb'});g.wob=knob(n,'wobble',450,112,{tip:'wob'});g.mix=null;g.rgb=order(n);return {g,base:d=>d.replace('<g data-h="echo0">',t(310,73,'Time '+dialCap(K,ms),'e')+'<g data-h="echo0">').replace('<g data-h="fb">',envG(n)+'<g data-h="fb">')};},
  filter:n=>{const g={},v=i=>val(n,'b'+i);const h=X=>{const u=clamp((X-124)/44,0,8),i=Math.min(7,Math.floor(u));return 204.700-1.19*(v(i)+(v(i+1)-v(i))*(u-i));},d=dots(108.500,90.500,386,116,(X,Y)=>Y>h(X));for(let i=0;i<9;i++){const x=124+44*i,y=186.700-1.19*v(i),K=dial('filter','b'+i);
    g['band'+i]=[slider(n,K,'fader'),s=>r('pad0',x-21,56,42,176)+p('l',`M${x} 60V202`)+r('b',x-14,y,28,14,1)+p('l',`M${x-8} ${f(y+7)}h16`)+s.slice(s.indexOf('<text')),'band'+i];}
   g.kind=[flip('flip',n.p.mode==='high','Low or High'),slide(n.p.mode==='high'),'kind'];g.rgb=order(n);g.mix=knob(n,'mix',400,274,{side:1});return {g,base:q=>q.replace('<g data-h="band0">',(comes(n)?envG(n):p('yd',d))+'<g data-h="band0">')};},
  distortion:n=>{const q=val(n,'drive')/100,L=78/Math.sqrt(q),hard=n.p.clip==='hard',y=x=>{const u=Math.sin((x-72)/66.5*Math.PI)*q;return 164-L*(hard?clamp(u,-1,1):((u+1)%2+2)%2-1);};let d='';for(let x=72;x<=338;x+=hard?2:.5)d+=(d?'L':'M')+x+' '+f(y(x));
   return {g:{drive:[slider(n,dial('distortion','drive'),'limit'),r('pad0',62,164-L-8,286,16)+r('pad0',62,164+L-8,286,16)+p('l',`M62 ${f(164-L)}H348M62 ${f(164+L)}H348`)+(comes(n)?'':p('yl thru',d))+r('b',339,164-L-11,18,22,1)+r('b',339,164+L-11,18,22,1),'drive'],driveK:knob(n,'drive',412,166),mix:knob(n,'mix',504,166),
    kind:[flip('flip',hard,'Wrap or Hard'),slide(hard),'kind']},base:s=>comes(n)?s.replace(/<path class="h" d="M72 164L[^>]*>/,'').replace('<g data-h="drive">',envG(n)+'<g data-h="drive">'):s.replace('<g data-h="drive">',p('yd',dots(73.750,95.800,264,137,(X,Y)=>{const e=y(X);return hard||q<=1?Y>Math.min(164,e)+5&&Y<Math.max(164,e)-5:Math.abs(Y-164)<L-5&&Math.abs(Y-164)<Math.abs(Math.sin((X-72)/66.5*Math.PI))*q*L-5&&(Y<164)===(Math.sin((X-72)/66.5*Math.PI)>0);}))+'<g data-h="drive">')};},
  bitcrusher:n=>{const b=val(n,'bits'),h=val(n,'step'),N=Math.max(4,Math.round(30-26*Math.log(h)/Math.log(90))),A=2**b/2;let a='',o='';for(let i=0;i<=262;i+=2)a+=(a?'L':'M')+(124+i)+' '+f(75.5-27*Math.sin(i/262*4*Math.PI));
   for(let i=0;i<N;i++){const v=150.5-27*Math.max(-1,Math.min(1,Math.round(Math.sin((i+.5)/N*4*Math.PI)*A)/A));o+=(i?`V${f(v)}`:`M124 ${f(v)}`)+`H${f(124+262*(i+1)/N)}`;}
   return {g:{bits:knob(n,'bits',150,234),hold:knob(n,'step',300,234,{tip:'hold'}),mix:knob(n,'mix',450,234),rgb:order(n)},base:s=>{let q=0;return s.replace(/<path class="yd"[^>]*>/g,m=>{const i=q++;if(i>2)return m;if(comes(n))return '';/* dark, middle and bright, as they come out */const L=.5+Math.round((i-1)*.6*A)/A/2;return p('yd',dots(418.500,[46.500,96.500,144.500][i],104,39,(x,y)=>{const a=Math.round((x-418.5)/5),b=Math.round((y-[46.5,96.5,144.5][i])/5);return ([0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5][(b%4)*4+a%4]+.5)/16<L;},1));}).replace('<g data-h="bits">',`<g data-tip="in">${r('pad0',74,38,328,75)}${comes(n)?'':p('l',a)}</g><g data-tip="out">${r('pad0',74,113,328,75)}${comes(n)?'':p('yl',o)}</g>${envG(n)}<g data-h="bits">`);}};},
  sampler:n=>{const g={},a=val(n,'start'),b=val(n,'end'),X=v=>54+492*v,op=n.p.action||'reverse';
   for(const [k,q,v] of [['from','start',a],['to','end',b]]){/* side by side each keeps its own half to take hold of */const near=b-a<.05,M=(X(a)+X(b))/2,[x,w]=!near?[X(v)-12,24]:k==='from'?[X(a)-24,M-X(a)+24]:[M,X(b)+24-M];g[k]=fader(n,q,'edge',r('pad0',x,24,w,132)+`<g pointer-events="none">${p('l',`M${f(X(v))} 24V136`)+r('b',X(v)-9,132,18,20,2)}</g>`,k);}
   for(let i=0;i<8;i++){const on=i/8>=a-.004&&(i+1)/8<=b+.004;g['pad'+i]=[push('pad',`data-i="${i}"`,'Pad '+(i+1),on),lit(on),'pad'+i];}
   for(const [k,o] of [['reverse','reverse'],['invert','invert'],['loop','repeat']])g[k]=[push('opt',`data-v="${o}"`,optName(o),op===o),lit(op===o),k];
   const K=dial('waveform','repeat'),v=val(n,'repeat');g.length=[slider(n,K,'length',op==='repeat'?'':'idle'),r('pad0',436,178,48,146)+r('s',456,184,8,98,1)+r('i',446,268-84*(v-1)/49,28,14,1)+t(460,304,'Length')+t(460,320,dialCap(K,v)),'length'];
   g.mix=knob(n,'mix',526,259);g.rgb=order(n);return {g,base:s=>s.replace('<g data-h="from">',`<g class="env" pointer-events="none">${env(n)}</g><g data-h="from">`)};},
  mixer:n=>{const m=val(n,'mix'),y=64+2.32*m,mode=n.p.d.mode??1,K=dial('mixer','mix'),box=(s,Y)=>r('s',72,Y,170,112,1)+img(s,75,Y+3,164,106);
   return {g:{yours:['class="shows"',box('a',46),'yours'],next:['class="shows"',n.p.b?box('b',204):s=>s,'next'],blend:[push('opt','data-v="0"','Blend',mode===0),lit(mode===0),'blend'],xor:[push('opt','data-v="1"','XOR',mode===1),lit(mode===1),'xor'],
    mix:fader(n,'mix','cross',r('pad0',382,46,140,268)+r('y',382,y-18,140,36,2)+p('dl',`M400 ${f(y)}H504`))},
    base:s=>s.replace('<g data-h="mix">',p('yd',dots(435.500,50.500,33,y-70,()=>1))+p('i',dots(435.500,y+26,33,284-y,()=>1,1))+t(452,336,'Mix '+dialCap(K,m))+'<g data-h="mix">')};}
 };

 /* ---------- damage: {spot: step} for cracks.js, and what a spot is called in the app */
 const ZONE={flash:{write:'power'}},zoneOf=(T,k)=>(ZONE[T]||{})[k]||k;
 const CELL={wear:1,leak:2,bad:3,erase:4};
 function hurt(n){const P=n.p,T=n.type,s={},seeds={},own=(P.seed|0);
  (def(n).zones||[]).forEach(z=>{const v=hitsOf(T,z[0],zv(n,z)),k=T==='flash'&&z[0]==='power'?'write':z[0];if(v)s[k]=v;if(own)seeds[k]=[...(T+k)].reduce((a,c)=>a*31+c.charCodeAt(0)|0,own);});
  if(T==='flash')(P.marks||[]).forEach(m=>{const k='cell'+Math.floor(m.x*CELLS);s[k]=CELL[m.k];seeds[k]=m.seed|0;});
  if(T==='fat')(P.links||[]).forEach(l=>s['clu'+Math.floor(l.x*40)]=1);
  if(T==='bus'){((P.lines||{}).cut||[]).forEach(b=>s['line'+b]=1);(P.loose||[]).forEach(b=>s['line'+b]=2);}
  if(T==='sensor'&&P.wires)P.wires.cut.forEach((c,i)=>{if(c)s[WIRES[i]]=c;});
  return {s,seeds};}
 /* the same spot as a control of the app */
 function spot(n,k,step){const T=n.type,i=+(k.match(/\d+$/)||[0])[0],tip=(id,name,rest)=>`data-tip="${id}" aria-label="${esc(name)}${step?', '+rest:''}" role="button"`,wire=['','cut','loose'][step];
  if(k.startsWith('cell'))return `data-h="cell" data-i="${i}" class="ck-spot cell" ${tip(i<2?'head':'cell','Memory cell '+(i+1),['','worn','worn twice','pierced','erased'][step])}`;
  if(k.startsWith('clu'))return `data-h="clu" data-i="${i}" class="ck-spot clu hot${step?' re':''}" tabindex="${i?-1:0}" ${tip(k,'Cluster '+(i+1),'linked elsewhere')}`;
  if(T==='bus')return `data-h="line" data-b="${i}" class="ck-spot bit hot ${wire}" tabindex="0" ${tip(k,`Line ${i}, worth ${1<<i}`,wire)}`;
  if(T==='sensor'){const j=WIRES.indexOf(k);return `data-h="wire" data-i="${j}" class="ck-spot bw hot ${wire}" ${tip(k,DST[j]+' wire',wire)}`;}
  const z=def(n).zones.find(z=>z[0]===zoneOf(T,k));return `data-h="zone" data-k="${z[0]}" data-live="${z[3]||''}" class="ck-spot zone hot${step?z[3]?' isl':' isb':''}" tabindex="0" ${tip(z[0],z[1],'damaged '+step+' of 3')}`;}

 /* the names beside a spot are part of it */
 const NAMES={'clock.crystal':[180,78,76,28],'clock.sync':[18,284,564,28],'buffer.residual':[228,256,78,22],'buffer.write':[474,256,41,68],'buffer.overflow':[322,20,92,22],'flash.address':[96,40,90,18],'flash.power':[56,286,84,24]};

 const real={};/* was the picture there when the part was drawn? If that changes, it has to be drawn again */const stale=n=>!!ENV[n.type]&&n.type!=='waveform'&&real[n.id]!==!!comes(n);
 function near(n){real[n.id]=!!comes(n);const T=drawnAs(n.type),L=LIVE[T](n),{s,seeds}=hurt(n),attrs={};let d=DRAWN[T].open;if(L.base)d=L.base(d);
  /* the content of the groups first. The names stay until the drawing is broken, cracks.js looks for them */
  d=d.replace(/<g data-h="([^"]+)">([\s\S]*?)<\/g>/g,(m,k,c)=>{if(!(k in L.g))return m;const q=L.g[k];if(q===null)return '';attrs[k]=q[0]+(q[2]?` data-tip="${q[2]}"`:'');const v=q[1];return `<g data-h="${k}">${v===null?c:typeof v==='function'?v(c):v}</g>`;});
  const breaks=!/^(osc|delay|filter|distortion|bitcrusher|sampler|mixer|video)$/.test(T);
  if(breaks)d=Crack.open(T,d,s,{seeds,ends:Dmg.cutEnds,only:T==='adc'||T==='clock'||T==='buffer'||T==='processor'||T==='flash'?k=>/^cell/.test(k)||def(n).zones.some(z=>z[0]===zoneOf(T,k)):null});
  d=d.replace(/<g class="ck-spot" data-spot="([^"]+)"[^>]*>/g,(m,k)=>{const b=/^(cell|clu|line|wire)/.test(k)?0:NAMES[T+'.'+zoneOf(T,k)];return `<g ${spot(n,k,s[k]||0)}>`+(b?r('pad0',...b):'');}).replace(/<g data-h="([a-zA-Z]+\d*|cell\d+|clu\d+|m\d\d)">/g,(m,k)=>attrs[k]!==undefined?`<g ${attrs[k]}>`:/^(cell|overflow|write|address|crystal|sync|hold|reference|chroma|residual)/.test(k)&&breaks?'<g pointer-events="none">':`<g data-tip="${k}">`);
  return `<g class="dr d-${T}">${d}${lead(n)}${L.over||''}</g>`;}
 /* from afar. The oscillator shows its own wave, the rest stays as it was drawn */
 function small(t,n,broken){const T=drawnAs(t);let d=DRAWN[T].small,hit=broken&&n&&n.p&&n.type&&(d=>d.b+d.l>0)(damage(n));
  if(T==='osc'){const w=n&&n.p&&typeof waveOf==='function'&&S&&waveOf(n.id),v=X=>w?Sig.at(w,(X-18)/46):Math.sin((X-18)/46*4*Math.PI)*.6;let q='';if(!w)for(let x=0;x<=46;x++)q+=(x?'L':'M')+(18+x)+' '+f(38.5-v(18+x)*18);d+=p('yl',w?Sig.trace(w,18,18,46,41,46):q);}
  return `<g class="dr sm">${Crack.small(T,d,hit)}</g>`;}
 /* the stretch of sound in the sampler: how loud the bytes are along the picture, the marked piece full, the rest faint. A file has no colours, there it is yellow */
 function sound(n,p0){const a0=val(n,'start'),b0=val(n,'end');if(p0.width&&p0.kind==='rgb'){const cut=(on,dense)=>rgb(n,59,39,482,95,(c,u,X,Y)=>{const g=(X-54)/492;return (g>=a0&&g<=b0)===on&&Math.abs(Y-86)<4+44*bright(p0,c,u);},dense);return `<g opacity=".5">${cut(false)}</g>`+cut(true,1);}
  const bytes=p0.bytes;const N=97,m=36,a=val(n,'start'),b=val(n,'end'),l=[];for(let i=0;i<N;i++){const s=Math.floor(i/N*bytes.length),e=Math.floor((i+1)/N*bytes.length),k=Math.max(1,Math.floor((e-s)/400));let q=0,c=0;for(let j=s;j<e;j+=k){q+=Math.abs(bytes[j]-128);c++;}l.push(c?q/c/128:0);}
  const top=Math.max(.05,...l);const h=X=>4+44*l[Math.max(0,Math.min(N-1,Math.floor((X-54)/492*N)))]/top,side=dots(59,39,482,95,(X,Y)=>{const u=(X-54)/492;return (u<a||u>b)&&Math.abs(Y-86)<h(X);}),mid=dots(59,39,482,95,(X,Y)=>{const u=(X-54)/492;return u>=a&&u<=b&&Math.abs(Y-86)<h(X);},1);return p('i',side)+p('yd',mid);}
 return {near,small,socket,sound,env,stale,feed:f=>from=f,lineAt,padAt,outAt,cluAt,bAt,FILEB,CELLS};
})();
window.nearOwn=Object.fromEntries(Object.keys(PARTS).filter(drawnAs).map(k=>[k,n=>fresh(n)?Drawn.near(n):null]));

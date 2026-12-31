/* Sends a picture through the parts on the bench: follows the cables, asks faults.js for each part, puts converters where the
   kind of data changes, and remembers what it has already worked out.
   ctx: {source, media, stages, pause, exp, frame, fps, width, height, cell, unit}. cell: passes over a large picture, see bytes.js.
   A clip also has frames, keys (where its full pictures are) and film, a name for it. source(node, frame) gives any of its frames. short: a preview may
   follow the movement over the last few frames only.
   unit: how large this picture is compared with one of the usual size, 1 unless it is a quick preview. */
const Engine=(function(){
 const {hash:H,clamp,passes,thin,resize}=Bytes,F=Faults;
 /* where a part sits in the camera, and with it what kind of data it works on */
 const RANK={in:-1,sensor:0,clock:0,adc:1,bus:1,board:1,buffer:1,processor:2,video:2,flash:3,controller:3,fat:3,out:9},TYPE=['pixels','samples','image','file'];
 class Bad extends Error{constructor(kind,msg,node){super(msg);this.kind=kind;this.node=node;}}
 function digest(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}return (a>>>0).toString(36)+(b>>>0).toString(36)+s.length;}
 /* what has been worked out. Counted in bytes, because one picture can weigh 1 or 70 MB. When it gets too much, the results of
    earlier runs go first, the oldest before the others. If one run alone is too large, its beginning stays, because the next run
    starts there again, and with it what more than one part is waiting for; in a clip the next frame needs the newest instead */
 const memo=new Map(),limit={bytes:5e8};let turn=0,still=true;
 function keep(key,pkt,shared){memo.set(key,{pkt,turn,shared});const uses=new Map();let sum=0;for(const {pkt:{bytes:b}} of memo.values()){const n=uses.get(b)||0;if(!n)sum+=b.length;uses.set(b,n+1);}
  const full=()=>sum>limit.bytes||memo.size>300;if(!full())return;
  const now=[],old=[],both=[];for(const [k,m] of memo)if(k!==key)(m.turn!==turn?old:still&&m.shared?both:now).push(k);if(still)now.reverse();
  for(const k of [...old,...now,...both]){if(!full())break;const b=memo.get(k).pkt.bytes,n=uses.get(b)-1;uses.set(b,n);if(!n)sum-=b.length;memo.delete(k);}}
 const recall=k=>{const m=memo.get(k);if(!m)return;m.turn=turn;memo.delete(k);memo.set(k,m);return m.pkt;};

 const encode=(p,cell=1)=>{const q=Bytes.tiles(p,cell);return {kind:'file',bytes:Jpeg.encode(q),w0:p.width,h0:p.height,tile:q.tile};};
 function toRGB(p,node){if(p.kind==='file')try{const q=Jpeg.decode(p.bytes,Math.max(4e6,4*(p.w0||0)*(p.h0||0)));return p.tile>1?Bytes.untile(q,p.tile,p.w0,p.h0):q;}catch(e){throw new Bad('decode','The file can no longer be read as a picture.',node);}
  if(!Bytes.whole(p))throw new Bad('shape','The data no longer has the length of a picture.',node);return p;}

 /* the same, remembered: reading a large file takes a while, and several places may ask */
 const pixels=({key,pkt},node)=>{if(pkt.kind!=='file')return toRGB(pkt,node);const k=key+'px';let p=recall(k);if(!p)keep(k,p=toRGB(pkt,node));return p;};

 // ---------- cables
 const edgeTo=(g,id,port)=>g.edges.find(e=>e.to===id&&(e.port||0)===port);
 function outType(g,id,depth=0){const n=g.nodes.find(x=>x.id===id);if(!n||depth>40||n.type==='in')return 'any';if(n.type==='device')return 'image';if(RANK[n.type]!==undefined)return TYPE[RANK[n.type]];const e=edgeTo(g,id,0);return e?outType(g,e.from,depth+1):'any';}
 /* a part that expects an earlier kind of data gets it through a converter */
 function converter(g,e){const t=g.nodes.find(n=>n.id===e.to),f=outType(g,e.from);if(!t||f==='any'||t.type==='out')return null;const want=t.type==='device'?'pixels':TYPE[RANK[t.type]];if(!want||e.port&&f!=='file')return null;return TYPE.indexOf(f)>TYPE.indexOf(want)?{from:f,to:want,mode:e.conv||(f==='file'?'decode':'clean')}:null;}
 /* what one run knows about a set of cables: who feeds whom, and which parts have been worked out already. A part that feeds two
    others is asked for twice, so without this a row of mixers would double the work with every part */
 function known(ctx,g){let t=ctx.once.get(g);if(!t){const from=new Map();g.edges.forEach(e=>{const l=from.get(e.to);l?l.push(e.from):from.set(e.to,[e.from]);});ctx.once.set(g,t={from,loop:new Map(),done:new Map(),count:new Map()});}return t;}
 /* does the picture come back to this part? Only then it matters which way it came */
 function loops(t,id){let v=t.loop.get(id);if(v===undefined){const s=new Set(),todo=[id];while(todo.length&&!s.has(id))for(const k of t.from.get(todo.pop())||[])if(!s.has(k)){s.add(k);todo.push(k);}t.loop.set(id,v=s.has(id));}return v;}
 async function visit(g,id,ctx,seen,depth){
  const n=g.nodes.find(x=>x.id===id);if(n.type==='in')return ctx.source(n,ctx.frame||0);
  if(seen.includes(id)){if(depth>=2)return ctx.source(g.nodes.find(x=>x.type==='in'),ctx.frame||0);seen=[];depth++;}
  seen=[...seen,id];
  const t=known(ctx,g),f0=ctx.frame||0,at=id+'/'+f0+'/'+depth+'/'+(loops(t,id)?seen.join():''),was=t.done.get(at);if(was&&(!ctx.stages||ctx.stages[id])){const pkt=recall(was);if(pkt)return {key:was,pkt};/* it was needed after all: from here on this run forgets the oldest first */still=false;}
  /* no camera comes near this. A file made to block the app does */
  const c=(t.count.get(f0)||0)+1;if(c>2000+4*g.nodes.length)throw new Bad('tangle','The cables run in too many loops.',id);t.count.set(f0,c);
  const A=await feed(g,n,0,ctx,seen,depth);if(n.type==='out')return A;
  let B=null;const side=edgeTo(g,id,1),m=n.p.b&&ctx.media&&ctx.media(n.p.b);
  if(m){const w=A.pkt.width||ctx.width,h=A.pkt.height||ctx.height;const f=(ctx.frame||0)%(m.frames||1);B={key:'b'+n.p.b+w+'x'+h+(f?'f'+f:''),pkt:await m.at(w,h,f)};}else if(side&&!side.cut&&!n.p.b)B=await feed(g,n,1,ctx,seen,depth);
  const sg=Sig.key(g,n.id),dev=n.type==='device',roll=(n.type==='video'||n.type==='sensor'&&n.p.fps||dev)&&ctx.frames>1,live=dev||F.any(n.p.live)||[...(n.p.wires?n.p.wires.cut:[])].includes(2)||(n.p.loose||[]).length>0;
  const key=digest(A.key+'/'+(B?B.key:'')+n.type+JSON.stringify(n.p)+sg+(dev?JSON.stringify(n.dev):'')+(live?'e'+ctx.exp:'')+(sg||dev||live||roll?'f'+(ctx.frame||0):'')+(roll?ctx.film+'/'+ctx.frames+'/'+ctx.keys+'/'+(ctx.short||0):'')+'c'+(ctx.cell||1)+'u'+(ctx.unit||1));
  let pkt=recall(key);if(!pkt){if(ctx.pause)await ctx.pause();pkt=await apply(g,n,A,B,ctx,seen,depth);keep(key,pkt,g.edges.filter(e=>e.from===id).length>1);}
  if(ctx.stages)ctx.stages[id]={before:A.pkt,after:pkt,keys:[A.key,key]};t.done.set(at,key);
  return {key,pkt};
 }
 async function feed(g,n,port,ctx,seen,depth){
  const e=edgeTo(g,n.id,port);if(!e||e.cut)throw new Bad('nosignal',e?'cut':'unplugged',{from:e&&e.from,to:n.id});
  const r=await visit(g,e.from,ctx,seen,depth),c=converter(g,e);if(!c||c.mode!=='raw'&&c.mode!=='planar')return r;
  const k=digest(r.key+c.mode);let p=recall(k);
  if(!p){const c1=ctx.cell||1;if(c.mode==='planar')p=passes(pixels(r,e.from),c1,Bytes.planar);else{const f=r.pkt.kind==='file'?r.pkt:encode(toRGB(r.pkt,e.from),c1);p=resize(Bytes.raster(f.bytes,Math.max(16,Math.round(Math.sqrt(f.bytes.length/3*f.w0/f.h0)))),f.w0,f.h0);}keep(k,p);}
  return {key:k,pkt:p};
 }

 // ---------- parts
 const LIVE={clock:'clock',readout:'readout',residue:'residue'};
 async function apply(g,n,A,B,ctx,seen,depth){
  const q=n.p,t=n.type,seed=q.seed|0,z=q.z||{},lv=q.live||{},d=q.d||{},cell=ctx.cell||1,tile=cell,unit=ctx.unit||1,wires=Sig.attach(g,n,ctx.frame||0,ctx.fps||12);
  /* a seed that is new with every exposure */
  const now=Math.floor(H(((ctx.exp||0)*7919+(ctx.frame||0)*104729+seed)|0)*2e9);
  const rgb=()=>pixels(A,n.id),file=(Q=A)=>{if(Q.pkt.kind==='file')return Q.pkt;const k=Q.key+'jpg'+tile;let f=recall(k);if(!f)keep(k,f=encode(toRGB(Q.pkt,n.id),tile));return f;},each=(p,f)=>passes(p,cell,f),keepT={},keepL={};
  switch(t){
   case 'sensor':{let p=rgb();
    /* fewer pictures a second: each one stays until the next is taken */
    const fps=ctx.fps||12,f=ctx.frame||0;if(ctx.frames>1&&q.fps<fps){const k=Math.min(f,Math.ceil(Math.floor(f*q.fps/fps+1e-6)*fps/q.fps-1e-6));if(k!==f)p=pixels(await feed(g,n,0,{...ctx,frame:k,stages:null},seen,depth),n.id);}
    /* fewer pixels: all damage happens on the small sensor, so it is as coarse as the picture */
    const W0=p.width,H0=p.height,long=Math.max(W0,H0);if(q.res<long){const m=Bytes.fewer(W0,H0,cell,q.res);return resize(await apply(g,{...n,p:{...q,res:undefined,fps:undefined}},{key:A.key+'small'+q.res+'/'+f,pkt:resize(p,m.w,m.h)},B,{...ctx,cell:m.cell},seen,depth),W0,H0);}
    const w=q.wires||{routes:[0,1,2,4],cut:[0,0,0,0]},marks=q.marks||[],drawn=m=>m.pts;
    p=each(p,x=>F.wires(x,{routes:w.routes,cut:w.cut.map(c=>c===1),wires,keep:keepT}));
    p=F.wells(p,{faults:marks.filter(m=>m.k!=='scratch'&&!drawn(m)).map(m=>({kind:m.k,x:m.x,y:m.y,seed:m.seed})),seed},cell);
    for(const m of marks)if(drawn(m))p=Cut.run(p,m,seed);
    const cut=w.cut.map((c,i)=>c===2&&H(now+i*77)<.55);if(cut.some(Boolean))p=each(p,x=>F.wires(x,{cut}));
    return F.wells(p,{faults:Object.keys(lv).filter(k=>lv[k]).map((k,i)=>({kind:LIVE[k],x:.5,y:H(now+i*13),seed:now+i*991})),seed:0},cell);}
   case 'clock':case 'adc':return each(rgb(),x=>F[t](F[t](x,{...d,faults:z,seed,wires,keep:keepT}),{faults:lv,seed:now,keep:keepL}));
   case 'bus':case 'board':{const L=q.lines||{cut:[],short:[]},pulled=b=>t==='bus'&&d['lag'+b]>0,flat=A.pkt.kind==='file',s={from:L.from,opens:Array.from({length:8},(_,i)=>L.cut.includes(i)),shorts:L.short.map(s=>({a:s[0],b:s[1],seed:3})),lag:Array.from({length:8},(_,b)=>Math.round((d['lag'+b]||0)*unit)),swing:60*unit,step:flat?1:3,seed,/* on a line that was pulled a signal swings the pull, on a straight one it flips the bit */wires:wires.map(w=>/^bit\d$/.test(w.port)&&pulled(w.port[3])?{...w,port:'lag'+w.port[3]}:w),keep:keepT},lines=q.loose||[];
    return each(A.pkt,x=>{const p=F.bus(x,s);return lines.length?F.flaky(p,{lines,seed:now}):p;});}
   case 'buffer':{const p=rgb(),b=B&&resize(toRGB(B.pkt,n.id),p.width,p.height);return each(p,(x,same)=>{const o=b&&same(b);return F.buffer(F.buffer(x,{faults:z,seed,wires,keep:keepT},o),{faults:lv,seed:now},o);});}
   case 'processor':{const own=(q.quant||[]).some(v=>v!=null);return each(rgb(),x=>{const p=F.processor(x,{faults:z,matrix:q.matrix,seed,wires,keep:keepT});return own?Jpeg.decode(Jpeg.encode(p,88,q.quant)):p;});}
   case 'flash':{const m=q.marks||[];if(!m.length&&!lv.power&&!z.address)return A.pkt;let f=file();const by=(f.tile||1)**2;f=F.flash(f,{faults:m.map(x=>({kind:x.k,x:x.x,seed:x.seed})),seed},by);if(z.address)f=F.controller(f,{faults:{address:z.address},seed},by);if(lv.power)f=F.power(f,{power:lv.power,seed:now},by);return f;}
   case 'controller':{if(!F.any(z)&&!lv.write)return A.pkt;let f=file();const by=(f.tile||1)**2;f=F.controller(f,{faults:z,seed},by);if(lv.write)f=F.controller(f,{faults:{ecc:Math.min(5,lv.write),bad:Math.max(0,lv.write-5)},seed:now},by);return f;}
   case 'fat':{const L=q.links||[],size=d.size??100;if(!L.length&&size===100)return A.pkt;return F.fat(file(),{faults:[...L.map(l=>({kind:l.k,x:l.x,to:l.to})),...(size===100?[]:[{kind:'size',factor:size/100}])]},B&&file(B));}
   case 'video':return ctx.frames>1?film(g,n,A,ctx,seen,depth):video(n,A,B,cell,wires);
   case 'device':{const isI=k=>Sig.isI(k),own=new Set(g.nodes.filter(isI).map(k=>k.id)),inner={nodes:[...n.dev.nodes,...g.nodes.filter(isI)],edges:n.dev.edges,patch:[...(n.dev.patch||[]),...(g.patch||[]).flatMap(c=>{if(own.has(c.to))return [c];if(c.to!==n.id)return [];const i=c.port.indexOf('.');return i<0?[]:[{...c,to:c.port.slice(0,i),port:c.port.slice(i+1)}];})]};return (await visit(inner,inner.nodes.find(x=>x.type==='out').id,{...ctx,stages:null,film:ctx.film+n.id+'/'+(ctx.frames>1?digest(above(g,n.id)):''),source:async(_,k)=>k===(ctx.frame||0)?A:feed(g,n,0,{...ctx,frame:k,stages:null},seen,depth)},[],0)).pkt;}
   case 'mixer':{if(!B)return A.pkt;const p=rgb(),b=resize(toRGB(B.pkt,n.id),p.width,p.height);return each(p,(x,same)=>F.mixer(x,{...d,keep:keepT},same(b)));}
   case 'feedback':return each(rgb(),x=>F.feedback(x,d));
   case 'hex':return each(A.pkt,x=>F.hex(x,q));
   case 'format':return each(A.pkt,x=>F.format(x,d));
   /* sound: the bytes in the order they lie in, or sorted by colour. A file has no colours to sort */
   default:{const o={...d,action:q.action,clip:q.clip,mode:q.mode||'high',keep:keepT};return each(A.pkt,x=>q.order==='planar'&&x.kind==='rgb'?Bytes.planar(F.sound(t,Bytes.planes(x),o)):F.sound(t,x,o));}
  }}

 // ---------- movement between two stills, for the video chip
 function luma(p){const n=p.width*p.height,o=new Uint8Array(n),a=p.bytes;for(let i=0;i<n;i++)o[i]=(a[3*i]*77+a[3*i+1]*150+a[3*i+2]*29)>>8;return o;}
 function motion(a,b,range){const w=a.width,h=a.height,B=Math.max(6,Math.round(w/30)),A=luma(a),C=luma(b),nx=Math.ceil(w/B),ny=Math.ceil(h/B),mv=new Int16Array(nx*ny*2),st=Math.max(1,Math.round(B/6));
  for(let by=0;by<ny;by++)for(let bx=0;bx<nx;bx++){let best=1e9,mx=0,my=0;const cost=(dx,dy)=>{let e=(Math.abs(dx)+Math.abs(dy))*2;for(let y=by*B;y<Math.min(h,(by+1)*B);y+=st)for(let x=bx*B;x<Math.min(w,(bx+1)*B);x+=st){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h){e+=60;continue;}e+=Math.abs(C[y*w+x]-A[Y*w+X]);if(e>=best)return;}if(e<best){best=e;mx=dx;my=dy;}};
    cost(0,0);const S=Math.max(1,Math.round(range/3));for(let dy=-range;dy<=range;dy+=S)for(let dx=-range;dx<=range;dx+=S)cost(dx,dy);const cx=mx,cy=my;if(S>1)for(let dy=-S+1;dy<S;dy++)for(let dx=-S+1;dx<S;dx++)cost(cx+dx,cy+dy);mv[(by*nx+bx)*2]=mx;mv[(by*nx+bx)*2+1]=my;}
  return {mv,B,nx};}
 function warp(p,m,k){const w=p.width,h=p.height,o=new Uint8Array(p.bytes.length),a=p.bytes;for(let y=0,i=0;y<h;y++)for(let x=0,q=Math.floor(y/m.B)*m.nx*2;x<w;q+=2){const gx=Math.round(m.mv[q]*k),r=clamp(y+Math.round(m.mv[q+1]*k),0,h-1)*w;for(const e=Math.min(w,x+m.B);x<e;x++,i+=3){const u=x+gx,j=(r+(u<0?0:u>=w?w-1:u))*3;o[i]=a[j];o[i+1]=a[j+1];o[i+2]=a[j+2];}}return {...p,bytes:o};}
 function video(n,A,B,cell,wires){const d=n.p.d||{},N=Math.round(d.passes??0);if(!B||!N)return A.pkt;const p=toRGB(A.pkt,n.id),b=resize(toRGB(B.pkt,n.id),p.width,p.height),osc=wires.find(a=>a.port==='motion'),a0=thin(p,cell),m=motion(a0,thin(b,cell),Math.round(a0.width/18));
  return passes(p,cell,x=>{for(let i=0;i<N;i++)x=warp(x,m,(d.pull??100)/100*(osc?1+osc.at(i/Math.max(1,N-1))*2:1));return x;});}

 // ---------- a clip in the video chip
 /* everything that has a say in what reaches a part, without the part itself */
 function above(g,id){const has=new Set(),go=i=>g.edges.filter(e=>e.to===i).forEach(e=>{if(!has.has(e.from)){has.add(e.from);go(e.from);}});go(id);return JSON.stringify([g.nodes.filter(n=>has.has(n.id)).map(n=>[n.id,n.type,n.p,n.dev,Sig.key(g,n.id)]),g.edges.filter(e=>has.has(e.to)||e.to===id).map(e=>[e.from,e.to,e.port,e.conv,e.cut])]);}
 /* The chip stores a clip as a full picture now and then, and in between only where the blocks came from and what has to be corrected.
    Corrections are small whole numbers in steps of STEP, and what is hardly there is left out, as in a real video file.
    A player builds every frame on the one before it. So when a full picture is missing, it goes on with whatever it has: the movement
    of the new scene pushes the old picture around, until the next full picture arrives */
 const STEP=6,FIX=Int16Array.from({length:511},(_,i)=>{const d=i-255;return Math.abs(d)<STEP?0:Math.round(d/STEP)*STEP;});
 function next(acc,prev,cur,m,k,keep){const w=acc.width,h=acc.height,o=new Uint8Array(acc.bytes.length),a=acc.bytes,b=prev.bytes,c=cur.bytes,X=w-1,Y=h-1;
  for(let y=0,i=0;y<h;y++){const r=Math.floor(y/m.B)*m.nx;for(let x=0;x<w;){const q=(r+Math.floor(x/m.B))*2,vx=m.mv[q],vy=m.mv[q+1],gx=Math.round(vx*k),gy=Math.round(vy*k),e=Math.min(w,(Math.floor(x/m.B)+1)*m.B),ya=Math.max(0,Math.min(Y,y+gy))*w,yb=Math.max(0,Math.min(Y,y+vy))*w;
   for(;x<e;x++){let u=x+gx,v=x+vx;u=u<0?0:u>X?X:u;v=v<0?0:v>X?X:v;u=(ya+u)*3;v=(yb+v)*3;for(let j=0;j<3;j++,i++){const z=a[u+j]+FIX[c[i]-b[v+j]+255]*keep;o[i]=z<0?0:z>255?255:z;}}}}
  return {...acc,bytes:o};}
 /* what a player knows after a frame: remembered for the last one and every twelfth, because the next frame builds on it */
 const reels=new Map();function store(k,v,old){if(old)reels.delete(old);reels.delete(k);reels.set(k,v);let sum=0;for(const [q,p] of [...reels].reverse()){sum+=p.acc.bytes.length*2;if(sum>limit.bytes/3&&q!==k)reels.delete(q);}}
 async function film(g,n,A,ctx,seen,depth){
  const d=n.p.d||{},f=ctx.frame||0,keys=ctx.keys,gone=new Set(n.p.drop||[]),pull=(d.pull??100)/100,keep=(d.residual??100)/100,cell=ctx.cell||1,osc=Sig.attach(g,n,0,ctx.fps||12).find(a=>a.port==='motion');
  let i=keys.length-1;while(i>0&&keys[i]>f)i--;let hurt=pull!==1||keep!==1||!!osc;while(gone.has(keys[i])){hurt=true;if(!i)break;i--;}
  const s=keys[i],none=gone.has(s);if(!hurt||s===f&&!none)return A.pkt;
  const end=pixels(A,n.id),grey=()=>({...end,bytes:new Uint8Array(end.bytes.length).fill(128)});if(s===f)return grey();
  /* a frame before the chip. One that can't be read any more is as if nothing had moved */
  const at=async(k,or)=>{if(k===f)return end;try{return pixels(await feed(g,n,0,{...ctx,frame:k,stages:null},seen,depth),n.id);}catch(e){if(e instanceof Bad&&e.kind==='decode'&&or)return or;throw e;}};
  const id=digest([above(g,n.id),JSON.stringify(n.p),Sig.key(g,n.id),ctx.film,ctx.exp,ctx.width,ctx.height,ctx.unit,keys].join('/'))+'/';
  let from=s,acc=null,prev=null,rough=false;for(let k=f;k>s;k--){const r=reels.get(id+k);if(r){({acc,prev}=r);from=k;break;}}
  if(!acc){acc=none?grey():await at(s);prev=none?await at(s,acc):acc;if(ctx.short&&f-s>ctx.short){from=f-ctx.short;prev=await at(from,prev);rough=true;}}
  for(let k=from+1;k<=f;k++){if(ctx.pause)await ctx.pause();const cur=await at(k,prev);
   if(!gone.has(k)&&cur!==prev){const a=thin(prev,cell),m=motion(a,thin(cur,cell),Math.max(4,Math.round(a.width/60))),q=pull*(osc?1+osc.at(k/Math.max(1,ctx.frames-1))*2:1),b=prev,sound=acc===prev&&q===1&&keep===1;
    /* prev is what the chip itself plays back, not the original: that way its rounding never adds up from frame to frame */
    prev=passes(b,cell,(x,same)=>next(x,same(b),same(cur),m,1,1));acc=sound?prev:passes(acc,cell,(x,same)=>next(x,same(b),same(cur),m,q,keep));}
   else prev=cur;if(!rough)store(id+k,{acc,prev},(k-1)%12?id+(k-1):null);}
  return acc;}

 /* {ok, rgb: the finished picture, out: the same as it left the last part, perhaps still a file}, or what went wrong */
 async function run(g,ctx){ctx={...ctx,once:new Map()};turn++;still=!(ctx.frames>1);let out;try{const o=g.nodes.find(n=>n.type==='out');const v=await visit(g,o.id,ctx,[],0);out=v.pkt;return {ok:true,rgb:pixels(v,edgeTo(g,o.id,0).from),out};}
  catch(e){if(e.stopped)throw e;const r={ok:false,kind:e instanceof Bad?e.kind:'error',msg:String(e.message||e),node:e.node,out};
   /* a file nobody can read any more: last is the same picture as it was before, at the last part where it could be read */
   if(r.kind==='decode'){let id=g.nodes.find(n=>n.type==='out').id;for(let i=0;i<200&&!r.last;i++){const f=edgeTo(g,id,0);if(!f)break;id=f.from;try{const v=await visit(g,id,ctx,[],0);if(!r.out&&v.pkt.kind==='file')r.out=v.pkt;r.last=pixels(v,id);}catch(x){if(x.stopped)throw x;}if(g.nodes.find(n=>n.id===id).type==='in')break;}}
   return r;}}
 /* The size of the finished picture: P, or less when a sensor on its way has fewer pixels. In the camera every picture stays large, only
    the finished one is taken down. Where cables meet, the finer picture counts. A second picture out of the folder has no say */
 function size(g,P){const reach=(g,first)=>{const got=new Map(),go=id=>{if(got.has(id))return got.get(id);got.set(id,0);const n=g.nodes.find(k=>k.id===id);let v=n&&n.type==='in'?first:0;
   if(n&&n.type!=='in'){for(const e of g.edges)if(e.to===id&&!e.cut&&!(e.port&&n.p.b))v=Math.max(v,go(e.from));if(n.type==='device')v=reach(n.dev,v);if(n.type==='sensor')v=Math.min(v,n.p.res||v);}got.set(id,v);return v;},o=g.nodes.find(k=>k.type==='out');return o?go(o.id):0;},r=reach(g,1e9);
  return r&&r<Math.max(P.w,P.h)?Bytes.fewer(P.w,P.h,P.cell,r):P;}
 return {run,size,encode,toRGB,pixels,converter,edgeTo,RANK,memo,limit};
})();

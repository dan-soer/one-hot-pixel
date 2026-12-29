/* Sends a picture through the parts on the bench: follows the cables, asks faults.js for each part, puts converters where the
   kind of data changes, and remembers what it has already worked out.
   ctx: {source, media, stages, pause, exp, frame, fps, width, height, cell, unit}. flat: a file in one piece, for other programs, and not in tiles. cell: passes over a large picture, see bytes.js.
   unit: how large this picture is compared with one of the usual size, 1 unless it is a quick preview. */
const Engine=(function(){
 const {hash:H,clamp,passes,thin,resize}=Bytes,F=Faults;
 /* where a part sits in the camera, and with it what kind of data it works on */
 const RANK={in:-1,sensor:0,clock:0,adc:1,bus:1,board:1,buffer:1,processor:2,video:2,flash:3,controller:3,fat:3,out:9},TYPE=['pixels','samples','image','file'];
 class Bad extends Error{constructor(kind,msg,node){super(msg);this.kind=kind;this.node=node;}}
 function digest(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}return (a>>>0).toString(36)+(b>>>0).toString(36)+s.length;}
 /* what has been worked out, the oldest is forgotten first. Counted in bytes, because one picture can weigh 1 or 70 MB */
 const memo=new Map(),limit={bytes:5e8};
 function keep(key,pkt){memo.set(key,pkt);const seen=new Set();let sum=0;for(const [k,p] of [...memo].reverse()){if(!seen.has(p.bytes)){seen.add(p.bytes);sum+=p.bytes.length;}if(sum>limit.bytes&&p!==pkt||memo.size>300&&k!==key)memo.delete(k);}}
 const recall=k=>{const p=memo.get(k);if(p){memo.delete(k);memo.set(k,p);}return p;};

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
 async function visit(g,id,ctx,seen,depth){
  const n=g.nodes.find(x=>x.id===id);if(n.type==='in')return ctx.source(n);
  if(seen.includes(id)){if(depth>=2)return ctx.source(g.nodes.find(x=>x.type==='in'));seen=[];depth++;}
  seen=[...seen,id];
  const A=await feed(g,n,0,ctx,seen,depth);if(n.type==='out')return A;
  let B=null;const side=edgeTo(g,id,1),m=n.p.b&&ctx.media&&ctx.media(n.p.b);
  if(m){const w=A.pkt.width||ctx.width,h=A.pkt.height||ctx.height;B={key:'b'+n.p.b+w+'x'+h,pkt:await m.at(w,h)};}else if(side&&!side.cut&&!n.p.b)B=await feed(g,n,1,ctx,seen,depth);
  const sg=Sig.key(g,n.id),dev=n.type==='device',live=dev||F.any(n.p.live)||[...(n.p.wires?n.p.wires.cut:[])].includes(2)||(n.p.loose||[]).length>0;
  const key=digest(A.key+'/'+(B?B.key:'')+n.type+JSON.stringify(n.p)+sg+(dev?JSON.stringify(n.dev):'')+(live?'e'+ctx.exp:'')+(sg||dev||live?'f'+(ctx.frame||0):'')+'c'+(ctx.cell||1)+(ctx.flat?'flat':'')+'u'+(ctx.unit||1));
  let pkt=recall(key);if(!pkt){if(ctx.pause)await ctx.pause();pkt=await apply(g,n,A,B,ctx,seen,depth);keep(key,pkt);}
  if(ctx.stages)ctx.stages[id]={before:A.pkt,after:pkt};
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
  const q=n.p,t=n.type,seed=q.seed|0,z=q.z||{},lv=q.live||{},d=q.d||{},cell=ctx.cell||1,tile=ctx.flat?1:cell,unit=ctx.unit||1,wires=Sig.attach(g,n,ctx.frame||0,ctx.fps||12);
  /* a seed that is new with every exposure */
  const now=Math.floor(H(((ctx.exp||0)*7919+(ctx.frame||0)*104729+seed)|0)*2e9);
  const rgb=()=>pixels(A,n.id),file=()=>A.pkt.kind==='file'?A.pkt:encode(rgb(),tile),each=(p,f)=>passes(p,cell,f),keepT={},keepL={};
  switch(t){
   case 'sensor':{let p=rgb();const w=q.wires||{routes:[0,1,2,4],cut:[0,0,0,0]},marks=q.marks||[],drawn=m=>m.pts;
    p=each(p,x=>F.wires(x,{routes:w.routes,cut:w.cut.map(c=>c===1),wires,keep:keepT}));
    p=F.wells(p,{faults:marks.filter(m=>m.k!=='scratch'&&!drawn(m)).map(m=>({kind:m.k,x:m.x,y:m.y,seed:m.seed})),seed},cell);
    for(const m of marks)if(drawn(m))p=Cut.run(p,m,seed);
    const cut=w.cut.map((c,i)=>c===2&&H(now+i*77)<.55);if(cut.some(Boolean))p=each(p,x=>F.wires(x,{cut}));
    return F.wells(p,{faults:Object.keys(lv).filter(k=>lv[k]).map((k,i)=>({kind:LIVE[k],x:.5,y:H(now+i*13),seed:now+i*991})),seed:0},cell);}
   case 'clock':case 'adc':return each(rgb(),x=>F[t](F[t](x,{...d,faults:z,seed,wires,keep:keepT}),{faults:lv,seed:now,keep:keepL}));
   case 'bus':case 'board':{const L=q.lines||{cut:[],short:[]},flat=A.pkt.kind==='file',s={opens:Array.from({length:8},(_,i)=>L.cut.includes(i)),shorts:L.short.map(s=>({a:s[0],b:s[1],seed:3})),lag:t==='board'?Array.from({length:8},(_,b)=>Math.round((d['lag'+b]||0)*unit)):[],swing:60*unit,step:flat?1:3,seed,wires,keep:keepT},lines=q.loose||[];
    return each(A.pkt,x=>{const p=F.bus(x,s);return lines.length?F.flaky(p,{lines,seed:now}):p;});}
   case 'buffer':{const p=rgb(),b=B&&resize(toRGB(B.pkt,n.id),p.width,p.height);return each(p,(x,same)=>{const o=b&&same(b);return F.buffer(F.buffer(x,{faults:z,seed,wires,keep:keepT},o),{faults:lv,seed:now},o);});}
   case 'processor':{const own=(q.quant||[]).some(v=>v!=null);return each(rgb(),x=>{const p=F.processor(x,{faults:z,matrix:q.matrix,seed,wires,keep:keepT});return own?Jpeg.decode(Jpeg.encode(p,88,q.quant)):p;});}
   case 'flash':{const m=q.marks||[];if(!m.length&&!lv.power)return A.pkt;let f=file();const by=ctx.flat?cell:(f.tile||1)**2;f=F.flash(f,{faults:m.map(x=>({kind:x.k,x:x.x,seed:x.seed})),seed},by);if(lv.power)f=F.power(f,{power:lv.power,seed:now},by);return f;}
   case 'controller':{if(!F.any(z)&&!lv.write)return A.pkt;let f=file();const by=ctx.flat?cell:(f.tile||1)**2;f=F.controller(f,{faults:z,seed},by);if(lv.write)f=F.controller(f,{faults:{ecc:lv.write},seed:now},by);return f;}
   case 'fat':{const L=q.links||[],size=d.size??100;if(!L.length&&size===100)return A.pkt;return F.fat(file(),{faults:[...L.map(l=>({kind:l.k,x:l.x,to:l.to})),...(size===100?[]:[{kind:'size',factor:size/100}])]},B&&(B.pkt.kind==='file'?B.pkt:encode(toRGB(B.pkt,n.id),tile)));}
   case 'video':return video(n,A,B,cell,wires);
   case 'device':{const isI=k=>Sig.isI(k),own=new Set(g.nodes.filter(isI).map(k=>k.id)),inner={nodes:[...n.dev.nodes,...g.nodes.filter(isI)],edges:n.dev.edges,patch:[...(n.dev.patch||[]),...(g.patch||[]).flatMap(c=>{if(own.has(c.to))return [c];if(c.to!==n.id)return [];const [i,s]=c.port.split('.');return [{...c,to:i,port:s}];})]};return (await visit(inner,inner.nodes.find(x=>x.type==='out').id,{...ctx,stages:null,source:async()=>A},[],0)).pkt;}
   case 'mixer':{if(!B)return A.pkt;const p=rgb(),b=resize(toRGB(B.pkt,n.id),p.width,p.height);return each(p,(x,same)=>F.mixer(x,d,same(b)));}
   case 'feedback':return each(rgb(),x=>F.feedback(x,d));
   case 'hex':return each(A.pkt,x=>F.hex(x,q));
   case 'format':return each(A.pkt,x=>F.format(x,d));
   default:return each(A.pkt,x=>F.sound(t,x,{...d,action:q.action,clip:q.clip,mode:q.mode||'high',keep:keepT}));
  }}

 // ---------- movement between two stills, for the video chip
 function luma(p){const n=p.width*p.height,o=new Uint8Array(n),a=p.bytes;for(let i=0;i<n;i++)o[i]=(a[3*i]*77+a[3*i+1]*150+a[3*i+2]*29)>>8;return o;}
 function motion(a,b,range){const w=a.width,h=a.height,B=Math.max(6,Math.round(w/30)),A=luma(a),C=luma(b),nx=Math.ceil(w/B),ny=Math.ceil(h/B),mv=new Int16Array(nx*ny*2),st=Math.max(1,Math.round(B/6));
  for(let by=0;by<ny;by++)for(let bx=0;bx<nx;bx++){let best=1e9,mx=0,my=0;const cost=(dx,dy)=>{let e=(Math.abs(dx)+Math.abs(dy))*2;for(let y=by*B;y<Math.min(h,(by+1)*B);y+=st)for(let x=bx*B;x<Math.min(w,(bx+1)*B);x+=st){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h){e+=60;continue;}e+=Math.abs(C[y*w+x]-A[Y*w+X]);}if(e<best){best=e;mx=dx;my=dy;}};
    cost(0,0);const S=Math.max(1,Math.round(range/3));for(let dy=-range;dy<=range;dy+=S)for(let dx=-range;dx<=range;dx+=S)cost(dx,dy);const cx=mx,cy=my;if(S>1)for(let dy=-S+1;dy<S;dy++)for(let dx=-S+1;dx<S;dx++)cost(cx+dx,cy+dy);mv[(by*nx+bx)*2]=mx;mv[(by*nx+bx)*2+1]=my;}
  return {mv,B,nx};}
 function warp(p,m,k){const w=p.width,h=p.height,o=new Uint8Array(p.bytes.length),a=p.bytes;for(let y=0,i=0;y<h;y++){const by=Math.floor(y/m.B);for(let x=0;x<w;x++,i+=3){const q=(by*m.nx+Math.floor(x/m.B))*2,j=(clamp(y+Math.round(m.mv[q+1]*k),0,h-1)*w+clamp(x+Math.round(m.mv[q]*k),0,w-1))*3;o[i]=a[j];o[i+1]=a[j+1];o[i+2]=a[j+2];}}return {...p,bytes:o};}
 function video(n,A,B,cell,wires){const d=n.p.d||{},N=Math.round(d.passes??0);if(!B||!N)return A.pkt;const p=toRGB(A.pkt,n.id),b=resize(toRGB(B.pkt,n.id),p.width,p.height),osc=wires.find(a=>a.port==='motion'),a0=thin(p,cell),m=motion(a0,thin(b,cell),Math.round(a0.width/18));
  return passes(p,cell,x=>{for(let i=0;i<N;i++)x=warp(x,m,(d.pull??100)/100*(osc?1+osc.at(i/Math.max(1,N-1))*2:1));return x;});}

 /* {ok, rgb: the finished picture, out: the same as it left the last part, perhaps still a file}, or what went wrong */
 async function run(g,ctx){let out;try{const o=g.nodes.find(n=>n.type==='out');const v=await visit(g,o.id,ctx,[],0);out=v.pkt;return {ok:true,rgb:pixels(v,edgeTo(g,o.id,0).from),out};}
  catch(e){if(e.stopped)throw e;const r={ok:false,kind:e instanceof Bad?e.kind:'error',msg:String(e.message||e),node:e.node,out};
   /* a file nobody can read any more: last is the same picture as it was before, at the last part where it could be read */
   if(r.kind==='decode'){let id=g.nodes.find(n=>n.type==='out').id;for(let i=0;i<200&&!r.last;i++){const f=edgeTo(g,id,0);if(!f)break;id=f.from;try{const v=await visit(g,id,ctx,[],0);if(!r.out&&v.pkt.kind==='file')r.out=v.pkt;r.last=pixels(v,id);}catch(x){if(x.stopped)throw x;}if(g.nodes.find(n=>n.id===id).type==='in')break;}}
   return r;}}
 return {run,encode,toRGB,converter,edgeTo,RANK,memo,limit};
})();

/* Runs the picture through the parts on the bench. Every result comes from
   altered pixel, sample or file bytes. engine.js is a copy of the prototype's
   engine with one added line, marked there; this file adds the graph, scratches, live defects,
   converters and a small motion-vector model for the video chip. */
const Pipe=(function(){
 const H=DataEngine.hash,T=DataEngine.transform,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const memo=new Map();
 const RANK={in:-1,sensor:0,clock:0,adc:1,bus:1,board:1,buffer:1,processor:2,video:2,flash:3,controller:3,fat:3,out:9};
 const TYPE={0:'pixels',1:'samples',2:'image',3:'file'};
 const ENG={bitcrusher:'bitcrush',waveform:'wave'};
 function digest(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}return (a>>>0).toString(36)+(b>>>0).toString(36)+s.length;}
 class Bad extends Error{constructor(kind,msg,node){super(msg);this.kind=kind;this.node=node;}}
 // ---- file bytes
 function encode(p,quant){const n=p.width*p.height,d=new Uint8ClampedArray(n*4),a=p.bytes;if(a.length<n*3)throw new Bad('shape','The pixel stream is shorter than the picture.');
  for(let i=0;i<n;i++){d[4*i]=a[3*i];d[4*i+1]=a[3*i+1];d[4*i+2]=a[3*i+2];d[4*i+3]=255;}
  return {kind:'file',mime:'image/jpeg',bytes:new Uint8Array(window['jpeg-js'].encode({data:d,width:p.width,height:p.height},88,quant).data),w0:p.width,h0:p.height};}
 async function decode(p,node){let b=null;try{b=await createImageBitmap(new Blob([p.bytes],{type:'image/jpeg'}));if(!b.width||b.width*b.height>4e6)throw 0;const c=Scene.mk(b.width,b.height);c.getContext('2d').drawImage(b,0,0);return Scene.rgbOf(c);}catch(e){throw new Bad('decode','The file can no longer be decoded as a JPEG.',node);}finally{b&&b.close();}}
 const toRGB=async(p,node)=>{if(p.kind==='file')return decode(p,node);if(p.bytes.length!==p.width*p.height*3)throw new Bad('shape','The data no longer has the length of a picture.',node);return p.order==='planar'?DataEngine.reorder(p,'interleaved'):p;};
 // ---- scratches: a damaged photosite blocks the charge that has to pass
 // through it on the way down to the readout register, so columns streak upward.
 function strokePts(m,seed){const s=(m.seed^seed)|0;return m.pts.map((p,i)=>[p[0]+(H(s+i*31)-.5)*.012+(H(s+7)-.5)*.014,p[1]+(H(s+i*37+5)-.5)*.014+(H(s+9)-.5)*.014]);}
 function scratch(p,m,seed){
  if(window.Cut)return Cut.run(p,m,seed);
  const w=p.width,h=p.height,o=new Uint8Array(p.bytes),src=p.bytes,s=(m.seed^seed)|0,pts=strokePts(m,seed),hit=new Int32Array(w).fill(-1),sites=[];
  for(let k=0;k<pts.length-1;k++){const [ax,ay]=pts[k],[bx,by]=pts[k+1],n=Math.max(1,Math.ceil(Math.max(Math.abs(bx-ax)*w,Math.abs(by-ay)*h)));for(let i=0;i<=n;i++){const x=Math.round((ax+(bx-ax)*i/n)*(w-1)),y=Math.round((ay+(by-ay)*i/n)*(h-1));if(x<0||y<0||x>=w||y>=h)continue;if(hit[x]<y)hit[x]=y;sites.push(x,y);}}
  const smear=m.k==='leak';
  for(let x=0;x<w;x++){let y0=hit[x];if(y0<0)continue;const b=Math.floor(x/w*220),r=H(s+b*131),fine=H(s+Math.floor(x/w*640)*57),L=Math.round(h*(.10+.9*r*r+.12*fine)),mode=H(s+b*17+3),ch=Math.floor(H(s+b*5+1)*3),q=(Math.min(h-1,y0+1)*w+x)*3,hold=[src[q],src[q+1],src[q+2]],gain=.78+H(s+b*77)*.6;
   for(let j=0;j<L;j++){const y=y0-j;if(y<0)break;const i=(y*w+x)*3,f=smear?1-j/L:(j>L*.86?1-(j-L*.86)/(L*.14):1);for(let c=0;c<3;c++){let v=src[i+c],t;if(smear)t=Math.max(v,hold[c]*1.25);else if(mode<.74)t=hold[c]*gain;else if(mode<.86)t=v*.12;else t=c===ch?255:hold[c]*.7;o[i+c]=clamp(v+(t-v)*f,0,255);}}}
  if(!smear){const rad=Math.max(1,Math.round(w*.0016));for(let i=0;i<sites.length;i+=2)for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){const x=sites[i]+dx,y=sites[i+1]+dy;if(x<0||y<0||x>=w||y>=h||H(s+x*3+y*w)<.18)continue;const j=(y*w+x)*3;o[j]=o[j+1]=o[j+2]=0;}}
  return {...p,bytes:o};
 }
 // the exact spot the engine uses, so marks are drawn where the damage is
 function spot(m,seed){const s=(m.seed^seed)|0,r=k=>H(s+Math.imul(k+1,0x9e3779b1));return [m.x+(r(20)-.5)*.018,m.y+(r(21)-.5)*.018];}
 // ---- instruments
 // signals.js works out what arrives at each socket
 const loose=(p,s,part)=>{const o=new Uint8Array(p.bytes),n=o.length,blk=Math.max(64,Math.floor(n/70));for(let b=0;b*blk<n;b++)if(H(s+b*97)<part)o.fill(H(s+b)>.5?0:16,b*blk,Math.min(n,(b+1)*blk));return {...p,bytes:o};};
 const isLive=n=>Object.values(n.p.live||{}).some(Boolean);
 // ---- motion model for the video chip
 function luma(p){const n=p.width*p.height,o=new Uint8Array(n),a=p.bytes;for(let i=0;i<n;i++)o[i]=(a[3*i]*77+a[3*i+1]*150+a[3*i+2]*29)>>8;return o;}
 function motion(a,b,range){const w=a.width,h=a.height,B=Math.max(6,Math.round(w/30)),A=a._l||(a._l=luma(a)),C=b._l||(b._l=luma(b)),nx=Math.ceil(w/B),ny=Math.ceil(h/B),mv=new Int16Array(nx*ny*2),st=Math.max(1,Math.round(B/6));
  for(let by=0;by<ny;by++)for(let bx=0;bx<nx;bx++){let best=1e9,mx=0,my=0;const cost=(dx,dy)=>{let e=(Math.abs(dx)+Math.abs(dy))*2;for(let y=by*B;y<Math.min(h,(by+1)*B);y+=st)for(let x=bx*B;x<Math.min(w,(bx+1)*B);x+=st){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h){e+=60;continue;}e+=Math.abs(C[y*w+x]-A[Y*w+X]);}if(e<best){best=e;mx=dx;my=dy;}};
    cost(0,0);const S=Math.max(1,Math.round(range/3));for(let dy=-range;dy<=range;dy+=S)for(let dx=-range;dx<=range;dx+=S)cost(dx,dy);const cx=mx,cy=my;if(S>1)for(let dy=-S+1;dy<S;dy++)for(let dx=-S+1;dx<S;dx++)cost(cx+dx,cy+dy);mv[(by*nx+bx)*2]=mx;mv[(by*nx+bx)*2+1]=my;}
  return {mv,B,nx};}
 function warp(p,m,k){const w=p.width,h=p.height,o=new Uint8Array(p.bytes.length),a=p.bytes;for(let y=0;y<h;y++){const by=Math.floor(y/m.B);for(let x=0;x<w;x++){const q=(by*m.nx+Math.floor(x/m.B))*2,X=clamp(x+Math.round(m.mv[q]*k),0,w-1),Y=clamp(y+Math.round(m.mv[q+1]*k),0,h-1),i=(y*w+x)*3,j=(Y*w+X)*3;o[i]=a[j];o[i+1]=a[j+1];o[i+2]=a[j+2];}}return {...p,bytes:o,_l:null};}
 function residual(acc,cur,pred,keep){const o=new Uint8Array(acc.bytes);for(let i=0;i<o.length;i++)o[i]=clamp(o[i]+(cur.bytes[i]-pred.bytes[i])*keep,0,255);return {...acc,bytes:o,_l:null};}
 // ---- graph
 function edgeTo(g,id,port){return g.edges.find(e=>e.to===id&&(e.port||0)===port);}
 function outType(g,id,depth=0){const n=g.nodes.find(x=>x.id===id);if(!n||depth>40||n.type==='in')return 'any';if(n.type==='device')return 'image';if(RANK[n.type]!==undefined)return TYPE[RANK[n.type]];const e=edgeTo(g,id,0);return e?outType(g,e.from,depth+1):'any';}
 const ORDER=['pixels','samples','image','file'];
 function converter(g,e){const t=g.nodes.find(n=>n.id===e.to),f=outType(g,e.from);if(!t||f==='any'||t.type==='out')return null;const want=t.type==='device'?'pixels':TYPE[RANK[t.type]];if(!want)return null;const a=ORDER.indexOf(f),b=ORDER.indexOf(want);if(e.port&&f!=='file')return null;return a>b?{from:f,to:want,mode:e.conv||(f==='file'?'decode':'clean')}:null;}
 async function visit(g,id,ctx,seen,depth){
  const n=g.nodes.find(x=>x.id===id);if(n.type==='in')return ctx.source(n,ctx.frame);
  if(seen.includes(id)){if(depth>=2)return ctx.source(g.nodes.find(x=>x.type==='in'),ctx.frame);seen=[];depth++;}
  seen=[...seen,id];
  const A=await feed(g,n,0,ctx,seen,depth);
  let B=null;if(n.p.b&&ctx.media){const m=ctx.media(n.p.b);if(m){const f=m.kind==='clip'?ctx.frame%m.frames:0,want=A.pkt.kind==='rgb'?A.pkt.width:ctx.width;B={key:'b'+n.p.b+f+want,pkt:m.packet(f,want/m.w)};}}else if(edgeTo(g,id,1)&&!edgeTo(g,id,1).cut)B=await feed(g,n,1,ctx,seen,depth);
  if(n.type==='out')return A;
  const live=isLive(n)||(n.type==='device'),sg=Sig.key(g,n.id),ins=sg||n.type==='device',clip=n.type==='video'&&ctx.frames>1;
  const key=digest(A.key+'/'+(B?B.key:'')+n.type+JSON.stringify(n.p)+sg+(n.dev?JSON.stringify(n.dev):'')+(live?'e'+ctx.exp+'f'+ctx.frame:'')+(ins||clip?'f'+ctx.frame:'')+ctx.scale);
  let pkt=memo.get(key);
  if(!pkt){if(ctx.pause)await ctx.pause();pkt=await apply(g,n,A,B,ctx,seen,depth);memo.set(key,pkt);let lim=ctx.frames>1?150:36;while(memo.size>lim)memo.delete(memo.keys().next().value);}
  if(ctx.stages)ctx.stages[id]={before:A.pkt,after:pkt};
  return {key,pkt};
 }
 async function feed(g,n,port,ctx,seen,depth){
  const e=edgeTo(g,n.id,port);if(!e||e.cut)throw new Bad('nosignal',e?'cut':'unplugged',{from:e&&e.from,to:n.id});
  let r=await visit(g,e.from,ctx,seen,depth);const c=converter(g,e);
  if(c&&(c.mode==='raw'||c.mode==='planar')){const k=digest(r.key+c.mode);let p=memo.get(k);
   if(!p){if(c.mode==='planar'){const q=await toRGB(r.pkt,e.from);p={...DataEngine.reorder({...q,order:'planar'},'interleaved'),order:'interleaved'};}else{const f=r.pkt.kind==='file'?r.pkt:encode(await toRGB(r.pkt,e.from));const a=(f.w0||900)/(f.h0||600),w=Math.max(16,Math.round(Math.sqrt(f.bytes.length/3*a)));p=DataEngine.resizeRGB(DataEngine.rawRaster({kind:'file',bytes:f.bytes},w),f.w0||900,f.h0||600);}memo.set(k,p);}
   r={key:k,pkt:p};}
  return r;
 }
 const LIVEKIND={sensor:{clock:'clock',readout:'readout',residue:'residue'}};
 async function apply(g,n,A,B,ctx,seen,depth){
  const q=n.p,t=n.type,seed=q.seed|0,ls=Math.floor(H((ctx.exp*7919+ctx.frame*104729+seed)|0)*2e9),z=q.z||{},lv=q.live||{},d=q.d||{},att=Sig.attach(g,n,ctx.frame,ctx.fps);
  const rgb=()=>toRGB(A.pkt,n.id),file=async()=>{const f=A.pkt.kind==='file'?A.pkt:encode(await rgb());return f;};
  if(t==='sensor'){
   let p=await rgb();const marks=q.marks||[],pt=marks.filter(m=>m.k!=='scratch'&&!(m.k==='leak'&&m.pts)),st=marks.filter(m=>m.pts);
   const w=q.wires||{routes:[0,1,2,4],cut:[0,0,0,0]};
   p=T('sensor',p,{routes:w.routes,cut:w.cut.map(c=>c===1),faults:pt.map(m=>({kind:m.k,x:m.x,y:m.y,seed:m.seed})),seed,attachments:att});
   for(const m of st)p=scratch(p,m,seed);
   const lk=Object.keys(lv).filter(k=>lv[k]);if(lk.length||w.cut.some(c=>c===2)){const lc=w.cut.map((c,i)=>c===2&&H(ls+i*77)<.55);p=T('sensor',p,{routes:[0,1,2,4],cut:lc,faults:lk.map((k,i)=>({kind:LIVEKIND.sensor[k],x:.5,y:H(ls+i*13),seed:ls+i*991})),seed:0});}
   return p;}
  if(t==='clock'||t==='adc'){let p=T(t,await rgb(),{...(t==='clock'?{frequency:100,phase:0}:{bits:8,gain:100,reference:100,black:0,noise:0}),...d,faults:z,seed,attachments:att});if(Object.values(lv).some(Boolean))p=T(t,p,{faults:lv,seed:ls});return p;}
  if(t==='bus'||t==='board'){const L=q.lines||{cut:[],short:[]};let p=A.pkt;p=T('bus',p,{opens:Array.from({length:8},(_,i)=>L.cut.includes(i)),shorts:L.short.map(s=>({a:s[0],b:s[1],seed:3})),lag:t==='board'?Array.from({length:8},(_,b)=>Math.round((d['lag'+b]||0)*ctx.scale)):[],swing:60*ctx.scale,step:p.kind==='file'||p.order==='planar'?1:3,seed,attachments:att});
   const lo=q.loose||[];if(lo.length){const o=new Uint8Array(p.bytes),blk=Math.max(96,Math.floor(o.length/90));for(let i=0;i<o.length;i++){const b=Math.floor(i/blk);for(const l of lo)if(H(ls+b*31+l*7)<.4)o[i]^=1<<l;}p={...p,bytes:o};}return p;}
  if(t==='buffer'){const p=await rgb();let b=B?B.pkt:null;if(b){b=await toRGB(b);b=DataEngine.resizeRGB(b,p.width,p.height);}let o=T('buffer',p,{faults:z,seed,attachments:att},b);if(lv.write)o=T('buffer',o,{faults:{write:lv.write},seed:ls},b);return o;}
  if(t==='processor'){const p=T('processor',await rgb(),{faults:z,matrix:q.matrix||[],seed,attachments:att});if((q.quant||[]).some(v=>v!=null))return decode(encode(p,q.quant),n.id);return p;}
  if(t==='flash'){let m=q.marks||[];if(!m.length&&!lv.power)return A.pkt;let f=await file();f=T('flash',f,{faults:m.map(x=>({kind:x.k,x:x.x,seed:x.seed})),seed});
   if(lv.power){const o=new Uint8Array(f.bytes);const pages=Math.ceil(o.length/512);for(let i=0;i<2*lv.power;i++){const pg=2+Math.floor((.72+.28*H(ls+i*7))*(pages-3));o.fill(255,pg*512,Math.min(o.length,pg*512+90));}if(H(ls+99)<.16)o.fill(255,0,512);f={...f,bytes:o};}return f;}
  if(t==='controller'){if(!Object.values(z).some(Boolean)&&!lv.write)return A.pkt;let f=T('controller',await file(),{faults:z,seed});if(lv.write)f=T('controller',f,{faults:{ecc:lv.write},seed:ls});return f;}
  if(t==='fat'){const L=q.links||[],sz=d.size??100;if(!L.length&&sz===100)return A.pkt;let b=null;if(B)b=B.pkt.kind==='file'?B.pkt:encode(await toRGB(B.pkt));const f=await file(),r=T('fat',f,{faults:[...L.map(l=>({kind:l.k,x:l.x,to:l.to})),...(sz===100?[]:[{kind:'size',factor:sz/100}])],seed},b);return {...r,volume:null,mime:'image/jpeg'};}
  if(t==='video')return video(g,n,A,B,ctx,seen,depth);
  if(t==='device'){const ins=new Set(g.nodes.filter(Sig.isI).map(k=>k.id)),inner={nodes:[...n.dev.nodes,...g.nodes.filter(Sig.isI)],edges:n.dev.edges,patch:[...(n.dev.patch||[]),...(g.patch||[]).flatMap(c=>{if(ins.has(c.to))return [c];if(c.to!==n.id)return [];const [i,q]=c.port.split('.');return [{...c,to:i,port:q}];})]};return (await visit(inner,inner.nodes.find(x=>x.type==='out').id,{...ctx,stages:null,source:async()=>A},[],0)).pkt;}
  if(t==='mixer'){if(!B)return A.pkt;const p=await rgb(),b=DataEngine.resizeRGB(await toRGB(B.pkt),p.width,p.height);return T('mixer',p,{mode:['blend','xor','weave','replace'][d.mode||0],mix:d.mix??50,block:Math.round(p.width*3*(d.block??8)),seed:1},b);}
  if(t==='feedback'){let p=await rgb(),a=p;const k=Math.max(1,Math.round(d.passes??4)),s=Math.round(p.width*(d.shift??3)/100)*3;for(let i=1;i<=k;i++){const o=new Uint8Array(p.bytes.length),b=a.bytes;for(let j=0;j<o.length;j++)o[j]=p.bytes[j]*(1-(d.mix??45)/100)+b[(j+s+p.width*3*2)%o.length]*(d.mix??45)/100;a={...p,bytes:o};}return a;}
  if(t==='hex'){const p=A.pkt,n0=p.bytes.length;return {...p,bytes:T('hex',{kind:'file',bytes:p.bytes},{patches:(q.patches||[]).map(h=>({offset:Math.min(n0-1,Math.floor(h.x*n0)),op:'set',data:Array(h.n||1).fill(h.v)}))}).bytes};}
  if(t==='format'){const p=A.pkt;const f=['u8','alaw','mulaw','s16'][d.format??1];if(f==='s16'){const o=new Uint8Array(p.bytes);for(let i=0;i+1<o.length;i+=2){const x=o[i];o[i]=o[i+1];o[i+1]=x;}return {...p,bytes:o};}const r=T('format',p,{conversion:'convert',format:f,rate:44100});return {...p,bytes:r.bytes};}
  // audio effects treat the bytes as sound samples
  const E=ENG[t]||t,r=T(E,A.pkt,{rate:44100,...d,action:q.action||'reverse',clipMode:q.clip||'wrap',mode:q.mode||'high'});return {...r,sampleFormat:undefined};
 }
 async function video(g,n,A,B,ctx,seen,depth){
  const drop=n.p.drop||[],pull=(n.p.d&&n.p.d.pull)??100,keep=((n.p.d&&n.p.d.residual)??60)/100,passes=Math.round((n.p.d&&n.p.d.passes)??0),osc=Sig.attach(g,n,0,ctx.fps).find(a=>a.port==='motion');
  // here one run of the signal spans the whole clip, or all passes between two stills
  const kOf=f=>pull/100*(osc?1+osc.at(f/Math.max(1,(ctx.frames>1?ctx.frames:passes)-1))*2:1);
  if(ctx.frames>1){const G=12,f=ctx.frame;let s=Math.floor(f/G)*G;let broken=pull!==100||!!osc;while(s>0&&drop.includes(s)){s-=G;broken=true;}if(!broken||s===f)return A.pkt;
   const at=async k=>k===f?toRGB(A.pkt,n.id):toRGB((await feed(g,n,0,{...ctx,frame:k,stages:null},seen,depth)).pkt,n.id);
   const base=digest(JSON.stringify([n.p,g.patch,g.edges,g.nodes.filter(x=>x!==n).map(x=>[x.id,x.type,x.p]),ctx.exp,ctx.scale,ctx.srcId]));
   let start=s,acc=null;for(let k=f-1;k>s;k--)if(memo.has('v'+base+k)){acc=memo.get('v'+base+k);start=k;break;}
   if(!acc)acc=await at(s);let prev=await at(start);
   for(let k=start+1;k<=f;k++){const cur=await at(k);if(!(k%G===0&&drop.includes(k))){const mk='m'+base+k;const m=motion(prev,cur,Math.max(4,Math.round(cur.width/60)));acc=residual(warp(acc,m,kOf(k)),cur,warp(prev,m,1),keep);}memo.set('v'+base+k,acc);prev=cur;}
   return acc;}
  if(!B||!passes)return A.pkt;const p=await toRGB(A.pkt,n.id),b=DataEngine.resizeRGB(await toRGB(B.pkt),p.width,p.height),m=motion(p,b,Math.round(p.width/18));let acc=p;for(let i=0;i<passes;i++)acc=warp(acc,m,kOf(i));return acc;
 }
 async function run(g,ctx){try{const o=g.nodes.find(n=>n.type==='out');const r=await visit(g,o.id,ctx,[],0),lastFile=r.pkt.kind==='file'?r.pkt:null;const e=edgeTo(g,o.id,0);try{const p=await toRGB(r.pkt,e.from);return {ok:true,rgb:p,out:r.pkt,file:lastFile};}catch(x){x.out=r.pkt;throw x;}}catch(e){if(e.constructor.name==='Stopped')throw e;if(!(e instanceof Bad)){const m=String(e.message||e);return {ok:false,kind:'error',msg:m,out:e.out};}return {ok:false,kind:e.kind,msg:e.message,node:e.node,out:e.out};}}
 function toCanvas(p,c){c=c||Scene.mk(p.width,p.height);if(c.width!==p.width)c.width=p.width;if(c.height!==p.height)c.height=p.height;const x=c.getContext('2d'),im=x.createImageData(p.width,p.height),n=p.width*p.height;for(let i=0;i<n;i++){im.data[4*i]=p.bytes[3*i];im.data[4*i+1]=p.bytes[3*i+1];im.data[4*i+2]=p.bytes[3*i+2];im.data[4*i+3]=255;}x.putImageData(im,0,0);return c;}
 return {run,toCanvas,toRGB,encode,converter,edgeTo,strokePts,spot,RANK,isLive,memo,digest};
})();

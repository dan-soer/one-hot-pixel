/* The picture engine on its own thread, so the window never waits for a picture.
   In:  {media} a picture to remember · {job} something to work out · {stop} give up on that job
   Out: {id, ok, w, h, px, ...} */
self.window=self;
importScripts('engine.js','jpeg-encoder.js','scene.js','signals.js','pipeline.js','damage.js');
const media=new Map(),stopped=new Set();let queue=Promise.resolve();
class Stopped extends Error{}
/* lets messages in between two parts, so a newer job does not have to wait for an old one */
const gap=new MessageChannel(),turns=[];gap.port1.onmessage=()=>turns.shift()();
const breathe=()=>new Promise(r=>{turns.push(r);gap.port2.postMessage(0);});
function ctx(j,stages){const s=j.s,scale=j.scale,m=media.get(s.file);return {frame:j.frame,frames:m.frames,fps:m.fps||12,scale,exp:s.exp,srcId:m.id,width:Math.round(m.w*scale),stages,media:id=>media.get(id),
 pause:async()=>{await breathe();if(stopped.has(j.id))throw new Stopped();},
 source:async(n,f)=>{const mode=n.p.mode||'image',W=Math.round(m.w*scale),H=Math.round(m.h*scale);if(mode==='image')return {key:m.id+'f'+f+'s'+scale,pkt:m.packet(f,scale)};
  const raw=m.file?new Uint8Array(await m.file.arrayBuffer()):m._enc||(m._enc=Pipe.encode(m.packet(0,1)).bytes),g=mode==='gray',p=DataEngine.rawRaster({kind:'file',bytes:raw},Math.max(8,Math.round(Math.sqrt(raw.length/(g?1:3)*m.w/m.h))),'interleaved',g);return {key:m.id+mode+scale,pkt:DataEngine.resizeRGB(p,W,H)};}};}
/* bytes for a trace: along one row of the picture, or through all of it */
function probe(p,whole,N=272){const row=p.width?p.width*3*Math.floor((p.height||1)*.55):Math.floor(p.bytes.length*.5),len=p.width?p.width*3:3000,o=new Uint8Array(N);for(let i=0;i<N;i++)o[i]=p.bytes[whole?Math.floor(i/N*p.bytes.length):row+Math.floor(i/N*len/3)*3]||0;return o;}
/* a few real values from the middle of the picture, for the label you get with Option: before and after a part, and how much it changed */
function peek({before:a,after:b}){const one=p=>({file:p.kind==='file',n:p.bytes.length}),o={a:one(a),b:one(b),v:[],row:[]},n=Math.min(a.bytes.length,b.bytes.length);if(o.a.file!==o.b.file)return o;
 let c=0;for(let i=0;i<n;i++)if(a.bytes[i]!==b.bytes[i])c++;o.share=(c+Math.abs(o.a.n-o.b.n))/Math.max(o.a.n,o.b.n,1);for(let i=0;i<400;i++){const j=Math.floor((i+.5)*n/400);o.v.push([a.bytes[j],b.bytes[j]]);}
 if(a.width){const j=3*a.width*Math.floor(a.height*.55);o.row=Array.from(a.bytes.subarray(j,j+3*a.width)).filter((_,i)=>i%3===0);}return o;}
/* what a part, or the whole camera, changed. damage.js has the drawings */
function damageMap(m,part,r,j,give){let a=part?part.before:media.get(j.s.file).packet(j.frame,j.scale),b=part?part.after:r.out||r.rgb;const o={id:part?m.id:null};if(!a||!b)return o;if(a.kind!=='file'&&b.kind==='file')try{a=Pipe.encode(a);}catch(e){}
 const c=new OffscreenCanvas(8,8);Object.assign(o,(Dmg.view[m.style]||Dmg.view.A)(c,a,b,m.theme));o.w=c.width;o.h=c.height;o.bmp=c.transferToImageBitmap();give.push(o.bmp);return o;}
async function work(j){
 if(stopped.delete(j.id)){postMessage({id:j.id,stopped:true});return;}
 try{const st=j.look?{}:null,r=await Pipe.run(j.s,ctx(j,st)),o={id:j.id,ok:r.ok,kind:r.kind,msg:r.msg,node:r.node},give=[];
  if(r.ok){const p=r.rgb,n=p.width*p.height,a=p.bytes,d=new Uint8ClampedArray(n*4);for(let i=0,k=0,q=0;i<n;i++,k+=3,q+=4){d[q]=a[k];d[q+1]=a[k+1];d[q+2]=a[k+2];d[q+3]=255;}o.w=p.width;o.h=p.height;o.px=d.buffer;give.push(d.buffer);
   /* a number for the whole picture: equal means it looks the same */
   {const u=new Uint32Array(d.buffer);let q=0x811c9dc5;for(let i=0;i<u.length;i++)q=Math.imul(q^u[i],0x01000193);o.sum=j.scale+'/'+(q>>>0);}}
  if(st){const L=j.look,at=id=>id&&st[id];
   if(at(L.trace)){const {before:a,after:b}=st[L.trace];o.trace={id:L.trace,a:probe(a,L.whole,L.n),b:probe(b,L.whole,L.n),len:a.bytes.length};}
   if(L.map)o.map=damageMap(L.map,at(L.map.id),r,j,give);
   if(at(L.peek))o.peek=peek(st[L.peek]);
   /* the data itself, for the bytes view */
   o.stages={};for(const id of L.nodes)if(st[id])o.stages[id]=st[id];if(L.all){o.out=r.out||r.rgb;o.src=media.get(j.s.file).packet(j.frame,1);}}
  postMessage(o,give);
 }catch(e){postMessage(e instanceof Stopped?{id:j.id,stopped:true}:{id:j.id,ok:false,kind:'error',msg:String(e&&e.message||e)});}
 stopped.delete(j.id);}
onmessage=e=>{const d=e.data;if(d.media)media.set(d.media.id,Scene.revive(d.media));else if(d.stop)stopped.add(d.stop);else if(d.job)queue=queue.then(()=>work(d.job));};

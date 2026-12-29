/* The picture engine on its own thread, so the window never waits for a picture.
   In:  {media} a picture to remember · {job} something to work out · {stop} give up on that job · {forget} drop a picture
   Out: {id, ok, w, h, px, rgb, stages, ...} */
self.window=self;
importScripts('engine.js','jpeg-encoder.js','scene.js','signals.js','cuts.js','pipeline.js');
const media=new Map(),stopped=new Set();let queue=Promise.resolve();
class Stopped extends Error{}
/* lets messages in between two parts, so a newer job does not have to wait for an old one */
const gap=new MessageChannel(),turns=[];gap.port1.onmessage=()=>turns.shift()();
const breathe=()=>new Promise(r=>{turns.push(r);gap.port2.postMessage(0);});
function ctx(j,stages){const s=j.s,scale=j.scale,m=media.get(s.file);return {frame:0,frames:1,fps:m.fps||12,scale,exp:s.exp,srcId:m.id,width:Math.round(m.w*scale),stages,media:id=>media.get(id),
 pause:async()=>{await breathe();if(stopped.has(j.id))throw new Stopped();},
 source:async(n,f)=>{const mode=n.p.mode||'image',W=Math.round(m.w*scale),H=Math.round(m.h*scale);if(mode==='image')return {key:m.id+'f'+f+'s'+scale,pkt:m.packet(0,scale)};
  const raw=m.file?new Uint8Array(await m.file.arrayBuffer()):m._enc||(m._enc=Pipe.encode(m.packet(0,1)).bytes),g=mode==='gray',p=DataEngine.rawRaster({kind:'file',bytes:raw},Math.max(8,Math.round(Math.sqrt(raw.length/(g?1:3)*m.w/m.h))),'interleaved',g);return {key:m.id+mode+scale,pkt:DataEngine.resizeRGB(p,W,H)};}};}
async function work(j){
 if(stopped.delete(j.id)){postMessage({id:j.id,stopped:true});return;}
 try{const st=j.look?{}:null,r=await Pipe.run(j.s,ctx(j,st)),o={id:j.id,ok:r.ok,kind:r.kind,msg:r.msg,node:r.node},give=[];
  if(r.ok){const p=r.rgb,n=p.width*p.height,a=p.bytes,d=new Uint8ClampedArray(n*4);for(let i=0,k=0,q=0;i<n;i++,k+=3,q+=4){d[q]=a[k];d[q+1]=a[k+1];d[q+2]=a[k+2];d[q+3]=255;}o.w=p.width;o.h=p.height;o.px=d.buffer;give.push(d.buffer);if(j.look){o.rgb=p;if(r.out!==p)o.out=r.out;}}
  else if(j.look)o.out=r.out;
  if(st){o.stages={};for(const id of j.look.nodes)if(st[id])o.stages[id]=st[id];}
  postMessage(o,give);
 }catch(e){postMessage(e instanceof Stopped?{id:j.id,stopped:true}:{id:j.id,ok:false,kind:'error',msg:String(e&&e.message||e)});}
 stopped.delete(j.id);}
/* everything in turn, so a picture is never dropped while a job before it still needs it */
onmessage=e=>{const d=e.data;if(d.stop)stopped.add(d.stop);else queue=queue.then(()=>{if(d.job)return work(d.job);if(d.media)media.set(d.media.id,Object.assign(Scene.revive(d.media),{bmp:d.media.bmp}));if(d.forget){const m=media.get(d.forget);media.delete(d.forget);if(m&&m.bmp)m.bmp.close();}});};

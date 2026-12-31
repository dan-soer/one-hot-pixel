/* The picture engine on its own thread, so the window never waits for a picture.
   In:  {media} a picture to remember · {job} something to work out · {stop} give up on that job · {forget} drop a picture · {limit} memory
        {open} a file to look into
   Out: {id, ok, image, rgb, stages, ...} */
self.window=self;
importScripts('engine/bytes.js','engine/jpeg.js','engine/signals.js','engine/cuts.js','engine/faults.js','engine/engine.js','scene.js');
const media=new Map(),stopped=new Set();let queue=Promise.resolve();
class Stopped extends Error{get stopped(){return true;}}
/* lets messages in between two parts, so a newer job does not have to wait for an old one */
const gap=new MessageChannel(),turns=[];gap.port1.onmessage=()=>turns.shift()();
const breathe=()=>new Promise(r=>{turns.push(r);gap.port2.postMessage(0);});
/* j.size: 'exact' for the sensor size, or a number: a preview, 1 is one pass of the sensor */
function ctx(j,stages){const s=j.s,m=media.get(s.file),I=s.nodes.find(n=>n.type==='in'),P=Bytes.plan(m.W0,m.H0,Bytes.mega(I.p.mp,m.frames>1)),exact=j.size==='exact',unit=exact?1:j.size,w=exact?P.w:Math.max(8,Math.round(P.w/P.cell*unit)),h=exact?P.h:Math.max(8,Math.round(P.h/P.cell*unit));
 const F=m.frames||1,now=Math.min(F-1,s.frame||0),source=async(_,f=now)=>({key:m.id+w+'x'+h+(f?'f'+f:''),pkt:await m.at(w,h,f)});
 /* the finished picture has the size of the sensor, a preview at most that */
 const Z=Engine.size(s,P),less=Z.w<w,fit=p=>less&&p?Bytes.resize(p,Math.max(1,Math.round(p.width*Z.w/w)),Math.max(1,Math.round(p.height*Z.h/h))):p;
 return {fit,seen:!exact?1:less?Z.cell:P.cell,exp:s.exp,fps:m.fps||12,frame:now,frames:F,film:m.id,keys:F>1?Scene.reel(F,s.cuts).keys:[0],short:exact||j.play?0:16,width:w,height:h,cell:exact?P.cell:1,unit,stages,media:id=>media.get(id),source,pause:async()=>{await breathe();if(stopped.has(j.id))throw new Stopped();}};}
/* how far each pixel was moved. One value per cell of a large picture: the pixel that was hit hardest */
function damage(A,B,c){if(A.width!==B.width||A.height!==B.height)A=Bytes.resize(A,B.width,B.height);const w=Math.floor(B.width/c),h=Math.floor(B.height/c),a=A.bytes,b=B.bytes,d=new Uint16Array(w*h),o=new Uint8Array(w*h*3),row=B.width*3;let any=0;
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){let best=-1,at=0;for(let v=0;v<c;v++){let i=(y*c+v)*row+x*c*3;for(let u=0;u<c;u++,i+=3){const e=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(e>best){best=e;at=i;}}}d[k]=best;if(best)any++;o[k*3]=b[at];o[k*3+1]=b[at+1];o[k*3+2]=b[at+2];}
 return {width:w,height:h,bytes:o,d,any};}
function image(p){const n=p.width*p.height,a=p.bytes,d=new Uint8ClampedArray(n*4),q=new Uint32Array(d.buffer);for(let i=0,k=0;i<n;i++,k+=3)q[i]=a[k]|a[k+1]<<8|a[k+2]<<16|0xff000000;return new ImageData(d,p.width,p.height);}
/* the damage alone, in the size of the finished picture: the same cells as in the Damage view, with every pixel of the picture in them. The rest is see-through */
function cut(A,B,c,T){const m=damage(A,B,c),w=B.width,h=B.height,b=B.bytes,o=new Uint8ClampedArray(w*h*4);let any=0;for(let y=0,k=0;y<h;y++){const r=Math.min(m.height-1,y/c|0)*m.width;for(let x=0;x<w;x++,k++)if(m.d[r+Math.min(m.width-1,x/c|0)]>T){any++;o[k*4]=b[k*3];o[k*4+1]=b[k*3+1];o[k*4+2]=b[k*3+2];o[k*4+3]=255;}}return {any,px:new ImageData(o,w,h)};}
/* what goes into a part (0) or leaves it (1) as pixels. The run has often read that file already */
const readable=(s,i)=>Engine.pixels({key:s.keys[i],pkt:i?s.after:s.before});
async function work(j){
 if(stopped.delete(j.id)){postMessage({id:j.id,stopped:true});return;}
 try{const L=j.look||{},st=L.nodes?{}:null,c=ctx(j,st),r=await Engine.run(j.s,c),o={id:j.id,ok:r.ok,kind:r.kind,msg:r.msg,node:r.node},give=new Set();
  /* a frame of a clip that can't be read any more: the one before it stays. While it plays the window does that itself */
  if(!r.ok&&r.kind==='decode'&&c.frames>1&&!j.play&&!/rgb/.test(j.how))for(let k=c.frame-1;k>=0&&k>=c.frame-(c.short?6:240);k--){await c.pause();const q=await Engine.run({...j.s,frame:k},{...c,frame:k,stages:null});if(q.ok){r.last=q.rgb;o.held=k;break;}}
  const seen=c.fit(r.ok?r.rgb:r.last);
  if(j.how==='rgb'){if(seen){o.raw=seen.bytes.slice();o.w=seen.width;o.h=seen.height;}postMessage(o,o.raw?[o.raw.buffer]:[]);stopped.delete(j.id);return;}
  if(j.how==='cut'||j.how==='cutrgb'){const s=st[L.damage];let A=null,B=null;
   /* the opened part decides. If nobody can read what leaves it, the last readable state is shown, as without an opened part */if(s)try{B=c.fit(readable(s,1));A=c.fit(readable(s,0));o.ok=true;}catch(e){A=B=null;o.ok=false;}
   if(!A)B=seen;if(B){const q=cut(A||c.fit((await c.source(null,o.held??c.frame)).pkt),B,c.seen,L.above);o.any=q.any;o.w=B.width;o.h=B.height;if(j.how==='cutrgb')o.raw=q.px.data;else{const v=new OffscreenCanvas(o.w,o.h);v.getContext('2d').putImageData(q.px,0,0);o.blob=await v.convertToBlob({type:'image/png'});}}postMessage(o,o.raw?[o.raw.buffer]:[]);stopped.delete(j.id);return;}
  if(seen&&j.how==='png'){const v=new OffscreenCanvas(seen.width,seen.height);v.getContext('2d').putImageData(image(seen),0,0);o.blob=await v.convertToBlob({type:'image/png'});postMessage(o);return;}
  /* the window gets copies that change hands, so nothing is copied over there */
  const sent=new Map(),lend=p=>{if(!p)return p;let q=sent.get(p.bytes);if(!q){q=p.bytes.slice();sent.set(p.bytes,q);give.add(q.buffer);}return {...p,bytes:q};};
  if(seen&&!L.same){o.image=await createImageBitmap(image(seen));give.add(o.image);if(j.look)o.rgb=lend(seen);}
  if(st){o.stages={};/* a sensor that is not open only needs its print, for the moment it opens */const tiny=L.small||[];for(const id of L.nodes)if(st[id]){const {before,after}=st[id];o.stages[id]=tiny.includes(id)?{after:lend(Bytes.thin(after,Math.max(1,Math.floor(after.width/900))))}:{before:lend(before),after:lend(after)};}}
  if(L.source)o.source=lend(c.fit((await c.source()).pkt));
  if(L.damage!=null&&(r.ok||st[L.damage])){const s=st[L.damage];o.of=L.damage;try{o.damage=damage(c.fit(s?readable(s,0):(await c.source()).pkt),s?c.fit(readable(s,1)):seen,c.seen);give.add(o.damage.bytes.buffer).add(o.damage.d.buffer);}catch(e){}}
  postMessage(o,[...give]);
 }catch(e){postMessage(e.stopped?{id:j.id,stopped:true}:{id:j.id,ok:false,kind:'error',msg:String(e&&e.message||e)});}
 stopped.delete(j.id);}
async function open(q){try{const r=await Scene.peek(q.file),b=r.base.transferToImageBitmap();postMessage({id:q.id,ok:true,W0:r.W0,H0:r.H0,base:b},[b]);}catch(e){postMessage({id:q.id,ok:false});}}
/* everything in turn, so a picture is never dropped while a job before it still needs it */
onmessage=e=>{const d=e.data;if(d.stop)stopped.add(d.stop);else if(d.limit){Engine.limit.bytes=d.limit;if(d.frames)Scene.room.bytes=d.frames;}else queue=queue.then(()=>{if(d.job)return work(d.job);if(d.open)return open(d.open);if(d.media)media.set(d.media.id,Scene.item(d.media));if(d.forget){const m=media.get(d.forget);media.delete(d.forget);if(m&&m.base)m.base.close();}});};

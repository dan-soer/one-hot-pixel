/* The window's side of worker.js. Four workers: "quick" makes the previews while you drag, "front" the exact picture,
   "back" the small pictures of the variants, the left side of Compare and the numbers on a card, "files" opens pictures. */
const Render=(function(){
 let n=0;const MB={quick:200e6,front:600e6,back:250e6,files:1e6};
 /* an export with several lanes gives each of them a different frame, so there is little to remember */
 function start(name,few,o={}){Object.assign(o,{few,jobs:new Map(),has:new Set(),w:new Worker('worker.js',{name})});o.w.postMessage(few?{limit:120e6,frames:25e6}:{limit:MB[name]||250e6});
  const fail=msg=>{o.w.terminate();const l=[...o.jobs.values()];start(name,few,o);l.forEach(f=>f({ok:false,kind:'error',msg}));};
  o.w.onmessage=e=>{const d=e.data,f=o.jobs.get(d.id);o.jobs.delete(d.id);f&&f(d);};
  o.w.onerror=e=>{e.preventDefault();fail('The picture engine stopped: '+e.message);};return o;}
 const lanes=Object.fromEntries(['quick','front','back'].map(k=>[k,start(k)]));
 const lane$=(k,few)=>lanes[k]||(lanes[k]=start(k,few));
 /* the second pictures of all parts, also of those inside devices */
 const seconds=l=>l.flatMap(k=>[k.p.b,...(k.dev?seconds(k.dev.nodes):[])]).filter(b=>b&&b!=='next');
 /* 'next' stands for the next picture of the folder. It is looked up just before the work begins, and pictures that can't be read are passed over */
 const next=l=>l.some(k=>k.p.b==='next'||k.dev&&next(k.dev.nodes));
 async function mate({among,...s}){if(!next(s.nodes))return s;let b;for(const id of Folder.after(s.file,among))if(await Folder.need(id).catch(()=>null)){b=id;break;}const set=l=>l.map(k=>({...k,p:k.p.b==='next'?{...k.p,b}:k.p,...(k.dev?{dev:{...k.dev,nodes:set(k.dev.nodes)}}:{})}));return {...s,nodes:set(s.nodes)};}
 /* a worker gets each picture once, just before it first needs it, and forgets it when others have come since */
 async function hand(o,q){const s=await mate(q),need=new Set([s.file,...seconds(s.nodes)].filter(Boolean));for(const id of need){if(o.has.delete(id)){o.has.add(id);continue;}const m=await Folder.need(id).catch(()=>null);if(!m)continue;o.has.add(id);const d=await m.parcel();o.w.postMessage({media:d},d.base?[d.base]:[]);}
  for(const id of o.has){if(o.has.size<=4)break;if(!need.has(id)){o.has.delete(id);o.w.postMessage({forget:id});}}return s;}
 const ask=(o,id,msg)=>o.closed?Promise.resolve({ok:false,stopped:true}):new Promise(f=>{o.jobs.set(id,f);o.w.postMessage(msg);});
 /* size: 'exact' or a number for a preview. look: {nodes, source, damage} asks for more than the finished picture, same leaves the picture itself out because the window has it */
 /* how: 'png' for a file, 'rgb' for a frame of a film, 'play' while it plays. Other lanes than these four only exist while something is exported */
 function run(lane,s,size,look,how){const o=lane$(lane),id=++n,p=(o.chain=(o.chain||Promise.resolve()).then(()=>hand(o,s),()=>hand(o,s))).then(s=>ask(o,id,{job:{id,s,size,look,how:how==='play'?null:how,play:how==='play'}}));p.id=id;return p;}
 async function open(file){const id=++n,r=await ask(lane$('files'),id,{open:{id,file}});if(!r.ok)throw Error('“'+file.name+'” could not be read as a picture.');return {W0:r.W0,H0:r.H0,base:r.base,file};}
 /* a clip: the Mac looks into it and hands over its first frame */
 async function clip(e){const no=()=>Error('“'+e.name+'” could not be read as a film clip.'),src=await e.link(),i=src&&await Mac.send({do:'film',id:src});if(!i)throw no();
  const k=Math.min(1,1600/Math.max(i.w,i.h)),w=Math.round(i.w*k),h=Math.round(i.h*k),r=await fetch(`/frame/window/${src}/${w}/${h}/0`);if(!r.ok)throw no();
  const a=new Uint8Array(await r.arrayBuffer()),base=Scene.mk(w,h),x=base.getContext('2d'),im=x.createImageData(w,h);for(let p=0,q=0;p<a.length;p+=3,q+=4){im.data[q]=a[p];im.data[q+1]=a[p+1];im.data[q+2]=a[p+2];im.data[q+3]=255;}x.putImageData(im,0,0);
  return {kind:'clip',W0:i.w,H0:i.h,fps:i.fps,step:i.step,frames:i.frames,src,base,cuts:e.cuts};}
 const close=lane=>{const o=lanes[lane];if(!o)return;delete lanes[lane];o.closed=true;o.w.terminate();[...o.jobs.values()].forEach(f=>f({ok:false,stopped:true}));};
 return {run,lane:lane$,open,clip,close,seconds,next,stop:(lane,id)=>lanes[lane].w.postMessage({stop:id})};
})();
/* The pictures of the opened folder. A folder can hold hundreds, so only the ones in use are kept in memory:
   an entry is {id, name, get}, and becomes a full picture when it is needed */
const Folder=(function(){
 let list=[],wait=new Map();
 const entry=id=>list.find(k=>k.id===id);let n=0;
 async function need(id){const m=media.find(k=>k.id===id);if(m){media.splice(media.indexOf(m),1);media.push(m);return m;}if(wait.has(id))return wait.get(id);const e=known.get(id);if(!e)return null;
  const p=(async()=>{const m=Scene.item({...await (e.clip?Render.clip(e):Render.open(await e.get())),id:e.id,name:e.name});media.push(m);const keep=new Set([id,...(S?[S.file,after(S.file)[0],...Render.seconds(S.nodes)]:[])]);for(let i=0;media.length>10&&i<media.length;)if(!keep.has(media[i].id)&&known.has(media[i].id))media.splice(i,1);else i++;return m;})();
  wait.set(id,p);try{const m=await p;e.bad=false;return m;}catch(x){e.bad=true;throw x;}finally{wait.delete(id);}}
 /* the others, beginning with the one after this picture. The clip that comes with the app is no partner for a picture */
 const after=(id,l=list)=>{const i=l.findIndex(e=>e.id===id);return [...l.slice(i+1),...l.slice(0,Math.max(0,i))].filter(e=>e.id!==id&&!e.bad&&!(e.gen&&e.frames>1)).map(e=>e.id);};
 const order=(a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true});
 const known=new Map(),locks=new Set();
 /* an export still needs these when another project is opened. Returns what lets go of them */
 const lock=ids=>{const l=new Set(ids);locks.add(l);return ()=>locks.delete(l);};
 /* returns what puts everything back as it is now */
 const mark=()=>{const k=[...known],m=media.slice(),l=list;return ()=>{known.clear();k.forEach(([i,e])=>known.set(i,e));media.splice(0,media.length,...m);list=l;};};
 const make=f=>{const e={id:'f'+(++n),name:f.name,size:f.size,src:f.src,dir:f.dir,get:f.get||(async()=>f)};/* one that comes with the app */if(f.gen){e.gen=1;e.frames=f.frames||1;}if(f.clip){e.clip=1;e.cuts=f.cuts;/* a clip needs a file of its own on the Mac */let p=null;e.link=()=>e.src?Promise.resolve(e.src):p||(p=f.link().then(s=>{p=null;return e.src=s;}));}known.set(e.id,e);return e;};
 /* a picture as a file to keep: its bytes are in memory, in a file, or it is one that comes with the app */
 const samples=()=>[...['001_wave','002_stairs','003_peach','004_cat','005_gulls'].map(n=>({name:n+'.jpg'})),{name:'waves.mov',clip:1,frames:648,cuts:[324],link:()=>Mac.send({do:'sample'})}].map(f=>make({...f,gen:1,get:async()=>{const r=await fetch('samples/'+f.name);if(!r.ok)throw Error('“'+f.name+'” could not be read.');return new File([await r.arrayBuffer()],f.name);}}));
 const item=id=>{const m=media.find(k=>k.id===id),e=known.get(id);if((e||m||{}).gen)return {id,name:(e||m).name,gen:true};if(!e)return null;return {id,name:e.name,size:e.size,src:e.src,...(e.clip?{clip:1,cuts:e.cuts,link:e.link}:{}),get:async()=>m&&m.file||e.get()};};
 const own=items=>{list=items;items.forEach(m=>{if(!known.has(m.id)&&!media.includes(m))media.push(m);});};
 /* another project: only its pictures stay */
 const swap=(items,all)=>{const keep=new Set([...items,...all].map(e=>e.id).concat(...[...locks].map(l=>[...l])));for(const id of [...known.keys()])if(!keep.has(id)&&!known.get(id).gen)known.delete(id);for(let i=media.length;i--;)if(!keep.has(media[i].id)&&!media[i].gen)media.splice(i,1);own(items);};
 return {need,after,order,entry,make,samples,item,lock,mark,swap,own,get list(){return list;}};
})();

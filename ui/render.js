/* The window's side of worker.js. Two workers: "front" makes the picture you are waiting for,
   "back" the small pictures of the variants, the left side of Compare and the numbers on a card. */
const Render=(function(){
 let n=0;
 function start(){const o={jobs:new Map(),has:new Set(),w:new Worker('worker.js')};
  const fail=msg=>{o.w.terminate();const l=[...o.jobs.values()];Object.assign(o,start());l.forEach(f=>f({ok:false,kind:'error',msg}));};
  o.w.onmessage=e=>{const d=e.data,f=o.jobs.get(d.id);o.jobs.delete(d.id);if(d.px){d.image=new ImageData(new Uint8ClampedArray(d.px),d.w,d.h);d.px=null;}f&&f(d);};
  o.w.onerror=e=>{e.preventDefault();fail('The picture engine stopped: '+e.message);};return o;}
 const lanes={front:start(),back:start()};
 /* a worker gets each picture once, just before it first needs it, and forgets it when others have come since */
 async function hand(o,s){const need=new Set([s.file,...s.nodes.map(k=>k.p.b)].filter(Boolean));for(const id of need){if(o.has.delete(id)){o.has.add(id);continue;}const m=await Folder.need(id);if(!m)continue;o.has.add(id);const d=await m.parcel();o.w.postMessage({media:d},d.bmp?[d.bmp]:[]);}
  for(const id of o.has){if(o.has.size<=8)break;if(!need.has(id)){o.has.delete(id);o.w.postMessage({forget:id});}}}
 /* look: {nodes} asks for what goes in and out of these parts as well */
 function run(lane,s,scale,look){const o=lanes[lane],id=++n,p=(o.chain=(o.chain||Promise.resolve()).then(()=>hand(o,s))).then(()=>new Promise(f=>{o.jobs.set(id,f);o.w.postMessage({job:{id,s,scale,look}});}));p.id=id;return p;}
 return {run,stop:(lane,id)=>lanes[lane].w.postMessage({stop:id})};
})();
/* The pictures of the opened folder. A folder can hold hundreds, so only the ones in use are kept in memory:
   an entry is {id, name, get}, and becomes a full picture when it is needed */
const Folder=(function(){
 let list=[],wait=new Map();
 const entry=id=>list.find(k=>k.id===id);let n=0;
 async function need(id){const m=media.find(k=>k.id===id);if(m){media.splice(media.indexOf(m),1);media.push(m);return m;}if(wait.has(id))return wait.get(id);const e=known.get(id);if(!e)return null;
  const p=(async()=>{const m=await Scene.fromFile(await e.get());m.id=e.id;m.name=e.name;media.push(m);const keep=new Set([S.file,id,...S.nodes.map(k=>k.p.b)]);for(let i=0;media.length>10&&i<media.length;)if(!keep.has(media[i].id)&&known.has(media[i].id))media.splice(i,1);else i++;return m;})();
  wait.set(id,p);try{return await p;}finally{wait.delete(id);}}
 const known=new Map();
 return {need,entry,get list(){return list;},set(files){const l=files.map(f=>({id:'f'+(++n),name:f.name,get:f.get||(async()=>f)}));l.forEach(e=>known.set(e.id,e));list=l;return l;},own(items){list=items;items.forEach(m=>{if(!media.includes(m))media.push(m);});}};
})();

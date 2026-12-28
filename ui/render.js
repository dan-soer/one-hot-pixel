/* The window's side of worker.js. Two workers: "front" makes the picture you are waiting for,
   "back" the small pictures of variants and series and the frames ahead in a clip. */
const Render=(function(){
 let n=0;
 function start(){const o={jobs:new Map(),has:new Set(),w:new Worker('worker.js')};
  const fail=msg=>{o.w.terminate();const l=[...o.jobs.values()];Object.assign(o,start());l.forEach(f=>f({ok:false,kind:'error',msg}));};
  o.w.onmessage=e=>{const d=e.data,f=o.jobs.get(d.id);o.jobs.delete(d.id);if(d.px){d.canvas=Scene.mk(d.w,d.h);d.canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.px),d.w,d.h),0,0);d.px=null;}f&&f(d);};
  o.w.onerror=e=>{e.preventDefault();fail('The picture engine stopped: '+e.message);};return o;}
 const lanes={front:start(),back:start()};
 /* a worker gets each picture once, just before it first needs it */
 async function hand(o,s){const need=new Set([s.file,...s.nodes.map(k=>k.p.b)]);for(const id of need){const m=id&&media.find(k=>k.id===id);if(!m||o.has.has(id))continue;o.has.add(id);const d=await m.parcel();o.w.postMessage({media:d},d.bmp?[d.bmp]:[]);}}
 /* look: {nodes, all} asks for the data before and after these parts, and at the end */
 function run(lane,s,frame,scale,look){const o=lanes[lane],id=++n,p=(o.chain=(o.chain||Promise.resolve()).then(()=>hand(o,s))).then(()=>new Promise(f=>{o.jobs.set(id,f);o.w.postMessage({job:{id,s,frame,scale,look}});}));p.id=id;return p;}
 return {run,stop:(lane,id)=>lanes[lane].w.postMessage({stop:id})};
})();

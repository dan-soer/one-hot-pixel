/* Projects and unsaved work.
   A project is one file: "databand", the pictures one after the other, then a list of everything as JSON, then 16 bytes that
   say how long the list is and which version wrote it. The list comes last, so a picture never has to wait in memory.
   Unsaved work is written to a safe place all the time, and comes back after a crash. shell/Store.swift keeps it. */
const Project=(function(){
 const VERSION=1,FOLDER=300e6,enc=new TextEncoder(),MAGIC='databand';
 let app=null,doc=null,saved=null,kept=null,busy=false,timer=0,chain=Promise.resolve();const copied=new Set();
 const walk=(s,f)=>{const go=n=>{if(n.p.b!=null){const v=f(n.p.b);if(v==null)delete n.p.b;else n.p.b=v;}if(n.dev)n.dev.nodes.forEach(go);};s.nodes.forEach(go);return s;};
 /* everything there is, with the pictures as numbers. used: some state shows them; the others only lie in the folder */
 function collect(){const q=app.get(),items=[],at=new Map(),num=id=>{if(id==null)return null;if(!at.has(id)){const e=Folder.item(id);if(!e)return null;at.set(id,items.length);items.push(e);}return at.get(id);};
  q.list.forEach(e=>{const i=num(e.id);if(i!==null)items[i].inFolder=true;});const use=id=>{const i=num(id);if(i!==null)items[i].used=true;return i;};
  const state=j=>{const s=JSON.parse(j);s.file=use(s.file);return walk(s,use);};
  const now=state(q.now),variants=q.variants.map(v=>({id:v.id,parent:v.parent,name:v.name,s:state(v.j)}));
  return {items,json:{format:'databand project',version:VERSION,now,variants,cur:q.cur}};}
 const record=e=>({name:e.name,...(e.gen?{gen:1}:{}),...(e.inFolder?{folder:1}:{}),...(e.clip?{clip:1,cuts:e.cuts}:{})});

 /* ---------- saving */
 const post=async(url,b)=>{const r=await fetch(url,{method:'POST',body:b});if(!r.ok)throw Error(await r.text()||'The file could not be written.');};
 const title=()=>doc?doc.name.replace(/\.(ohp|databand)$/i,''):null;
 async function save(as){if(busy)return false;busy=true;let t=null;
  try{const q=collect(),mark=app.sig(),nm=(title()||app.name())+'.ohp';t=await Mac.send({do:'save',name:nm,project:as||!doc?null:doc.id});if(!t)return false;
   const w=setTimeout(()=>app.say('Saving…'),700),lost=[];let all=0;
   for(const e of q.items)if(!e.gen){e.size=e.size||await e.get().then(f=>f.size,()=>0);all+=e.size;}
   const whole=all<=FOLDER;let pos=8;await post('/piece/'+t.id,enc.encode(MAGIC));q.json.media=[];
   for(const e of q.items){const r=record(e);q.json.media.push(r);if(e.gen)continue;if(!whole&&!e.used){r.left=1;continue;}
    if(e.clip){/* a clip can be larger than the memory, so it goes over in pieces */try{const id=await e.link();if(!id)throw 0;r.at=pos;r.size=e.size;for(let o=0;o<e.size;o+=16e6)await post('/piece/'+t.id,await Mac.slice(id,o,Math.min(16e6,e.size-o)));pos+=e.size;}catch(x){if(x&&x.message&&pos===r.at)throw x;delete r.at;delete r.size;r.left=1;lost.push(e.name);}continue;}
    let b;try{b=await (await e.get()).arrayBuffer();}catch(x){r.left=1;lost.push(e.name);continue;}
    r.at=pos;r.size=b.byteLength;pos+=b.byteLength;if(b.byteLength)await post('/piece/'+t.id,b);}
   const j=enc.encode(JSON.stringify(q.json)),end=new Uint8Array(j.length+16),v=new DataView(end.buffer);end.set(j);v.setUint32(j.length,VERSION,true);v.setUint32(j.length+4,j.length,true);end.set(enc.encode(MAGIC),j.length+8);
   await post('/write/'+t.id,end);clearTimeout(w);
   /* from now on the picture in the camera counts too, so the state of that moment is compared again */
   const same=app.sig()===mark;doc={id:t.doc,name:t.name};saved=same?app.sig():mark+' ';app.changed();
   app.say('Saved '+t.name+'.'+(lost.length?' '+(lost.length===1?'“'+lost[0]+'” could':lost.length+' pictures could')+' no longer be found and '+(lost.length===1?'is':'are')+' missing in it.':!whole?' The folder is large, so only the pictures you used are in it.':''));
   return true;
  }catch(e){if(t)Mac.send({do:'drop',id:t.id});app.say('Could not save: '+e.message);return false;}finally{busy=false;}}

 /* ---------- opening */
 const PROBLEM={newer:'This project was made with a newer version of One Hot Pixel.'};
 /* read(from, length) gives bytes */
 async function unpack(size,read,src){if(size<24)throw Error();const head=new TextDecoder().decode(await read(0,8)),t=await read(size-16,16),v=new DataView(t),n=v.getUint32(4,true);
  if(head!==MAGIC||new TextDecoder().decode(new Uint8Array(t,8))!==MAGIC||n>200e6||n>size-24)throw Error();if(v.getUint32(0,true)>VERSION)throw Error('newer');
  const q=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await read(size-16-n,n)));
  return build(q,r=>Number.isSafeInteger(r.at)&&Number.isSafeInteger(r.size)&&r.at>=8&&r.size>0&&r.at+r.size<=size-16-n?{size:r.size,link:async()=>src&&await Mac.send({do:'carve',id:src,at:r.at,size:r.size,name:r.name}),get:async()=>new File([await read(r.at,r.size)],r.name)}:null);}
 /* checks everything, then makes the pictures and the states of it. find: where the bytes of a picture are */
 function build(q,find){if(!q||q.format!=='databand project')throw Error();if(q.version>VERSION)throw Error('newer');if(!Array.isArray(q.media)||q.media.length>20000||!Array.isArray(q.variants)||!q.variants.length||q.variants.length>20000)throw Error();
  const entries=q.media.map(r=>{if(!r||typeof r!=='object')return null;const name=Check.text(r.name,200).replace(/[/\0]/g,'-')||'picture';if(r.gen)return app.own.find(m=>m.name===name)||null;const f=r.left?null:find({...r,name});return f&&Folder.make({name,...f,clip:!!r.clip,cuts:Array.isArray(r.cuts)?r.cuts.slice(0,5000).map(c=>Check.int(c,1,1e7)).filter(c=>c!==null):undefined});});
  const media=i=>Number.isInteger(i)&&entries[i]?entries[i].id:null,seen=new Set();
  const variants=q.variants.map(v=>{const id=v&&Check.int(v.id,1,1e9);if(!id||id!==v.id||seen.has(id))throw Error();const parent=v.parent===null||v.parent===undefined?null:seen.has(v.parent)?v.parent:null;seen.add(id);return {id,parent,name:Check.text(v.name,60)||'Bench',s:Check.state(v.s,media)};});
  return {now:Check.state(q.now,media),variants,cur:seen.has(q.cur)?q.cur:variants[0].id,list:entries.filter((e,i)=>e&&q.media[i].folder),all:entries.filter(Boolean)};}
 /* puts it on the bench. The picture is opened first, so nothing changes if that takes a while */
 async function show(d,from){const tries=[d.now.file,...d.list.map(e=>e.id),app.demo[0].id].filter(Boolean);let id=null;for(const k of tries)try{if(await Folder.need(k)){id=k;break;}}catch(e){}
  const gone=id!==d.now.file;d.now.file=id;if(!d.list.length)d.list=d.all.length?d.all:app.demo;app.put(d);doc=from;saved=app.sig();kept=null;copied.clear();app.changed();return !gone;}
 async function open(f){if(busy)return false;busy=true;let d;
  try{const b=f.src?null:await f.get(),size=f.src?f.size:b.size;d=await unpack(size,f.src?(a,n)=>Mac.slice(f.src,a,n):(a,n)=>b.slice(a,a+n).arrayBuffer(),f.src);}
  catch(e){app.say(PROBLEM[e.message]||'“'+f.name+'” is not a project, or it is damaged.');return false;}finally{busy=false;}
  if(!await safe())return false;await forget();if(!await show(d,f.src?{id:f.src,name:f.name}:null))app.say('The picture of this project could not be read.');return true;}
 async function fresh(){if(busy||!await safe())return;await forget();await show(app.start(),null);}

 /* ---------- nothing gets lost */
 const edited=()=>!!app&&(saved===null||app.sig()!==saved);
 /* asks if something is not saved yet. false: stay here */
 async function safe(){if(!edited())return true;const a=await Mac.send({do:'ask',name:title()||app.name()});return a==='save'?save():a==='drop';}
 async function mayClose(){if(busy)return false;const ok=await safe();if(ok)await forget();return ok;}
 const forget=()=>{clearTimeout(timer);timer=0;kept=null;return chain=chain.then(()=>Mac.send({do:'forget'}),()=>{});};
 /* called whenever something may have changed. Writes at most every second and a half */
 function touch(){if(!app)return;if(!edited()){if(kept!==null||timer)forget();return;}if(!timer&&app.sig()!==kept)timer=setTimeout(()=>{timer=0;chain=chain.then(keep).catch(()=>{});},1500);}
 async function keep(){if(!edited())return;const mark=app.sig(),q=collect();for(const e of q.items)if(e.clip&&!e.src&&e.used)e.src=await e.link();const write=()=>{const paths={};q.json.media=q.items.map(e=>{if(!e.gen&&!copied.has(e.id)&&e.src)paths[e.id]=e.src;return {...record(e),key:e.id};});return Mac.send({do:'keep',json:JSON.stringify(q.json),paths,doc:doc&&doc.id});};
  const copy=async e=>{if(e.gen||e.clip||copied.has(e.id))return false;try{await post('/keep/'+e.id,await (await e.get()).arrayBuffer());copied.add(e.id);return true;}catch(x){return false;}};
  for(const e of q.items)if(e.used)await copy(e);if(await write())kept=mark;
  /* pictures without a place on this Mac are copied too, so the folder is complete. That may take a moment */
  let more=false;for(const e of q.items)if(!e.used&&!e.src){if(edited())more=await copy(e)||more;}if(more&&edited())await write();}
 async function recover(){let w=null;try{w=await Mac.send({do:'recover'});if(!w)return false;
   const d=build(JSON.parse(w.json),r=>{const f=w.files[r.key];return f?{size:f.size,src:f.own?null:f.id,get:()=>Mac.read({id:f.id,name:r.name})}:null;});
   await show(d,w.doc);saved=null;app.changed();app.say('Your unsaved work is back.');setTimeout(()=>Mac.send({do:'alive'}),4000);return true;
  }catch(e){if(w)app.say('Unsaved work was found, but it could not be read.');return false;}}
 function start(a){app=a;saved=app.sig();return recover();}
 return {start,save,open,fresh,touch,edited,mayClose,unpack,title,get doc(){return doc;},get kept(){return kept;},get safe(){return kept!==null&&kept===app.sig();}};
})();

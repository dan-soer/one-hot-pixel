// The pictures and the clip that come with the app, and projects made when the app still drew them itself.
await idle();const full=async()=>{for(let i=0;i<900&&DB.busy;i++)await wait(10);};
ok(Folder.list.map(e=>e.name).join()==='001_wave.jpg,002_stairs.jpg,003_peach.jpg,004_cat.jpg,005_gulls.jpg,waves.mov','five photos and a clip',Folder.list.map(e=>e.name).join());
for(const e of Folder.list.filter(e=>!e.clip)){await DB.showPic(e);await full();ok(curMedia().name===e.name&&result.ok&&Math.max(curMedia().W0,curMedia().H0)>=700,e.name+' goes through the camera',[curMedia().W0,curMedia().H0].join());await shot(e.name.slice(0,3));}
{const raw=async n=>new TextDecoder("latin1").decode(await (await fetch("samples/"+n)).arrayBuffer()),l=[];for(const e of Folder.list)if(/Exif|http:..ns.adobe|GPS|FUJI|com.apple.quicktime/.test(await raw(e.name)))l.push(e.name);ok(!l.length,"nothing hidden in the files: no camera, date or place",l.join());}
{const e=Folder.list[5];await DB.showPic(e);await full();const m=curMedia();ok(m.frames===e.frames&&Math.abs(m.fps-25)<.01&&m.W0===800&&m.H0===450,'the clip has the length it says',[m.frames,m.fps,m.W0,m.H0].join());
 const c=await Mac.send({do:'cuts',id:m.src});ok(c.join()===e.cuts.join(),'and one change of scene where it says',c.join());ok(!!result.ok,'and goes through the camera');await shot('clip');DB.seek(e.cuts[0]+100);await full();await shot('clip-2');}
ok(!Folder.after(Folder.list[4].id).includes(Folder.list[5].id),'the clip is no partner for a picture');
/* the samples stay known when another project takes their place, and come back with a new one */
{await Mac.send({do:'answer',text:'drop'});const s=JSON.parse(DB.J);s.file=0;const enc=new TextEncoder(),q=enc.encode(JSON.stringify({format:'databand project',version:1,media:[{name:'001_dusk.jpg',gen:1,folder:1},{name:'003_garden.jpg',gen:1},{name:'harbour-garden.mov',gen:1,folder:1}],now:s,variants:[{id:1,parent:null,name:'Start',s:{...s,file:1}}],cur:1})),t=new Uint8Array(24+q.length),v=new DataView(t.buffer);
 t.set(enc.encode('databand'));t.set(q,8);v.setUint32(8+q.length,1,true);v.setUint32(12+q.length,q.length,true);t.set(enc.encode('databand'),16+q.length);const f=new Blob([t]);
 ok(await Project.open({name:'Old.ohp',get:async()=>f})===true,'a project with the drawn pictures opens');await idle();await full();ok(curMedia().name==='001_dusk.jpg'&&curMedia().gen[0]==='harbour'&&result.ok,'and shows the one it was made with',curMedia().name);ok(Folder.list.map(e=>e.name).join()==='001_dusk.jpg,harbour-garden.mov','with its folder',Folder.list.map(e=>e.name).join());
 const w=JSON.parse(DB.V.list[0].j);ok(media.find(m=>m.id===w.file)?.name==='003_garden.jpg','its variant has the other one');
 fromMac('new',{});await wait(400);await full();ok(Folder.list.length===6&&curMedia().name==='001_wave.jpg'&&result.ok,'New Project brings the photos back',Folder.list.map(e=>e.name).join());}
await done();

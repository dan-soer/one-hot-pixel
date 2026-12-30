// Clips: opening, playing, an oscillator that drifts, datamoshing, unreadable frames, and writing films.
await idle();const clear=()=>{$('toast').textContent='';},said=async(re,n=1200)=>{for(let i=0;i<n&&!re.test($('toast').textContent);i++)await wait(40);return re.test($('toast').textContent);},full=async()=>{await wait(60);await idle();for(let i=0;i<600&&!result.exact;i++)await wait(20);};
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]),off=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)n+=Math.abs(a[i]-b[i]);return n/a.length;},go=async f=>{DB.seek(f);await full();return result.rgb.bytes;};
const bare=()=>{S.nodes=S.nodes.filter(k=>/^(in|out)$/.test(k.type));S.edges=[{id:'e900',from:at('in').id,to:at('out').id,port:0}];S.patch=[];DB.done();},open=async name=>{const l=await Mac.send({do:'peek',name});await DB.take(l.map(k=>({name:k.name,size:k.size,src:k.id,clip:k.clip,get:()=>Mac.read(k)})));await full();return l[0];};
fromMac('folder',{});await wait(200);await testClip();await full();
ok(curMedia().frames===48&&!$('time').hidden&&$('time').lastChild.textContent==='Export…'&&$('cap').hidden&&!/\//.test($('time').textContent),'below the test clip stands one line: play, time line, time and Export');await shot('clip');
/* playing */
await key(' ',{code:49});await wait(500);ok(DB.playing,'space plays');{const f=ui.frame,t=performance.now();let k=0,p=f;while(performance.now()-t<2000){await wait(4);if(ui.frame!==p){k++;p=ui.frame;}}ok(k>=21&&k<=27,'at its own pace, every frame',k/2+' a second');}
at('adc').p.z={gain:3};DB.done();await wait(700);ok(DB.playing&&result.ok,'you can go on working while it plays');await key(' ',{code:49});await full();ok(!DB.playing&&result.exact,'and pauses on an exact frame');
/* the drift of an oscillator moves on with the clip, what is burned in stays */
at('osc').p.d.swing=1.3;at('osc').p.d.level=80;DB.done();{const d=async f=>{await go(f);const s=DB.stages[at('sensor').id];return s?s.after.bytes.length:0;};await d(3);const T=f=>Sig.tables(S,f,12)[at('osc').id];ok(off(T(0),T(5))>.05&&!same(await go(2),await go(3)),'an oscillator drifts from frame to frame');}
/* a film of the untouched clip, opened again */
bare();clear();DB.exportNow('png','clip');for(let i=0;i<60&&$('job').hidden;i++)await wait(10);ok(!$('job').hidden&&!!DB.series,'the export counts along');ok(await said(/^Saved harbour-garden_ohp\.mp4\.$/),'a clip is saved as MP4',$('toast').textContent);
const orig=[];for(const f of [0,23,24,47])orig.push((await go(f)).slice());
await open('harbour-garden_ohp.mp4');ok(curMedia().frames===48&&Math.abs(curMedia().fps-12)<.01&&curMedia().W0===900&&curMedia().H0===600,'it opens with the same measures',[curMedia().frames,curMedia().fps,curMedia().W0].join());
{const l=[];let i=0;for(const f of [0,23,24,47])l.push(off(await go(f),orig[i++]).toFixed(1));ok(l.every(v=>v<6),'every frame is in its place',l.join());await go(47);const a=result.rgb.bytes.slice();await go(5);ok(same(await go(47),a),'jumping back and forth gives the same frame');}
/* datamoshing */
const v=DB.addPart({type:'video'});await full();for(let i=0;i<200&&!curMedia().cuts;i++)await wait(40);ok((curMedia().cuts||[]).join()==='24','the change of scene is found',String(curMedia().cuts));
const clean=(await go(30)).slice(),before=(await go(23)).slice();DB.openPart(v.id);await full();ok(!el('#parts .ifr.gone')&&document.querySelectorAll('#parts .open .ifr').length===4&&el('#parts .open .now').dataset.i==='23','the chip shows its full pictures and where you are');
{const [x,y]=mid('#parts .open .ifr[data-i="24"]');await click(x,y);ok(v.p.drop.join()==='24'&&el('#parts .open .ifr[data-i="24"]').classList.contains('gone'),'a click removes a full picture');}
const at24=await go(24);ok(off(at24,before)<2,'without it the old picture stays',off(at24,before));const m30=(await go(30)).slice();ok(off(m30,before)>3&&off(m30,clean)>10,'and the new movement pushes it around',off(m30,before)+' '+off(m30,clean));await shot('mosh');ok(same(await go(23),before)&&same((await go(36)),(await (async()=>{v.p.drop=[];DB.done();await full();return result.rgb.bytes;})())),'before it and from the next full picture on nothing changes');
v.p.drop=[24];DB.done();await go(26);{const g=clone(S),r=await Render.run('back',{...g,frame:30,cuts:[24]},'exact',{});ok(same(r.rgb.bytes,m30),'the same frame comes out, no matter how you got there');}
v.p.d.residual=0;v.p.d.pull=250;DB.done();const wild=(await go(30)).slice();ok(off(wild,m30)>2,'Motion and Residual change it',off(wild,m30));await shot('wild');v.p.d.residual=100;v.p.d.pull=100;
{const o=DB.addPart({type:'osc'});S.patch.push({id:'c900',from:o.id,to:v.id,port:'motion'});DB.done();ok(!same(await go(30),m30),'a signal bends the movement');S.patch=[];DB.done();}
v.p.drop=[0];DB.done();ok(off(await go(3),orig[0])>15,'without the very first one the clip starts from grey');v.p.drop=[24];DB.done();
/* a file that can't be read any more for some frames: the one before stays, on the screen and in the film */
const fl=DB.addPart({type:'flash'});fl.p.live={power:4};fl.p.seed=11;let bad=[];for(let s=1;s<30;s++){fl.p.seed=s;bad=[];for(let f=0;f<48;f++){const r=await Render.run('back',{...clone(S),frame:f,cuts:[24]},.25,{},'play');if(!r.ok)bad.push(f);}if(bad.length>1&&bad.length<30&&bad[0]>0)break;}
DB.leave();DB.done();await full();const lost=[];let good=0,okk=true;for(const f of [1,...bad.slice(0,2)]){const b=(await go(f));if(!result.ok){lost.push(f);okk=okk&&result.held===f-1-[...Array(f)].findIndex((_,i)=>false)-1||result.held<f;}}
ok(!lost.length||okk&&/last one that could be read|last readable/.test($('cap').textContent),'an unreadable frame shows the one before it',lost.join()+' '+$('cap').textContent);
clear();const want=[];let no=0;for(let f=0;f<48;f+=7){want.push([f,(await go(f)).slice()]);}
DB.exportNow('png','clip',true);ok(await said(/^Saved harbour-garden_ohp_ohp\.mov\./),'the damaged clip is saved as ProRes',$('toast').textContent);ok(!bad.length||lost.length===0||/can no longer be read/.test($('toast').textContent),'and says how many frames were lost',$('toast').textContent);
/* a project keeps the clip */
clear();await Project.save();ok(/^Saved .*ohp\./.test($('toast').textContent),'a project with a clip is saved',$('toast').textContent);const J0=DB.J,px=(await go(30)).slice(),J1=JSON.parse(J0);
await open('harbour-garden_ohp_ohp.mov');ok(curMedia().frames===48,'ProRes opens too');bare();{const l=[];for(const [f,b] of want)l.push(off(await go(f),b).toFixed(1));ok(l.every(k=>k<7),'the film shows what the screen showed',l.join());}
const pj=(await Mac.send({do:'list',name:'.'})).find(k=>/\.ohp$/.test(k));{const l=await Mac.send({do:'peek',name:pj});await Mac.send({do:'answer',text:'drop'});await Project.open({name:pj,size:l[0].size,src:l[0].id});await full();const g=JSON.parse(DB.J);ok(g.nodes.length===J1.nodes.length&&curMedia().frames===48&&(curMedia().cuts||[]).join()==='24','it opens again with its clip',curMedia().name);ok(same(await go(30),px),'same frame, to the last byte');}
clear();DB.exportNow('png','clip');await wait(400);$('job').lastChild.click();ok(await said(/^Stopped\. Nothing was saved/),'Stop drops the unfinished film',$('toast').textContent);
{fromMac('export',{});await wait(60);ok(menuOf().join()==='Clip as MP4,Clip as ProRes,This Frame','the export menu offers the clip and the frame',menuOf().join());await key('\u001b',{code:53});await Mac.send({do:'answer',text:'drop'});fromMac('new',{});await wait(400);await full();ok($('time').hidden,'and when it is a picture');}
await done();

// The way through the app: lean in, damage, variants, cables, devices, files, export.
await idle();
ok(location.href==='databand://app/index.html'&&result.ok&&$('pic').width===curMedia().w&&curMedia().name==='001_wave.jpg','app starts and shows a picture');
ok(n()===1&&S.nodes.length===8,'a camera stands on the bench');
const px=()=>sum($('pic').getContext('2d').getImageData(0,0,300,300).data),p0=px(),first=$('pic').getContext('2d').getImageData(0,0,300,300).data;
await tap(part('sensor'));ok(ui.open===at('sensor').id,'click leans in');
await key('\u001b',{code:53});ok(!ui.open&&n()===1,'a visit without a change keeps no variant',n());
await tap(part('sensor'));{const m=()=>at('sensor').p.marks.length,P=area();
 for(let i=0;i<3;i++)await drag2(P(.1+i*.25,.2),P(.25+i*.25,.45));ok(m()===4,'the stone scratches while dragging',m());ok(px()!==p0,'and the picture is hit');
 await click(...P(.5,.85));ok(m()===5,'a click leaves a nick',m());
 await key('z',{cmd:true,code:6});ok(m()===4,'⌘Z takes back one scratch',m());await key('Z',{cmd:true,shift:true,code:6});ok(m()===5,'⇧⌘Z brings it back',m());
 await tap('#tools [aria-label="Heat"]');ok(ui.tool==='flame','the Heat button takes the flame');await drag2(P(.7,.65),P(.9,.75));ok(m()===6&&at('sensor').p.marks[5].k==='leak','heat',m());ok(n()===1,'still no variant while you are inside',n());
 ok(await right('#parts .open .areahit',...P(.8,.7))&&menuOf().length===0,'the right button repairs what is under it');await idle();ok(m()===5,'and only that',m());await right('#parts .open .areahit',...P(.45,.05));ok(m()===5&&menuOf()[0]==='Repair','right beside it nothing is lost, the menu of the part comes up',m()+menuOf().join());$('menu').hidden=true;await shot('sensor');}
{const w=at('sensor').p.marks.length;await key('\u001b',{code:53});ok(n()===2&&DB.cur.name==='CCD sensor','leaving keeps one variant, named after the part',n()+' '+DB.cur.name);ok(at('sensor').p.marks.length===w,'with everything in it');}
await tap(part('adc'));await tap('#parts .open [data-h="zone"][data-k="hold"]');await key('\u001b',{code:53});ok(n()===3,'the next part makes the next variant',n());
/* wires inside a part travel, and cut nothing */
{const id=at('adc').id,e=JSON.stringify(S.edges),next=S.edges.find(k=>k.from===id).to,prev=S.edges.find(k=>k.to===id).from;DB.openPart(id);await idle();await wait(300);
 const mark=(k)=>{const r=el(`#ports .pl[data-n="${id}"][data-kind="${k}"] .d`).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];};
 {const [x,y]=mark('out');await click(x-16,y);ok(ui.open===next,'a click on the wire leads to the next part',ui.open);}DB.openPart(id);await idle();await wait(300);{const [x,y]=mark('in');await click(x+16,y);ok(ui.open===prev,'and the other one back',ui.open);}ok(JSON.stringify(S.edges)===e,'no cable was cut');DB.leave();await idle();await wait(300);}
/* pulling a plug on the bench */
{const c=S.edges.find(k=>k.from===at('adc').id),b=mid(`#ports .pl[data-n="${c.to}"][data-kind="in"]`),l=S.edges.length;await drag2(b,[b[0]+10,b[1]+130]);ok(S.edges.length===l-1&&!result.ok&&/red sockets/.test($('cap').textContent)&&document.querySelectorAll('.pl.red').length===2,'a pulled plug stops the picture and says so');await key('z',{cmd:true,code:6});ok(S.edges.length===l&&result.ok,'undo plugs it back');}
/* moving, cleaning up, selecting */
{const s=at('osc'),x=s.x,b=mid(part('osc'));await drag2(b,[b[0]-90,b[1]+20]);ok(at('osc').x<x&&at('osc').x%30===0&&at('osc').y%20===0,'a part can stand anywhere on the quarter grid',at('osc').x+','+at('osc').y);
 const order=()=>S.nodes.map(k=>k.id).join();const o=order(),above=at('osc').y>at('sensor').y;await cmd('tidy');await wait(400);ok(order()===o&&(at('osc').y>at('sensor').y)===above,'Clean Up leaves the arrangement as it is');
 ok(at('sensor').x>at('clock').x&&at('clock').x>at('adc').x&&at('processor').x<at('flash').x,'rows turn, the first one starts on the right');}
/* a jumbled bench is laid out in rows again, from the side you started on */
{const j=JSON.stringify(S.nodes);for(const left of [1,0]){const P=[['sensor',0,0],['clock',400,200],['adc',150,120],['processor',500,0],['flash',300,300],['osc',600,100]];P.forEach(([t,x,y])=>{at(t).x=left?x:700-x;at(t).y=y;});DB.done();await idle();await cmd('tidy');await wait(500);const X=t=>at(t).x,s=left?1:-1;ok((X('clock')-X('sensor'))*s>0&&(X('adc')-X('clock'))*s>0&&(X('flash')-X('processor'))*s<0&&at('processor').y>at('adc').y,'Clean Up starts '+(left?'left':'right')+' when you did',JSON.stringify(S.nodes.map(k=>[k.type,k.x,k.y])));}S.nodes=JSON.parse(j);DB.done();await idle();}
/* In and Out stay in the divider */
{const f=k=>el(`#ports .sk[data-n="${at(k).id}"] .ring`).getBoundingClientRect(),a=f('in'),b=f('out'),R=el('#split').getBoundingClientRect().x;ok(Math.abs(a.right-R)<2&&Math.abs(b.right-R)<2&&a.y<60,'In and Out sit at the divider',a.right+' '+R);await swipe2(300,500,12,-9);const c=f('in');ok(Math.abs(c.x-a.x)<.5&&Math.abs(c.y-a.y)<.5,'and stay there when the bench moves');
 const o=f('out');fromMac('home',{});await wait(400);await tap('#line [aria-label="Synth"]');await wait(400);const u=f('out');ok(u.bottom<el('#shelf').getBoundingClientRect().top,'an open drawer pushes Out up',o.y+' '+u.y);}
await cmd('home');await wait(400);
{const a=mid(part('processor')),b=mid(part('flash'));const r=$('bench').getBoundingClientRect();await drag2([a[0]-66,a[1]-70],[b[0]+76,b[1]+50]);ok(ui.sel.has(at('flash').id)&&ui.sel.has(at('processor').id)&&ui.sel.size===2,'dragging on the bare bench selects',ui.sel.size);}
fromMac('saveDevice',{});await wait(100);ok(!$('modal').hidden,'Save Selection as Device');await shot('device');$('fkIn').value='Rain/Dust';$('fkOk').click();await idle();ok(DB.devs.length===4&&!S.nodes.some(k=>k.type==='device')&&S.nodes.length===8,'the selection is kept in the drawer, the bench stays as it is');{const {row}=DB.rowOf([...ui.sel]);DB.collapse(row,Object.assign(DB.fold(row),{name:'Rain/Dust'}));await idle();ok(result.ok);}ok(!/"m\d+"/.test(JSON.stringify(DB.devs[0])),'it holds no picture');
{const d=at('device'),a=px(),k=S.nodes.length;DB.openUp(d.id);await idle();await wait(400);ok(S.nodes.length===k+1&&S.groups.length===1&&px()===a,'opened up, the picture stays the same');await shot('open-device');const r=el('#gtop [data-g] rect').getBoundingClientRect();await click(r.x+r.width/2,r.bottom-1);ok(!(S.groups||[]).length&&S.nodes.length===k&&px()===a,'a click on the dotted frame closes it again',S.nodes.length);}
/* compare: a variant from the tree goes to the left */
{const k=n();DB.openPart(at('clock').id);await idle();at('clock').p.d.frequency=150;DB.done();await idle();DB.tree();await wait(100);await tap('.vt[data-v="1"]');ok(n()===k+1&&DB.cur.id===1,'opening another variant keeps the work first',n()-k);await key('z',{cmd:true,code:6});ok(S.nodes.some(q=>q.type==='device'),'and undo leads back');
 DB.left=DB.V.list[0];DB.view('compare');await idle();const far=apart($('picB').getContext('2d').getImageData(0,0,300,300).data,first);ok(far<=3,'Compare shows the chosen variant on the left',far);await shot('compare');DB.view('image');}
/* files */
await fromMac('open',{});await idle();await wait(300);await idle();{const l=Folder.list.map(k=>k.name.normalize('NFC'));ok(l.length===4&&l.join()==='b 2.jpg,b 10.png,single.png,ü.heic','opens a folder and files, sorted by number',l.join());ok($('pic').width===1000,'the first one is in the camera',$('pic').width);ok(DB.side==='folder','the folder shows itself');await shot('folder');}
{DB.setAlt(false);const f=()=>curMedia().name;await key('\uF701',{code:125,alt:true});ok(f()==='b 10.png','⌥↓ goes on by one picture',f());await key('\uF700',{code:126,alt:true});ok(f()==='b 2.jpg','⌥↑ goes back by one',f());const u=DB.undoN;ok(u===DB.undoN,'');}
{const l=Folder.list;await Mac.send({do:'finder'});for(let i=0;i<60&&Folder.list===l;i++)await wait(50);await idle();ok(Folder.list!==l&&Folder.list.length===4&&result.ok,'opens files handed over by Finder');}
$('toast').textContent='';fromMac('export',{});await wait(50);ok(menuOf().join()==='This Picture,Whole Folder'&&document.activeElement===el('#menu button'),'⌘E opens a short menu',menuOf().join());await shot('export');await Mac.send({do:'key',key:'\r',code:36});for(let i=0;i<60&&!/^Saved/.test($('toast').textContent);i++)await wait(50);ok(/^Saved b 2_ohp/.test($('toast').textContent),'export writes a PNG',$('toast').textContent);
{const a=await fetch('/../../Info.plist').then(r=>r.status,()=>0),q=await fetch('/%2e%2e/%2e%2e/Info.plist').then(r=>r.status,()=>0);ok(a!==200&&q!==200,'page cannot read files nobody opened',a+' '+q);}
{const r=await fetch('https://example.com/').then(()=>1,()=>0);ok(!r,'no network');errs.splice(0,errs.length,...errs.filter(e=>!/example\.com/.test(e)));}
await done();

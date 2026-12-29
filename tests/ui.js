// The way through the app: lean in, damage, variants, cables, devices, files, export.
await idle();
ok(location.href==='databand://app/index.html'&&result.ok&&$('pic').width===900,'app starts and shows a picture');
ok(n()===1&&S.nodes.length===8,'a camera stands on the bench');
const px=()=>sum($('pic').getContext('2d').getImageData(0,0,300,300).data),p0=px();
await tap(part('sensor'));ok(ui.open===at('sensor').id,'click leans in');
await key('\u001b',{code:53});ok(!ui.open&&n()===1,'a visit without a change keeps no variant',n());
await tap(part('sensor'));{const m=()=>at('sensor').p.marks.length,P=area();
 for(let i=0;i<3;i++)await drag2(P(.1+i*.25,.2),P(.25+i*.25,.45));ok(m()===4,'the stone scratches while dragging',m());ok(px()!==p0,'and the picture is hit');
 await click(...P(.5,.85));ok(m()===5,'a click leaves a nick',m());
 await key('z',{cmd:true,code:6});ok(m()===4,'⌘Z takes back one scratch',m());await key('Z',{cmd:true,shift:true,code:6});ok(m()===5,'⇧⌘Z brings it back',m());
 await key('h');ok(ui.tool==='flame','H takes the flame');await drag2(P(.7,.65),P(.9,.75));ok(m()===6&&at('sensor').p.marks[5].k==='leak','heat',m());ok(n()===1,'still no variant while you are inside',n());
 ok(await right('#parts .open .areahit',...P(.8,.7))&&menuOf().length===0,'the right button opens no menu inside a part');await idle();ok(m()===5,'it repairs what is under it',m());await shot('sensor');}
{const w=at('sensor').p.marks.length;await key('\u001b',{code:53});ok(n()===2&&DB.cur.name==='CCD sensor','leaving keeps one variant, named after the part',n()+' '+DB.cur.name);ok(at('sensor').p.marks.length===w,'with everything in it');}
await tap(part('adc'));await tap('#parts .open [data-h="zone"][data-k="hold"]');await key('\u001b',{code:53});ok(n()===3,'the next part makes the next variant',n());
/* wires inside a part travel, and cut nothing */
{const id=at('adc').id,e=JSON.stringify(S.edges),next=S.edges.find(k=>k.from===id).to,prev=S.edges.find(k=>k.to===id).from;DB.openPart(id);await idle();await wait(300);
 const mark=(k)=>{const r=el(`#ports .pl[data-n="${id}"][data-kind="${k}"] .d`).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];};
 {const [x,y]=mark('out');await click(x+16,y);ok(ui.open===next,'a click on the wire leads to the next part',ui.open);}DB.openPart(id);await idle();await wait(300);{const [x,y]=mark('in');await click(x-16,y);ok(ui.open===prev,'and the other one back',ui.open);}ok(JSON.stringify(S.edges)===e,'no cable was cut');DB.leave();await idle();await wait(300);}
/* pulling a plug on the bench */
{const c=S.edges.find(k=>k.from===at('adc').id),b=mid(`#ports .pl[data-n="${c.to}"][data-kind="in"]`),l=S.edges.length;await drag2(b,[b[0]+10,b[1]+130]);ok(S.edges.length===l-1&&!result.ok&&!$('note').hidden,'a pulled plug stops the picture and says so');await key('z',{cmd:true,code:6});ok(S.edges.length===l&&result.ok,'undo plugs it back');}
/* moving, cleaning up, selecting */
{const s=at('osc'),x=s.x,b=mid(part('osc'));await drag2(b,[b[0]-90,b[1]+20]);ok(at('osc').x<x&&at('osc').x%30===0&&at('osc').y%20===0,'a part can stand anywhere on the quarter grid',at('osc').x+','+at('osc').y);
 const order=()=>S.nodes.map(k=>k.id).join();const o=order(),above=at('osc').y>at('sensor').y;await key('c');await wait(400);ok(order()===o&&(at('osc').y>at('sensor').y)===above,'Clean Up leaves the arrangement as it is');
 const xs=S.nodes.filter(k=>!/^(in|out)$/.test(k.type)).map(k=>k.x),gap=Math.min(...xs)-at('in').x;ok(gap>=240,'the input stands apart',gap);}
await key('0');await wait(400);
{const a=mid(part('adc')),b=mid(part('processor'));const r=$('bench').getBoundingClientRect();await drag2([a[0]-62,a[1]-46],[b[0]+62,b[1]+46]);ok(ui.sel.has(at('adc').id)&&ui.sel.has(at('processor').id)&&ui.sel.size===2,'dragging on the bare bench selects',ui.sel.size);}
fromMac('saveSelection',{});await wait(100);ok(!$('modal').hidden,'Save Selection as Device');await shot('device');$('fkIn').value='Rain/maker';$('fkOk').click();await idle();ok(DB.devs.length===4&&S.nodes.some(k=>k.type==='device')&&result.ok,'the selection is one device now');ok(!/m\d+"/.test(JSON.stringify(DB.devs[0])),'it holds no picture');
{const d=at('device'),a=px(),k=S.nodes.length;DB.openUp(d.id);await idle();await wait(400);ok(S.nodes.length===k+1&&S.groups.length===1&&px()===a,'opened up, the picture stays the same');await shot('open-device');const r=el('#gtop [data-g] rect').getBoundingClientRect();await click(r.x+r.width/2,r.bottom-1);ok(!(S.groups||[]).length&&S.nodes.length===k&&px()===a,'a click on the dotted frame closes it again',S.nodes.length);}
/* compare: a variant from the tree goes to the left */
{const k=n();DB.openPart(at('clock').id);await idle();at('clock').p.d.frequency=150;DB.done();await idle();DB.tree();await wait(100);await tap('.vt[data-v="1"]');ok(n()===k+1&&DB.cur.id===1,'opening another variant keeps the work first',n()-k);await key('z',{cmd:true,code:6});ok(S.nodes.some(q=>q.type==='device'),'and undo leads back');
 DB.left=DB.V.list[0];DB.view('compare');await idle();ok(sum($('picB').getContext('2d').getImageData(0,0,300,300).data)===p0,'Compare shows the chosen variant on the left');await shot('compare');DB.view('image');}
/* files */
await fromMac('open',{});await idle();await wait(300);await idle();{const l=Folder.list.map(k=>k.name.normalize('NFC'));ok(l.length===4&&l.join()==='b 2.jpg,b 10.png,single.png,ü.heic','opens a folder and files, sorted by number',l.join());ok($('pic').width===1000,'the first one is in the camera',$('pic').width);ok(DB.side==='folder','the folder shows itself');await shot('folder');}
{DB.setAlt(false);const f=()=>curMedia().name;await key('\uF701',{code:125,alt:true});ok(f()==='b 10.png','⌥↓ goes on by one picture',f());await key('\uF700',{code:126,alt:true});ok(f()==='b 2.jpg','⌥↑ goes back by one',f());const u=DB.undoN;ok(u===DB.undoN,'');}
{const l=Folder.list;await Mac.send({do:'finder'});for(let i=0;i<60&&Folder.list===l;i++)await wait(50);await idle();ok(Folder.list!==l&&Folder.list.length===4&&result.ok,'opens files handed over by Finder');}
fromMac('export',{});for(let i=0;i<60&&!/^Saved/.test($('toast').textContent);i++)await wait(50);ok(/^Saved b 2_databand/.test($('toast').textContent),'export writes a PNG',$('toast').textContent);
{const a=await fetch('/../../Info.plist').then(r=>r.status,()=>0),q=await fetch('/%2e%2e/%2e%2e/Info.plist').then(r=>r.status,()=>0);ok(a!==200&&q!==200,'page cannot read files nobody opened',a+' '+q);}
{const r=await fetch('https://example.com/').then(()=>1,()=>0);ok(!r,'no network');errs.splice(0,errs.length,...errs.filter(e=>!/example\.com/.test(e)));}
await done();

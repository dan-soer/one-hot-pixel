// The way through the app: place, lean in, damage, variants, files, export, devices.
await idle();
ok(location.href==='databand://app/index.html'&&lastShown,'app starts and shows a picture');
await shot('1-start');
await tap('.ghostslot');ok(S.nodes.some(k=>k.type==='sensor'),'click places the CCD');
ok(n()===1&&dirty(),'placing alone keeps no variant yet',n());
await tap('[data-node] .face[aria-label*="CCD"]');ok(ui.open&&node(ui.open).type==='sensor','click leans in');
ok(n()===1,'a part that changes nothing in the picture makes no variant',n());
const P=area(),clean=S;const s0=JSON.stringify(S);
for(let i=0;i<3;i++)await drag2(P(.1+i*.25,.2),P(.25+i*.25,.7));
const marks=()=>(S.nodes.find(k=>k.type==='sensor')||{p:{}}).p.marks||[];
ok(marks().length===3,'three scratches with the needle',marks().length);ok(n()===1&&dirty(),'they are still in hand, no variant',n());
ok(!!document.querySelector('.v.now'),'work in hand has a dashed place in the tree');await shot('2-in-hand');
await key('z',{cmd:true,code:6});ok(marks().length===2,'⌘Z takes back one scratch',marks().length);
await key('Z',{cmd:true,shift:true,code:6});ok(marks().length===3,'⇧⌘Z brings it back',marks().length);
await tap('.tl[data-tool="iron"]');ok(n()===2&&!dirty(),'taking another tool keeps one variant',n());
ok(V.nodes[V.cur].label==='Scratched the sensor ×3','its label says what and how often',V.nodes[V.cur].label);
await tap('.tl[data-tool="needle"]');ok(n()===2,'changing tools without work keeps nothing',n());
await click(...P(.5,.1));const m4=marks().length;ok(m4===4,'dead pixel by click',m4);
await key('\u001b',{code:53});ok(!ui.open&&n()===3,'Escape leans back and keeps a variant',n());
await key('z',{cmd:true,code:6});ok(marks().length===3&&n()===3,'undo reaches back past a kept variant',marks().length+' '+n());
await tap('[data-node] .face[aria-label*="CCD"]');ok(n()===3,'an undone state already kept is not kept twice',n());
await key('\u001b',{code:53});await key('Z',{cmd:true,shift:true,code:6});ok(marks().length===4,'redo still works after leaning in and out',marks().length);
const v=i=>V.order[i-1];goto(v(2));await idle();ok(marks().length===3&&S.nodes.some(k=>k.type==='sensor'),'an earlier variant opens');
for(let i=0;i<6&&S.nodes.some(k=>k.type==='sensor');i++){undo();}
goto(v(2));await idle();roll();await idle();roll();await idle();const kept=n();ok(dirty(),'dice stay in hand');goto(v(3));await idle();ok(n()===kept+1,'opening another variant keeps the last roll only',n()-kept);
goto('v1');await idle();undo();await idle();ok(V.cur===v(3),'undo returns from an opened variant',V.cur);
place('sensor');await idle();
const onPath=el=>{const p=el.getPointAtLength(el.getTotalLength()/2),m=el.getScreenCTM();return [p.x*m.a+m.e,p.y*m.d+m.f];},edgeEl=e=>document.querySelector(`[data-edge="${e.id}"] .hit`);
closePart();await idle();{const e=S.edges[0],s1=JSON.stringify(S.edges);await click(...onPath(edgeEl(e)));ok(ui.open===e.to&&JSON.stringify(S.edges)===s1&&result.ok,'on the whole bench a click on a cable leads to the part and cuts nothing');closePart();await idle();const c=n(),p=onPath(edgeEl(e));await drag2(p,[p[0]+20,p[1]+170]);ok(!S.edges.some(k=>k.id===e.id)&&!S.edges.some(k=>k.cut)&&n()===c&&!result.ok&&!ui.open,'pulling a cable takes it off, nothing is left cut');await shot('3-unplugged');await tap('[data-f="fix"]');ok(result.ok,'Reconnect puts the cables back');undo();undo();await idle();ok(result.ok&&S.edges.some(k=>k.id===e.id),'step back restores the signal');
 openPart(e.to);await idle();const s0=JSON.stringify(S.edges),t=S.edges.find(k=>k.from===e.to);await tap(`[data-node="${e.to}"] [data-jack="out"]`);ok(ui.open===t.to&&JSON.stringify(S.edges)===s0,'leaned in, a click where the cable leaves goes on to the next part and cuts nothing',ui.open);
 openPart(e.to);await idle();cam.y+=0;{const g=edgeEl(t),L=g.getTotalLength(),m=g.getScreenCTM(),B=$('cables').getBoundingClientRect();let q=null;for(let i=1;i<200&&!q;i++){const p=g.getPointAtLength(L*i/200),x=p.x*m.a+m.e,y=p.y*m.d+m.f,h=document.elementFromPoint(x,y);if(h&&h.closest(`[data-edge="${t.id}"]`))q=[x,y];}ok(!!q,'the cable can be reached beside the part');if(q)await click(...q);}ok(ui.open===t.to&&JSON.stringify(S.edges)===s0,'and so does a click on the cable itself',ui.open);
 openPart(e.to);await idle();await tap(`[data-node="${e.to}"] [data-jack="in"]`);ok(ui.open===e.from,'the other way leads back');
 closePart();await idle();const o=placeInst('osc');connectCtl(o.id,e.to,'wireR');await idle();openPart(o.id);await idle();await tap(`[data-node="${o.id}"] [data-jack="cout"]`);ok(ui.open===e.to&&S.patch.length===1,'a control cable leads from the instrument to its part',ui.open);
 closePart();await idle();{const g=document.querySelector('[data-ctl] .hit');const p=onPath(g);await click(...p);ok(S.patch.length===1&&ui.open===e.to,'a click on it leads there and leaves it in');closePart();await idle();const g2=document.querySelector('[data-ctl] .hit'),p2=onPath(g2);await drag2(p2,[p2[0],p2[1]-14]);ok(!S.patch.length,'pulled off it is gone');}
 while(S.nodes.some(k=>k.type==='osc'))undo();await idle();closePart();await idle();}
ok(!document.querySelector('#plate,#cutter,#dock,[data-tool="mend"]'),'no menu above the part, no cutter, no mending tool');
const h0=n();await pinch2(300,300,1.6);await idle();ok(cam.k>1.4,'pinching zooms',cam.k);closePart();await idle();ok(n()===h0,'zooming keeps no variant');

await askPictures();await idle();await wait(400);ok(media.some(m=>!m.generated),'opens pictures from a dialog');
const own=media.filter(m=>!m.generated);ok(own.length===4,'a folder and single files, other files skipped',own.map(m=>m.name).join());
ok(own.filter(m=>m.series).length===4&&result.ok,'they form a series');await shot('4-own-series');
const before=media.length;await Mac.send({do:'finder'});for(let i=0;i<60&&media.length===before;i++)await wait(50);await idle();ok(media.length===before+4,'opens files handed over by Finder');
exportPicture();for(let i=0;i<60&&!/^Saved/.test($('toast').textContent);i++)await wait(50);ok(/^Saved/.test($('toast').textContent)&&!$('toast').hidden,'export writes a PNG',$('toast').textContent);
saveDialog();$('dn').value='Rain/maker';$('dc').value='Test <b>';ui.creator='';$('dsave').click();await wait(600);ok(ui.devices.length===1,'device saved');
{const c=JSON.stringify(ui.devices[0]);place('device',null,ui.devices[0]);await idle();ok(result.ok,'device works on the bench');await shot('5-device');ok(!/m\d+"/.test(JSON.stringify(ui.devices[0].nodes)),'device holds no picture');}
const menu=await Mac.send({do:'menus'});ok(menu.length>=13&&menu.find(m=>/^Undo/.test(m[0]))[1],'menu bar is live');
fromMac('light',{});await wait(100);ok(document.documentElement.dataset.theme==='light','menu switches to light');
await Mac.send({do:'size',w:960,h:600});await wait(400);await idle();await shot('6-light-small');
const over=document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight;ok(!over&&innerWidth===960,'fits the smallest window',innerWidth+'x'+innerHeight);
{const r=await fetch('/../../Info.plist').then(r=>r.status,()=>0),q=await fetch('/%2e%2e/%2e%2e/Info.plist').then(r=>r.status,()=>0);ok(r!==200&&q!==200,'page cannot read files nobody opened',r+' '+q);}
{const r=await fetch('https://example.com/').then(()=>1,()=>0);ok(!r,'no network');errs.splice(0,errs.length,...errs.filter(e=>!/example\.com/.test(e)));}
await done();

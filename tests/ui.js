// Runs inside the real app window. See tests/run.sh.
let fails=0;const say=t=>Mac.send({do:'log',text:t}),ok=(c,t,x='')=>{if(!c)fails++;return say((c?'ok    ':'FAIL  ')+t+(c?'':'  '+x));};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),idle=async()=>{await wait(80);for(let i=0;i<200&&(running||want||flight);i++)await wait(40);await wait(60);};
const M=(type,x,y)=>Mac.send({do:'mouse',type,x,y}),click=async(x,y)=>{await M('down',x,y);await M('up',x,y);await idle();};
const drag2=async(a,b)=>{await M('down',...a);for(let i=1;i<=8;i++){await M('drag',a[0]+(b[0]-a[0])*i/8,a[1]+(b[1]-a[1])*i/8);await wait(12);}await M('up',...b);await idle();};
const mid=e=>{const r=(typeof e==='string'?document.querySelector(e):e).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];},tap=e=>click(...mid(e));
const key=(k,o={})=>Mac.send({do:'key',key:k,...o}).then(idle),shot=name=>Mac.send({do:'shot',name}),n=()=>V.order.length;
const area=()=>{const b=boardEl(),m=b.getScreenCTM();return (u,v)=>[m.a*(AR.x+u*AR.w)+m.e,m.d*(AR.y+v*AR.h)+m.f];};
const errs=[];addEventListener('error',e=>errs.push(e.message));addEventListener('unhandledrejection',e=>errs.push(String(e.reason)));
addEventListener('securitypolicyviolation',e=>errs.push('CSP '+e.violatedDirective+' '+e.blockedURI));

await idle();
ok(location.href==='databand://app/index.html'&&lastShown,'app starts and shows a picture');
await shot('1-start');
await tap('.ghostslot');ok(S.nodes.some(k=>k.type==='sensor'),'click places the CCD');
ok(n()===1&&dirty(),'placing alone keeps no variant yet',n());
await tap('[data-node] .face[aria-label*="CCD"]');ok(ui.open&&node(ui.open).type==='sensor','click leans in');
ok(n()===2&&!dirty(),'moving to the part keeps the placing as one variant',n());
const P=area(),clean=S;const s0=JSON.stringify(S);
for(let i=0;i<3;i++)await drag2(P(.1+i*.25,.2),P(.25+i*.25,.7));
const marks=()=>(S.nodes.find(k=>k.type==='sensor')||{p:{}}).p.marks||[];
ok(marks().length===3,'three scratches with the needle',marks().length);ok(n()===2&&dirty(),'they are still in hand, no variant',n());
ok(!!document.querySelector('.v.now'),'work in hand has a dashed place in the tree');await shot('2-in-hand');
await key('z',{cmd:true,code:6});ok(marks().length===2,'⌘Z takes back one scratch',marks().length);
await key('Z',{cmd:true,shift:true,code:6});ok(marks().length===3,'⇧⌘Z brings it back',marks().length);
await tap('.tool[data-tool="iron"]');ok(n()===3&&!dirty(),'taking another tool keeps one variant',n());
ok(/3 steps/.test(V.nodes[V.cur].label),'its label counts the steps',V.nodes[V.cur].label);
await tap('.tool[data-tool="needle"]');ok(n()===3,'changing tools without work keeps nothing',n());
await click(...P(.5,.1));const m4=marks().length;ok(m4===4,'dead pixel by click',m4);
await key('\u001b',{code:53});ok(!ui.open&&n()===4,'Escape leans back and keeps a variant',n());
await key('z',{cmd:true,code:6});ok(marks().length===3&&n()===4,'undo reaches back past a kept variant',marks().length+' '+n());
await tap('[data-node] .face[aria-label*="CCD"]');ok(n()===4,'an undone state already kept is not kept twice',n());
await key('\u001b',{code:53});await key('Z',{cmd:true,shift:true,code:6});ok(marks().length===4,'redo still works after leaning in and out',marks().length);
goto('v2');await idle();ok(marks().length===0&&S.nodes.some(k=>k.type==='sensor'),'an earlier variant opens');
for(let i=0;i<6&&S.nodes.some(k=>k.type==='sensor');i++){undo();}
goto('v3');await idle();roll();await idle();roll();await idle();const kept=n();ok(dirty(),'dice stay in hand');goto('v4');await idle();ok(n()===kept+1,'opening another variant keeps the last roll only',n()-kept);
goto('v1');await idle();undo();await idle();ok(V.cur==='v4','undo returns from an opened variant',V.cur);
place('sensor');await idle();
{const c=n();setCutter(true);const e=S.edges[0];cutEdge(e);await idle();ok(n()===c&&result&&!result.ok,'cut cable gives no signal and stays in hand');await shot('3-cut');setCutter(false);ok(n()===c+1,'putting the cutter down keeps a variant',n()-c);undo();await idle();ok(result.ok,'step back restores the signal');}
const h0=n();await Mac.send({do:'wheel',x:300,y:300,dy:60});await idle();ok(zoomed(),'scrolling zooms');closePart();await idle();ok(n()===h0,'zooming keeps no variant');

await askPictures();await idle();await wait(400);ok(media.some(m=>!m.generated),'opens pictures from a dialog');
const own=media.filter(m=>!m.generated);ok(own.length===4,'a folder and single files, other files skipped',own.map(m=>m.name).join());
ok(own.filter(m=>m.series).length===4&&result.ok,'they form a series');await shot('4-own-series');
const before=media.length;await Mac.send({do:'finder'});for(let i=0;i<60&&media.length===before;i++)await wait(50);await idle();ok(media.length===before+4,'opens files handed over by Finder');
exportPicture();for(let i=0;i<60&&!/^Saved/.test($('toast').textContent);i++)await wait(50);ok(/^Saved/.test($('toast').textContent)&&!$('toast').hidden,'export writes a PNG',$('toast').textContent);
saveDialog();$('dn').value='Rain/maker';$('dc').value='Test <b>';ui.creator='';$('dsave').click();await wait(600);ok(ui.devices.length===1,'device saved');
{const c=JSON.stringify(ui.devices[0]);place('device',null,ui.devices[0]);await idle();ok(result.ok,'device works on the bench');await shot('5-device');ok(!/m\d+"/.test(JSON.stringify(ui.devices[0].nodes)),'device holds no picture');}
const menu=await Mac.send({do:'menus'});ok(menu.length>=13&&menu.find(m=>m[0]==='Undo')[1],'menu bar is live');
fromMac('light',{});await wait(100);ok(document.documentElement.dataset.theme==='light','menu switches to light');
await Mac.send({do:'size',w:960,h:600});await wait(400);await idle();await shot('6-light-small');
const over=document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight;ok(!over&&innerWidth===960,'fits the smallest window',innerWidth+'x'+innerHeight);
{const r=await fetch('/../../Info.plist').then(r=>r.status,()=>0),q=await fetch('/%2e%2e/%2e%2e/Info.plist').then(r=>r.status,()=>0);ok(r!==200&&q!==200,'page cannot read files nobody opened',r+' '+q);}
{const r=await fetch('https://example.com/').then(()=>1,()=>0);ok(!r,'no network');errs.splice(0,errs.length,...errs.filter(e=>!/example\.com/.test(e)));}
ok(!errs.length,'no script errors',errs.join(' | '));
await say(fails?`${fails} FAILED`:'ALL PASSED');

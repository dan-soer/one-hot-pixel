// Timings in the real window, in ms: how long each gesture blocks and how evenly frames follow. See tests/run.sh.
const say=t=>Mac.send({do:'log',text:t}),wait=ms=>new Promise(r=>setTimeout(r,ms)),raf=()=>new Promise(requestAnimationFrame);
const idle=async()=>{await wait(80);for(let i=0;i<600&&(DB.busy||!result);i++)await wait(20);await wait(200);};
const q=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]||0,f=n=>n.toFixed(1).padStart(6);
const cost=async(name,n,fn)=>{const l=[];for(let i=0;i<n;i++){const t=performance.now();fn(i);document.body.offsetHeight;l.push(performance.now()-t);await raf();}await say(`${name.padEnd(34)} median${f(q(l,.5))}  worst${f(q(l,1))}`);};
const smooth=async(name,ms,step)=>{const l=[];let last=performance.now();const t0=last;for(let i=0;last-t0<ms;i++){step(i,(last-t0)/ms);await raf();const n=performance.now();l.push(n-last);last=n;}await say(`${name.padEnd(34)} frames ${String(Math.round(l.length/(last-t0)*1000)).padStart(3)}/s  typical${f(q(l,.5))}  worst${f(q(l,1))}`);};
const at=t=>S.nodes.find(k=>k.type===t),bench=$('bench'),wheel=(e,o)=>{const r=e.getBoundingClientRect();e.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,...o}));};
const pe=(t,x,y)=>new PointerEvent(t,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0,buttons:1,pointerId:1,isPrimary:true});bench.setPointerCapture=()=>{};
const nav=performance.getEntriesByType('navigation')[0];await idle();
await say('start: page '+Math.round(nav.domContentLoadedEventEnd)+' ms, first picture '+Math.round(window.firstPicture||0)+' ms');
await smooth('nothing going on',500,()=>{});
fromMac('open',{});await wait(600);await idle();await say('picture '+curMedia().w+' x '+curMedia().h+', shown '+$('pic').width);
for(const t of ['bus','distortion','reverb'])DB.addPart({type:t});at('adc').p.z={gain:2,codes:3};DB.done();await idle();await say('camera with '+S.nodes.length+' parts');
const seen=async(name,fn)=>{const l=[];for(let i=0;i<6;i++){const t=performance.now();fn(i);await raf();await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0);});l.push(performance.now()-t);await wait(120);}await say(`${name.padEnd(34)} median${f(q(l,.5))}  worst${f(q(l,1))}`);};
await seen('click until the window reacts',i=>{at('adc').p.z.gain=1+i%4;DB.done();});await idle();
{const t=performance.now();at('adc').p.z.gain=5;DB.done();const a=performance.now();while(DB.busy)await wait(10);await say('full picture after a change: blocks'+f(a-t)+', done in '+Math.round(performance.now()-t)+' ms');}await idle();
await smooth('moving the bench',800,i=>wheel(bench,{deltaX:i%40<20?6:-6,deltaY:2}));
await smooth('zooming the bench',1000,(i,u)=>wheel(bench,{deltaY:u<.5?-4:4,ctrlKey:true}));DB.whole();await wait(400);
DB.openPart(at('sensor').id);await smooth('flight into a part',600,()=>{});await idle();
{const r=document.querySelector('#parts .open .areahit').getBoundingClientRect(),h=document.querySelector('#parts .open [data-h="area"]');h.dispatchEvent(pe('pointerdown',r.x+20,r.y+20));await smooth('scratching',1500,(i,u)=>bench.dispatchEvent(pe('pointermove',r.x+20+u*r.width*.8,r.y+20+u*r.height*.7)));const t=performance.now();bench.dispatchEvent(pe('pointerup',r.x+300,r.y+200));await say('letting go of the stone blocks'+f(performance.now()-t));}await idle();
DB.openPart(at('distortion').id);await idle();{const k=()=>document.querySelector('#parts .open [data-h="dial"]');await smooth('turning a dial',1500,i=>wheel(k(),{deltaY:i%60<30?3:-3}));}await idle();DB.leave();await idle();
DB.view('damage');await idle();await smooth('damage, moving the threshold',1000,i=>wheel($('stage'),{deltaY:i%60<30?5:-5}));DB.view('relief');await idle();await smooth('relief, the same',800,i=>wheel($('stage'),{deltaY:i%60<30?5:-5}));DB.view('image');
for(const k of ['hist','vector','wave'])fromMac(k,{});await idle();await cost('drawing the three screens',10,()=>Scopes.draw(result.rgb));
{const t=performance.now();fromMac('undo',{});const a=performance.now();while(DB.busy)await wait(10);await say('undo blocks'+f(a-t)+', picture done in '+Math.round(performance.now()-t)+' ms');}

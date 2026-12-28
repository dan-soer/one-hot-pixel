// Timings in the real window: how long each gesture blocks, in ms. See tests/run.sh.
const say=t=>Mac.send({do:'log',text:t}),wait=ms=>new Promise(r=>setTimeout(r,ms));
const idle=async()=>{await wait(60);for(let i=0;i<400&&(running||want||flight);i++)await wait(20);await wait(150);};
const q=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]||0,f=n=>n.toFixed(1).padStart(6);
// script time of one call plus forced layout, repeated
const cost=async(name,n,fn)=>{const l=[];for(let i=0;i<n;i++){const t=performance.now();fn(i);document.body.offsetHeight;l.push(performance.now()-t);await new Promise(requestAnimationFrame);}await say(`${name.padEnd(34)} median${f(q(l,.5))}  worst${f(q(l,1))}`);};
// gaps between frames while something goes on
const smooth=async(name,ms,step)=>{const l=[];let last=performance.now();const t0=last;for(let i=0;last-t0<ms;i++){step(i,(last-t0)/ms);const t=await new Promise(requestAnimationFrame);const n=performance.now();l.push(n-last);last=n;}await say(`${name.padEnd(34)} frames ${String(Math.round(l.length/(last-t0)*1000)).padStart(3)}/s  typical${f(q(l,.5))}  worst${f(q(l,1))}`);};
const wheel=(el,o)=>{const r=el.getBoundingClientRect();el.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,...o}));};
const nav=performance.getEntriesByType('navigation')[0];await idle();
await say('start: page '+Math.round(nav.domContentLoadedEventEnd)+' ms, first picture '+Math.round(window.firstPicture||0)+' ms');
await smooth('nothing going on',500,()=>{});
place('sensor');await idle();
await openPictures(await Mac.open('perf'));await idle();
await say('picture '+curMedia().w+' x '+curMedia().h);
for(const t of ['adc','bus','processor','flash','distortion','reverb'])place(t);
const osc=placeInst('osc'),lfo=placeInst('modulator');connectCtl(osc.id,S.nodes.find(n=>n.type==='sensor').id,'clock');connectCtl(lfo.id,osc.id,socksOf(osc)[0]);await idle();
const sen=S.nodes.find(n=>n.type==='sensor');sen.p.marks=[0,1,2].map(i=>({k:'scratch',seed:i+5,pts:Array.from({length:40},(_,j)=>[.1+i*.25+j*.004,.2+j*.012])}));S.nodes.find(n=>n.type==='flash').p.marks=[{k:'wear',x:.4,seed:3}];commit('damage');await idle();
await say('camera with '+S.nodes.length+' parts');
const seen=async(name,fn)=>{const l=[];for(let i=0;i<6;i++){const t=performance.now();fn(i);await new Promise(requestAnimationFrame);await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0);});l.push(performance.now()-t);await idle();}await say(`${name.padEnd(34)} median${f(q(l,.5))}  worst${f(q(l,1))}`);};
await seen('click until the window reacts',i=>{S.nodes.find(n=>n.type==='sensor').p.seed=200+i;commit('x');});
{const t=performance.now();S.nodes.find(n=>n.type==='sensor').p.seed=99;commit('x');const a=performance.now();await idle();await say('full picture after a change: click blocks'+f(a-t)+', picture done in '+renderMs+' ms');}
await cost('redraw of everything',12,()=>drawAll());
await cost('moving the view, one step',60,i=>{cam={k:1+i*.01,x:-i,y:-i};applyCam();});closePart();await idle();
await smooth('zooming',1200,(i,u)=>zoomAt(u<.5?1.03:1/1.03,300,250));await idle();closePart();await idle();
openPart(sen.id);await smooth('flight into a part',700,()=>{});await idle();
await smooth('moving while leaned in',800,i=>panBy(i%40<20?6:-6,2));await idle();
const area=document.querySelector('.work [data-h="area"]').getBoundingClientRect(),pe=(t,x,y)=>new PointerEvent(t,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0,pointerId:1,isPrimary:true});
document.querySelector('.work [data-h="area"] .areahit').dispatchEvent(pe('pointerdown',area.x+20,area.y+20));
await smooth('scratching',1200,(i,u)=>document.querySelector('.work .board').dispatchEvent(pe('pointermove',area.x+20+u*area.width*.8,area.y+20+u*area.height*.7)));
{const t=performance.now();dispatchEvent(pe('pointerup',area.x+300,area.y+200));await say('letting go of the needle blocks'+f(performance.now()-t));}await idle();
const fx=S.nodes.find(n=>n.type==='distortion');openPart(fx.id);await idle();
const kn=document.querySelector('[data-h="dial"]');if(kn){kn.focus();await smooth('turning a dial',1200,i=>{const k=document.querySelector('[data-h="dial"]');k&&k!==document.activeElement&&k.focus();wheel(k,{deltaY:i%60<30?3:-3});});}await idle();
openPart(osc.id);await idle();const d=document.querySelector('.work [data-h="dial"]');if(d){const r=d.getBoundingClientRect();d.dispatchEvent(pe('pointerdown',r.x+9,r.y+9));await smooth('turning an oscillator dial',1200,i=>dispatchEvent(pe('pointermove',r.x+9,r.y+9-(i%60<30?i%60:60-i%60)*2)));dispatchEvent(pe('pointerup',r.x,r.y));}await idle();
{const t=performance.now();undo();const a=performance.now();await idle();await say('undo blocks'+f(a-t)+', picture done in '+renderMs+' ms');}

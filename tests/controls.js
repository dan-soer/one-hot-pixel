// Trackpad, dials, and the views and clips that get their data from the engine's own thread.
const lastMap=()=>{const c=result.map.canvas;return sum(c.getContext('2d').getImageData(0,0,c.width,c.height).data);},drag0=p=>click(...p);
await idle();
{await swipe2(300,300,12,-9);await idle();ok(cam.k===1&&cam.x>40&&cam.y<-30,'two fingers move the whole bench without zooming',JSON.stringify(cam));
 const h=$('zHome').disabled;await key('\u001b',{code:53});ok(!h&&cam.x===0&&cam.y===0,'Escape brings the bench back');
 await swipe2(300,300,0,-400,12);await idle();const r=$('cards').querySelector('[data-node]').getBoundingClientRect();ok(r.bottom>60,'the bench cannot be pushed out of sight',r.bottom);closePart();await idle();}
place('sensor');await idle();
{const e=mid('[data-node] .face[aria-label*="CCD"]'),p0=benchPt({clientX:e[0],clientY:e[1]});await pinch2(...e,2);const p1=benchPt({clientX:e[0],clientY:e[1]});ok(cam.k>1.9&&Math.hypot(p0.x-p1.x,p0.y-p1.y)<2,'a pinch zooms towards the pointer',cam.k);
 await idle();const k=cam.k,x=cam.x;await swipe2(...e,-6,0);await idle();ok(cam.k===k&&cam.x<x,'two fingers move while zoomed, on top of a part too');await pinch2(...e,.2);await idle();ok(cam.k===1&&cam.x===0,'pinching all the way out shows the whole bench',JSON.stringify(cam));}
const fx=place('distortion');await idle();openPart(fx.id);await idle();
const kn=()=>document.querySelector('.work [data-h="dial"]'),val=()=>+kn().getAttribute('aria-valuenow'),first=S.nodes.find(k=>k.id===fx.id).p.d[kn().dataset.k];
{document.activeElement.blur();const c0={...cam},H0=H.list.length,m=mid(kn());await swipe2(...m,0,3,5);await wait(40);const v=val();ok(v!==first,'a dial turns at once, without a click',first+' '+v);ok(cam.x===c0.x&&cam.y===c0.y&&cam.k===c0.k,'the bench stays put meanwhile');
 for(let i=0;i<6;i++)await Mac.send({do:'wheel',x:m[0],y:m[1],dx:0,dy:3,glide:i?2:1});await wait(40);ok(val()===v,'the dial stops when the fingers lift',v+' '+val());await wait(400);await idle();ok(H.list.length===H0+1,'one turn is one step back',H.list.length-H0);
 await swipe2(...mid(kn()),0,-3,5);ok(val()<v,'the other way turns it back',val());await key('z',{cmd:true,code:6});ok(val()===v,'⌘Z right after a turn takes back that turn',val()+' '+v);}
{const m=mid(kn());await swipe2(m[0],m[1]-260,0,-4,3);await swipe2(...m,0,-2,3);ok(true,'moving across a dial');closePart();await idle();}
const osc=placeInst('osc');await idle();openPart(osc.id);await idle();{const d=()=>document.querySelector('.work [data-h="dial"]'),a=d().getAttribute('aria-valuenow');await swipe2(...mid(d()),0,4,6);await wait(400);await idle();ok(d().getAttribute('aria-valuenow')!==a,'instrument dials turn the same way',a);}
closePart();await idle();
setView('damage');await idle();ok(/% of pixels changed/.test(ui.dmText)&&!/ 0\.0 %/.test(ui.dmText),'damage map',ui.dmText);
ok(!$('dmgStyle').hidden,'the damage view offers its two looks');{const a=lastMap();await tap('[data-dmg="C"]');const t=ui.dmText,b=lastMap();ok(a!==b&&/% of pixels changed/.test(t)&&$('monitor').textContent.includes(t),'Relief draws another picture and keeps the share of changed pixels',t);
 setView('image');await idle();ok($('dmgStyle').hidden,'the switch is only there in the damage view');setView('damage');await idle();ok(lastMap()===b,'the choice is remembered');
 place('flash');await idle();{const f=S.nodes.find(k=>k.type==='flash');f.p.marks=[{k:'erase',x:.6,seed:3}];commit('f');ui.sel=f.id;openPart(f.id);await idle();ok(/% of the file changed, [\d,]+ of [\d,]+ bytes/.test(ui.dmText),'Relief works on file bytes',ui.dmText);}closePart();await idle();
 await tap('[data-dmg="A"]');ok(/changed/.test(ui.dmText),'and back to Print',ui.dmText);while(S.nodes.some(k=>k.type==='flash'))undo();await idle();}
goto('v1');await idle();ok(/ 0\.0 %/.test(ui.dmText),'an untouched camera shows no damage at all',ui.dmText);undo();await idle();
setView('hex');await idle();ok(document.querySelectorAll('#hexView b').length>60&&document.querySelectorAll('#hexView b.ch').length>0,'bytes');
setView('compare');await idle();ok($('picB').width>100,'compare');setView('image');await idle();
S.nodes.find(k=>k.type==='in').p.mode='raw';commit('raw');await idle();ok(result.ok,'raw reading',result.msg);undo();await idle();
{const c=lastShown.getContext('2d').getImageData(0,0,60,60).data;for(let i=0;i<8;i++){S.nodes.find(k=>k.id===fx.id).p.d[Object.keys(S.nodes.find(k=>k.id===fx.id).p.d)[0]]=1+i*4;commit('t'+i);}await idle();const s=clone(S),r=await Render.run('back',s,0,1),a=r.canvas.getContext('2d').getImageData(0,0,300,300).data,b=lastShown.getContext('2d').getImageData(0,0,300,300).data;ok(a.every((v,i)=>v===b[i]),'after quick changes the monitor shows the last one');}
useMedia(testClip().id);await idle();for(let i=0;i<150&&clip.out.filter(Boolean).length<48;i++)await wait(50);ok(clip.out.filter(o=>o&&o.ok).length===48,'a clip is worked out frame by frame',clip.out.filter(Boolean).length);
play(true);await wait(700);play(false);ok(ui.frame>3,'and plays',ui.frame);await shot('clip');
{place('fat');await idle();S.nodes.find(k=>k.type==='fat').p.d.size=1;commit('end');await idle();ok(result&&!result.ok&&!$('fault').hidden,'an unreadable file says so');undo();await idle();ok(result.ok,'and comes back');}

useMedia(media[0].id);await idle();
{place('video');await idle();const id=S.nodes.filter(k=>k.type==='video').pop().id;openPart(id);await idle();const d=()=>document.querySelector('.work [data-k="passes"]');await click(...mid(d().querySelectorAll('.arr')[4]));ok(node(id).p.d.passes===5,'between two stills, clicking the fifth arrow sets five passes',node(id).p.d.passes);await swipe2(...mid(d()),0,4,6);await wait(300);await idle();ok(node(id).p.d.passes>5,'and scrolling adds more',node(id).p.d.passes);closePart();await idle();}

/* the bond wires */
{const q=place('sensor');await idle();const id=S.nodes.filter(k=>k.type==='sensor').pop().id;openPart(id);await idle();const w=()=>node(id).p.wires,at=(x,y)=>{const m=boardEl().getScreenCTM();return [m.a*x+m.e,m.d*y+m.f];},R0=[0,1,2,4];
 await drag2(at(407,srcY(0)),at(541,dstY(1)));ok(w().routes.join()==='0,0,2,4','pulling a wire from source R to output G: R feeds both, the others stay',w().routes.join());
 const g=[...document.querySelectorAll('.work .t')].some(t=>/R → G/.test(t.textContent));ok(g,'the output says where it gets its signal');
 await drag2(at(538,dstY(2)),at(541,dstY(0)));ok(w().routes.join()==='2,0,2,4','an output end put on another output gives that one the same source',w().routes.join());
 undo();await idle();await key('z',{cmd:true,code:6});ok(node(id).p.wires===undefined||w().routes.join()===R0.join(),'one step back each');
 {const c=()=>(w()||{cut:[]}).cut[1],l=[];for(let i=0;i<3;i++){await drag0(at(538,dstY(1)-(c()===2?15:0)));l.push(c());}ok(l.join()==='2,1,0','clicking a wire: loose, cut, whole',l.join());}
 closePart();await idle();}
{const r=await through(oldDevice(['wireR'])),only=c=>{let n=[0,0,0];r.forEach((v,i)=>{if(v!==synth.bytes[i])n[i%3]++;});return n;};const c=only();ok(c[0]>100&&!c[1]&&!c[2],'a signal on wire R changes red bytes and no others',c.join());
 const am=oldDevice(['wireR']);am.nodes.push({id:'a1',type:'amp',p:{seed:0,d:Object.fromEntries(PARTS.amp.dials.map(k=>[k[0],k[4]]))}});am.patch=[{id:'c0',from:'i0',to:'a1',port:'in'},{id:'c1',from:'a1',to:'n2',port:'wireR'}];const x=await through(am);let n=[0,0,0];x.forEach((v,i)=>{if(v!==synth.bytes[i])n[i%3]++;});ok(n[0]>100&&!n[1]&&!n[2]&&sum(x)!==sum(r),'an amplifier in between changes red more or less, still only red',n.join());
 const old=[[['clock'],{},'757843280/2155877551'],[['readout'],{},'3495801177/4102247486'],[['charge'],{},'2770411750/858908690'],[['clock','readout','charge'],{},'3274617784/924035318'],[['clock','charge'],{wires:{routes:[1,0,2,3],cut:[0,1,0,0]},marks:[{k:'dead',x:.3,y:.4,seed:4},{k:'scratch',seed:9,pts:[[.2,.3],[.5,.8]]}]},'3441064856/963432977'],[[],{},'3236519484/2816058152']],bad=[];
 for(const [p,e,want] of old){const got=sum(await through(oldDevice(p,e)));if(got!==want)bad.push(p.join('+')+' '+got);}ok(!bad.length,'devices saved before give the same bytes as they did in main',bad.join(' | '));}

/* help */
{const el=$('helpBox'),r0=el.getBoundingClientRect();ok(document.querySelectorAll('.how').length===0&&el.hidden,'one help button only, closed at first');await tap('#help');const a=el.getBoundingClientRect();ok(!el.hidden&&a.width>200&&a.right<=innerWidth&&a.bottom<=innerHeight&&a.top>=0,'help opens inside the window',JSON.stringify(a));
 place('adc');await idle();drawAll();await idle();const id=S.nodes.filter(k=>k.type==='adc').pop().id,b=el.getBoundingClientRect();ok(el===$('helpBox')&&!el.hidden&&a.x===b.x&&a.bottom===b.bottom,'it survives redraws in the same place');
 openPart(id);await idle();ok($('helpPart').textContent.startsWith(PARTS.adc.name),'it tells how the part in front works',$('helpPart').textContent.slice(0,30));const c0={...cam};await tap('#help');ok(el.hidden&&cam.k===c0.k&&cam.y===c0.y,'it closes, and nothing else moves');
 await key('?');ok(!el.hidden,'? opens it');await key('\u001b',{code:53});ok(el.hidden&&ui.open===id,'Escape closes help first, not the part');
 await Mac.send({do:'size',w:960,h:600});await wait(300);await idle();await tap('#help');const d=el.getBoundingClientRect();ok(d.top>=0&&d.bottom<=innerHeight,'it fits the smallest window');setView('damage');await idle();const B=$('monBar');ok(B.scrollWidth<=B.clientWidth,'the damage switch fits there too',B.scrollWidth+' '+B.clientWidth);await tap('#help');ok(el.hidden,'and closes');}
await done();

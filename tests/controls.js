// Trackpad, dials, and the views and clips that get their data from the engine's own thread.
await idle();
{await swipe2(300,300,12,-9);await idle();ok(cam.k===1&&cam.x>40&&cam.y<-30,'two fingers move the whole bench without zooming',JSON.stringify(cam));
 const h=$('zHome').disabled;await key('\u001b',{code:53});ok(!h&&cam.x===0&&cam.y===0,'Escape brings the bench back');
 await swipe2(300,300,0,-400,12);await idle();const r=$('cards').querySelector('[data-node]').getBoundingClientRect();ok(r.bottom>60,'the bench cannot be pushed out of sight',r.bottom);closePart();await idle();}
place('sensor');await idle();
{const e=mid('[data-node] .face[aria-label*="CCD"]'),p0=benchPt({clientX:e[0],clientY:e[1]});await pinch2(...e,2);const p1=benchPt({clientX:e[0],clientY:e[1]});ok(cam.k>1.9&&Math.hypot(p0.x-p1.x,p0.y-p1.y)<2,'a pinch zooms towards the pointer',cam.k);
 await idle();const k=cam.k,x=cam.x;await swipe2(...e,-6,0);await idle();ok(cam.k===k&&cam.x<x,'two fingers move while zoomed, on top of a part too');await pinch2(...e,.2);await idle();ok(cam.k===1&&cam.x===0,'pinching all the way out shows the whole bench',JSON.stringify(cam));}
const fx=place('distortion');await idle();openPart(fx.id);await idle();
const kn=()=>document.querySelector('.knob'),val=()=>+kn().getAttribute('aria-valuenow'),first=S.nodes.find(k=>k.id===fx.id).p.d[kn().dataset.knob];
{document.activeElement.blur();const c0={...cam},H0=H.list.length,m=mid(kn());await swipe2(...m,0,3,5);await wait(40);const v=val();ok(v!==first,'a dial turns at once, without a click',first+' '+v);ok(cam.x===c0.x&&cam.y===c0.y&&cam.k===c0.k,'the bench stays put meanwhile');
 for(let i=0;i<6;i++)await Mac.send({do:'wheel',x:m[0],y:m[1],dx:0,dy:3,glide:i?2:1});await wait(40);ok(val()===v,'the dial stops when the fingers lift',v+' '+val());await wait(400);await idle();ok(H.list.length===H0+1,'one turn is one step back',H.list.length-H0);
 await swipe2(...mid(kn()),0,-3,5);ok(val()<v,'the other way turns it back',val());await key('z',{cmd:true,code:6});ok(val()===v,'⌘Z right after a turn takes back that turn',val()+' '+v);}
{const m=mid(kn());await swipe2(m[0],m[1]-260,0,-4,3);await swipe2(...m,0,-2,3);ok(true,'moving across a dial');closePart();await idle();}
const osc=placeInst('osc');await idle();openPart(osc.id);await idle();{const d=()=>document.querySelector('.work [data-h="dial"]'),a=d().getAttribute('aria-valuenow');await swipe2(...mid(d()),0,4,6);await wait(400);await idle();ok(d().getAttribute('aria-valuenow')!==a,'instrument dials turn the same way',a);}
closePart();await idle();
setView('damage');await idle();ok(/% of pixels changed/.test(ui.dmText)&&!/ 0\.0 %/.test(ui.dmText),'damage map',ui.dmText);
goto('v1');await idle();ok(/ 0\.0 %/.test(ui.dmText),'an untouched camera shows no damage at all',ui.dmText);undo();await idle();
setView('hex');await idle();ok(document.querySelectorAll('#hexView b').length>60&&document.querySelectorAll('#hexView b.ch').length>0,'bytes');
setView('compare');await idle();ok($('picB').width>100,'compare');setView('image');await idle();
S.nodes.find(k=>k.type==='in').p.mode='raw';commit('raw');await idle();ok(result.ok,'raw reading',result.msg);undo();await idle();
{const c=lastShown.getContext('2d').getImageData(0,0,60,60).data;for(let i=0;i<8;i++){S.nodes.find(k=>k.id===fx.id).p.d[Object.keys(S.nodes.find(k=>k.id===fx.id).p.d)[0]]=1+i*4;commit('t'+i);}await idle();const s=clone(S),r=await Render.run('back',s,0,1),a=r.canvas.getContext('2d').getImageData(0,0,300,300).data,b=lastShown.getContext('2d').getImageData(0,0,300,300).data;ok(a.every((v,i)=>v===b[i]),'after quick changes the monitor shows the last one');}
useMedia(testClip().id);await idle();for(let i=0;i<150&&clip.out.filter(Boolean).length<48;i++)await wait(50);ok(clip.out.filter(o=>o&&o.ok).length===48,'a clip is worked out frame by frame',clip.out.filter(Boolean).length);
play(true);await wait(700);play(false);ok(ui.frame>3,'and plays',ui.frame);await shot('clip');
{place('fat');await idle();S.nodes.find(k=>k.type==='fat').p.d.size=1;commit('end');await idle();ok(result&&!result.ok&&!$('fault').hidden,'an unreadable file says so');undo();await idle();ok(result.ok,'and comes back');}
await done();

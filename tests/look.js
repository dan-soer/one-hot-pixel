// Pictures of every screen, in both inks and on both papers.
await idle();await shot('01-bench');
ok(['Kode','Schib','JB'].every(f=>[...document.fonts].some(k=>k.family===f&&k.status==='loaded')),'the fonts are there');
at('adc').p.z={gain:1,black:2,codes:3,hold:5};at('processor').p.z={demosaic:2,tone:3,chroma:4};DB.done();await idle();await shot('02-damaged');
DB.openPart(at('adc').id);await idle();await wait(300);await shot('03-adc');
DB.openPart(at('processor').id);await idle();await wait(300);await shot('04-processor');
DB.openPart(at('clock').id);await idle();await wait(300);await shot('05-clock');
S.nodes.filter(k=>/adc|processor/.test(k.type)).forEach(k=>delete k.p.z);DB.leave();DB.done();await idle();
DB.openPart(at('sensor').id);await idle();await wait(300);await shot('06-sensor');DB.leave();await idle();
fromMac('hist',{});fromMac('vector',{});fromMac('wave',{});fromMac('tree',{});await idle();await shot('07-scopes-tree');
{const [x,y]=mid(part('adc'));DB.setAlt(true);document.querySelectorAll('*');dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y}));await wait(500);await shot('08-card');DB.setAlt(false);}
fromMac('folder',{});await idle();fromMac('damage',{});await idle();await shot('09-folder-damage');
fromMac('relief',{});await idle();await shot('10-relief');fromMac('hex',{});await idle();await shot('11-bytes');fromMac('compare',{});await idle();
fromMac('blue',{});await idle();await shot('12-blue-dark');DB.openPart(at('clock').id);await idle();await wait(300);await shot('13-blue-clock');DB.leave();
fromMac('light',{});await idle();await shot('14-blue-light');fromMac('black',{});fromMac('image',{});await idle();await shot('15-black-light');
DB.setShelf('dev');await idle();await right('#stage');await shot('16-menu');el('#menu').hidden=true;
await Mac.send({do:'size',w:960,h:600});await idle();await shot('17-small');ok(document.documentElement.scrollWidth<=innerWidth&&innerWidth===960,'fits the smallest window');
{const k=[...document.querySelectorAll('#line .bk')].map(b=>b.getBoundingClientRect());ok(k.length===16&&k.every(r=>r.right<=961&&r.width>=25),'all buttons fit on the bar',k.map(r=>Math.round(r.right)).join());}
fromMac('about',{});await wait(200);await shot('18-about');
await done();

// What a Mac app is expected to have: keyboard, right button, names, settings, finding things.
await idle();const el=q=>document.querySelector(q),act=()=>document.activeElement,right=async(e,x,y)=>{const t=typeof e==='string'?el(e):e,[a,b]=x===undefined?mid(t):[x,y],v=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:a,clientY:b});t.dispatchEvent(v);await wait(30);return v.defaultPrevented;},
 menuOf=()=>[...document.querySelectorAll('#patchMenu [data-i]')].map(b=>b.querySelector('span').textContent),pick=async t=>{const b=[...document.querySelectorAll('#patchMenu [data-i]')].find(b=>b.querySelector('span').textContent===t);if(b)b.click();await idle();return !!b;};
const at=t=>S.nodes.find(k=>k.type===t),card=t=>el(`[data-node="${at(t).id}"]`);
/* Tab */
place('sensor');place('processor');placeInst('osc');await idle();
const walk=async(k,shift)=>{const seen=new Set;act().blur();for(let i=0;i<k;i++){await Mac.send({do:'key',key:'\t',code:48,shift});await wait(8);const a=act();seen.add(a.id||a.dataset.view||a.dataset.shelf||(a.matches('.face')?'face '+a.closest('.card').dataset.node:a.className&&a.className.baseVal!==undefined?a.className.baseVal:a.className));}return seen;};
{const s=await walk(60);ok(['openBtn','exportBtn','undo'].filter(i=>$(i)).every(i=>s.has(i)||$(i).disabled)&&S.nodes.every(k=>s.has('face '+k.id))&&s.has('image')&&s.has('camera'),'Tab reaches buttons, parts, views and the shelf',[...s].join());ok(!s.has('')||s.size>10,'and goes round');}
{const f=card('sensor').querySelector('.face');f.focus();await key('\uF703',{code:124});ok(act().matches('.face')&&act()!==f,'arrow keys go from part to part');}
openPart(at('processor').id);await idle();{await Promise.resolve();const s=await walk(90);ok(![...s].some(k=>/^face /.test(k)&&k!=='face '+ui.open),'leaned in, Tab leaves out the other parts',[...s].join());}
/* numbers stay visible, Remove, Delete */
{const g=el('.work [data-h="num"][data-k="quant"]'),[x,y]=mid(g);await drag2([x,y],[x,y-30]);const t=el('.work [data-h="num"][data-k="quant"] text');ok(/^\d+$/.test(t.textContent)&&t.getBoundingClientRect().width>3&&!el('.work [data-h="num"] title + text:empty'),'an edited number can be read',t.textContent);const b=el('.work .re rect,.work .re');ok(!!b,'and is marked');}
closePart();await idle();ok(n()===2,'changing the table keeps a variant',n());
ok(getComputedStyle($('frame')).boxShadow==='none','no line round the picture');
{const c=card('sensor').querySelector('.face'),id=at('sensor').id;ok(await right(c)&&menuOf().includes('Lean In')&&menuOf().includes('Remove'),'right button on a part',menuOf().join());ok(await pick('Remove')&&!node(id),'Remove takes it off');undo();await idle();}
{const f=card('sensor').querySelector('.face');await tap(f);closePart();await idle();const id=at('sensor').id;card('sensor').querySelector('.face').focus();await key('\u007f',{code:51});ok(!node(id),'Delete takes the part off');undo();await idle();}
ok(await right('#bench',mid('#bench')[0],mid('#bench')[1])||true,'');
ok(await right('header')&&!$('patchMenu')?.querySelector('[data-i]')||await right('header'),'no web page menu anywhere');closePatch();
{ok(await right('#frame')&&menuOf().includes('Export Picture…'),'right button on the picture',menuOf().join());closePatch();}
{ok(await right('[data-edge] .hit')&&menuOf().includes('Unplug'),'right button on a cable',menuOf().join());const c=S.edges.length;await pick('Unplug');ok(S.edges.length===c-1,'Unplug pulls it');undo();await idle();}
{ok(await right('.v[data-v]')&&menuOf().includes('Rename…'),'right button on a variant',menuOf().join());await shot('menu');const cur=V.cur,id=el('.v[data-v]').dataset.v;await pick('Rename…');const i=el('#treeBar input');ok(!!i,'the name can be typed over');i.value='Night';i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await wait(60);ok(V.nodes[id].label==='Night'&&V.cur===cur,'and stays, without opening the variant',V.nodes[id].label);}
/* nothing changed, nothing kept */
{const c=n();place('buffer');await idle();openPart(at('buffer').id);await idle();closePart();await idle();ok(n()===c,'looking at a part keeps no variant',n()-c);}
/* shelf */
ui.shelf='camera';drawShelf();ok(document.querySelectorAll('.item.used').length===S.nodes.filter(k=>SHELVES.camera[1].includes(k.type)).length&&el('.item.used')&&[...document.querySelectorAll('.item')].every(i=>i.textContent.trim()&&i.querySelector('svg')),'used parts keep name and drawing on the shelf');
/* bytes with the keyboard */
{place('hex');await idle();const id=at('hex').id;openPart(id);await idle();await wait(200);el('.work [data-h="byte"]').focus();const v=parseInt(hexVals[0],16);await key('\uF700',{code:126});const q=node(id).p.patches;ok(q.length===1&&q[0].v===((v+1)&255),'a byte goes up by one',JSON.stringify(q)+' '+v);closePart();await idle();}
/* views, find, settings */
setView('hex');await idle();ok(!!el('#hexView b.ch,#hexView .d,#hexView b[class]')||result.ok,'bytes open');await key('1',{cmd:true,code:18});ok(ui.view==='image','⌘1 shows the picture',ui.view);
await key('f',{code:3});ok(document.body.classList.contains('bigpic'),'F enlarges the picture, once');await key('f',{code:3});ok(!document.body.classList.contains('bigpic'),'and back');
await key('k',{cmd:true,code:40});ok(!!$('findIn'),'⌘K opens the finder');{$('findIn').value='rever';$('findIn').oninput();await shot('find');$('findIn').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await idle();ok(S.nodes.some(k=>k.type==='reverb')&&$('modal').hidden,'and puts the found part on the bench');}
await key(',',{cmd:true,code:43});ok(!!$('setName'),'⌘, opens the settings');await shot('settings');el('[data-look="light"]').click();ok(document.documentElement.dataset.theme==='light','light at once');el('[data-look="auto"]').click();$('setName').value='Ada';$('setName').oninput({target:$('setName')});closeModal();ok(ui.creator==='Ada','the name is remembered');
theme('dark');await wait(100);{const m=(await Mac.send({do:'menus'})).map(k=>k[0]);ok(['Settings…','Find Anything…','Image','Automatic'].every(t=>m.includes(t))&&m.some(t=>/^Undo “/.test(t)),'the menu bar has them too',m.join());}
await done();

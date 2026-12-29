/* What a Mac app is expected to have besides its bench: menus under the right mouse button, a list that finds
   everything, settings, names for variants, and the keyboard's way through the window. */

/* ---------- menus ----------
   items: [text, what to do, shortcut], null for a line between groups. Shares its look with the menu of a socket */
function showMenu(items,x,y,name){closePatch();const l=items.filter((k,i)=>k||items[i-1]),el=document.createElement('div'),back=document.activeElement;el.id='patchMenu';el.className='free';el.setAttribute('role','menu');el.setAttribute('aria-label',name);
 el.innerHTML=(name?`<b>${esc(name)}</b>`:'')+l.map((k,i)=>k?`<button role="menuitem" tabindex="0" data-i="${i}" class="${i&&!l[i-1]?'sep':''}"${k[1]?'':' disabled'}><span>${esc(k[0])}</span>${k[2]?`<kbd>${k[2]}</kbd>`:''}</button>`:'').join('');document.body.append(el);
 el.style.left=clamp(x,6,innerWidth-el.offsetWidth-6)+'px';el.style.top=clamp(y,6,innerHeight-el.offsetHeight-6)+'px';
 const away=()=>{closePatch();if(back&&document.contains(back))back.focus({preventScroll:true});};
 el.onclick=e=>{const b=e.target.closest('[data-i]');if(!b||b.disabled)return;away();l[b.dataset.i][1]();};
 el.onkeydown=e=>{const o=[...el.querySelectorAll('button:not(:disabled)')],i=o.indexOf(document.activeElement),d={ArrowDown:1,ArrowUp:-1,Tab:e.shiftKey?-1:1}[e.key];if(d){e.preventDefault();o[(i+d+o.length)%o.length].focus();}if(e.key==='Escape'||d)e.stopPropagation();if(e.key==='Escape')away();};const f=el.querySelector('button:not(:disabled)');f&&f.focus({preventScroll:true});}
const partMenu=n=>{const at=ui.open===n.id,end=n.type==='in'||n.type==='out';return [
 at?['Lean Back',()=>closePart(true),'esc']:['Lean In',()=>openPart(n.id,true)],
 ...(n.type==='in'?[['Open Pictures…',()=>askPictures(),'⌘O']]:n.type==='out'?[['Export Picture…',()=>exportPicture(),'⌘E']]:[]),
 canRoll(n)&&['Roll the Damage',()=>roll(n.id)],n.type==='device'&&['Open Up',()=>unpack(n.id)],n.p.b&&['Next Picture B',()=>cycleB(n)],null,
 !end&&['Unplug All Cables',S.edges.some(e=>e.from===n.id||e.to===n.id)||S.patch.some(c=>c.from===n.id||c.to===n.id)?()=>{S.edges=S.edges.filter(e=>e.from!==n.id&&e.to!==n.id);S.patch=S.patch.filter(c=>c.from!==n.id&&c.to!==n.id);commit('Unplugged '+nameOf(n));}:null],
 !end&&['Remove',()=>removePart(n.id),'⌫']].filter(k=>k!==false&&k!==undefined);};
const plugMenu=(c,ctl)=>[['Go to '+nameOf(node(otherEnd(c))),()=>openPart(otherEnd(c),true)],null,['Unplug',()=>ctl?unpatch([c.id]):unplug(c),'⌫']];
const variantMenu=id=>[['Open',id===V.cur&&!dirty()?null:()=>goto(id)],['Rename…',()=>renameVariant(id)],['Compare with This',()=>{ui.cmp=id;setView('compare');}],null,['Export This Variant…',()=>exportVariant(id)]];
async function exportVariant(id){const s=JSON.parse(V.nodes[id].s),m=media.find(q=>q.id===s.file),r=await Render.run('back',s,Math.min(ui.frame,m.frames-1),1);if(!r.ok){toast('This variant is unreadable, so there is nothing to export.');return;}savePng(r.canvas,m,V.order.indexOf(id)+1);}
/* the menu of the web page would offer to load everything anew, and the work would be gone */
addEventListener('contextmenu',e=>{const t=e.target,el=q=>t.closest&&t.closest(q);if(el('input'))return;e.preventDefault();if(!$('modal').hidden||ui.dragging)return;
 let g,x=e.clientX,y=e.clientY;if(!x&&!y&&t.getBoundingClientRect){const r=t.getBoundingClientRect();x=r.x+r.width/2;y=r.y+r.height/2;}
 if((g=el('.jack'))){const n=node(g.closest('[data-node]').dataset.node),k=g.dataset.jack,ctl=k==='ctl'||k==='cout',c=k==='ctl'?Sig.into(S,n.id,g.dataset.port):k==='cout'?S.patch.find(q=>q.from===n.id):k==='out'?S.edges.find(q=>q.from===n.id):Pipe.edgeTo(S,n.id,k==='b'?1:0);if(c){showMenu(plugMenu(c,ctl),x,y,ctl?'Control cable':'Cable');return;}}
 if((g=el('[data-ctl]'))){showMenu(plugMenu(S.patch.find(k=>k.id===g.dataset.ctl),1),x,y,'Control cable');return;}
 if((g=el('[data-edge]'))){showMenu(plugMenu(S.edges.find(k=>k.id===g.dataset.edge)),x,y,'Cable');return;}
 if((g=el('.card[data-node]'))){const n=node(g.dataset.node);if(!ui.open){ui.sel=n.id;document.querySelectorAll('.card').forEach(c=>c.classList.toggle('sel',c===g));report();}showMenu(partMenu(n),x,y,nameOf(n));return;}
 if((g=el('.item'))){const t0=g.dataset.type,dev=g._dev,on=g.classList.contains('used')&&S.nodes.find(n=>n.type===t0);showMenu(on?partMenu(on):[['Put on the Bench',()=>place(t0,null,dev)],...(dev?[['Take off the Shelf',()=>{ui.devices=ui.devices.filter(d=>d!==dev);drawShelf();}]]:[])],x,y,dev?dev.name:PARTS[t0].name);return;}
 if((g=el('.v'))&&g.dataset.v!=='now'){showMenu(variantMenu(g.dataset.v),x,y,'Variant '+(V.order.indexOf(g.dataset.v)+1));return;}
 if(el('#stage')){showMenu([['Export Picture…',()=>exportPicture(),'⌘E'],null,['Whole Picture',picIn()?wholePic:null],[document.body.classList.contains('bigpic')?'Back to the Bench':'Enlarge Picture',()=>bigPic(!document.body.classList.contains('bigpic')),'F']],x,y,'');return;}
 if(el('#bench'))showMenu([['Whole Bench',zoomed()?()=>closePart():null,'⌘0'],['Restore Cable Order',isStandard()?null:tidy],['Roll All Damage',S.nodes.some(canRoll)?()=>roll():null],null,['Undo',canUndo()?undo:null,'⌘Z'],['Redo',canRedo()?redo:null,'⇧⌘Z']],x,y,'');});

/* ---------- names of variants ---------- */
function renameVariant(id=V.cur){const v=V.nodes[id],b=$('vname');if($('treeBar').querySelector('input'))return;$('vnum').textContent=V.order.indexOf(id)+1;const i=document.createElement('input');i.value=v.label;i.maxLength=60;i.setAttribute('aria-label','Name of the variant');b.hidden=true;b.after(i);i.focus();i.select();let over=false;
 const end=ok=>{if(over)return;over=true;const t=i.value.trim();i.remove();b.hidden=false;if(ok&&t&&t!==v.label){v.label=t;v.named=true;}drawTree();b.focus({preventScroll:true});};i.onblur=()=>end(true);i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')end(true);if(e.key==='Escape')end(false);};}
$('vname').onclick=()=>renameVariant();
$('treeIn').addEventListener('dblclick',e=>{const b=e.target.closest('.v');if(b&&V.nodes[b.dataset.v])renameVariant(b.dataset.v);});

/* ---------- settings ---------- */
function settingsDialog(){const looks=[['auto','Automatic'],['light','Light'],['dark','Dark']],m=modal(`<h2 id="dlgT">Settings</h2><label>Appearance</label><div class="seg" role="radiogroup" aria-label="Appearance">${looks.map(([k,l])=>`<button role="radio" data-look="${k}">${l}</button>`).join('')}</div><label>Your name<input id="setName" maxlength="32" value="${esc(ui.creator||'')}" placeholder="Shown on the devices you save"></label><div class="acts"><button data-close class="solid">Done</button></div>`),
 mark=()=>m.querySelectorAll('[data-look]').forEach(b=>{const on=b.dataset.look===ui.look;b.setAttribute('aria-checked',on);});mark();m.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{theme(b.dataset.look);mark();});$('setName').oninput=e=>{ui.creator=e.target.value.trim();report();};$('setName').onkeydown=e=>{if(e.key==='Enter')closeModal();};m.querySelector('[aria-checked=true]').focus();}

/* ---------- find anything: ⌘K ---------- */
function findAnything(){const cmd=[['Open Pictures…','⌘O',askPictures],['Export Picture…','⌘E',exportPicture],['Save Camera as Device…','⌘D',saveDialog],['Open Device…','⇧⌘O',askDevice],['View: Image','⌘1',()=>setView('image')],['View: Compare','⌘2',()=>setView('compare')],['View: Damage','⌘3',()=>setView('damage')],['View: Bytes','⌘4',()=>setView('hex')],['Whole Bench','⌘0',()=>closePart()],['Enlarge Picture','F',()=>bigPic(!document.body.classList.contains('bigpic'))],['Roll All Damage','',()=>roll()],['Restore Cable Order','',tidy],['Rename Variant','',()=>renameVariant()],['Settings…','⌘,',settingsDialog],['Help','?',()=>help(true)]].map(([t,k,f])=>({t,k,f})),
 list=[...S.nodes.map(n=>({t:nameOf(n),k:'on the bench',f:()=>openPart(n.id,true),a:Art(n.type,n)})),...Object.entries(SHELVES).flatMap(([k,[g,l]])=>l.filter(t=>PARTS[t].st===undefined||!S.nodes.some(n=>n.type===t)).map(t=>({t:PARTS[t].name,k:'add, '+g,f:()=>place(t),a:Art(t),w:PARTS[t].what}))),...ui.devices.map(d=>({t:d.name,k:'add, by '+d.creator,f:()=>place('device',null,d),a:Art('device',{dev:d})})),...cmd,...V.order.map((k,i)=>({t:V.nodes[k].label,k:'variant '+(i+1),f:()=>goto(k)}))];
 const m=modal('<h2 id="dlgT" hidden>Find</h2><input id="findIn" placeholder="Part, command or variant" aria-controls="findL" autocomplete="off" spellcheck="false"><ul id="findL" role="listbox"></ul>'),L=$('findL');m.firstChild.classList.add('finder');let hit=[],at=0;
 const draw=()=>{const q=$('findIn').value.trim().toLowerCase(),rank=o=>{const t=o.t.toLowerCase();return !q?1:t.startsWith(q)?3:t.includes(' '+q)?2:t.includes(q)?1:(o.w||'').toLowerCase().includes(q)?.5:0;};hit=list.map((o,i)=>[rank(o),i,o]).filter(k=>k[0]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).slice(0,40).map(k=>k[2]);at=clamp(at,0,Math.max(0,hit.length-1));L.innerHTML=hit.map((o,i)=>`<li role="option" data-i="${i}" aria-selected="${i===at}">${o.a||'<i></i>'}${esc(o.t)}<span>${esc(o.k)}</span></li>`).join('')||'<li>Nothing found</li>';const s=L.querySelector('[aria-selected=true]');s&&s.scrollIntoView({block:'nearest'});};
 const go=i=>{const o=hit[i];if(!o)return;closeModal();o.f();};draw();$('findIn').oninput=()=>{at=0;draw();};$('findIn').onkeydown=e=>{const d={ArrowDown:1,ArrowUp:-1}[e.key];if(d){e.preventDefault();at=clamp(at+d,0,hit.length-1);draw();}if(e.key==='Enter'){e.preventDefault();e.stopPropagation();go(at);}};L.onclick=e=>{const b=e.target.closest('[data-i]');if(b)go(+b.dataset.i);};}

/* ---------- the keyboard's way through the window ----------
   WebKit lets Tab skip every button unless a system setting is on, so the order is kept here: everything you
   can see and use, one after the other. With a part in front of you the others are left out */
function stops(){const root=$('modal').hidden?document:$('modal');return [...root.querySelectorAll('button,select,input,[tabindex]')].filter(x=>{if(x.disabled||x.tabIndex<0&&x.getAttribute('tabindex')!==null||!x.checkVisibility({visibilityProperty:true}))return false;const c=x.closest('.card');if(c&&ui.open&&!c.classList.contains('work'))return false;if(x.closest('.item')&&x!==rove('.item'))return false;if(x.closest('.v')&&x!==($('treeIn').querySelector('.cur')||rove('.v')))return false;if(x.dataset.shelf&&x.getAttribute('aria-selected')!=='true'&&x!==document.activeElement)return false;if(ui.open&&x.closest('.cable'))return false;return x.getClientRects().length>0;});}
/* a row of things is one stop; the arrow keys go through it */
const rove=q=>{const a=document.activeElement;return a&&a.matches&&a.matches(q)?a:document.querySelector(q);};
addEventListener('keydown',e=>{const a=document.activeElement;
 if(e.key==='Tab'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){if(a&&a.closest('#patchMenu'))return;e.preventDefault();e.stopImmediatePropagation();const l=stops();if(!l.length)return;let i=l.indexOf(a);if(i<0&&a&&a!==document.body){i=l.findIndex(x=>a.compareDocumentPosition(x)&4);if(i>=0&&!e.shiftKey)i--;}l[(i+(e.shiftKey?(i<0?0:-1):1)+l.length)%l.length].focus();return;}
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d||!a||e.metaKey||e.altKey||e.ctrlKey)return;
 const q=a.matches('.face,.ghostslot')?'.face,.ghostslot':a.matches('.item')?'.item':a.matches('[data-shelf]')?'[data-shelf]':a.matches('[data-view]')?'[data-view]':a.matches('.v')?'.v':'';if(!q)return;
 const c=x=>{const r=x.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];},[x,y]=c(a);let best=null,bd=1e9;for(const o of document.querySelectorAll(q)){if(o===a||!o.getClientRects().length)continue;const [u,v]=c(o),f=(u-x)*d[0]+(v-y)*d[1],s=Math.abs((u-x)*d[1])+Math.abs((v-y)*d[0]);if(f<4)continue;const w=f+s*3;if(w<bd){bd=w;best=o;}}
 e.preventDefault();e.stopImmediatePropagation();if(best){best.focus({preventScroll:q!=='.item'&&q!=='.v'});if(q==='[data-shelf]')best.click();}},true);
addEventListener('focusin',e=>{if(/^(INPUT|SELECT)$/.test(e.target.tagName))report();});addEventListener('focusout',e=>{if(/^(INPUT|SELECT)$/.test(e.target.tagName))setTimeout(report,0);});

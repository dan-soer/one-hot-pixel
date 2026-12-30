/* The introduction: four pages with a drawing each, and one with all the keys. It opens by itself the first time the app starts, later with the ? button.
   The parts are the ones from the bench, and the pictures really went through the camera that is drawn beside them */
const Intro=(function(){
 const W=600,H=216,PW=138,PH=92;
 /* what the pictures go through: name, parts with [type, dials, damage], signals with [from, to, socket] */
 const node=([t,d,p])=>{const n=newNode(t);Object.assign(n.p.d||{},d);return Object.assign(n,{p:{...n.p,...p}});};
 const row=(list,extra=[],cables=[])=>{const a=newNode('in'),b=newNode('out'),l=list.map(node),x=extra.map(node),k=[a,...l,b];return {l,x,g:{exp:1,nodes:[...k,...x],edges:k.slice(1).map((q,i)=>({id:'i'+i,from:k[i].id,to:q.id,port:0})),patch:cables.map(([i,j,s],c)=>({id:'s'+c,from:x[i].id,to:l[j].id,port:s}))}};};
 /* drawing */
 const part=(n,x,y,k=1,hurt)=>`<g transform="translate(${x} ${y}) scale(${k})">${Art(n.type,n,hurt).replace('<svg ','<svg width="120" height="80" overflow="visible" ')}</g>`;
 const wire=(d,c='')=>`<path class="wire ${c}" d="${d}"/>`,line=(x,y,to)=>wire(`M${x} ${y}H${to}`);
 const pic=(k,x,y,w=PW,h=PH)=>`<rect class="ipb" x="${x}" y="${y}" width="${w}" height="${h}"/><image data-p="${k}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/><rect class="ipf" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
 const dot=(x,y)=>`<circle class="idot" cx="${x}" cy="${y}" r="2.2"/>`;
 const hand=(x,y)=>`<path class="ihand" transform="translate(${x} ${y})" d="M0 0V17L4.200 13.200 7 19.600 10 18.300 7.200 12H12.800Z"/>`;
 const pages=()=>{
  const cam=row([['sensor'],['processor']]),hurt=row([['adc',{},{z:{hold:5}}]]);
  const bent=row([['clock']],[['osc',{freq:3,level:45}]],[[0,0,'phase']]),dev=devs();
  return [
   {t:'A camera on a bench',p:'Your picture runs along the cable, through every part, and comes out on the right. Drop in your own: the original is never changed.',
    pics:{a:null,b:cam.g},art:line(PW,H/2,W-PW)+pic('a',0,(H-PH)/2)+part(cam.l[0],170,H/2-40)+part(cam.l[1],310,H/2-40)+pic('b',W-PW,(H-PH)/2)},
   {t:'Break it',p:'Click a part to open it, then click what you see inside. Right click repairs that spot. Click beside the part to leave it.',
    pics:{b:hurt.g},art:line(214,H/2,336)+`<g class="near" transform="translate(-26 24) scale(.46)">${Drawn.near(hurt.l[0])}</g>`+hand(192,66)+pic('b',W-264,H/2-88,264,176)},
   {t:'Rewire it',p:'Drag parts from the drawers onto a cable. An oscillator moves whatever you plug it into. Variants keeps every state.',
    pics:{a:null,b:bent.g},art:line(PW,60,W-PW)+pic('a',0,14)+part(bent.l[0],240,20)+pic('b',W-PW,14)+part(bent.x[0],92,130)+wire('M210 170C262 170 316 128 316 82','ctl')+dot(210,170)+dot(316,79)},
   {t:'Devices',p:'A device is several parts folded into one. Take one from its drawer and open it up, or save your own and pass it on.',
    pics:{b:dev&&dev.g},art:dev?`<rect class="ibox" x="0" y="17" width="150" height="182"/>`+dev.some.map((n,i)=>part(n,42,24+i*58,.56)).join('')+line(150,H/2,221)+line(381,H/2,W-PW)+`<svg class="dv idev" x="196" y="-36" width="210" height="200" viewBox="-66 -104 132 144" overflow="visible">${Frank.draw(dev.look)}</svg>`+pic('b',W-PW,(H-PH)/2):''},
   {t:'Shortcuts',p:'',pics:{},art:'',keys:KEYS}];};
 const KEYS=[[['Project',['⌘ O','Open'],['⌘ S','Save'],['⇧ ⌘ S','Save as'],['⌘ E','Export']],['Bench',['Space drag','Move around'],['⇧ click','Add to selection'],['⌥ hold','Explain a part'],['Tab, Enter','Next part, open']]],
  [['Editing',['⌘ Z','Undo'],['⇧ ⌘ Z','Redo'],['⌘ A','Select all'],['⌫','Remove, repair'],['⌘ X C V','Cut, copy, paste'],['Esc','Back, cancel']],['Clips',['Space','Play, pause'],['← →','One frame'],['⇧ ← →','Ten frames']]],
  [['Picture',['F','Whole screen'],['⌥ ↑ ↓','Previous, next']],['Mac',['⌘ W','Close'],['⌘ M','Minimize'],['⌃ ⌘ F','Full screen'],['⌘ H','Hide'],['⌥ ⌘ H','Hide others'],['⌘ Q','Quit']]]];
 const table=c=>c.map(g=>`<div>${g.map(([t,...l])=>`<h3>${t}</h3><dl>${l.map(([k,w])=>`<dt>${k}</dt><dd>${w}</dd>`).join('')}</dl>`).join('')}</div>`).join('');
 /* the device on the fourth page is one of those that come with the app */
 let given=null;const devs=()=>{if(!given)return null;const d=clone(given),a=newNode('in'),b=newNode('out'),n=newNode('device');n.dev=d;return {look:d.look,some:d.nodes.filter(k=>!/^(in|out)$/.test(k.type)).slice(0,3),g:{exp:1,nodes:[a,n,b],edges:[{id:'i0',from:a.id,to:n.id,port:0},{id:'i1',from:n.id,to:b.id,port:0}],patch:[]}};};
 const plain={exp:1,nodes:[{id:'a',type:'in',p:{}},{id:'b',type:'out',p:{}}],edges:[{id:'e',from:'a',to:'b',port:0}],patch:[]};
 let turn=0;
 /* file: the picture that comes with the app. dev: the device for the last page */
 function show(file,dev,manual){given=dev;const me=++turn,m=$('modal'),P=pages(),done=P.map(()=>null);let at=0;
  m.innerHTML=`<div class="box intro" role="dialog" aria-label="Introduction"><svg class="ipic" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg><div class="ikeys" hidden></div><h2></h2><div class="dz"></div><p></p><div class="row"><div class="idots">${P.map((q,i)=>`<button aria-label="Page ${i+1}: ${q.t}"></button>`).join('')}</div><span class="gap"></span><button class="bt" id="inBack"></button><button class="bt main" id="inNext"></button></div></div>`;m.hidden=false;
  const box=m.firstChild,q=s=>box.querySelector(s),close=()=>{m.hidden=true;};
  const fill=()=>{if(done[at])q('.ipic').querySelectorAll('image').forEach(e=>{const u=done[at][e.dataset.p];if(u)e.setAttribute('href',u);});};
  const go=i=>{if(i<0)return;if(i>=P.length)return close();at=i;const k=P[i],end=i===P.length-1;q('.ipic').innerHTML=k.art;q('.ipic').toggleAttribute('hidden',!!k.keys);q('.ikeys').hidden=!k.keys;q('.ikeys').innerHTML=k.keys?table(k.keys):'';q('p').hidden=!!k.keys;q('h2').textContent=k.t;q('p').textContent=k.p;$('inBack').textContent=end?'Manual':'Back';$('inBack').style.visibility=i?'':'hidden';$('inNext').textContent=end?'Start':'Next';box.querySelectorAll('.idots button').forEach((b,j)=>j===i?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));fill();};
  $('inNext').onclick=()=>go(at+1);$('inBack').onclick=()=>at===P.length-1?manual():go(at-1);box.querySelectorAll('.idots button').forEach((b,i)=>b.onclick=()=>go(i));
  go(0);$('inNext').focus({preventScroll:true});
  /* the pictures, page after page, on a thread of their own that ends with the last one */
  (async()=>{for(let i=0;i<P.length;i++){const o={};for(const [k,g] of Object.entries(P[i].pics)){if(me!==turn||!box.isConnected||m.hidden)return;const r=await Render.run('intro',{...(g||plain),file},i===1?.34:.2);if(r.image){const c=Scene.mk(r.image.width,r.image.height);c.getContext('2d').drawImage(r.image,0,0);r.image.close();o[k]=c.toDataURL();}}done[i]=o;if(at===i&&box.isConnected)fill();}})().finally(()=>{if(me===turn)Render.close('intro');});}
 return {show};
})();

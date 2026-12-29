/* Workbench: state, variants, layout, camera, cables, shelf, monitor. */
const $=id=>document.getElementById(id),clone=o=>JSON.parse(JSON.stringify(o)),rint=()=>Math.floor(Math.random()*2147483647),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let S=null,uid=1,media=[],V=null;
const ui={open:null,view:'image',tool:'needle',dmg:'A',shelf:'camera',shelfUp:false,frame:0,playing:false,wipe:.5,cmp:'orig',hexAt:0,sel:null,devices:[],nextDev:1};
const node=id=>S.nodes.find(n=>n.id===id),def=n=>PARTS[n.type],curMedia=()=>media.find(m=>m.id===S.file)||media[0];
const isI=Sig.isI,cams=()=>S.nodes.filter(n=>!isI(n)),insts=()=>S.nodes.filter(isI);
const nameOf=n=>{if(!n)return 'nothing';if(n.type==='device')return n.dev.name;const l=isI(n)?S.nodes.filter(k=>k.type===n.type):[],i=l.indexOf(n);return def(n).name+(l.length>1&&i>0?' '+(i+1):'');};
/* control sockets sit on the drawing, where the signal acts: parts.js says where */
const socksOf=n=>isI(n)?Sig.TYPES[n.type]:[...PARTS[n.type].sockets||[],...(PARTS[n.type].old||[]).filter(p=>S&&Sig.into(S,n.id,p))],portName=p=>PORT[p]||p;
const waveOf=id=>S&&node(id)?Sig.tables(S,ui.frame,curMedia().fps||12)[id]:null;
const rankOf=n=>Pipe.RANK[n.type];
function newNode(type,extra){const d=PARTS[type],n={id:'n'+(uid++),type,p:{seed:0}};if(d.dials){n.p.d={};d.dials.forEach(k=>n.p.d[k[0]]=k[4]);}if(d.sel){n.p.d=n.p.d||{};n.p.d[d.sel[0]]=1;}if(d.opts)n.p[d.opts[0]]=d.opts[1][0];return Object.assign(n,extra);}
function emptyState(file){const a=newNode('in'),b=newNode('out');return {file,exp:1,nodes:[a,b],edges:[{id:'e'+(uid++),from:a.id,to:b.id,port:0}],patch:[]};}

/* ---------- counting damage: burned in vs. live ---------- */
function damage(n){const p=n.p;let b=0,l=0;(p.marks||[]).forEach(()=>b++);Object.values(p.z||{}).forEach(v=>b+=v);Object.values(p.live||{}).forEach(v=>l+=v?1:0);if(p.wires){p.wires.cut.forEach(c=>{if(c===1)b++;if(c===2)l++;});p.wires.routes.forEach((r,i)=>{if(r!==WIRED[i])b++;});}if(p.lines)b+=p.lines.cut.length+p.lines.short.length;l+=(p.loose||[]).length;b+=(p.links||[]).length+(p.drop||[]).length+(p.patches||[]).length+(p.quant||[]).filter(v=>v!=null).length+(p.matrix||[]).filter(v=>v!=null).length;
 if(n.type==='device'){n.dev.nodes.forEach(k=>{const d=damage(k);b+=d.b;l+=d.l;});}
 return {b,l};}
const canRoll=n=>!!((n.p.marks||[]).length||Object.values(n.p.z||{}).some(Boolean)||(n.p.lines&&n.p.lines.short.length));

/* ---------- wiring ---------- */
function chain(){const o=S.nodes.find(n=>n.type==='out'),r=[];let id=o.id;for(let i=0;i<60;i++){const e=Pipe.edgeTo(S,id,0);if(!e||r.includes(e))break;r.unshift(e);id=e.from;}return r;}
function landing(type){const rk=Pipe.RANK[type];const c=chain();if(rk===undefined)return c[c.length-1];const pos=['sensor','clock','adc','bus','board','buffer','processor','video','flash','controller','fat'];const w=t=>pos.indexOf(t);
 for(const e of c){const t=node(e.to);if(t.type==='out'||(pos.includes(t.type)&&w(t.type)>w(type)))return e;}return c[c.length-1];}
function insertAt(n,e){const to=e.to,port=e.port;e.to=n.id;e.port=0;S.edges.push({id:'e'+(uid++),from:n.id,to,port});const i=S.nodes.findIndex(k=>k.id===(port?to:e.from));S.nodes.splice(i+1,0,n);}
/* an instrument on the bench: near the socket it is meant for, or wherever you put it */
function placeInst(type,target,at){const n=newNode(type);if(target){const p=L.pos[target.n.id];n.at=(p.x-(isI(target.n)?L.cw:0))/L.W;n.ar=isI(target.n)?p.r:9;}else if(at)Object.assign(n,at);S.nodes.push(n);ui.shelfUp=false;fresh(n.id);if(target){connectCtl(n.id,target.n.id,target.port,'Placed '+nameOf(n)+' on '+nameOf(target.n)+' '+portName(target.port));}else{commit('Placed '+nameOf(n));if(!ui.open)fly(home);}return n;}
function fresh(id){ui.fresh=id;clearTimeout(ui.freshT);ui.freshT=setTimeout(()=>{ui.fresh=null;document.querySelectorAll('.fresh').forEach(x=>x.classList.remove('fresh'));},1800);}
/* a socket takes one plug; an output feeds as many sockets as you like */
function connectCtl(from,to,port,label){const old=Sig.into(S,to,port);if(old&&old.from===from){drawBench();return;}S.patch=S.patch.filter(c=>c!==old);const c={id:'c'+(uid++),from,to,port};S.patch.push(c);commit(label||`Patched ${nameOf(node(from))} → ${nameOf(node(to))} ${portName(port)}`);if(Sig.order(S).back.has(c.id))toast('A loop. These signals now feed each other, each hearing the other one step late.');}
function unpatch(ids){const l=S.patch.filter(c=>ids.includes(c.id));if(!l.length)return;S.patch=S.patch.filter(c=>!l.includes(c));commit(l.length>1?'Unplugged '+l.length+' cables':`Unplugged ${nameOf(node(l[0].to))} ${portName(l[0].port)}`);}
function place(type,edgeId,dev){if(PARTS[type].g==='inst')return placeInst(type);
 const single=PARTS[type].st>=0&&type!=='device';if(single&&S.nodes.some(n=>n.type===type)){openPart(S.nodes.find(n=>n.type===type).id);return;}
 const n=newNode(type,dev?{dev:clone(dev)}:null),e=(edgeId&&S.edges.find(k=>k.id===edgeId))||landing(type);
 if(e)insertAt(n,e);else S.nodes.splice(S.nodes.findIndex(k=>k.type==='out'),0,n);
 if(type==='video'||type==='mixer'){if(curMedia().kind==='photo'){n.p.b=secondPicture();if(type==='video')n.p.d.passes=0;}}
 /* the new part shows itself in its place in the whole camera; you lean in when you want to */
 ui.open=null;ui.sel=n.id;ui.shelfUp=false;fresh(n.id);commit('Placed '+nameOf(n));fly(home);return n;}
function secondPicture(){let m=media.find(k=>k.id!==S.file&&k.kind==='photo');if(!m){m=Scene.gardenPhoto();media.push(m);}return m.id;}
function detach(n){const e=Pipe.edgeTo(S,n.id,0);S.edges.filter(k=>k.from===n.id).forEach(k=>{if(e)k.from=e.from;else S.edges.splice(S.edges.indexOf(k),1);});S.edges=S.edges.filter(k=>k.to!==n.id&&k.from!==k.to);}
/* the part a command is about: in front of you, else the one you clicked last */
const chosen=()=>{const n=node(ui.open)||node(ui.sel);return n&&n.type!=='in'&&n.type!=='out'?n:null;};
function removeSel(card){const n=card?node(card.dataset.node):chosen();if(!n)return;if(n.type==='in'||n.type==='out'){toast(def(n).name+' stays on the bench.');return;}removePart(n.id);}
function removePart(id){const n=node(id);if(!n||n.type==='in'||n.type==='out')return;const nm=nameOf(n);if(!isI(n))detach(n);S.patch=S.patch.filter(c=>c.from!==id&&c.to!==id);S.nodes=S.nodes.filter(k=>k!==n);const was=ui.open===id;if(was)ui.open=null;if(ui.sel===id)ui.sel=null;commit('Took '+nm+' off the bench');if(was)fly(home);}
function movePart(id,edgeId){const n=node(id),t=S.edges.find(e=>e.id===edgeId);if(!t||t.from===id||t.to===id)return;detach(n);const e=S.edges.find(k=>k.id===edgeId);if(!e)return;const to=e.to,port=e.port;e.to=id;e.port=0;S.edges.push({id:'e'+(uid++),from:id,to,port});commit('Rerouted through '+nameOf(n));}
function connect(from,to,port=0){if(isI(node(from))||isI(node(to)))return;if(from===to){toast('A part cannot feed itself directly. Go through another part.');return;}const t=node(to);if(!t||t.type==='in'||node(from).type==='out')return;S.edges=S.edges.filter(e=>!(e.to===to&&(e.port||0)===port));if(port)delete t.p.b;S.edges.push({id:'e'+(uid++),from,to,port});const c=Pipe.converter(S,S.edges[S.edges.length-1]);commit('Cable: '+nameOf(node(from))+' → '+nameOf(t)+(port?' (B)':''));}
function unplug(e){S.edges=S.edges.filter(k=>k!==e);commit('Unplugged '+nameOf(node(e.to)));}
function isStandard(){const c=chain(),pos=['in','sensor','clock','adc','bus','board','buffer','processor','video','flash','controller','fat','out'];if(c.length!==cams().length-1||c.some(e=>e.cut))return false;let l=-1;for(const e of c){const i=pos.indexOf(node(e.to).type);if(i<0)continue;if(i<l)return false;l=i;}return true;}
function tidy(){const pos=['in','sensor','clock','adc','bus','board','buffer','processor','video','flash','controller','fat','out'];let last=0;const ins=insts(),keyed=cams().map((n,i)=>{let k=pos.indexOf(n.type);if(k<0)k=last+.01;else last=k;return [k,i,n];}).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);S.nodes=keyed.map(k=>k[2]);const b=S.edges.filter(e=>e.port===1);S.edges=b;for(let i=1;i<S.nodes.length;i++)S.edges.push({id:'e'+(uid++),from:S.nodes[i-1].id,to:S.nodes[i].id,port:0});S.nodes.push(...ins);commit('Restored cable order');}
function roll(id){const list=id?[node(id)]:S.nodes.filter(canRoll);list.filter(canRoll).forEach(n=>n.p.seed=rint());commit(id?'Rolled '+nameOf(list[0]):'Rolled all damage',{sib:id||'all'});}

/* ---------- bench layout: reading order, no scrolling, parts shrink as the camera grows ----------
   Instruments stand in a rack along the back of the bench, the camera lies in front of them. Control
   cables come down from the back and across the part to the spot they work on; the picture runs left to right. */
let L={pos:{},aw:0};
function layout(){
 const el=$('bench'),W=el.clientWidth,H=el.clientHeight,I=insts(),P=cams(),ghost=P.length===2;if(ghost)P.splice(1,0,{id:'ghost'});
 const np=P.length,ni=I.length,hasB=P.some(n=>n.p&&n.p.b),ix=id=>P.findIndex(k=>k.id===id),toI=S.patch.filter(c=>isI(node(c.to))).length,toP=S.patch.length-toI,tight=H<520&&np+ni>7;
 const nx=S.edges.filter(e=>e.port||ix(e.to)-ix(e.from)!==1).length,cv=S.edges.filter(e=>Pipe.converter(S,e)).length;
 const ti=12+Math.min(6,Math.max(0,toI-1))*6,bi=tight?22:26,tp=Math.max(hasB?(tight?36:48):14,toP?18+Math.min(8,toP)*6:0),bp=(tight?24:30)+Math.min(tight?20:70,nx*(tight?7:9)+cv*26);
 let best={aw:0};const wrap=tight?12:6;for(let cols=Math.max(np,Math.min(ni,8),3);cols>=(np<5?np:2);cols--){const rI=Math.ceil(ni/cols),rP=Math.ceil(np/cols),cw=(W-24)/cols,b2=bp+(rP>1?wrap:0)+(cw<94?10:0),ah=(H-10-rI*(ti+bi)-rP*(tp+b2))/(rI+rP),aw=Math.min(190,cw*.64,ah*1.5);if(aw>best.aw*(best.rP>1?.97:1.1))best={aw,cols,cw,rI,rP,bp:b2};}
 const {cols,cw,rI,rP}=best,aw=Math.max(24,best.aw),ah=aw/1.5,rows=rI+rP,used=rows*ah+rI*(ti+bi)+rP*(tp+best.bp),gap=clamp((H-10-used)/rows,0,44),pos={},rowTop=[],rowEnd=[];
 let y=(H-used-gap*rows)/2;for(let r=0;r<rows;r++){const a=r<rI;rowTop[r]=y+(a?ti:tp)+gap/2;y+=ah+(a?ti+bi:tp+best.bp)+gap;rowEnd[r]=y;}
 const X=(c,off=0)=>12+cw*(c+.5)+off,put=(id,c,r,off)=>pos[id]={x:X(c,off),y:rowTop[r]+ah/2,r,c};
 const lone=rP===1?(W-24-cw*np)/2:0;P.forEach((k,i)=>put(k.id,i%cols,rI+Math.floor(i/cols),lone));
 /* every instrument takes the free place nearest to where you left it */
 const shift=rP===1&&rI===1?((cols-np)%2?cw/2:0):0,slots=[];for(let r=0;r<rI;r++)for(let c=0;c<cols;c++)if(X(c,shift)+aw/2<W)slots.push({c,r});
 I.forEach((n,i)=>{const wx=(n.at??(i+.5)/Math.max(3,ni))*W,wr=Math.min(rI-1,n.ar??0);let b=0,bd=1e9;slots.forEach((q,j)=>{const d=Math.abs(X(q.c,shift)-wx)+Math.abs(q.r-wr)*cw*1.5;if(d<bd-.5){bd=d;b=j;}});const q=slots.splice(b,1)[0]||{c:0,r:0};put(n.id,q.c,q.r,shift);});
 L={tight,pos,aw,ah,cw,rI,rows,cols,rowTop,rowEnd,W,H};return L;}
const jack=(id,k,port)=>{const p=L.pos[id];if(k==='ctl')return onPart(p,socket(node(id),port).at);return k==='out'||k==='cout'?{x:p.x+L.aw/2+5,y:p.y}:k==='b'?{x:p.x+L.aw*.38,y:p.y-L.ah/2-5}:{x:p.x-L.aw/2-5,y:p.y};};
/* a spot on the near drawing, on the bench */
const onPart=(p,[x,y])=>({x:p.x+(x/600-.5)*L.aw,y:p.y+((y+18)/400-.5)*L.ah});

/* ---------- the camera over the bench ----------
   layout() gives bench coordinates: the whole camera, unscaled. screen = bench * k + (x, y).
   Cables scale with the bench; names and controls keep a readable size. */
const HOME={x:0,y:0,k:1},home=()=>HOME;let cam={...HOME},flight=null,settleT,camT=0;
const zoomed=()=>cam.k>1.02||Math.abs(cam.x)+Math.abs(cam.y)>2,NEAR=300,wires=()=>$('wires'),tails=()=>$('tails');
const kMax=()=>Math.max(8,2600/L.aw);
function clampCam(c){c.k=clamp(c.k,1,kMax());const u=.3+.2*Math.min(1,c.k-1),m=L.W*u,v=L.H*u;c.x=clamp(c.x,L.W-L.W*c.k-m,m);c.y=clamp(c.y,L.H-L.H*c.k-v,v);return c;}
/* where the camera stands when a part is in front of you: as large as fits, with room for the cables and for what lies before it */
function framing(){const n=ui.open&&node(ui.open),p=n&&L.pos[n.id];if(!p)return HOME;const F=$('files'),ex=toolsOf(n.type).length||n.type==='device'?.15:0,top=def(n).b?74:socksOf(n).length?34:16,bot=(ex?8:28)+(F.hidden?0:F.offsetHeight+6),room=Math.max(80,L.H-top-bot),wd=Math.max(150,Math.min(L.W-2*Math.min(66,L.W*.1),room/(1+ex)*1.5)),k=clamp(wd/L.aw,1.05,kMax()),cy=top+room/(1+ex)/2;return {k,x:L.W/2-p.x*k,y:cy-p.y*k};}
function setCam(c){if(Math.abs(c.k-cam.k)+Math.abs(c.x-cam.x)+Math.abs(c.y-cam.y)>1)closePatch();cam={x:c.x,y:c.y,k:c.k};if(!camT)camT=requestAnimationFrame(()=>{camT=0;applyCam();});}
function fly(to,ms=280,done){const go=typeof to==='function'?to:()=>to;if(flight)cancelAnimationFrame(flight.r);const a={...cam},same=()=>{const b=go();return Math.abs(b.k-a.k)<.004&&Math.hypot(b.x-a.x,b.y-a.y)<1.5;};ui.manual=false;const end=()=>{flight=null;$('bench').classList.remove('flying');setCam(go());done&&done();};
 if(reduced.matches||ms===0||same()||document.hidden){end();return;}const t0=performance.now();flight={to,end};$('bench').classList.add('flying');(function f(t){const u=clamp((t-t0)/ms,0,1);if(u>=1){end();return;}const e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,b=go(),k=a.k*Math.pow(b.k/a.k,e);let v;if(Math.abs(b.k-a.k)<.01)v=e;else v=(k-a.k)/(b.k-a.k);cam={k,x:a.x+(b.x-a.x)*v,y:a.y+(b.y-a.y)*v};applyCam();flight.r=requestAnimationFrame(f);})(t0);}
function zoomAt(f,cx,cy){if(f<1&&cam.k*f<=1.001){if(zoomed()&&!(flight&&flight.to===home))fly(home,180);settle();return;}if(flight){cancelAnimationFrame(flight.r);flight=null;$('bench').classList.remove('flying');}const k=clamp(cam.k*f,1,kMax()),q=k/cam.k;ui.manual=true;setCam(clampCam({k,x:cx-(cx-cam.x)*q,y:cy-(cy-cam.y)*q}));settle();}
function panBy(dx,dy){if(flight){cancelAnimationFrame(flight.r);flight=null;$('bench').classList.remove('flying');}ui.manual=true;setCam(clampCam({k:cam.k,x:cam.x+dx,y:cam.y+dy}));}
/* leaning in far enough by hand picks a part up, leaning back puts it down */
function settle(){clearTimeout(settleT);settleT=setTimeout(()=>{if(ui.dragging||flight){settle();return;}const w=L.aw*cam.k,at=id=>{const p=L.pos[id];return p&&{x:p.x*cam.k+cam.x,y:p.y*cam.k+cam.y};};let pick=null,bd=1e9;if(w>=Math.min(340,L.W*.5))for(const n of S.nodes){const q=at(n.id),dx=Math.abs(q.x-L.W/2),dy=Math.abs(q.y-L.H/2);if(dx<w*.6&&dy<w*.45&&dx+dy<bd){bd=dx+dy;pick=n.id;}}
 if(pick&&pick!==ui.open){ui.open=pick;ui.sel=pick;ui.tool='needle';drawAll();stagesFor();return;}
 if(!pick&&ui.open){const q=at(ui.open);if(w<260||!q||q.x<0||q.x>L.W||q.y<0||q.y>L.H){ui.open=null;drawAll();}}},120);}
/* a redraw may move the layout; keep what you are looking at where it is */
let Lsig='';
function relayout(){const id=ui.open&&L.pos[ui.open]?ui.open:zoomed()?Object.keys(L.pos).sort((a,b)=>{const d=i=>Math.hypot(L.pos[i].x*cam.k+cam.x-L.W/2,L.pos[i].y*cam.k+cam.y-L.H/2);return d(a)-d(b);})[0]:null,o=id&&L.pos[id],was=o&&{x:o.x*cam.k+cam.x,y:o.y*cam.k+cam.y,w:L.aw*cam.k};layout();const sig=JSON.stringify([L.pos,L.aw]);if(sig===Lsig)return;Lsig=sig;if(!zoomed()&&!flight){cam={...HOME};return;}
 const p=L.pos[id];if(!was||!p){cam={...HOME};return;}const k=was.w/L.aw;cam={k,x:was.x-p.x*k,y:was.y-p.y*k};}
function applyCam(){const {x,y,k}=cam,z=Math.min(2.2,Math.sqrt(k)),B=$('bench'),g=wires();if(g)for(const t of [g,tails()]){t.setAttribute('transform',`translate(${x} ${y}) scale(${k})`);t.style.setProperty('--q',Math.pow(k,-.82));}
 B.style.setProperty('--z',z);B.style.setProperty('--jz',Math.min(1.6,Math.pow(k,.25)));B.style.backgroundSize=`${40*k}px ${40*k}px`;B.style.backgroundPosition=`${x+L.W/2*k}px ${y+L.H/2*k}px`;
 for(const el of $('cards').children){if(el.dataset.node||el.classList.contains('ghostslot')){const p=L.pos[el.dataset.node||'ghost'];if(!p)continue;const st=el.style,sx=p.x*k+x,sy=p.y*k+y,w=L.aw*k;st.left=sx+'px';st.top=sy+'px';st.width=w+'px';st.setProperty('--ah',L.ah*k+'px');st.setProperty('--cw',L.cw*k+'px');st.setProperty('--j',5*k+'px');st.setProperty('--u',w/600+'px');if(el.dataset.node)detail(el,w>=NEAR&&sx+w/2>0&&sx-w/2<L.W&&sy+w/3>0&&sy-w/3<L.H);}
  else if(el._w){el.style.left=(el.classList.contains('conv')&&!zoomed()?clamp(el._w.x,62,L.W-62):el._w.x*k+x)+'px';el.style.top=el._w.y*k+y+'px';if(el._len)el.style.display=el._len*k<92?'none':'';}}
 document.body.classList.toggle('zoomed',zoomed());$('zHome').disabled=!zoomed();$('zOut').disabled=k<=1.02;$('zIn').disabled=k>=kMax()*.99;placeFiles();}
/* level of detail: the worked-out drawing takes over from the simple one as you come closer */
function detail(el,near){if(!!el._near===near)return;el._near=near;const n=node(el.dataset.node);if(!n)return;el.classList.toggle('near',near);const b=el.querySelector('.nearbox');if(near)paintBoard(b,n);else b.innerHTML='';if(n.type==='in'||n.type==='out')screen(el,n);}
function placeFiles(){const F=$('files'),p=ui.open&&L.pos[ui.open];if(F.hidden||!p)return;const {x,y,k}=cam,w=F.offsetWidth;F.style.left=clamp(p.x*k+x-w/2,6,Math.max(6,L.W-w-6))+'px';F.style.top=clamp((p.y+L.ah/2)*k+y+24,6,L.H-F.offsetHeight-4)+'px';}
function closePart(key){const id=ui.open;ui.open=null;drawAll();fly(home,280,()=>{if(key&&id){const c=$('cards').querySelector(`[data-node="${id}"] .face`);c&&c.focus({preventScroll:true});}});}
const screen=(el,n)=>{const c=el.querySelector('.scr'),src=n.type==='in'?curMedia().canvas(ui.frame,el._near?.5:.25):lastShown;if(!c||!src)return;c.innerHTML='';c.append(thumbCanvas(src,'th',el._near?4:1));};
function rounded(pts,r=9){let d='M'+pts[0].x+' '+pts[0].y;for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i],c=pts[i+1],l1=Math.hypot(b.x-a.x,b.y-a.y),l2=Math.hypot(c.x-b.x,c.y-b.y),q=Math.min(r,l1/2,l2/2);if(q<1){d+='L'+b.x+' '+b.y;continue;}d+=`L${b.x+(a.x-b.x)/l1*q} ${b.y+(a.y-b.y)/l1*q}Q${b.x} ${b.y} ${b.x+(c.x-b.x)/l2*q} ${b.y+(c.y-b.y)/l2*q}`;}const e=pts[pts.length-1];return d+'L'+e.x+' '+e.y;}
let LN={};
/* cables that cannot go straight run in lanes under the row; converters get the lowest lane to themselves */
function lanes(){LN={};const rows={};const far=S.edges.filter(e=>{const A=L.pos[e.from],B=L.pos[e.to];return A&&B&&!(!e.port&&A.r===B.r&&B.x>A.x&&B.x-A.x<L.cw*1.5);}).map(e=>[Pipe.converter(S,e)?0:1,e]).sort((a,b)=>a[0]-b[0]);for(const [c,e] of far){const q=rows[L.pos[e.from].r]=rows[L.pos[e.from].r]||{k:0,off:6},big=!c;LN[e.id]={k:q.k++,off:big?q.off+12:q.off};q.off+=big?34:10;}}
/* control cables: along the back edge of the row they go to, down to the part, and over it to their socket.
   The stretch on the part is drawn above it (the tail); the rest lies on the bench */
let CN={};
const nextTo=c=>{const A=L.pos[c.from],B=L.pos[c.to];return isI(node(c.to))&&A.r===B.r&&B.c===A.c+1;};
function ctlLanes(){CN={};const row={},gut={};const far=S.patch.filter(c=>L.pos[c.from]&&L.pos[c.to]&&!nextTo(c)).sort((a,b)=>Math.abs(L.pos[b.from].x-L.pos[b.to].x)-Math.abs(L.pos[a.from].x-L.pos[a.to].x));
 for(const c of far.reverse()){const A=L.pos[c.from],B=L.pos[c.to],k=row[B.r]=(row[B.r]??-1)+1,g=gut[A.c]=(gut[A.c]??-1)+1;CN[c.id]={k,g,c:A.c};}for(const q of Object.values(CN))q.G=gut[q.c]+1;}
function ctlPath(c){const A=L.pos[c.from],B=L.pos[c.to],t=node(c.to);if(!A||!B||!t)return null;const a=jack(c.from,'cout'),q=CN[c.id],s=socket(t,c.port),on=[...(s.via||[]),s.at].map(v=>onPart(B,v)),f=on[0],edge=s.left?{x:B.x-L.aw/2,y:f.y}:{x:f.x,y:B.y-L.ah/2},tail=rounded([edge,...on],6);
 if(!q){const mx=(a.x+edge.x)/2+(socksOf(t).indexOf(c.port)-1)*3;return {tail,d:rounded([a,{x:mx,y:a.y},{x:mx,y:edge.y},edge],6)};}
 const room=Math.max(4,L.cw-L.aw-30),vx=A.x+L.cw/2+(q.g-(q.G-1)/2)*Math.min(7,room/q.G),ly=L.rowTop[B.r]-16-q.k*6,pts=[a,{x:vx,y:a.y},{x:vx,y:ly}];
 if(s.left){const ux=edge.x-9-socksOf(t).indexOf(c.port)*4;pts.push({x:ux,y:ly},{x:ux,y:edge.y},edge);q.mid={x:(vx+ux)/2,y:ly};}else pts.push({x:edge.x,y:ly},edge);return {tail,d:rounded(pts,8)};}
function cablePath(e){
 const A=L.pos[e.from],B=L.pos[e.to];if(!A||!B)return '';const a=jack(e.from,'out'),b=jack(e.to,e.port?'b':'in');
 if(!e.port&&A.r===B.r&&b.x>a.x&&B.x-A.x<L.cw*1.5||(L.pos.ghost&&!e.port)){const dx=b.x-a.x,s=Math.min(13,dx*.16)*(e.cut?1.6:1);return `M${a.x} ${a.y}C${a.x+dx*.3} ${a.y+s} ${b.x-dx*.3} ${b.y+s} ${b.x} ${b.y}`;}
 const {k,off}=LN[e.id]||{k:0,off:6},ch=L.rowEnd[A.r]-off,ox=Math.min(6+k*8,Math.max(6,(L.cw-L.aw)/2-6));
 if(e.port)return rounded([a,{x:a.x+ox,y:a.y},{x:a.x+ox,y:ch},{x:B.x+L.cw/2-8,y:ch},{x:B.x+L.cw/2-8,y:b.y-12},{x:b.x,y:b.y-12},b]);
 if(LN[e.id])LN[e.id].mid={x:(a.x+ox+b.x-ox)/2,y:ch};
 return rounded([a,{x:a.x+ox,y:a.y},{x:a.x+ox,y:ch},{x:b.x-ox,y:ch},{x:b.x-ox,y:b.y},b],11);}
const KIND={pixels:'Pixels',samples:'Samples',image:'Image',file:'File bytes',any:'Picture'};
function edgeKind(e){const c=Pipe.converter(S,e);if(c)return c.from;let id=e.from,g=0;while(g++<40){const n=node(id);if(!n)return 'any';if(n.type==='in')return 'any';if(n.type==='device')return 'image';const r=Pipe.RANK[n.type];if(r!==undefined)return ['pixels','samples','image','file'][r];const p=Pipe.edgeTo(S,id,0);if(!p)return 'any';id=p.from;}return 'any';}
function drawCables(){
 lanes();ctlLanes();let h='';const cc=ui.fresh;
 for(const e of S.edges){const d=cablePath(e);if(!d)continue;const k=edgeKind(e),hot=ui.dropEdge===e.id,label='Go to '+nameOf(node(otherEnd(e)));
  h+=`<g class="cable k-${k}${e.cut?' cut':''}${hot?' hot':''}${ui.fresh&&(e.from===ui.fresh||e.to===ui.fresh)?' fresh':''}" data-edge="${e.id}"><path class="sh" d="${d}"/><path class="c0" d="${d}" /><path class="c1" d="${d}"/><path class="hit" d="${d}" tabindex="0" role="button" aria-label="${esc(label)}"><title>${esc(ui.open?label:KIND[k])}</title></path></g>`;}
 const loop=Sig.order(S).back;
 let over='';for(const c of S.patch){const p=ctlPath(c);if(!p)continue;const {d,tail}=p,label=`${nameOf(node(c.from))} → ${nameOf(node(c.to))} ${portName(c.port)}`,cls=`cable ctl${loop.has(c.id)?' loop':''}${cc&&(c.from===cc||c.to===cc)?' fresh':''}`,go='Go to '+nameOf(node(otherEnd(c))),b=jack(c.to,'ctl',c.port);
  h+=`<g class="${cls}" data-ctl="${c.id}"><path class="c0" d="${d}"/><path class="c1" d="${d}"/><path class="hit" d="${d}" tabindex="0" role="button" aria-label="${esc(go)}"><title>${esc(ui.open?go:label)}</title></path></g>`;
  over+=`<g class="${cls}" data-tail="${c.id}"><path class="c0" d="${tail}"/><path class="c1" d="${tail}"/><path class="plug" d="M${b.x} ${b.y}h.01"/></g>`;}
 tails().innerHTML=over;
 wires().innerHTML=h;
 document.querySelectorAll('.cmid').forEach(x=>x.remove());
 for(const g of wires().querySelectorAll('[data-ctl].loop')){const p=g.querySelector('.c0'),q=CN[g.dataset.ctl],m=q&&q.mid||p.getPointAtLength(p.getTotalLength()/2),el=document.createElement('button');el.className='cmid loopmark';el.innerHTML=ICON.loop;el.title='Loop: these signals feed each other. The signal arrives here one step late.';el.setAttribute('aria-label',el.title);el.onclick=()=>ctlClick(g.dataset.ctl);el._w={x:m.x,y:m.y};$('cards').append(el);}
 for(const g of wires().querySelectorAll('[data-edge]')){const e=S.edges.find(k=>k.id===g.dataset.edge),p=g.querySelector('.c0'),len=p.getTotalLength(),m=p.getPointAtLength(len/2),c=Pipe.converter(S,e);let el=null;
  if(e.cut){const h=Dmg.cable(p,.6);g.querySelectorAll('.c0,.c1').forEach(x=>x.setAttribute('d',h.d));g.insertAdjacentHTML('beforeend',h.ends);}
  else if(c){el=document.createElement('button');el.className='cmid conv'+(c.mode==='raw'||c.mode==='planar'?' raw':'');const how={decode:'decode',raw:'raw bytes',clean:'in order',planar:'by colour plane'}[c.mode];el.innerHTML=`<b>${KIND[c.from]} → ${KIND[c.to]}</b><span>${how}</span>`;el.title='Converter. '+(c.from==='file'?'Decode opens the file properly. Raw bytes reads the file as if it were pixels.':'In order keeps pixels intact. By colour plane reads them in the wrong grouping.')+' Click to switch.';el.setAttribute('aria-label','Converter '+c.from+' to '+c.to+', reads '+how+'. Switch');el.onclick=()=>{e.conv=c.from==='file'?(c.mode==='raw'?'decode':'raw'):(c.mode==='planar'?'clean':'planar');commit('Converter reads '+({decode:'the file properly',raw:'raw bytes',clean:'in order',planar:'by colour plane'}[e.conv]));};}
  if(el){if(!e.port&&LN[e.id]&&LN[e.id].mid){m.x=LN[e.id].mid.x;m.y=LN[e.id].mid.y;}el._w={x:m.x,y:m.y};$('cards').append(el);}
 }}
function thumbCanvas(src,cls,q=1){const c=document.createElement('canvas');c.className=cls;c.width=150*q;c.height=100*q;const x=c.getContext('2d');x.scale(q,q);if(src){const k=Math.max(150/src.width,100/src.height);x.drawImage(src,(150-src.width*k)/2,(100-src.height*k)/2,src.width*k,src.height*k);}return c;}
function drawBench(){
 relayout();const box=$('cards'),onPath=new Set(chain().flatMap(e=>[e.from,e.to])),keep=new Set();
 /* a broken way: what the picture still reaches stays bright, everything behind the break is dimmed */
 const src=S.nodes.find(k=>k.type==='in').id,reach=new Set([src]);for(let i=0;i<S.nodes.length;i++)S.edges.forEach(e=>{if(!e.cut&&reach.has(e.from))reach.add(e.to);});const whole=onPath.has(src),feeds=new Set(S.edges.map(e=>e.from));
 for(const n of S.nodes){const p=L.pos[n.id],d=damage(n);let el=box.querySelector(`[data-node="${n.id}"]`);const fresh=!el;if(fresh){el=document.createElement('div');el.dataset.node=n.id;box.append(el);}keep.add(el);
  const sock=socksOf(n),I=isI(n),nm=nameOf(n),off=!I&&!(whole?onPath:reach).has(n.id),dt=dmgText(d);
  el._near=undefined;el.className='card'+(I?' inst':'')+(ui.open===n.id?' work':'')+(ui.fresh===n.id?' fresh':'')+(ui.lift===n.id?' lifted':'')+(off?' off':'')+(L.tight?' tight':'')+(L.cw<94?' xs':'')+(ui.over===n.id?' over':'')+(ui.sel===n.id&&!ui.open?' sel':'');
  el.innerHTML=`<div class="part"><div class="nearbox"></div><button class="face" title="${esc(nm+(dt?': '+dt:'')+(off?'. Not connected':'')+'. '+def(n).what)}" aria-label="Lean in to ${esc(nm)}${dt?', '+dt:''}${off?', not connected':''}">${n.type==='in'||n.type==='out'?Art(n.type):Art(n.type,n,1)}</button><span class="scr s-${n.type}"></span></div>
   ${I?`<button class="jack cout" data-jack="cout" title="Out" aria-label="Output of ${esc(nm)}"></button>`:`${n.type!=='in'?`<button class="jack in${Pipe.edgeTo(S,n.id,0)?'':' open'}" data-jack="in" aria-label="Input of ${esc(nm)}"></button>`:''}${n.type!=='out'?`<button class="jack out${feeds.has(n.id)?'':' open'}" data-jack="out" aria-label="Output of ${esc(nm)}"></button>`:''}`}
   ${def(n).b?`<button class="jack b" data-jack="b" title="Second input: picture B" aria-label="Picture B of ${esc(nm)}"><i>B</i></button>`:''}
   ${sock.map(p=>{const c=Sig.into(S,n.id,p),q=socket(n,p),[sx,sy]=q.at,t=`${portName(p)}${c?', from '+nameOf(node(c.from)):''}`;return `<button class="jack ctl${c?' used':''}" data-jack="ctl" data-port="${p}" style="--fx:${sx/600};--fy:${(sy+18)/400}" title="${esc(t)}" aria-label="Control socket ${esc(p)} of ${esc(nm)}${c?', fed by '+esc(nameOf(node(c.from))):', empty'}"><i class="${/^(bit|lag)\d$|^wire/.test(p)?'':'nmd'} ${q.lab||''}">${portName(p)}</i></button>`;}).join('')}
   <span class="nm">${esc(nm)}</span>${n.type==='device'?`<span class="st">by ${esc(n.dev.creator)}</span>`:''}${canRoll(n)?`<button class="die" title="Roll the dice: the damage varies, close to where you hit it" aria-label="Roll the dice for ${esc(nm)}">${ICON.dice}</button>`:''}`;
  if(n.type==='in'||n.type==='out')screen(el,n);if(n.type==='mixer'&&n.p.b)paintCanvases(n,el);
  if(n.p.b){const m=media.find(k=>k.id===n.p.b);if(m){const b=document.createElement('button');b.className='bcard';b.title='Picture B: '+m.name+'. Click to change';b.setAttribute('aria-label',b.title);b.append(thumbCanvas(m.canvas(0,.25),'th'));b.onclick=ev=>{ev.stopPropagation();cycleB(n);};el.append(b);}}
 }
 [...box.children].forEach(c=>{if(c.dataset.node&&!keep.has(c))c.remove();});box.querySelectorAll('.ghostslot').forEach(g=>g.remove());
 if(L.pos.ghost&&!ui.drag){const g=document.createElement('button');g.className='ghostslot';g.innerHTML=Art('sensor')+ICON.plus;g.title='Start with the CCD sensor, or drag any part here from the shelf';g.setAttribute('aria-label',g.title);g.onclick=()=>place('sensor');box.append(g);}
 drawCables();applyCam();
 $('rollAll').disabled=!S.nodes.some(canRoll);$('undo').disabled=!canUndo();$('redo').disabled=!canRedo();report();$('tidy').hidden=isStandard();
 const cm=curMedia();$('projSub').textContent=cm.name+' · '+sizeOf(cm)+(cm.generated?cm.kind==='clip'?' · test clip':' · test picture':'');$('projSub').title=$('projSub').textContent+(cm.W0>cm.w?'. Larger pictures are worked on at 1200 pixels, so the bench stays quick':'');$('projName').textContent=S.based?'based on '+S.based:'';
}
const sizeOf=m=>m.w+' × '+m.h+(m.W0>m.w?`, reduced from ${m.W0} × ${m.H0}`:'');
const dmgText=d=>[d.b?d.b+' burned in':'',d.l?d.l+' live':''].filter(Boolean).join(', ');
function cycleB(n){const l=media.filter(m=>m.id!==S.file||media.length<2),i=l.findIndex(m=>m.id===n.p.b);n.p.b=l[(i+1)%l.length].id;commit('Picture B: '+media.find(m=>m.id===n.p.b).name,{co:'b'+n.id});}

/* ---------- shelf ---------- */
function drawShelf(){
 const compact=ui.open&&$('left').clientHeight<680,up=!compact||ui.shelfUp;$('shelf').classList.toggle('tabsOnly',!up);$('shelf').classList.toggle('over',!!compact&&up);
 $('shelfTabs').innerHTML=Object.entries(SHELVES).map(([k,[t]])=>`<button role="tab" aria-selected="${up&&ui.shelf===k}" data-shelf="${k}">${t}</button>`).join('');
 const row=$('shelfRow'),types=SHELVES[ui.shelf][1];row.innerHTML='';
 if(ui.shelf==='dev'){ui.devices.forEach((d,i)=>row.append(shelfItem('device',d)));const a=document.createElement('div');a.className='devopen';a.innerHTML='<button id="devOpen">Open device file</button>';row.append(a);a.querySelector('button').onclick=askDevice;}
 else types.forEach(t=>row.append(shelfItem(t)));
 if(!SHELVES[ui.shelf])return;}
function shelfItem(t,dev){const b=document.createElement('button'),d=PARTS[t],used=!dev&&ui.shelf==='camera'&&S.nodes.some(n=>n.type===t);b.className='item'+(used?' used':'')+(t==='sensor'&&S.nodes.length===2?' first':'');b.dataset.type=t;b.innerHTML=Art(t,dev?{dev}:null)+`<span>${esc(dev?dev.name:d.name)}</span>`+(dev?`<small>by ${esc(dev.creator)}</small>`:'');b.title=used?d.name+', on the bench. Click to lean in':(dev?'Device by '+dev.creator:d.what);if(used)b.setAttribute('aria-label',b.title);b._dev=dev;return b;}
$('shelfTabs').addEventListener('click',e=>{const b=e.target.closest('[data-shelf]');if(!b)return;const compact=$('shelf').classList.contains('over')||$('shelf').classList.contains('tabsOnly');ui.shelfUp=compact?!(ui.shelfUp&&ui.shelf===b.dataset.shelf):true;ui.shelf=b.dataset.shelf;drawShelf();$('shelfTabs').querySelector(`[data-shelf="${ui.shelf}"]`).focus();});

/* ---------- pointer: one drag helper for everything ---------- */
function drag(e,{start,move,end,click,cancel},what=true){const x0=e.clientX,y0=e.clientY;let on=false;ui.dragging=what;const mv=ev=>{if(!on&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<5)return;if(!on){on=true;start&&start(ev);}move&&move(ev);},up=ev=>{off();ui.dragging=false;if(on)end&&end(ev);else if(ev.type==='pointerup')click&&click(ev);else cancel&&cancel(ev);},off=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);};addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);}
function ghost(html,ev,cls=''){const g=$('ghost');if(html!==null){g.innerHTML=html;g.className=cls;g.hidden=false;}if(ev){g.style.left=ev.clientX+'px';g.style.top=ev.clientY+'px';}}
const inside=(el,ev)=>{const r=el.getBoundingClientRect();return ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom;};
const benchPt=ev=>{const r=$('bench').getBoundingClientRect();return {x:(ev.clientX-r.left-cam.x)/cam.k,y:(ev.clientY-r.top-cam.y)/cam.k};};
/* near the edge of the window the bench slides along with what you are pulling */
function autopan(mv){let ev=null,on=true;(function f(){if(!on)return;if(ev&&zoomed()&&!flight){const r=$('bench').getBoundingClientRect(),m=22,dx=ev.clientX<r.left+m?1:ev.clientX>r.right-m?-1:0,dy=ev.clientY<r.top+m?1:ev.clientY>r.bottom-m?-1:0;if((dx||dy)&&inside($('left'),ev)){panBy(dx*10,dy*10);mv(ev);}}requestAnimationFrame(f);})();return {at(e){ev=e;},stop(){on=false;if(zoomed())settle();}};}
function nearestEdge(ev,max=1e9){const p=benchPt(ev);let best=null,bd=max/cam.k;for(const g of wires().querySelectorAll('[data-edge]')){const c=g.querySelector('.c0');const l=c.getTotalLength();for(let i=0;i<=16;i++){const q=c.getPointAtLength(l*i/16),d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;best=g.dataset.edge;}}}return best;}
const setHot=id=>{if(ui.dropEdge===id)return;ui.dropEdge=id;wires().querySelectorAll('[data-edge]').forEach(g=>g.classList.toggle('hot',g.dataset.edge===id));};
const cardAt=ev=>{const el=document.elementsFromPoint(ev.clientX,ev.clientY).map(x=>x.closest&&x.closest('[data-node]')).find(Boolean);return el&&node(el.dataset.node);};
$('shelfRow').addEventListener('pointerdown',e=>{const b=e.target.closest('.item');if(!b||e.button)return;const t=b.dataset.type,I=PARTS[t].g==='inst',used=b.classList.contains('used'),dev=b._dev,artHtml=Art(t,dev?{dev}:null);if(used)return;const cp=PARTS[t].st>=0;b._drag=false;
 drag(e,{start(ev){b._drag=true;b.classList.add('lifted');ui.drag=t;ghost(artHtml+'<span></span>',ev);if(I)document.body.classList.add('ctlIn');if(!I&&(ui.open||zoomed())){ui.open=null;drawFiles();drawBench();fly(home,200);}else drawBench();},
  move(ev){ghost(null,ev);const lab=$('ghost').lastChild,over=inside($('bench'),ev);let txt='';
   if(I){const s=over?sockAt(ev):null;markSock(s);txt=s?portName(s.port):'';}
   else if(over)setHot(cp?(landing(t)||{}).id:nearestEdge(ev));else setHot(null);lab.textContent=txt;},
  end(ev){$('ghost').hidden=true;b.classList.remove('lifted');document.body.classList.remove('ctlIn');const hot=ui.dropEdge;ui.drag=null;ui.dropEdge=null;setTimeout(()=>b._drag=false,0);if(ev.type==='pointercancel'||!inside($('bench'),ev)){drawBench();return;}
   if(I){const s=sockAt(ev);placeInst(t,s,spotAt(ev));}else place(t,hot,dev);}});});
/* a click puts an instrument on the bench; with a part in front of you it goes into its next free socket */
$('shelfRow').addEventListener('click',e=>{const b=e.target.closest('.item');if(!b||b._drag)return;const t=b.dataset.type;
 if(PARTS[t].g==='inst'){const o=ui.open&&node(ui.open),p=o&&socksOf(o).find(k=>!Sig.into(S,o.id,k));placeInst(t,p?{n:o,port:p}:null);return;}
 place(t,null,b._dev);});
/* which control socket is meant: the one under the pointer, else the nearest free one of the part under it */
function sockAt(ev,not){const j=document.elementsFromPoint(ev.clientX,ev.clientY).map(x=>x.closest&&x.closest('.jack.ctl')).find(Boolean);if(j)return {n:node(j.closest('[data-node]').dataset.node),port:j.dataset.port};
 const n=cardAt(ev),l=n&&socksOf(n);if(!n||!l.length)return null;const m=benchPt(ev),free=l.filter(p=>!Sig.into(S,n.id,p)||Sig.into(S,n.id,p)===not),dist=p=>{const q=jack(n.id,'ctl',p);return Math.hypot(q.x-m.x,q.y-m.y);};const port=(free.length?free:l).slice().sort((a,b)=>dist(a)-dist(b))[0];return {n,port};}
const markSock=s=>document.querySelectorAll('.jack.ctl').forEach(j=>j.classList.toggle('hot',!!s&&j.dataset.port===s.port&&j.closest('[data-node]').dataset.node===s.n.id));
const spotAt=ev=>{const p=benchPt(ev);let r=0;for(let i=1;i<L.rI;i++)if(p.y>L.rowEnd[i-1])r=i;return {at:clamp(p.x/L.W,0,1),ar:r};};

/* cards: open, drag onto a cable or back to the shelf; jacks: drag cables */
$('cards').addEventListener('pointerdown',e=>{
 if(e.button)return;const card=e.target.closest('[data-node]');if(!card)return;const n=node(card.dataset.node),j=e.target.closest('[data-jack]');
 if(j){e.preventDefault();const kind=j.dataset.jack;if(kind==='cout'){pullCtl(e,{from:n.id});return;}if(kind==='ctl'){const c=Sig.into(S,n.id,j.dataset.port);pullCtl(e,c?{from:c.from,old:c}:{to:n.id,port:j.dataset.port});return;}if(kind==='out')pullCable(e,{from:n.id});else{const port=kind==='b'?1:0,old=Pipe.edgeTo(S,n.id,port);if(old)pullCable(e,{from:old.from,edge:old});else pullCable(e,{to:n.id,port});}return;}
 if(!e.target.closest('.face,.nm')||n.type==='in'||n.type==='out')return;carry(e,n,card);});
/* a part in the hand: the view steps back so you can see where it can go */
function carry(e,n,card){
 drag(e,{start(ev){ui.drag=n.type;ui.lift=n.id;card.classList.add('lifted');if(zoomed()){ui.open=null;ui.shelfUp=false;drawShelf();document.body.classList.remove('opened');drawFiles();drawBench();fly(home,200);}ghost(Art(n.type,n)+'<span></span>',ev);$('shelf').classList.add('receive');},
  move(ev){ghost(null,ev);const sh=inside($('shelf'),ev);const e2=sh||isI(n)?null:nearestEdge(ev,46),ed=S.edges.find(k=>k.id===e2);setHot(ed&&ed.from!==n.id&&ed.to!==n.id?e2:null);},
  end(ev){$('ghost').hidden=true;ui.lift=null;document.querySelectorAll('.lifted').forEach(x=>x.classList.remove('lifted'));card._moved=true;setTimeout(()=>card._moved=false,0);$('shelf').classList.remove('receive');const h=ui.dropEdge;ui.drag=null;ui.dropEdge=null;if(inside($('shelf'),ev))removePart(n.id);else if(isI(n)&&inside($('bench'),ev)){Object.assign(n,spotAt(ev));commit('Moved '+nameOf(n),{co:'mv'+n.id});drawBench();}else if(h)movePart(n.id,h);else drawBench();}});}
$('cards').addEventListener('click',e=>{const card=e.target.closest('[data-node]');if(!card||card._moved||ui.sliced)return;const n=node(card.dataset.node);if(!n)return;
 const j=e.target.closest('[data-jack]');if(j){if(e.detail&&ui.open===n.id&&j.dataset.jack!=='ctl'){const k=j.dataset.jack,c=k==='cout'?S.patch.find(q=>q.from===n.id):k==='out'?S.edges.find(q=>q.from===n.id):Pipe.edgeTo(S,n.id,k==='b'?1:0);if(c){openPart(c.from===n.id?c.to:c.from);return;}}if(j.dataset.jack==='ctl'){if(e.detail===0&&ui.kctl){const f=ui.kctl;ui.kctl=null;document.body.classList.remove('keyIn');$('toast').hidden=true;connectCtl(f,n.id,j.dataset.port);}else patchMenu(n,j.dataset.port);}else if(j.dataset.jack==='cout'){if(e.detail===0){ui.kctl=n.id;document.body.classList.add('keyIn');toast('Cable from '+nameOf(n)+'. Tab to a control socket and press Enter. Escape cancels.');}}else if(e.detail===0)jackKey(n,j.dataset.jack);else if(j.dataset.jack==='b'&&!n.p.b&&!Pipe.edgeTo(S,n.id,1)){n.p.b=secondPicture();commit('Picture B on '+nameOf(n));}return;}
 if(e.target.closest('.die')){roll(n.id);return;}
 if(ui.open===n.id)return;openPart(n.id,e.detail===0);});
/* a control cable in the hand */
function pullCtl(e,o){const p=document.createElementNS('http://www.w3.org/2000/svg','path'),p2=p.cloneNode();p.setAttribute('class','pullc');p2.setAttribute('class','pullc2');let tgt=null;const ap=autopan(ev=>H.move(ev)),lab=$('ghost');
 const H={start(ev){if(o.old){const g=wires().querySelector(`[data-ctl="${o.old.id}"]`);if(g)g.style.opacity=.15;}tails().append(p,p2);document.body.classList.add('pulling',o.from?'ctlIn':'ctlOut');ghost('<span></span>',ev,'lab');},
  move(ev){ap.at(ev);const m=benchPt(ev),a=o.from?jack(o.from,'cout'):jack(o.to,'ctl',o.port),s=Math.max(10,70-Math.hypot(m.x-a.x,m.y-a.y)*cam.k*.2)/cam.k,d=`M${a.x} ${a.y}C${a.x+(m.x-a.x)*.25} ${a.y+s} ${a.x+(m.x-a.x)*.75} ${m.y+s} ${m.x} ${m.y}`;p.setAttribute('d',d);p2.setAttribute('d',d);
   if(o.from){tgt=sockAt(ev,o.old);markSock(tgt);}else{const n=cardAt(ev);tgt=n&&isI(n)?{n}:null;}document.querySelectorAll('.card').forEach(c=>c.classList.toggle('over',!!tgt&&c.dataset.node===tgt.n.id));ghost(null,ev);lab.lastChild.textContent=tgt&&tgt.port?portName(tgt.port):'';},
  end(ev){ui.sliced=true;setTimeout(()=>ui.sliced=false,0);ap.stop();p.remove();p2.remove();lab.hidden=true;document.body.classList.remove('pulling','ctlIn','ctlOut');const pc=ev.type==='pointercancel';if(!tgt||pc){if(o.old&&!pc)unpatch([o.old.id]);else drawBench();return;}
   if(o.from){if(o.old){if(o.old.to===tgt.n.id&&o.old.port===tgt.port){drawBench();return;}S.patch=S.patch.filter(c=>c!==o.old);}connectCtl(o.from,tgt.n.id,tgt.port);}else connectCtl(tgt.n.id,o.to,o.port);},
  click(){ap.stop();}};drag(e,H);}
/* a click on a control socket: pick what feeds it, without leaving the part */
function patchMenu(n,port){closePatch();const c=Sig.into(S,n.id,port),q=jack(n.id,'ctl',port),el=document.createElement('div');el.id='patchMenu';el.setAttribute('role','menu');el.setAttribute('aria-label',`What feeds ${nameOf(n)} ${port}`);
 el.innerHTML=`<b>${esc(portName(port))}</b>`+insts().map(k=>`<button role="menuitem" data-src="${k.id}" ${c&&c.from===k.id?'aria-current="true"':''}>${Art(k.type,k)}<span>${esc(nameOf(k))}</span></button>`).join('')+SHELVES.inst[1].map(t=>`<button role="menuitem" data-new="${t}" title="New ${PARTS[t].name.toLowerCase()}" class="${insts().length&&t==='osc'?'sep':''}">${Art(t)}<span>${ICON.plus}${PARTS[t].name}</span></button>`).join('')+(c?`<button role="menuitem" data-un class="sep"><span>${ICON.x}Unplug</span></button>`:'');
 $('bench').append(el);const x=q.x*cam.k+cam.x,y=q.y*cam.k+cam.y;el.style.left=clamp(x-el.offsetWidth/2,6,L.W-el.offsetWidth-6)+'px';el.style.top=clamp(y+14,6,Math.max(6,L.H-el.offsetHeight-6))+'px';
 el.onclick=e=>{const b=e.target.closest('button');if(!b)return;closePatch();if(b.dataset.src)connectCtl(b.dataset.src,n.id,port);else if(b.dataset.new)placeInst(b.dataset.new,{n,port});else unpatch([c.id]);refocus();};
 const refocus=()=>{const j=$('cards').querySelector(`[data-node="${n.id}"] .jack[data-port="${port}"]`);j&&j.focus({preventScroll:true});};
 el.onkeydown=e=>{const l=[...el.querySelectorAll('button')],i=l.indexOf(document.activeElement),d={ArrowDown:1,ArrowUp:-1}[e.key];if(d){e.preventDefault();e.stopPropagation();l[(i+d+l.length)%l.length].focus();}if(e.key==='Escape'){e.stopPropagation();closePatch();refocus();}};(el.querySelector('[aria-current]')||el.querySelector('button')).focus({preventScroll:true});}
const closePatch=()=>{const m=$('patchMenu');if(m)m.remove();};
addEventListener('pointerdown',e=>{if(!e.target.closest('#patchMenu'))closePatch();},true);
function jackKey(n,k){if(k==='out'){ui.kcable=n.id;toast('Cable from '+nameOf(n)+'. Tab to an input and press Enter. Escape cancels.');}else if(ui.kcable){const f=ui.kcable;ui.kcable=null;connect(f,n.id,k==='b'?1:0);}else toast('Start at an output: press Enter on it, then on this input.');}
function pullCable(e,o){const svg=wires(),p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('class','pull');let old=null;const mv=ev=>H.move(ev),ap=autopan(mv);
 const H={start(){if(o.edge){old=svg.querySelector(`[data-edge="${o.edge.id}"]`);old&&(old.style.opacity=.15);document.querySelectorAll('.cmid').forEach(m=>m.style.visibility='hidden');}svg.append(p);document.body.classList.add('pulling',o.from?'toIn':'toOut');},
  move(ev){ap.at(ev);const m=benchPt(ev),a=o.from?jack(o.from,'out'):jack(o.to,o.port?'b':'in'),D=Math.hypot(m.x-a.x,m.y-a.y),s=Math.max(12,90-D*cam.k*.22)/cam.k;p.setAttribute('d',`M${a.x} ${a.y}C${a.x+(m.x-a.x)*.25} ${a.y+s} ${a.x+(m.x-a.x)*.75} ${m.y+s} ${m.x} ${m.y}`);const n=cardAt(ev);ui.over=n&&!isI(n)&&n.id!==(o.from||o.to)&&(o.from?n.type!=='in':n.type!=='out')?n.id:null;document.querySelectorAll('.card').forEach(c=>c.classList.toggle('over',c.dataset.node===ui.over));},
  end(ev){ui.sliced=true;setTimeout(()=>ui.sliced=false,0);ap.stop();p.remove();document.body.classList.remove('pulling','toIn','toOut');const id=ui.over;ui.over=null;if(!id){if(o.edge&&ev.type!=='pointercancel')unplug(o.edge);else drawBench();return;}
   if(o.from){const j=document.elementsFromPoint(ev.clientX,ev.clientY).find(x=>x.dataset&&x.dataset.jack==='b');const port=j?1:0;if(o.edge&&o.edge.to===id&&(o.edge.port||0)===port){o.edge.cut=false;commit('Replugged cable');drawBench();return;}if(o.edge)S.edges=S.edges.filter(k=>k!==o.edge);connect(o.from,id,port);}else connect(id,o.to,o.port);drawBench();},
  click(){ap.stop();}};drag(e,H);}
/* A cable is the way to the part at its other end; from the whole bench, to the part it leads into. Pulling it unplugs it */
const otherEnd=c=>c.from===ui.open?c.to:c.to===ui.open?c.from:c.to;
const cableClick=e=>openPart(otherEnd(e));
function ctlClick(id){const c=S.patch.find(k=>k.id===id);if(c)openPart(otherEnd(c));}
$('cables').addEventListener('click',e=>{if(ui.sliced)return;const ct=e.target.closest('[data-ctl]'),g=e.target.closest('[data-edge]');if(ct)ctlClick(ct.dataset.ctl);else if(g)cableClick(S.edges.find(k=>k.id===g.dataset.edge));});
$('cables').addEventListener('keydown',e=>{const ct=e.target.closest('[data-ctl]'),g=e.target.closest('[data-edge]'),go=e.key==='Enter'||e.key===' ';if(ct&&(go||e.key==='Delete'||e.key==='Backspace')){e.preventDefault();e.stopPropagation();if(go)ctlClick(ct.dataset.ctl);else unpatch([ct.dataset.ctl]);return;}if(g&&(go||e.key==='Delete'||e.key==='Backspace')){e.preventDefault();e.stopPropagation();const c=S.edges.find(k=>k.id===g.dataset.edge);if(go)cableClick(c);else unplug(c);}});
function pan(e,click){let x=e.clientX,y=e.clientY;drag(e,{start(){ui.sliced=true;document.body.classList.add('panning');},move(ev){panBy(ev.clientX-x,ev.clientY-y);x=ev.clientX;y=ev.clientY;},end(){document.body.classList.remove('panning');setTimeout(()=>ui.sliced=false,0);settle();},click});}
/* Option-drag or the middle button moves the bench from anywhere, also on top of a part */
$('bench').addEventListener('pointerdown',e=>{const hands=e.target.closest('#files,.cmid,.ghostslot,#patchMenu');if(e.button===1||(e.button===0&&e.altKey&&!hands)){e.preventDefault();e.stopPropagation();pan(e);}},true);
/* on the bare bench a drag moves the bench, a click steps back */
$('bench').addEventListener('pointerdown',e=>{if(e.button||e.target.closest('#files,.cmid,.ghostslot,#patchMenu,[data-node]'))return;const cable=e.target.closest('.cable');
 /* with the whole camera in view a cable can be taken by the plug anywhere along it */
 if(cable&&!ui.open&&!zoomed()){const c=S.patch.find(k=>k.id===cable.dataset.ctl),x=S.edges.find(k=>k.id===cable.dataset.edge);if(c)pullCtl(e,{from:c.from,old:c});else if(x)pullCable(e,{from:x.from,edge:x});return;}
 pan(e,()=>{if(cable)return;if(zoomed()||ui.open)closePart();else if(ui.sel){ui.sel=null;drawBench();if(needStages())refresh();}});});
/* two fingers move the bench, a pinch zooms, and on a dial two fingers turn it.
   What a movement is for is decided where it starts, so the bench does not stop when a dial passes under the pointer */
const benchXY=e=>{const r=$('bench').getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};let pinch=null;
let swipe=null,dialT,dialEnd=null;
const flushDial=()=>{clearTimeout(dialT);const f=dialEnd;dialEnd=null;f&&f();};
function swipeStart(e){const d=e.target.closest('[data-h="dial"]'),h=d&&d.closest('.board')._dial;if(h){const t=h(d);Mac.send({do:'glide',on:false});return {turn:t,v:t.get()};}
 const f=e.target.closest('#files,#patchMenu');return {list:!!f&&(f.scrollHeight>f.clientHeight+2||f.scrollWidth>f.clientWidth+2&&Math.abs(e.deltaX)>=Math.abs(e.deltaY))};}
$('bench').addEventListener('wheel',e=>{const now=performance.now();if(!swipe||now-swipe.at>250)swipe=swipeStart(e);swipe.at=now;if(swipe.list)return;e.preventDefault();if(pinch)return;
 const u=e.deltaMode===1?16:e.deltaMode===2?200:1,dx=e.deltaX*u,dy=e.deltaY*u,t=swipe.turn;if(!t){panBy(-dx,-dy);settle();return;}
 /* fingers up or right turn it up, whichever way the Mac scrolls */
 const up=(e.webkitDirectionInvertedFromDevice?1:-1)*(e.shiftKey&&!dy?dx:dy-dx);swipe.v=clamp(swipe.v+up*(t.max-t.min)/(e.shiftKey?1100:260),t.min,t.max);t.set(swipe.v);
 const to=swipe.v,end=()=>t.set(to,'turn');dialEnd=end;clearTimeout(dialT);dialT=setTimeout(function f(){if(ui.dragging){dialT=setTimeout(f,300);return;}flushDial();},300);},{passive:false});
['gesturestart','gesturechange','gestureend'].forEach(t=>addEventListener(t,e=>{e.preventDefault();if(t==='gesturestart'){const c=e.target.closest;pinch=c&&e.target.closest('#bench')?{s:1}:c&&e.target.closest('#stage')&&ui.view!=='hex'?{s:1,pic:spotOf(...stageXY(e))}:null;}else if(t==='gesturechange'&&pinch){pinch.pic?zoomPic(e.scale/pinch.s,...stageXY(e),pinch.pic):zoomAt(e.scale/pinch.s,...benchXY(e));pinch.s=e.scale;}else if(t==='gestureend')pinch=null;},{passive:false}));
$('bench').addEventListener('scroll',()=>{$('bench').scrollLeft=$('bench').scrollTop=0;});
/* tabbing to a part outside the view brings it into view */
$('cards').addEventListener('focusin',e=>{const c=e.target.closest('[data-node]');if(!c||!zoomed()||flight||ui.dragging||c.dataset.node===ui.open||!e.target.matches(':focus-visible'))return;const p=L.pos[c.dataset.node],x=p.x*cam.k+cam.x,y=p.y*cam.k+cam.y;if(x<40||x>L.W-40||y<40||y>L.H-40){const t=clampCam({k:cam.k,x:L.W/2-p.x*cam.k,y:L.H/2-p.y*cam.k});fly(t,260,()=>{ui.manual=true;});}});
const zoomMid=f=>{if(document.body.classList.contains('bigpic')){zoomPic(f);return;}const p=ui.open&&L.pos[ui.open];zoomAt(f,p?p.x*cam.k+cam.x:L.W/2,p?p.y*cam.k+cam.y:L.H/2);};
const stagesFor=()=>{if(ui.view==='damage'||ui.view==='hex'||(ui.open&&needStages()&&!(result&&result.trace&&result.trace.id===ui.open)))refresh();};
function openPart(id,key){if(!node(id))return;ui.open=id;ui.sel=id;ui.shelfUp=false;ui.tool='needle';ui.manual=false;$('bench').classList.add('flying');drawAll();fly(framing,280,()=>{if(key||document.activeElement===document.body&&ui.keyed){const b=$('cards').querySelector('.work .board [tabindex="0"]');b&&b.focus({preventScroll:true});}});stagesFor();}
function redrawPart(){const c=ui.open&&$('cards').querySelector('.work .nearbox'),n=node(ui.open);if(c&&n){paintBoard(c,n);afterRender();}}

/* ---------- rendering the picture ---------- */
let running=false,want=null,lastShown=null,lastGood=new Map(),result=null,clip={sig:'',out:[]},bg=0,renderMs=0;
let job=null;
/* a newer change makes a full picture that is still being worked out pointless; previews while you drag are finished */
function refresh(quick){want={quick:!!quick};if(job&&!job.quick)Render.stop('front',job.id);if(!running)loop();}
async function loop(){running=true;while(want){const w=want;want=null;try{await render(w.quick);}catch(e){console.error(e);}}running=false;}
/* what is needed besides the picture: the bytes around a part, their trace on its screen, the damage view */
const lookAt=()=>{if(!needStages())return null;const o=ui.open&&node(ui.open),n=inspected(),id=n&&n.type!=='in'&&n.type!=='out'?n.id:null;return {trace:o&&/^(fx|tool)$/.test(def(o).g)?o.id:null,whole:!!o&&(o.type==='waveform'||o.type==='hex'),n:o&&o.type==='hex'?128:272,map:ui.view==='damage'?{id,style:ui.dmg,theme:document.documentElement.dataset.theme}:null,nodes:ui.view==='hex'&&id?[id]:[],all:ui.view==='hex'};};
async function render(quick){
 const m=curMedia(),s=clone(S),t0=performance.now(),fr=ui.frame,isClip=m.kind==='clip',sig=JSON.stringify(s);
 if(isClip&&!quick&&clip.sig!==sig){clip={sig,out:[]};bg++;}
 let r=isClip&&!quick&&!needStages()&&clip.out[fr];
 if(!r){const look=lookAt(),p=Render.run('front',s,fr,quick?.5:1,look);job={id:p.id,quick};if(!quick&&!isClip)ui.busyT=setTimeout(()=>{$('busy').textContent='Exposing…';$('busy').hidden=false;},260);r=await p;job=null;clearTimeout(ui.busyT);if(r.stopped)return;r.frame=fr;}
 $('busy').hidden=!quick;if(quick)$('busy').textContent='½ size';
 renderMs=Math.round(performance.now()-t0);result=r;
 if(isClip&&!quick&&!clip.out[fr]&&clip.sig===sig)clip.out[fr]={ok:r.ok,kind:r.kind,msg:r.msg,node:r.node,canvas:r.canvas,frame:fr};
 if(r.ok&&!isClip&&!quick)lastGood.set(m.id,r.canvas);
 if(want&&!want.quick&&s.file!==S.file)return;
 show();afterRender();if(!quick){pictured(sig,()=>thumbCanvas(lastShown,'th'),!r.ok,isClip?null:r.ok?m.id+r.sum:'x'+r.kind+r.node);drawOutThumb();if(isClip)background(sig,s);else if(m.series)strip(s);}}
const needStages=()=>ui.view==='damage'||ui.view==='hex'||!!(ui.open&&node(ui.open)&&/^(fx|tool)$/.test(PARTS[node(ui.open).type].g));
async function background(sig,s){const me=++bg,m=curMedia();for(let i=0;i<m.frames;i++){if(me!==bg||clip.sig!==sig)return;if(clip.out[i])continue;const r=await Render.run('back',s,i,1);if(me!==bg||clip.sig!==sig)return;clip.out[i]={ok:r.ok,kind:r.kind,msg:r.msg,node:r.node,canvas:r.canvas,frame:i};if(i%4===3||i===m.frames-1||!r.ok)drawTransport();}drawTransport();}
function frozen(f){for(let i=f-1;i>=0;i--)if(clip.out[i]&&clip.out[i].ok)return clip.out[i];return null;}
function show(){
 const r=result,m=curMedia();if(!r)return;let src=r.canvas,from=null;if(!r.ok){if(m.kind==='clip'){const z=frozen(ui.frame);src=z?z.canvas:m.canvas(0,1);from=z?z.frame:null;}else src=lastGood.get(m.id)||m.canvas(0,1);}
 lastShown=src;window.firstPicture=window.firstPicture||performance.now();updateWaves();const pic=$('pic'),v=ui.view,dam=v==='damage'&&r.map;
 $('views').querySelectorAll('button').forEach(b=>{b.setAttribute('role','tab');b.setAttribute('aria-selected',b.dataset.view===v);});
 $('hexView').hidden=v!=='hex';$('frame').hidden=v==='hex';$('cmpWith').hidden=v!=='compare';$('dmgStyle').hidden=v!=='damage';
 const draw=(c,s)=>{c.width=s.width;c.height=s.height;c.getContext('2d').drawImage(s,0,0);};
 if(dam&&dam.canvas)draw(pic,dam.canvas);else draw(pic,src);
 pic.setAttribute('role','img');pic.setAttribute('aria-label',r.ok?'Result picture':'Last readable picture');fit(pic.width/pic.height);
 $('picB').hidden=$('wipe').hidden=v!=='compare';document.querySelectorAll('.tagL,.tagR').forEach(t=>t.hidden=v!=='compare'&&v!=='damage');
 document.body.classList.toggle('numbers',v==='compare');if(v==='compare')compare();if(v==='damage'){document.querySelector('.tagL').textContent=dam?mapText(dam):'';document.querySelector('.tagR').hidden=true;}
 if(v==='hex')hexDump(r);
 const f=$('fault'),h=$('hatch');h.hidden=r.ok||v==='hex';f.hidden=r.ok;document.body.classList.toggle('unreadable',!r.ok);
 if(!r.ok){const clipm=m.kind==='clip',nm=r.node&&(typeof r.node==='string'?nameOf(node(r.node)):null),sig0=r.kind==='nosignal';let title,why;
  if(sig0){const t=node(r.node.to),fr=node(r.node.from);title='No signal';why=fr?`The cable between ${nameOf(fr)} and ${nameOf(t)} is cut.`:`Nothing is plugged into ${nameOf(t)}.`;}else{title=clipm?`Frame ${ui.frame+1} is unreadable`:'Picture is unreadable';why=(nm?nm+': ':'')+r.msg;}
  const held=clipm?(from!=null?`Frozen on frame ${from+1}.`:'No earlier frame is readable, so the source frame is shown.'):'Showing its last readable state.';
  f.innerHTML=`${ICON.bad}<div><b>${esc(title)}</b><span>${esc(why)} ${esc(held)}</span></div><button data-f="back">Step back</button>${sig0?'<button data-f="fix">Reconnect</button>':'<button data-f="hex">See the bytes</button>'}`;
  f.onclick=e=>{const k=e.target.dataset.f;if(k==='back')undo();if(k==='hex')setView('hex');if(k==='fix'){S.edges.forEach(x=>x.cut=false);if(!chain()[0]||node(chain()[0].from).type!=='in')tidy();else commit('Reconnected');}};}
 histogram(src);}
function drawOutThumb(){for(const t of ['out','in']){const n=S.nodes.find(k=>k.type===t),el=$('cards').querySelector(`[data-node="${n.id}"]`);if(el)screen(el,n);}}
async function compare(){const c=$('picB'),tok=ui.ctok=(ui.ctok||0)+1;const list=V.order.filter(k=>k!==V.cur||dirty());$('cmpWith').innerHTML='<option value="orig">with source picture</option>'+list.map(k=>`<option value="${k}">with ${V.order.indexOf(k)+1}: ${esc(V.nodes[k].label)}</option>`).join('');if(ui.cmp!=='orig'&&!list.includes(ui.cmp))ui.cmp='orig';$('cmpWith').value=ui.cmp;let src=curMedia().canvas(ui.frame,1);if(ui.cmp!=='orig'){const s=JSON.parse(V.nodes[ui.cmp].s);const r=await Render.run('back',s,Math.min(ui.frame,media.find(m=>m.id===s.file).frames-1),1);if(tok!==ui.ctok)return;if(r.ok)src=r.canvas;}
 c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);document.querySelector('.tagL').textContent=ui.cmp==='orig'?'Source':'Variant '+(V.order.indexOf(ui.cmp)+1);document.querySelector('.tagR').textContent='Now';setWipe(ui.wipe);}
/* zoomed in, the divider waits at the edge of what you see */
function setWipe(v){ui.wipe=clamp(v,0,1);const w=clamp(ui.wipe,look.l,look.r);$('picB').style.clipPath=`inset(0 ${100-w*100}% 0 0)`;$('wipe').style.left=w*100+'%';$('wipe').setAttribute('aria-valuenow',Math.round(w*100));}
$('wipe').addEventListener('pointerdown',e=>{const r=$('frame').getBoundingClientRect(),m=ev=>setWipe((ev.clientX-r.left)/r.width);drag(e,{move:m});});$('wipe').onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setWipe(ui.wipe+(e.key==='ArrowLeft'?-.05:.05));}};$('cmpWith').onchange=e=>{ui.cmp=e.target.value;compare();};
const inspected=()=>node(ui.peek)||node(ui.open)||node(ui.sel)||null;
function pair(r){let n=inspected();if(n&&(n.type==='in'||n.type==='out'))n=null;let a,b;if(n&&r.stages&&r.stages[n.id]){a=r.stages[n.id].before;b=r.stages[n.id].after;}else{a=r.src;b=r.out;n=null;}if(!a||!b)return {n};if(a.kind!=='file'&&b.kind==='file'){try{a=Pipe.encode(a);}catch(e){}}return {n,a,b};}
function mapText(m){const who=m.id?nameOf(node(m.id)):'Whole camera';ui.dmText=who+': '+(!m.canvas?'no data':m.unit==='pixels'?(m.cnt/m.N*100).toFixed(1)+' % of pixels changed':(m.cnt/m.N*100).toFixed(1)+' % of the file changed, '+m.cnt.toLocaleString('en')+' of '+m.N.toLocaleString('en')+' bytes');return ui.dmText;}
/* two ways to look at the damage; stays as you left it */
$('dmgStyle').onclick=e=>{const b=e.target.closest('[data-dmg]');if(!b)return;ui.dmg=b.dataset.dmg;$('dmgStyle').querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed',k===b));refresh();};
function hexDump(r){const {n,a,b}=pair(r),el=$('hexView'),of=n?n.id:'';if(!ui.peek&&ui.hexOf!==of){ui.hexOf=of;ui.hexAt=null;}if(!r.stages&&r.kind!=='nosignal')return;if(!b){el.innerHTML='<p>No bytes arrive here. Reconnect the cable first.</p>';return;}const A=a.bytes,B=b.bytes,cols=el.clientWidth>470?16:8,rows=Math.max(4,Math.floor((el.clientHeight-54)/18)),pg=cols*rows;/* starts where something was changed */if(ui.hexAt===null){let i=0;while(i<B.length&&A[i]===B[i])i++;ui.hexAt=i<B.length?i:0;if(i>=B.length)ui.hexOf=null;}ui.hexAt=clamp(ui.hexAt,0,Math.max(0,B.length-1));const s=ui.hexAt-ui.hexAt%cols;let t='';for(let y=0;y<rows;y++){const o=s+y*cols;if(o>=B.length)break;t+=`<div><i>${o.toString(16).padStart(6,'0')}</i>`;for(let x=0;x<cols&&o+x<B.length;x++){const v=B[o+x];t+=`<b${ui.hit&&ui.hit(A[o+x])?' class="al"':A[o+x]!==v?' class="ch" title="was '+(A[o+x]===undefined?'nothing':A[o+x].toString(16).padStart(2,'0'))+'"':''}>${v.toString(16).padStart(2,'0')}</b>`;}t+='</div>';}
 el.innerHTML=`<div class="hx"><span>${esc(n?'After '+nameOf(n):'Output')} · ${b.kind==='file'?'file':'pixel'} bytes · ${B.length.toLocaleString('en')}</span><span class="grow"></span><button data-h="0">Start</button><button data-h="-">Previous</button><button data-h="+">Next</button><button data-h="n">Next change</button></div><div class="hxg">${t}</div>`;
 el.onclick=e=>{const k=e.target.dataset.h;if(!k)return;if(k==='0')ui.hexAt=0;if(k==='+')ui.hexAt=s+pg;if(k==='-')ui.hexAt=Math.max(0,s-pg);if(k==='n'){let i=s+pg;for(;i<B.length&&A[i]===B[i];i++);if(i<B.length)ui.hexAt=i;else{i=0;for(;i<B.length&&A[i]===B[i];i++);if(i<B.length)ui.hexAt=i;else toast('No changed bytes here.');}}hexDump(r);};}
function histogram(src){const c=$('hist');c.hidden=!ui.hist||ui.view==='hex';if(c.hidden)return;const t=thumbCanvas(src,''),d=t.getContext('2d').getImageData(0,0,150,100).data,H=[new Float32Array(64),new Float32Array(64),new Float32Array(64)];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)H[k][d[i+k]>>2]++;const x=c.getContext('2d');x.clearRect(0,0,256,70);const mx=Math.max(...H.map(h=>[...h].sort((a,b)=>b-a)[3]));['#ff5a48','#54d27a','#5b9bff'].forEach((col,k)=>{x.strokeStyle=col;x.lineWidth=1.500;x.beginPath();for(let i=0;i<64;i++)x[i?'lineTo':'moveTo'](i*4+2,68-Math.min(1,H[k][i]/mx)*62);x.stroke();});}
function setView(v){if(v==='hex'&&ui.view!=='hex')ui.hexOf=null;ui.view=v;refresh();if(result)show();}
$('views').onclick=e=>{const b=e.target.closest('[data-view]');if(b)setView(b.dataset.view);};

/* ---------- transport: shutter, series, timeline ---------- */
function drawTransport(){
 const m=curMedia(),el=$('transport'),live=S.nodes.some(n=>damage(n).l);
 {const b=$('shutter');b.hidden=!live;}
 if(m.kind==='clip'){const bad=clip.out.filter(o=>o&&!o.ok).length,done=clip.out.filter(Boolean).length;
  if(!el.querySelector('.tl')||el.dataset.m!==m.id){el.dataset.m=m.id;el.className='clip';el.innerHTML=`<button id="play" class="ic big"></button><div class="tl" role="slider" tabindex="0" aria-label="Frame" aria-valuemin="1" aria-valuemax="${m.frames}">${Array.from({length:m.frames},(_,i)=>`<i data-fr="${i}"></i>`).join('')}<u></u></div><div class="tinfo"></div>`;
   $('play').onclick=()=>play(!ui.playing);const tl=el.querySelector('.tl');tl.addEventListener('pointerdown',e=>{play(false);const g=ev=>{const r=tl.getBoundingClientRect();seek(Math.floor(clamp((ev.clientX-r.left)/r.width,0,.999)*m.frames));};g(e);drag(e,{move:g});});tl.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();seek(clamp(ui.frame+d,0,m.frames-1));}};}
  el.querySelectorAll('.tl i').forEach((c,i)=>{const o=clip.out[i];c.className=(o?o.ok?'ok':'bad':'')+(i%12===0?' key':'');if(o&&i%4===0&&!c.firstChild&&o.ok){}});
  const tl=el.querySelector('.tl');tl.setAttribute('aria-valuenow',ui.frame+1);tl.querySelector('u').style.left=(ui.frame+.5)/m.frames*100+'%';$('play').innerHTML=ui.playing?ICON.pause:ICON.play;$('play').setAttribute('aria-label',ui.playing?'Pause':'Play');
  el.querySelector('.tinfo').textContent=(ui.frame+1)+' / '+m.frames;tl.title=done<m.frames?`Exposing ${done} of ${m.frames}`:bad?bad+' unreadable frames':'';}
 else if(m.series){const l=media.filter(k=>k.series===m.series);el.className='series';el.dataset.m='';el.innerHTML=`<div class="film">${l.map(k=>`<button data-m="${k.id}" aria-pressed="${k.id===m.id}" title="${esc(k.name)}" aria-label="${esc(k.name)}"></button>`).join('')}</div>`;el.querySelectorAll('[data-m]').forEach(b=>{const k=media.find(q=>q.id===b.dataset.m);b.append(k._strip||thumbCanvas(k.canvas(0,.25),'th'));b.onclick=()=>{S.file=k.id;commit('Picture '+k.name,{co:'file'});};});}
 else{el.className='still';el.dataset.m='';el.innerHTML='';}}
$('shutter').onclick=()=>{S.exp++;commit('New exposure',{co:'exp'});};
async function strip(s){const me=ui.stripT=(ui.stripT||0)+1;for(const k of media.filter(q=>q.series===curMedia().series)){const t={...s,file:k.id},r=await Render.run('back',t,0,.34);if(me!==ui.stripT)return;k._strip=thumbCanvas(r.ok?r.canvas:k.canvas(0,.25),'th'+(r.ok?'':' bad'));const b=$('transport').querySelector(`[data-m="${k.id}"]`);if(b){b.innerHTML='';b.append(k._strip);}}}
function seek(f){ui.frame=f;const o=clip.out[f];if(o&&!needStages()){result=o;show();drawOutThumb();}else refresh();drawTransport();}
function play(on){ui.playing=on;clearInterval(ui.timer);if(on)ui.timer=setInterval(()=>{const m=curMedia();if(m.kind!=='clip')return play(false);const n=(ui.frame+1)%m.frames;if(clip.out[n])seek(n);},1000/12);drawTransport();}

/* ---------- variant tree ---------- */
function drawTree(){
 const work=dirty()&&!same(),cur=work?'now':V.cur,N={...V.nodes},O=[...V.order];if(work){const h=here(),q=H.now;N.now={parent:V.cur,label:h.label,thumb:q&&q.s===h.s?q.thumb:null,bad:q&&q.s===h.s&&q.bad};O.push('now');}
 const X=74,Y=62,lane={},depth={},kids=k=>O.filter(i=>N[i].parent===k);let next=0;(function walk(id,d){depth[id]=d;const k=kids(id);if(!k.length){lane[id]=next++;return;}k.forEach((c,i)=>walk(c,d+1));lane[id]=lane[k[0]];})(O[0],0);
 const w=(Math.max(...Object.values(depth))+1)*X+12,h=next*Y+6,anc=new Set();for(let k=cur;k;k=N[k].parent)anc.add(k);
 let svg='';O.forEach(k=>{const p=N[k].parent;if(!p)return;const x1=depth[p]*X+68,y1=lane[p]*Y+24,x2=depth[k]*X+10,y2=lane[k]*Y+24;svg+=`<path class="${anc.has(k)?'on':''}" d="M${x1} ${y1}${y1===y2?'':`L${x1+3} ${y1}L${x1+3} ${y2}`}L${x2} ${y2}"/>`;});
 const box=$('treeIn');box.style.width=w+'px';box.style.height=h+'px';box.innerHTML=`<svg width="${w}" height="${h}">${svg}</svg>`;
 O.forEach((k,i)=>{const v=N[k],b=document.createElement('button');b.className='v'+(k===cur?' cur':'')+(k==='now'?' now':'')+(v.bad?' bad':'');b.style.cssText=`left:${depth[k]*X+10}px;top:${lane[k]*Y+4}px`;b.title=(k==='now'?'In hand, kept when you put the tool down: ':(i+1)+': ')+v.label+(v.bad?' (unreadable)':'');b.setAttribute('aria-label',k==='now'?'In hand: '+v.label:`Variant ${i+1}: ${v.label}`);if(k===cur)b.setAttribute('aria-current','true');if(v.thumb)b.append(v.thumb);const s=document.createElement('span');s.textContent=k==='now'?'':i+1;b.append(s);b.dataset.v=k;b.onclick=()=>{if(k!=='now')goto(k);};box.append(b);});
 if(!$('treeBar').querySelector('input')){$('vnum').textContent=work?'In hand':O.indexOf(cur)+1;$('vname').textContent=N[cur].label;$('vname').disabled=work;}
 const t=$('tree'),cx=depth[cur]*X,cy=lane[cur]*Y;if(ui.treeAt!==cur+w+h){ui.treeAt=cur+w+h;t.scrollLeft=cx-t.clientWidth+X*1.4;if(cy<t.scrollTop||cy+Y>t.scrollTop+t.clientHeight)t.scrollTop=cy+Y+4-t.clientHeight;}}

/* ---------- devices ---------- */
function modal(html){const m=$('modal');m.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT">${html}</div>`;m.hidden=false;ui.back=document.activeElement;const f=m.querySelector('input,button.solid');f&&f.focus();m.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeModal);return m;}
function closeModal(){$('modal').hidden=true;ui.back&&ui.back.focus&&ui.back.focus();}
$('modal').addEventListener('pointerdown',e=>{if(e.target===$('modal'))closeModal();});
const stripPhotos=g=>{const c=clone({nodes:g.nodes,edges:g.edges,patch:g.patch||[]});/* take along the instruments that reach a part */const used=new Set();c.nodes.filter(n=>!isI(n)).forEach(n=>Sig.upstream(c,n.id,used));c.nodes=c.nodes.filter(n=>!isI(n)||used.has(n.id));const has=new Set(c.nodes.map(n=>n.id));c.patch=c.patch.filter(k=>has.has(k.from)&&has.has(k.to));c.nodes.forEach(n=>{delete n.p.b;if(n.type==='in')n.p={seed:0};});return c;};
function saveDialog(){
 if(cams().length<3){toast('Put at least one part on the bench first.');return;}let pic=rint();const base=S.based,pics=[pic,rint(),rint(),rint()];
 const m=modal(`<h2 id="dlgT">Save this camera as a device</h2><p>All parts, damage, cables and patched signals fold into one part. Pictures are not included.${base?' Marked “based on '+esc(base)+'”.':''}</p><div class="pics" role="radiogroup" aria-label="Picture">${pics.map((p,i)=>`<button role="radio" aria-checked="${!i}" data-pic="${p}" aria-label="Picture ${i+1}">${Art('device',{dev:{pic:p}})}</button>`).join('')}</div><label>Device name<input id="dn" maxlength="32" value="${esc(ui.lastDev||'')}" placeholder="e.g. Rainmaker"></label><label>Your name<input id="dc" maxlength="32" value="${esc(ui.creator||'')}" placeholder="Shown on the device"></label><p class="err" role="alert" hidden></p><div class="acts"><button data-close>Cancel</button><button id="dsave">Save and export file</button><button id="dshelf" class="solid">Save to shelf</button></div>`);
 m.querySelectorAll('[data-pic]').forEach(b=>b.onclick=()=>{pic=+b.dataset.pic;m.querySelectorAll('[data-pic]').forEach(k=>k.setAttribute('aria-checked',k===b));});
 const go=file=>{const name=$('dn').value.trim(),creator=$('dc').value.trim(),er=m.querySelector('.err');if(!name||!creator){er.hidden=false;er.textContent=!name?'Give the device a name.':'Enter the name that should appear on the device.';$(!name?'dn':'dc').focus();return;}keep();ui.creator=creator;report();const dev={schema:'databand2001-device-prototype',name,creator,pic,basedOn:base||null,...stripPhotos(S)};ui.devices.push(dev);ui.shelf='dev';ui.shelfUp=true;closeModal();drawShelf();if(file)download(new Blob([JSON.stringify(dev,null,1)],{type:'application/json'}),name.replace(/[^\w-]+/g,'-')+'.dbdevice');};
 $('dsave').onclick=()=>go(true);$('dshelf').onclick=()=>go(false);m.querySelectorAll('input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();go(false);}});}
function validDevice(d){if(!d||typeof d.name!=='string'||typeof d.creator!=='string'||!Array.isArray(d.nodes)||!Array.isArray(d.edges)||d.nodes.length>60)return false;const ids=new Set();for(const n of d.nodes){if(!n||!PARTS[n.type]||typeof n.id!=='string'||!/^[\w-]{1,24}$/.test(n.id)||typeof n.p!=='object'||!n.p)return false;if(n.type==='device'&&!validDevice(n.dev))return false;ids.add(n.id);}return d.nodes.some(n=>n.type==='in')&&d.nodes.some(n=>n.type==='out')&&d.edges.every(e=>ids.has(e.from)&&ids.has(e.to))&&validPatch(d);}
function validPatch(d){if(d.patch===undefined)d.patch=[];const at=id=>d.nodes.find(n=>n.id===id),seen=new Set();return Array.isArray(d.patch)&&d.patch.every(c=>{if(!c||!/^[\w-]{1,24}$/.test(c.id))return false;const a=at(c.from),b=at(c.to),k=c.to+'/'+c.port;if(!isI(a)||!b||!(isI(b)?socksOf(b):[...PARTS[b.type].sockets||[],...PARTS[b.type].old||[]]).includes(c.port)||seen.has(k))return false;seen.add(k);return true;});}
function addDevice(d){if(!validDevice(d)){toast('This is not a device file, or it is damaged.');return false;}d.name=d.name.slice(0,32);d.creator=d.creator.slice(0,32);d.pic=+d.pic||1;ui.devices.push(d);ui.shelf='dev';ui.shelfUp=true;$('toast').hidden=true;drawShelf();return true;}
function unpack(id){const n=node(id),d=clone(n.dev),map={};d.nodes.forEach(k=>{map[k.id]='n'+(uid++);if(PARTS[k.type].dials&&!k.p.d)k.p.d={};});const i=d.nodes.find(k=>k.type==='in').id,o=d.nodes.find(k=>k.type==='out').id,src=Pipe.edgeTo(S,id,0),outs=S.edges.filter(e=>e.from===id),last=d.edges.find(e=>e.to===o&&!e.port);
 const inner=d.nodes.filter(k=>k.id!==i&&k.id!==o).map(k=>({...k,id:map[k.id]})),E=d.edges.filter(e=>e.to!==o).map(e=>({...e,id:'e'+(uid++),to:map[e.to],from:e.from===i?(src?src.from:null):map[e.from]})).filter(e=>e.from);
 S.nodes.splice(S.nodes.indexOf(n),1,...inner);S.patch.push(...(d.patch||[]).map(c=>({...c,id:'c'+(uid++),from:map[c.from],to:map[c.to]})));S.edges=S.edges.filter(e=>e.to!==id&&e.from!==id).concat(E);if(last)outs.forEach(e=>{const f=last.from===i?(src&&src.from):map[last.from];if(f)S.edges.push({...e,from:f,cut:e.cut||last.cut});});S.based=n.dev.name+' by '+n.dev.creator;ui.lastDev='';ui.open=null;commit('Opened up '+n.dev.name);fly(home);}
async function download(blob,name,about=''){try{const n=await Mac.save(blob,name);if(n)toast('Saved '+n+about+'.');}catch(e){toast('Not saved. '+e.message);}}
function exportPicture(){if(!lastShown||!result)return;if(!result.ok){toast('Nothing readable to export. Step back, or repair the camera.');return;}keep();savePng(lastShown,curMedia(),V.order.indexOf(V.cur)+1);}
/* the number of the variant goes into the file name, so exports do not overwrite each other */
function savePng(c,m,v){c.toBlob(b=>download(b,'databand-'+m.name.replace(/\.\w+$/,'')+'-'+v+'.png',`, ${c.width} × ${c.height} pixels`+(m.W0>m.w?`, reduced from ${m.W0} × ${m.H0}`:'')));}

/* ---------- files and chrome ---------- */
/* the first picture shows at once, the others of a series join it as they are read */
let loadingFiles=0;
async function loadFiles(list){loadingFiles++;const bad=[],sid=list.length>1?'s'+Date.now():null;let first=null;list=[...list].sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
 try{for(const f of list){let m;try{m=await Scene.fromFile(f.get?await f.get():f);}catch(e){bad.push(f.name);continue;}if(sid)m.series=sid;media.push(m);if(!first){first=m;useMedia(m.id);}else if(curMedia().series===sid)drawTransport();}}finally{loadingFiles--;}
 if(bad.length)toast(`Could not read ${bad.join(', ')} as a picture.`);if(!first)return;if(sid&&media.filter(k=>k.series===sid).length<2){delete first.series;drawTransport();}else if(sid&&curMedia().series===sid)strip(clone(S));}
function useMedia(id){const m=media.find(k=>k.id===id);play(false);ui.frame=0;S.file=id;commit((m.kind==='clip'?'Clip ':'Picture ')+m.name);}
$('openPhoto').onclick=()=>askPictures();
addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('filedrop');});addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('filedrop');});
addEventListener('drop',async e=>{e.preventDefault();document.body.classList.remove('filedrop');const l=await dropped(e.dataTransfer),dev=l.filter(f=>/\.(json|dbdevice)$/i.test(f.name));for(const j of dev){try{if(j.size>5e6)throw 0;addDevice(JSON.parse(await j.text()));}catch(x){toast('This is not a device file, or it is damaged.');}}const pics=l.filter(f=>!dev.includes(f));if(pics.length)loadFiles(pics);});
/* a dropped folder stands for the pictures directly inside it */
async function dropped(dt){const ent=[...dt.items].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()),files=[...dt.files],out=[];for(let i=0;i<Math.max(ent.length,files.length);i++){const d=ent[i];if(d&&d.isDirectory){const r=d.createReader();for(;;){const l=await new Promise((ok,no)=>r.readEntries(ok,no));if(!l.length)break;for(const f of l)if(f.isFile&&/\.(jpe?g|png|gif|webp|avif|hei[cf]|tiff?|bmp)$/i.test(f.name))out.push(await new Promise((ok,no)=>f.file(ok,no)));}}else if(files[i])out.push(files[i]);}return out;}
$('saveDev').onclick=saveDialog;$('exportBtn').onclick=exportPicture;
$('undo').innerHTML=ICON.undo;$('redo').innerHTML=ICON.redo;$('rollAll').innerHTML=ICON.dice+'';$('histBtn').innerHTML=ICON.hist;$('bigBtn').innerHTML=ICON.full;
$('zIn').innerHTML=ICON.plus;$('zOut').innerHTML=ICON.minus;$('zHome').innerHTML=ICON.home;$('zIn').onclick=()=>zoomMid(1.5);$('zOut').onclick=()=>zoomMid(1/1.5);$('zHome').onclick=()=>closePart();
$('undo').onclick=undo;$('redo').onclick=redo;$('rollAll').onclick=()=>roll();$('tidy').onclick=tidy;$('help').innerHTML=ICON.help;$('help').onclick=()=>help($('helpBox').hidden);$('themeBtn').innerHTML=ICON.theme;
$('histBtn').onclick=()=>{ui.hist=!ui.hist;$('histBtn').setAttribute('aria-pressed',ui.hist);show();};
function bigPic(on){document.body.classList.toggle('bigpic',on);$('bigBtn').setAttribute('aria-pressed',on);requestAnimationFrame(()=>{fit(ui.aspect||1.5);if(!on)drawAll();if(ui.view==='hex')show();});}
$('bigBtn').onclick=()=>bigPic(!document.body.classList.contains('bigpic'));
const darkMac=matchMedia('(prefers-color-scheme: dark)');darkMac.onchange=()=>{if(ui.look==='auto')theme('auto');};
/* auto follows the Mac */
function theme(look){ui.look=look;const t=look==='auto'?darkMac.matches?'dark':'light':look;document.documentElement.dataset.theme=t;$('themeBtn').title='Switch to '+(t==='dark'?'light':'dark')+' theme';$('themeBtn').setAttribute('aria-label',$('themeBtn').title);if(H)report();if(ui.view==='damage')refresh();}
$('themeBtn').onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
let toastT;function toast(s){const t=$('toast');t.textContent=s;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,Math.max(3200,s.length*55));}
/* The one "?". It stays open while you work and says how the part in front of you is used, then what the signs mean.
   Its box is never rebuilt, only the text about the part, and only when that part changes */
function help(on){const el=$('helpBox');if(el.hidden===!on)return;if(!el.firstChild)el.innerHTML='<section id="helpPart"></section>'+signs();el.hidden=!on;$('help').setAttribute('aria-expanded',on);helpPart();}
function helpPart(){const el=$('helpPart');if(!el||$('helpBox').hidden)return;const n=ui.open&&node(ui.open),k=n?n.type:'';if(el.dataset.k===k)return;el.dataset.k=k;
 el.innerHTML=n?`<h2>${esc(def(n).name)}</h2><p>${esc(def(n).long||def(n).what)}</p>${(def(n).how||[]).map(([a,b])=>`<div class="how"><b>${esc(a)}</b> ${esc(b)}</div>`).join('')}${def(n).dials&&!isI(n)?'<p>Turn a dial by dragging or with two fingers. Double-click resets it.</p>':''}`:'<h2>The bench</h2><p>The picture runs through the parts from left to right. Click a part to lean in, then click its cable to move on to the next one.</p>';$('helpBox').scrollTop=0;}
function signs(){const c=(k,a='')=>`<svg viewBox="0 0 54 14"><g class="cable ${k}"><path class="c0" d="M4 7H50" ${a}/><path class="c1" d="M4 7H50" ${a}/></g></svg>`,j=k=>`<span class="lj"><i class="jack ${k}"></i></span>`,ic=(k,x='')=>`<span class="li ${x}">${ICON[k]}</span>`,ro=l=>l.map(([a,b])=>`<div>${a}<span>${b}</span></div>`).join('');
 return '<section><h2>Hands</h2>'+ro([['<b>Click</b>','a part to lean in, bare bench to lean back'],['<b>Cable</b>','click to go to its other end, pull to unplug'],['<b>Drag</b>','cables, dials, parts, the bench'],['<b>To the shelf</b>','drag a part there, or press Delete, to take it off'],['<b>Right button</b>','what you can do with a part, cable or variant'],['<b>⌘K</b>','finds every part and command'],['<b>Two fingers</b>','move the bench, turn the dial under the pointer'],['<b>Pinch</b>','zoom, on the bench and on the picture'],['<b>Option</b>','hold it over anything to see what it is and does'],['<b>⌘Z</b>','takes back anything'],['<b>0, Esc</b>','whole bench']])+'</section><section><h2>Cables</h2>'+ro([[c('k-pixels'),'pixels'],[c('k-samples'),'samples'],[c('k-file'),'file bytes'],[c('ctl'),'control: moves a value, carries no picture'],[j('ctl'),'control socket, where the signal acts'],[ic('loop'),'loop, answers one step late']])+'</section><section><h2>Damage</h2>'+ro([['<span class="li"><i class="burned"></i></span>','burned in: the same on every picture'],['<span class="li"><svg viewBox="0 0 16 16"><path d="M1 13h14" stroke-dasharray="1 2"/><g class="d-tr"><path d="M1 7h14v3H1z"/></g></svg></span>','loose, it trembles: different on every picture'],[ic('dice'),'varies the damage near where you hit it']])+'</section>';}
addEventListener('keydown',e=>{const typing=/INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
 if(e.key==='Escape'){if(!$('modal').hidden){closeModal();return;}if(!$('helpBox').hidden){help(false);return;}if(ui.kcable||ui.kctl){ui.kcable=ui.kctl=null;document.body.classList.remove('keyIn');drawBench();return;}if(document.body.classList.contains('bigpic')){bigPic(false);return;}if(ui.open||zoomed())closePart(true);return;}
 if(typing||!$('modal').hidden)return;if(e.metaKey&&!e.shiftKey&&/^[1-4]$/.test(e.key)){e.preventDefault();setView(['image','compare','damage','hex'][e.key-1]);return;}
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 const free=!e.target.closest||!e.target.closest('.board,[role=slider],#tree,#shelf');
 if(e.key==='0')document.body.classList.contains('bigpic')?wholePic():closePart(true);if(e.key==='+'||e.key==='=')zoomMid(1.35);if(e.key==='-')zoomMid(1/1.35);
 {const a={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(a&&free&&document.body.classList.contains('bigpic')){e.preventDefault();movePic(a[0]*70,a[1]*70);}else if(a&&free&&zoomed()){e.preventDefault();panBy(a[0]*70,a[1]*70);settle();}}
 if(e.key==='?')help($('helpBox').hidden);if(e.key==='f'){e.preventDefault();bigPic(!document.body.classList.contains('bigpic'));}
 if((e.key==='Delete'||e.key==='Backspace')&&!e.target.closest('.jack')){e.preventDefault();removeSel(e.target.closest('[data-node]'));}
 if(ui.open&&(e.key==='n'||e.key==='i'))setTool(e.key==='n'?0:1);});
let filling=false;async function fillThumbs(){if(filling)return;filling=true;for(;;){const tree=V,k=V.order.find(i=>!V.nodes[i].thumb&&(i!==V.cur||dirty()));if(!k)break;const v=V.nodes[k],s=JSON.parse(v.s),m=media.find(q=>q.id===s.file),r=await Render.run('back',s,Math.min(ui.frame,m.frames-1),.34);v.thumb=thumbCanvas(r.ok?r.canvas:m.canvas(0,.25),'th');v.bad=!r.ok;if(tree===V)drawTree();}filling=false;}
/* keep keyboard focus on the same control after a redraw */
const HOLD=['cards','files','treeIn','shelfRow','transport','cables'],fkey=x=>x.closest('.board')?'board'+[...x.closest('.board').querySelectorAll('[tabindex]')].indexOf(x):x.dataset.view||x.dataset.m||x.id||(x.closest('[data-node]')||{dataset:{}}).dataset.node+((x.dataset.jack||x.className)+(x.dataset.port||''))||'';
function drawAll(){const a=document.activeElement,box=HOLD.find(i=>a&&$(i).contains(a)),key=box&&fkey(a),idx=box&&[...$(box).querySelectorAll('[tabindex],button')].indexOf(a);drawAll0();setTimeout(fillThumbs,120);
 if(box&&!document.contains(a)){const l=[...$(box).querySelectorAll('[tabindex],button')],t=box==='treeIn'?$(box).querySelector('.cur'):(box!=='cables'&&key&&l.find(x=>fkey(x)===key&&(key!=='undefined')))||l[idx];t&&t.focus({preventScroll:true});}}
function drawAll0(){drawShelf();document.body.classList.toggle('opened',!!ui.open);drawFiles();drawBench();helpPart();drawTransport();drawTree();if(ui.aspect)fit(ui.aspect);if(ui.open&&!ui.manual&&!flight&&zoomed())fly(framing,160);}
function snap(){if(flight){cancelAnimationFrame(flight.r);flight=null;}$('bench').classList.remove('flying');ui.manual=false;setCam(ui.open?framing():HOME);}
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const m=ui.manual;drawAll();if(ui.open&&!m)snap();if(result)show();},60);});

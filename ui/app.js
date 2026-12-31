/* The workbench on the left and the picture on the right: everything you see, and the hands on it.
   The picture itself is worked out in worker.js, the parts are drawn by parts.js, open.js and damage.js. */
(async function(){
/* five pictures and a clip come with the app. The first one is read before anything else, so there always is a picture */
const demo=Folder.samples(),drawn=[...Scene.series(),Scene.clip()];await Folder.need(demo[0].id);media.push(...drawn);Folder.own(demo);
const G=[30,20],W=120,Hh=80,bench=$('bench'),world=$('world'),NS='http://www.w3.org/2000/svg';
let cam={x:0,y:0,z:1},shelf=null,undoL=[],redoL=[],last='',enter='',V={list:[],cur:null},devs=[],stages={},live=null,space=false,left=null,wipe=.5,dmgT=7,pz={z:1,x:0,y:0},side=null,th=0,alt=false;
const J=()=>JSON.stringify(S),root=document.documentElement,el=(t,h)=>{const e=document.createElement(t);if(h!=null)e.innerHTML=h;return e;};
const snap=n=>{n.x=Math.round(n.x/G[0])*G[0];n.y=Math.round(n.y/G[1])*G[1];};
const inE=(id,p=0)=>S.edges.find(e=>e.to===id&&(e.port||0)===p),outE=id=>S.edges.filter(e=>e.from===id);
/* where the picture comes in and goes out are sockets in the divider, not parts on the bench */
const io=n=>n.type==='in'||n.type==='out',parts=()=>S.nodes.filter(n=>!io(n)),SH=118,low=()=>shelf?SH:0;
const first=()=>S.nodes.find(n=>n.type==='in'),lastN=()=>S.nodes.find(n=>n.type==='out');
/* everything on the way of the picture, from In as far as it gets, then what still hangs at Out */
function way(){const o=[];let n=first();while(n&&!o.includes(n)){o.push(n);const e=outE(n.id)[0];n=e&&node(e.to);}chain().forEach(k=>{if(!o.includes(k))o.push(k);});return o.filter(k=>!io(k));}
/* which way the picture runs through a part: 1 to the right, -1 to the left. Rows turn, so it follows from the neighbours */
function dir(n){if(n.type==='in')return -1;if(n.type==='out'||isI(n))return 1;const e=inE(n.id),o=outE(n.id)[0],a=e&&node(e.from),b=o&&node(o.to),row=k=>k&&!io(k)&&Math.abs(k.y-n.y)<70&&k.x!==n.x,X=k=>!k?n.x:io(k)?1e6:k.x;return (row(a)?n.x-a.x:row(b)?b.x-n.x:X(b)-X(a))>0?1:-1;}
/* the row of parts the picture runs through, from the output backwards */
function chain(){const o=[],seen=new Set();let n=lastN();while(n&&!seen.has(n.id)){seen.add(n.id);o.unshift(n);const e=inE(n.id);n=e&&node(e.from);}return o;}
const onChain=n=>{const c=chain();return c[0]&&c[0].type==='in'&&c.includes(n);};
let toastT;function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,Math.max(3600,t.length*70));}

/* ---------- a device up close: the parts inside show their sockets */
nearOwn.device=n=>{const inner=n.dev.nodes.filter(k=>k.type!=='in'&&k.type!=='out'),w=Math.min(110,560/Math.max(1,inner.length));let s=Frank.near(n.dev.look);
  inner.forEach((k,i)=>{const x=300+(i-inner.length/2)*w+4,aw=Math.min(84,w-10);s+=`<g data-h="inner" data-i="${k.id}"><svg class="art" x="${x+(w-8-aw)/2}" y="416" width="${aw}" height="${aw*.667}" viewBox="0 0 120 80">${Art.inner(k.type,k)}</svg></g>`;
   (PARTS[k.type].sockets||[]).slice(0,8).forEach((p,j)=>{const on=(n.dev.socks||[]).some(q=>q[0]===k.id&&q[1]===p),X=x+(j%4)*20,Y=478+(j>>2)*15;s+=`<g data-h="isock" data-n="${k.id}" data-s="${p}" class="isock hot${on?' on':''}"><rect x="${X}" y="${Y}" width="12" height="12" rx="6"/></g>`;});});return s;};
const boxH=n=>n.type==='device'?107:Hh;

/* ---------- drawing the bench */
function inner(n){const open=ui.open===n.id;
 if(open)return `<g class="near open b-${n.type}" transform="translate(0 3.600) scale(.2)">${nearSVG(n)}</g>`;
 return `<g class="far"><svg class="art" width="120" height="80" viewBox="0 0 120 80">${Art.inner(n.type,n)}${fresh(n)?'':`<g transform="translate(0 3.600) scale(.2)">${farDamage(n)}</g>`}</svg></g>`;}
function partG(n){const g=document.createElementNS(NS,'g');g.dataset.id=n.id;fill(g,n);return g;}
function fill(g,n){g.setAttribute('class','pt'+(ui.sel.has(n.id)?' sel':'')+(!isI(n)&&!onChain(n)?' off':''));g.setAttribute('transform',`translate(${n.x} ${n.y})`);if(ui.open===n.id)g.removeAttribute('tabindex');else{g.setAttribute('tabindex',0);g.setAttribute('role','button');g.setAttribute('aria-label',nameOf(n));}
 const fs=Math.max(8.5,Math.min(28,10/cam.z)),open=ui.open===n.id,[l,r]=open&&fresh(n)&&OPENS[n.type]||[0,W];g.innerHTML=`<rect class="hitb" x="${open?l:-6}" y="${open?0:-6}" width="${open?r-l:W+12}" height="${open?boxH(n):Hh+12}" rx="3"/>${inner(n)}`+(open?'':`<text class="nm" x="60" y="${Hh+fs*1.5+(n.type==='device'?7:0)}" font-size="${fs}" ${cam.z<.42?'opacity="0"':''}>${esc(nameOf(n))}</text>`);if(open)paintNear(n);}
const gOf=id=>$('parts').querySelector(`[data-id="${id}"]`);
function redraw(n){const g=gOf(n.id);if(g)fill(g,n);}
function figs(){const o=ui.open&&node(ui.open);$('figL').textContent=o?'[ '+nameOf(o)+' ]':'';}
function drawAll(){figs();report();$('parts').innerHTML='';parts().forEach(n=>$('parts').append(partG(n)));drawCables();drawPorts();const o=ui.open&&gOf(ui.open);if(o)$('parts').append(o);tools();}
/* In and Out stay at the divider when the bench moves; an open drawer pushes Out up */
const bs={w:800,h:700};const outY=()=>bs.h-low()-76,dockAt=o=>[(bs.w-4.5-cam.x)/cam.z,((o?outY():32)-cam.y)/cam.z];
/* where a cable ends, in bench units */
const OPENS={sensor:[3.2,116.8],clock:[9.2,110.8],adc:[13.7,106.3],bus:[3.3,116.7],processor:[2.9,117.1],video:[5,117],buffer:[6.4,113.6,38],flash:[8.1,113.1],fat:[4,116],osc:[4.8,117.7],delay:[6.1,114],filter:[8,112],distortion:[8,112],bitcrusher:[1.7,118.5],waveform:[6,114],mixer:[6,114]},/* the same from afar */EDGES={sensor:[0,120],clock:[12,108],adc:[17.4,102.6],bus:[3,117],processor:[4,116],video:[3,117],buffer:[4,116],flash:[10,112],fat:[4,116],osc:[6,112],delay:[2.6,117.4],filter:[8,112],distortion:[8,112],bitcrusher:[1.4,118.6],waveform:[6,114],mixer:[6,114]},/* parts with the face they had in an older project */EDGE={clock:[4.8,115.2],adc:[9,111],amp:[2,118],modulator:[2,118],bus:[9,111],board:[2,118],controller:[17,103],processor:[1.6,118.4],hex:[1.6,118.4],fat:[1.6,118.4],...Object.fromEntries('delay filter reverb flanger compressor distortion format waveform mixer feedback'.split(' ').map(k=>[k,[8,112]]))};
function at(n,kind,p){if(io(n))return dockAt(n.type==='out');if(kind!=='ctl'){if(n.type==='device'&&ui.open===n.id)return [n.x+((kind==='out')===(dir(n)>0)?90.3:29.7),n.y+62.8];const e=ui.open===n.id?fresh(n)&&OPENS[n.type]:(n.type==='device'?Frank.edge(n.dev.look):fresh(n)?EDGES[n.type]:EDGE[n.type])||[0,W];return [n.x+e[(kind==='out')===(dir(n)>0)?1:0],n.y+(e[2]||Hh/2)];}
 if(n.type==='device'){const l=socksOf(n),i=l.indexOf(p);return [n.x+W*(i+1)/(l.length+1),n.y+Hh-6];}const q=socket(n,p).at;return [n.x+q[0]/5,n.y+(q[1]+18)/5];}
const f1=v=>v.toFixed(1);
/* straight pieces with round corners */
function poly(l,r=8){const p=l.filter((q,i)=>!i||Math.hypot(q[0]-l[i-1][0],q[1]-l[i-1][1])>.5);let d=`M${f1(p[0][0])} ${f1(p[0][1])}`;for(let i=1;i<p.length;i++){const [x,y]=p[i],n=p[i+1];if(!n){d+=`L${f1(x)} ${f1(y)}`;break;}const a=p[i-1],u=Math.hypot(x-a[0],y-a[1]),v=Math.hypot(n[0]-x,n[1]-y),k=Math.min(r,u/2,v/2);d+=`L${f1(x-(x-a[0])/u*k)} ${f1(y-(y-a[1])/u*k)}Q${f1(x)} ${f1(y)} ${f1(x+(n[0]-x)/v*k)} ${f1(y+(n[1]-y)/v*k)}`;}return d;}
/* a cable between two parts that run the same way. d mirrors it for rows that run to the left */
function curve([a,b],[c,e],d=1){a*=d;c*=d;const X=v=>f1(v*d),Y=f1;if(c>=a+6){const m=Math.min(70,Math.max(8,(c-a)/2));return `M${X(a)} ${Y(b)}C${X(a+m)} ${Y(b)} ${X(c-m)} ${Y(e)} ${X(c)} ${Y(e)}`;}
 const y=e>b+90?e-Hh/2-26:e<b-90?b-Hh/2-26:Math.max(b,e)+Hh/2+34;return poly([[a,b],[a+20,b],[a+20,y],[c-20,y],[c-20,e],[c,e]].map(q=>[q[0]*d,q[1]]));}
const signal=([a,b],[c,d])=>{const m=Math.max(18,Math.abs(d-b)*.45);return `M${f1(a)} ${f1(b)}C${f1(a+m)} ${f1(b)} ${f1(c-(c>a?m*.6:-m*.2))} ${f1(d+m)} ${f1(c)} ${f1(d)}`;};
/* the way of a cable. At the divider and where a row turns it runs in straight pieces */
function route(a,b){const A=at(a,'out'),B=at(b,'in'),[ax,ay]=A,[bx,by]=B,p=dir(a),q=dir(b),near=Hh/2+22;
 if(io(a)&&io(b)){const s=ax-70/cam.z;return poly([A,[s,ay],[s,by],B]);}
 if(io(a)){if(q<0){const x=Math.max(bx+10,Math.min(bx+36,(ax+bx)/2));return poly([A,[x,ay],[x,by],B]);}const s=bx-26;if(Math.abs(ay-by)>near)return poly([A,[s,ay],[s,by],B]);const y=by-near,x=Math.max(bx+W+10,Math.min(bx+W+36,(ax+bx+W)/2));return poly([A,[x,ay],[x,y],[s,y],[s,by],B]);}
 if(io(b)){if(p>0){const x=Math.max(ax+10,Math.min(ax+36,(ax+bx)/2));return poly(Math.abs(ay-by)<1.5?[[ax,by],B]:[A,[x,ay],[x,by],B]);}const s=ax-26;if(Math.abs(ay-by)>near)return poly([A,[s,ay],[s,by],B]);const y=ay+near+10,x=Math.max(ax+W+10,Math.min(ax+W+36,(bx+ax+W)/2));return poly([A,[s,ay],[s,y],[x,y],[x,by],B]);}
 if(p===q)return curve(A,B,p);const s=p>0?Math.max(ax,bx)+28:Math.min(ax,bx)-28;return poly([A,[s,ay],[s,by],B]);}
function drawCables(){drawGroups();let s='',o='';S.edges.forEach(e=>{const d=route(node(e.from),node(e.to));s+=`<g data-e="${e.id}"><path class="wh" d="${d}"/><path class="wire" d="${d}"/></g>`;});S.patch.forEach(c=>{const d=signal(at(node(c.from),'out'),at(node(c.to),'ctl',c.port));/* a signal that has nothing to do with the open part may run across it, but takes no clicks there */o+=`<g data-c="${c.id}"${ui.open&&c.from!==ui.open&&c.to!==ui.open?' class="off"':''}><path class="wh" d="${d}"/><path class="wire ctl" d="${d}"/></g>`;});$('cables').innerHTML=s;$('sigs').innerHTML=o+'<path id="pull" class="wire" d=""/>';drawNames();}
/* the names stand above all cables. The one inside the part can't be seen, it is there for the hand */
const nameSize=()=>Math.max(8.5,Math.min(28,10/cam.z));
function drawNames(){const fs=nameSize();$('names').innerHTML=parts().filter(n=>ui.open!==n.id).map(n=>`<text class="nm" data-of="${n.id}" x="${f1(n.x+60)}" y="${f1(n.y+Hh+fs*1.5+(n.type==='device'?7:0))}" font-size="${fs}" ${cam.z<.42?'opacity="0"':''}>${esc(nameOf(n))}</text>`).join('');}
/* what hangs at the divider follows when the bench moves */
function dock(){$('inT').setAttribute('transform',`translate(${bs.w-6} 23) rotate(-90)`);$('outT').setAttribute('transform',`translate(${bs.w-6} ${outY()-9}) rotate(-90)`);$('cables').querySelectorAll('g').forEach(g=>{const e=S.edges.find(k=>k.id===g.dataset.e),a=e&&node(e.from),b=e&&node(e.to);if(a&&b&&(io(a)||io(b))){const d=route(a,b);g.firstChild.setAttribute('d',d);g.lastChild.setAttribute('d',d);}});
 $('ports').querySelectorAll('.sk').forEach(g=>{const n=node(g.dataset.n);if(n){const [x,y]=at(n);g.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(1/cam.z).toFixed(4)})`);}});}
const measure=()=>{const r=bench.getBoundingClientRect();if(r.width){bs.w=r.width;bs.h=r.height;}};
new ResizeObserver(()=>{measure();if(S&&BK.camera){lines();dock();}}).observe(bench);
function drawPorts(){let s='',e='';const iz=1/cam.z,k=Math.min(1.5,Math.max(.7,Math.sqrt(cam.z)));const P=(n,kind,p,full,red)=>{const [x,y]=at(n,kind,p),c=kind==='ctl'||isI(n);const r=full?2.300*k:red?3.200*k:3.800*k,t=`<g class="pl${c?' ctl':''}${full?'':' empty'}${!full&&kind==='out'&&isI(n)?' show':''}${red?' red':''}" data-n="${n.id}" data-kind="${kind}" data-s="${p||''}" transform="translate(${f1(x)} ${f1(y)}) scale(${iz.toFixed(4)})"><circle class="h" r="10"/><circle class="d" r="${r.toFixed(1)}"/></g>`;/* empty sockets lie below, so a plug is always the one you grab */if(full||red)s+=t;else e+=t;};
 const ok=chain()[0],broken=!ok||ok.type!=='in';let tail=first();for(let i=0;i<S.nodes.length&&outE(tail.id)[0];i++)tail=node(outE(tail.id)[0].to);
 /* the two sockets in the divider: a ring with a dot has a cable, a red ring is where the way is open */
 [first(),lastN()].forEach(n=>{const o=n.type==='out',f=o?!!inE(n.id):outE(n.id).length>0,[x,y]=at(n);s+=`<g class="pl sk${broken&&(o?n===ok:n===tail)?' miss':''}" data-n="${n.id}" data-kind="${o?'in':'out'}" data-s="" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${iz.toFixed(4)})"><circle class="h" r="13"/><circle class="ring" r="4.5"/>${f?'<circle class="d" r="2.4"/>':''}</g>`;});
 parts().forEach(n=>{const inst=isI(n);if(!inst){const f=!!inE(n.id);P(n,'in','',f,!f&&broken&&n===ok);}const f=inst?S.patch.some(c=>c.from===n.id):outE(n.id).length>0;P(n,'out','',f,!f&&!inst&&broken&&n===tail);socksOf(n).forEach(p=>P(n,'ctl',p,S.patch.some(c=>c.to===n.id&&c.port===p)));});$('ports').innerHTML=e+s;hoverPorts(hovId);}
let hovId=null;function hoverPorts(id){hovId=id;$('ports').querySelectorAll('.empty').forEach(g=>g.classList.toggle('hov',g.dataset.n===id));}

/* ---------- looking around */
const rect=()=>bench.getBoundingClientRect(),toW=(x,y)=>{const r=rect();return [(x-r.left-cam.x)/cam.z,(y-r.top-cam.y)/cam.z];};
let lastZ=0;function look(){world.setAttribute('transform',`translate(${cam.x.toFixed(2)} ${cam.y.toFixed(2)}) scale(${cam.z.toFixed(4)})`);world.classList.toggle('close',cam.z>2.6);
 if(cam.z!==lastZ){Frank.later(cam.z);world.style.setProperty('--z',Math.max(.45,Math.min(2,cam.z*.85)).toFixed(2));lastZ=cam.z;const fs=Math.max(8.5,Math.min(28,10/cam.z));$('parts').querySelectorAll('.nm').forEach(t=>{t.setAttribute('font-size',fs);t.setAttribute('y',Hh+fs*1.5);t.setAttribute('opacity',cam.z<.42?0:1);});drawNames();drawPorts();drawGroups();}
 let g=10*cam.z;while(g<7)g*=2;while(g>16)g/=2;bench.style.backgroundImage='radial-gradient(circle,var(--dot) .7px,transparent .9px)';bench.style.backgroundSize=`${g}px ${g}px`;bench.style.backgroundPosition=`${cam.x-g/2}px ${cam.y-g/2}px`;placeOver();dock();}
function zoomAt(x,y,k){closeMenu();if(!zt)before={...cam};const r=rect(),px=x-r.left,py=y-r.top,z=clamp(cam.z*k,.08,14),q=z/cam.z;cam={x:px-(px-cam.x)*q,y:py-(py-cam.y)*q,z};stopFly();look();clearTimeout(zt);zt=setTimeout(settle,160);}
let zt=0,fl=0,flight=null,before=null;const stopFly=()=>{cancelAnimationFrame(fl);flight=null;};
/* pinching deep into a part opens it, pinching out of it leaves it */
function settle(){zt=0;const r=rect(),big=W*cam.z/r.width;if(ui.open){if(big<.5)leave(true);return;}if(big>.62){const [x,y]=toW(r.left+r.width/2,r.top+r.height/2),n=parts().find(n=>x>n.x&&x<n.x+W&&y>n.y&&y<n.y+Hh);if(n){openPart(n.id);if(home&&before)Object.assign(home,before);}}}
function fly(to,ms=300){closeMenu();stopFly();flight=to;const a={...cam},t0=performance.now();if(matchMedia('(prefers-reduced-motion: reduce)').matches)ms=1;const f=t=>{const u=clamp((t-t0)/ms,0,1),e=1-Math.pow(1-u,3),z=a.z*Math.pow(to.z/a.z,e),q=to.z===a.z?e:(z-a.z)/(to.z-a.z);cam={z,x:a.x+(to.x-a.x)*q,y:a.y+(to.y-a.y)*q};look();if(u<1)fl=requestAnimationFrame(f);else flight=null;};fl=requestAnimationFrame(f);}
/* room for the lettering on the left, the cable at the top and the sockets on the right */
function frameOn(x0,y0,x1,y1,max=1.25){const L=64,R=66,T=66,B=30,w=bs.w-L-R,h=bs.h-low()-T-B,z=Math.min(max,w/(x1-x0),h/(y1-y0));return {z,x:L+w/2-(x0+x1)/2*z,y:T+h/2-(y0+y1)/2*z};}
/* everything in sight. If there is room, the last row stands level with Out */
function whole(ms){if(ui.open)leave(true);const n=parts();if(!n.length)return fly({z:1,x:bs.w/2,y:bs.h/2},ms);const x=n.map(k=>k.x),y=n.map(k=>k.y),x0=Math.min(...x),x1=Math.max(...x)+W,y0=Math.min(...y),y1=Math.max(...y),l=way().pop(),g=(S.groups||[]).some(k=>k.ids.some(i=>node(i)&&node(i).y===y1))?40:0,q=frameOn(x0,y0-4,x1,y1+Hh+16+g);
 if(l&&l.y===y1&&dir(l)>0){const t=outY()-(y1+Hh/2)*q.z;if(y1-y0>60&&y0*q.z+t>58)q.y=Math.min(t,bs.h-low()-28-(y1+Hh+g)*q.z);}
 else if(l){/* the cable to Out has to pass below the last row */const b=y1+Hh+40+g,z=Math.min(q.z,(outY()-66)/(b-y0));q.x+=(x0+x1)/2*(q.z-z);q.z=z;q.y=Math.min(outY()-b*z,66+(outY()-66)/2-(y0+b)/2*z);}
 fly(q,ms);}
/* home: the view before a part was opened. Leaving it leads back there. calm: when it was opened or left; a second click that comes too fast does nothing */
let home=null,calm=0;function openPart(id,again){if(ui.open===id||!node(id)||io(node(id)))return;if(!ui.open&&!again)home={...cam,...flight,w:bs.w,h:bs.h};calm=performance.now();if(ui.open)leave(true);ui.sel.clear();const n=node(id);/* an old face stays until the part is left, even if it is repaired */ui.face=oldFace(n.type,n)?id:null;ui.open=id;enter=J();if(n.type==='sensor')ui.tool='blade';if(n.type==='flash')ui.tool='bad';drawAll();const r=rect(),sh=low(),h=boxH(n),z=Math.min((r.width-(n.type==='flash'?92:56))/W,(r.height-sh-104)/h);fly({z,x:r.width/2-(n.x+60)*z,y:(r.height-sh-44)/2-(n.y+h/2)*z},340);paintLatent();hideTip();kick();}
function leave(stay){if(!ui.open)return;flush();const n=node(ui.open);ui.open=ui.face=null;handOff();const changed=J()!==enter&&news();drawAll();if(changed)addVariant(n?nameOf(n):'');kick();if(!stay){if(home&&Math.abs(home.w-bs.w)<2&&Math.abs(home.h-bs.h)<2)fly({x:home.x,y:home.y,z:home.z});else whole();}}

/* ---------- the picture is worked out here
   While something moves, "quick" makes previews. When it rests, "front" computes the exact picture at sensor size.
   ver counts the changes, so an older picture never covers a newer one. */
let ver=0,qBusy=false,qAgain=false,eBusy=false,eAgain=false,eId=0,eOf='',kt=0,tq=60,slow=60,late=0;
const isBusy=()=>qBusy||eBusy||!!kt,sensorSize=()=>{const m=curMedia();return Bytes.plan(m.W0,m.H0,Bytes.mega(first().p.mp,m.frames>1));};
/* the finished picture: as large as the sensor on its way */
const outSize=(g=S)=>Engine.size(g,sensorSize());
/* what the window needs besides the finished picture */
const numbersOn=()=>Scopes.on&&Scopes.kind==='bytes';
const wants=()=>({nodes:S.nodes.filter(n=>n.type==='sensor'||n.id===ui.open).map(n=>n.id),small:Scopes.on?[]:S.nodes.filter(n=>n.type==='sensor'&&n.id!==ui.open).map(n=>n.id),damage:ui.view==='damage'?ui.open||'':null,source:numbersOn()&&!ui.open});
/* a state of the camera with the moment of the clip that is shown */
const scene=(g=clone(S))=>{const m=curMedia();return m.frames>1&&g.file===S.file?{...g,frame:ui.frame,cuts:m.cuts}:g;},KJ=()=>{const m=curMedia();return J()+(m.frames>1?'@'+ui.frame+(m.cuts?'c':''):'')+mate();};
/* a part that works with a second picture takes the next one of the folder */
const mate=()=>Render.next(S.nodes)?'>'+(Folder.after(S.file)[0]||''):'';
/* the video chip needs to know where new scenes begin. The Mac looks for that once, and only when there is a chip */
const chips=l=>l.some(n=>n.type==='video'||n.dev&&chips(n.dev.nodes));
function scenes(m=curMedia(),l=S.nodes){if(!m.src||m.cuts||!chips(l))return null;return m.cutting=m.cutting||Mac.send({do:'cuts',id:m.src}).then(c=>{m.cuts=c;const e=Folder.entry(m.id);if(e)e.cuts=c;if(m===curMedia()){if(ui.open)redraw(node(ui.open));drawTime();kick();}});}
function kick(moving){ver++;scenes();if(playing)return;const st=KJ();if(eBusy&&eOf!==st)Render.stop('front',eId);if(moving)return void quick(true);if((slow>150||sensorSize().cell>1)&&!(result&&result.st===st))quick();exact();}
/* half the size only while something moves. After a single click the first picture is a finer one, unless that would take long */
async function quick(mv){if(playing)return;if(qBusy){qAgain=mv?1:2;return;}qBusy=true;const v=ver,st=KJ(),u=live||tq>(mv?40:400)?.5:1,t=performance.now(),r=await Render.run('quick',scene(),u,wants());qBusy=false;if(playing)return void(qAgain=false);tq=(performance.now()-t)*(u<1?4:1);
 if(!(result&&(result.v>v||result.v===v&&result.exact)))show(r,v,st,false);if(qAgain){const m=qAgain===1;qAgain=false;return quick(m);}if(!eBusy&&!(result.exact&&result.st===KJ())){clearTimeout(kt);kt=setTimeout(exact,120);}}
async function exact(){clearTimeout(kt);kt=0;if(playing)return;if(eBusy){eAgain=true;return;}eBusy=true;const v=ver,st=eOf=KJ(),t=performance.now(),have=result&&result.exact&&result.ok&&result.st===st?result:null,p=Render.run('front',scene(),'exact',{...wants(),same:!!have});eId=p.id;const r=await p;eBusy=false;if(playing)return void(eAgain=false);
 if(have&&r.ok){r.rgb=have.rgb;if(!r.source)r.source=have.source;}
 if(!r.stopped){if(!have)slow=performance.now()-t;if(st===KJ()||!qBusy&&!eAgain)show(r,v,st,true);}
 if(eAgain||r.stopped&&!qBusy&&!kt){eAgain=false;return exact();}}
function show(r,v,st,ex){Object.assign(r,{v,st,exact:ex});stages=r.stages||{};result=r;if(r.image){toCv(r.image,$('pic'));window.firstPicture=window.firstPicture||performance.now();}
 clearTimeout(late);late=0;if(!ex)late=setTimeout(()=>{late=-1;layoutPic();},500);paint();if(ex)thumbNow();}
function toCv(im,c=document.createElement('canvas'),keep){if(c.width!==im.width)c.width=im.width;if(c.height!==im.height)c.height=im.height;const x=c.getContext('2d');x.globalCompositeOperation='copy';x.drawImage(im,0,0);x.globalCompositeOperation='source-over';if(!keep)im.close();return c;}
function small(c,w=200){const k=document.createElement('canvas');k.width=w;k.height=Math.round(w*c.height/c.width);const x=k.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,k.width,k.height);return k;}
function thumbNow(){if(V.cur&&result.exact){const c=V.cur;if(!dirty()&&result.ok){c.th=small($('pic'));treeDraw();}if(V.list.some(v=>!v.th))allThumbs(true);}}
/* what the picture side shows now */
const scope=()=>ui.open&&stages[ui.open]&&stages[ui.open].before?stages[ui.open]:null;
function paint(){report();if(!result)return layoutPic();const v=ui.view,dm=v==='damage';$('note').hidden=true;layoutPic();
 $('pic').hidden=dm;$('picB').hidden=v!=='compare'&&!dm;$('wipe').hidden=dm;$('under').hidden=!dm;setWipe();
 if(v==='compare')paintLeft();if(dm)paintDamage();$('scopes').hidden=!Scopes.on;if(!dm)drawScopes();
  if(ui.open){const k=node(ui.open);if(k){if(k.type==='sensor'&&!live)paintLatent();paintNear(k);}}bigDraw();}
/* the screens measure what is to be seen in the frame: the stretch you zoomed in on, in Damage only the pixels that were hit,
   in Compare both sides of the line. Large stretches skip rows, never bytes within a row */
let vis=[0,0,1,1],visK='',sq=0;
function inFrame(){const v=ui.view,dm=v==='damage',[u0,v0,u1,v1]=vis,all=u0<=0&&v0<=0&&u1>=1&&v1>=1,p=dm?result.damage:result.rgb;if(!p)return {bytes:new Uint8Array(0)};
 if(v==='compare'&&$('picB').width>1){const A=$('picB'),B=$('pic'),W=Math.min(900,B.width),H=Math.max(1,Math.round(W*B.height/B.width)),cut=Math.round(wipe*W),k=[...vis,W,H].join();
  /* both sides are measured once, then only the line between them moves */if(!result.two||result.two.k!==k){result.two=[A,B].map(c=>{const v=Scene.mk(W,H),x=v.getContext('2d',{willReadFrequently:true});x.drawImage(c,u0*c.width,v0*c.height,(u1-u0)*c.width,(v1-v0)*c.height,0,0,W,H);return Scene.rgbOf(v).bytes;});result.two.k=k;}
  const [a,b]=result.two,o=b.slice();if(cut)for(let y=0;y<H;y++)o.set(a.subarray(y*W*3,(y*W+cut)*3),y*W*3);return {bytes:o};}
 if(all&&!dm)return p;const w=p.width,h=p.height,x0=clamp(Math.floor(u0*w),0,w-1),x1=clamp(Math.ceil(u1*w),x0+1,w),y0=clamp(Math.floor(v0*h),0,h-1),y1=clamp(Math.ceil(v1*h),y0+1,h),st=Math.max(1,Math.floor((x1-x0)*(y1-y0)/1e6)),o=new Uint8Array((x1-x0)*Math.ceil((y1-y0)/st)*3),T=dmgT/100*765;let n=0;
 for(let y=y0;y<y1;y+=st){if(!dm){o.set(p.bytes.subarray((y*w+x0)*3,(y*w+x1)*3),n);n+=(x1-x0)*3;}else for(let x=x0,i=y*w+x0;x<x1;x++,i++)if(p.d[i]>T){o[n++]=p.bytes[i*3];o[n++]=p.bytes[i*3+1];o[n++]=p.bytes[i*3+2];}}return {bytes:o.subarray(0,n)};}
function drawScopes(){if(sq){cancelAnimationFrame(sq);sq=0;}if(Scopes.on&&result)Scopes.draw(numbersOn()?null:inFrame(),waveOrder(),numbers);}
/* the audio wave shows the order the open part works in, or else the last part on the way that hears the picture as sound */
const waveOrder=()=>{const o=ui.open&&node(ui.open),l=o&&sorts(o.type)?o:chain().filter(n=>sorts(n.type)).pop();return l?l.p.order:'';};
/* scrolled to this byte */Scopes.moved=b=>{hexAt=numbers.at=clamp(b,0,numbers.size);scopesSoon();};
Scopes.turned=()=>{paint();if(!numbersOn())scopesSoon();};
const scopesSoon=()=>{if(!sq)sq=requestAnimationFrame(()=>{sq=0;drawScopes();});};
/* The upper edge of the picture stays in one place, and everything else opens below it. Only when there is no room left the picture gets smaller.
   Below it one line: the size, in Damage the slider, for a clip the time line; then the screens on its width. Zoomed in, it stays inside its frame */
const TOP=54,LOW=150,exb=el('button','Export…');exb.className='sk1';exb.onclick=()=>{hideTip();if(performance.now()-shut>400)exportBox();};exb._tip=()=>['Export',ui.view==='damage'?'Saves the damage. The rest is transparent.':'Saves the picture in the resolution of the sensor.','⌘E'];
{$('cap').innerHTML='<div></div><div id="slide" role="slider" tabindex="0" aria-label="Threshold" aria-valuemin="0.4" aria-valuemax="70"><b></b></div><span id="slT"></span>';$('cap').append(exb);
 /* small damage is where it matters, so the first half of the way covers only the weak end */
 const s=$('slide'),at=t=>Math.sqrt(clamp((t-.4)/69.6,0,1)),set=u=>{u=clamp(u,0,1);dmgT=.4+69.6*u*u;if(!mq)mq=requestAnimationFrame(()=>{mq=0;if(ui.view==='damage')maskDamage();});};let mq=0;s._at=at;s.dataset.tipped='';s._tip=()=>['Threshold','Left shows every change, right only the strong ones.'];
 s.onpointerdown=e=>{if(e.button)return;e.preventDefault();e.stopPropagation();closeMenu();hideTip();s.setPointerCapture(e.pointerId);const go=q=>{const r=s.getBoundingClientRect();set((q.clientX-r.left)/r.width);};go(e);s.onpointermove=go;s.onpointerup=s.onpointercancel=()=>{s.onpointermove=s.onpointerup=s.onpointercancel=null;};};}
const isFilm=()=>curMedia().frames>1,lowH=(w=$('right').clientWidth)=>30+(isFilm()&&ui.view==='damage'?28:0)+(Scopes.on?(w<500?72:84)+10:0);
/* a drawer shows at least one full row, and leaves room for the picture */
const TH=()=>{const h=$('right').clientHeight;return clamp(th||(h>=700?224:118),118,Math.max(118,h-TOP-LOW-lowH()-8));};
function layoutPic(){drawTime();const m=sensorSize(),z=outSize(),r=$('stage').getBoundingClientRect(),big=ui.large,dm=ui.view==='damage',film=isFilm(),sh=Scopes.on?(r.width<500?72:84):0,pan=side?TH():0,w0=big?r.width:r.width-65,h0=big?r.height:Math.max(40,r.height-pan-TOP-lowH(r.width)-8),k=Math.max(.02,Math.min(w0/m.w,h0/m.h)),/* picture and frame stand on whole points. On half ones the picture is drawn a pixel beside its frame, and a line of the ground shows */sn=(v,o=0)=>Math.round(v+o)-o,bw=sn(m.w*k),bh=sn(m.h*k),bx=sn((r.width-bw)/2,r.left),by=sn(big?(r.height-bh)/2:TOP,r.top),w=sn(bw*pz.z),h=sn(bh*pz.z),f=$('frame');if(side)root.style.setProperty('--th',pan+'px');
 pz.x=clamp(pz.x,-(w-bw)/2,(w-bw)/2);pz.y=clamp(pz.y,-(h-bh)/2,(h-bh)/2);const x=sn(bx+(bw-w)/2+pz.x,r.left),y=sn(by+(bh-h)/2+pz.y,r.top),put=(e,l,t,W,H)=>{e.style.left=l+'px';e.style.top=t+'px';e.style.width=W+'px';if(H!=null)e.style.height=H+'px';};
 put(f,x,y,w,h);f.style.clipPath=pz.z>1?`inset(${by-y}px ${x+w-bx-bw}px ${y+h-by-bh}px ${bx-x}px)`:'';f.style.cursor=pz.z>1?'grab':big?'zoom-out':'zoom-in';put($('rim'),bx-1,by-1,bw+2,bh+2);$('note').style.top=by+bh/2-10+'px';vis=[(bx-x)/w,(by-y)/h,(bx+bw-x)/w,(by+bh-y)/h].map(q=>clamp(q,0,1));if(visK!==(visK=vis.map(q=>q.toFixed(4)).join())&&result){if(Scopes.on)scopesSoon();setWipe();}
 /* the pixels of a small sensor are squares */const crisp=(c,n)=>c.style.imageRendering=n<m.w&&n<w*devicePixelRatio?'pixelated':'',pB=$('picB');crisp($('pic'),z.w);crisp($('under'),z.w);crisp(pB,dm?z.w:left&&!playing&&pB.width>1?pB.width:m.w);
 const cw=Math.max(bw,Math.min(w0,420)),cx=cw===bw?bx:sn((r.width-cw)/2,r.left),two=film&&dm?28:0,tl=$('time'),c=$('cap');tl.hidden=!film;c.hidden=film&&!dm;put(c,cx,by+bh+8,cw+1);put(tl,cx-1,by+bh+7+two,cw+2);put($('scopes'),cx-1,by+bh+40+two,cw+2,sh);const home=c.hidden?tl:c;if(exb.parentNode!==home)home.append(exb);
 $('picR').textContent='[ '+curMedia().name+' ]';$('picR').style.maxHeight=(r.height-pan-28)+'px';
 /* an unreadable picture says so in this line. A clip has no room for it there, so the words stand on the picture */
 const bad=result&&!result.ok&&!dm?WHY(result):'',o=ui.open&&node(ui.open),dg=dm&&result&&result.of===(ui.open||'')&&result.damage,on=!!(dg&&dg.any),t=bad?`<em>${bad}</em>`:dm&&o&&!isI(o)?`<span class="who">${esc(nameOf(o))}</span>`:`<span>${z.w} × ${z.h}</span>`+(late===-1&&!dm?'<i class="lead0"></i><span>computing…</span>':'');if(c._t!==t){c._t=t;c.firstChild.innerHTML=t;}
 c.classList.toggle('on',on);if(on){const v=dmgT<10?dmgT.toFixed(1).replace('.0',''):Math.round(dmgT),s=$('slide');s.lastChild.style.left=s._at(dmgT)*100+'%';s.setAttribute('aria-valuenow',dmgT.toFixed(1));$('slT').textContent=(cw<460?'':'changed by ')+v+' % or more';}
 $('bad').textContent=film?bad:'';}
const WHY=r=>r.kind==='nosignal'?'No picture arrives. Connect the two red sockets.':r.kind==='tangle'?'The cables run in circles. Unplug one.':r.held!=null?'Unreadable frame. You see the last one that could be read.':r.hold?'Unreadable frame. The one before it stays.':'Unreadable file. You see its last readable state.';
/* one click makes the picture as large as this side allows, one more brings it back */
let largeAt=0;function large(on=!ui.large){if(on===!!ui.large)return;ui.large=on;largeAt=performance.now();$('main').classList.toggle('large',on);hideTip();layoutPic();if(!on)treeDraw();}
/* what stands on the left in Compare: a variant, or the clip as it came in */
const leftCam=()=>{if(left)return JSON.parse(left.j);const a=clone(first()),b=clone(lastN());return {file:S.file,exp:1,nodes:[a,b],edges:[{id:'e0',from:a.id,to:b.id,port:0}],patch:[]};};
let leftJob=null;async function paintLeft(){const c=$('picB');if(!left&&curMedia().frames<2){const k='in'+S.file;if(c._k===k)return;c._k=k;if(result)result.two=null;const s=curMedia().small(1);c.width=s.width;c.height=s.height;c.getContext('2d').drawImage(s,0,0);scopesSoon();return bigDraw();}const v=left,f=ui.frame,key=(v?v.id:'in')+S.file+'@'+f;if(c._k===key||playing)return;const g=leftCam(),of=key+(v?v.j:'');if(leftJob){if(leftJob.of===of)return;Render.stop('back',leftJob.id);}g.file=S.file;const p=Render.run('back',scene(g),'exact'),job=leftJob={of,id:p.id},r=await p;if(leftJob===job)leftJob=null;if(r.image&&ui.view==='compare'&&left===v&&g.file===S.file&&f===ui.frame&&!playing){toCv(r.image,c);c._k=key;if(result)result.two=null;layoutPic();scopesSoon();bigDraw();}}
/* damage: the pixels that were really hit, as they look now, on nothing.
   What changed less than the threshold is left out; the slider below the picture moves it */
const note=t=>{const c=$('picB');c.width=c.width;$('note').hidden=false;$('note').textContent=t;bigDraw();};
/* the whole picture behind the damage: only there while the mouse is held down */
const lift=on=>{const u=$('under'),p=$('pic');u.classList.toggle('on',on);if(on){u.width=p.width;u.height=p.height;u.getContext('2d').drawImage(p,0,0);}else setTimeout(()=>{if(!u.classList.contains('on'))u.width=u.height=1;},200);};
let dj=0;async function paintDamage(){const me=++dj,c=$('picB'),q=scope();c.style.clipPath='';c._k='';if($('under').classList.contains('on'))lift(true);
 const say=t=>{result.damage=null;note(t);layoutPic();scopesSoon();};if(!q&&ui.open&&isI(node(ui.open)))return say('A signal carries no picture, so nothing can be damaged in it.');
 const of=ui.open||'',res=result;if(!res.ok&&!q)return say(res.kind==='nosignal'||res.kind==='tangle'?WHY(res):'The file can no longer be read as a picture.');
 if(res.of!==of){const r=await Render.run('front',scene(),'exact',{nodes:of?[of]:[],damage:of,same:true});if(me!==dj||res!==result||ui.view!=='damage')return;res.of=of;res.damage=r.damage;}
 if(!res.damage)return say('After this part the file can no longer be read as a picture. The numbers in Scopes still show it.');
 maskDamage();}
function maskDamage(){const D=result.damage,c=$('picB'),x=c.getContext('2d');layoutPic();scopesSoon();if(!D)return;if(!D.any)return note(ui.open?'This part changes nothing yet.':'Nothing is damaged yet.');
 const w=D.width,h=D.height,T=dmgT/100*765;c.width=w;c.height=h;const im=x.createImageData(w,h),o=im.data,B=D.bytes,d=D.d;let n=0;for(let i=0,j=0,k=0;i<d.length;i++,j+=3,k+=4)if(d[i]>T){n++;o[k]=B[j];o[k+1]=B[j+1];o[k+2]=B[j+2];o[k+3]=255;}if(!n)return note('Only smaller changes. Move the dot left.');$('note').hidden=true;x.putImageData(im,0,0);bigDraw();}
/* the numbers: a few rows of bytes, one after the other. They begin in the middle of what the frame shows, and scrolling leads to all others. Changed ones are red.
   In a compressed file no byte has a fixed place in the picture, so there they begin at the first changed one */
let hexAt=null,hexK='';
function numbers(per,rows){numbers.size=0;const res=result,q=scope();if(!q&&(res.kind==='nosignal'||res.kind==='tangle'))return WHY(res);const b=q?q.after:res.rgb;let a=q?q.before:res.source;if(!b)return 'There is nothing to read here.';
 if(!a&&!q&&!res.asked){res.asked=true;Render.run('front',scene(),'exact',{source:true,same:true}).then(r=>{if(res===result&&r.source){res.source=r.source;scopesSoon();}});}
 if(!q&&a&&(a.width!==b.width||a.height!==b.height))a=res.source=Bytes.resize(a,b.width,b.height);const B=b.bytes,A=a&&a.kind===b.kind&&(b.kind==='file'||a.width===b.width)?a.bytes:null;let at;
 if(b.kind==='file'||!b.width){if(res.first==null||res.firstOf!==ui.open){let i=0;const n=A?Math.min(A.length,B.length):0;while(i<n&&A[i]===B[i])i++;res.first=i<n?i:0;res.firstOf=ui.open;}at=res.first;}
 else{const w=b.width,h=b.height,flat=b.order==='planar',c=flat?1:3,n=Math.ceil(per/c),x=clamp(Math.round((vis[0]+vis[2])/2*w)-(n>>1),0,Math.max(0,w-n)),y=clamp(Math.round((vis[1]+vis[3])/2*h)-(rows>>1),0,Math.max(0,h-rows));at=(y*w+x)*c;}
 /* another part of the picture, another picture or another part: from the middle again */{const k=[...vis,curMedia().id,ui.open||''].join();if(k!==hexK){hexK=k;hexAt=null;}if(hexAt!=null)at=hexAt;at=clamp(at-at%per,0,Math.max(0,Math.ceil(B.length/per)-rows)*per);numbers.at=at;numbers.size=B.length;}
 return Array.from({length:rows},(_,i)=>Array.from({length:per},(_,j)=>{const k=at+i*per+j;return k<B.length?[B[k],!!A&&A[k]!==B[k]]:null;}).filter(Boolean));}
/* the sensor shows its own charge: the real, damaged pixels as a print in the colour of the ink. Only the brightest wells turn yellow */
function print(p){const c=$('latent');if(c.width!==p.width||c.height!==p.height){c.width=p.width;c.height=p.height;}const x=c.getContext('2d'),im=x.createImageData(p.width,p.height),d=new Uint32Array(im.data.buffer),a=p.bytes;for(let i=0,j=0;i<d.length;i++,j+=3)d[i]=LUT[(a[j]*77+a[j+1]*150+a[j+2]*29)>>8];x.putImageData(im,0,0);}
const mkLUT=()=>{const blue=root.dataset.ink==='blue';return Uint32Array.from({length:256},(_,i)=>{const v=Math.pow(i/255,.85),t=Math.pow(Math.max(0,(v-.8)/.2),1.2),a=blue?[16+140*v,20+160*v,58+197*v]:[14+200*v,14+197*v,14+190*v],y=blue?[255,232,150]:[255,196,40];const [r,g,b]=a.map((c,k)=>Math.round(Math.min(255,c+(y[k]-c)*t)));return r|g<<8|b<<16|0xff000000;});};let LUT=mkLUT();
function paintLatent(){const n=ui.open&&node(ui.open),c=$('latent');c.hidden=!(n&&n.type==='sensor');if(c.hidden)return;const s=stages[n.id];print(s?Bytes.thin(s.after,Math.max(1,Math.floor(s.after.width/900))):Scene.rgbOf(curMedia().small(.5)));placeOver();}
function placeOver(){const n=ui.open&&node(ui.open),c=$('latent');if(!n){c.hidden=true;$('cracked').setAttribute('hidden','');$('tools').hidden=true;return;}const k=cam.z/5,X=u=>cam.x+(n.x+u/5)*cam.z,Y=v=>cam.y+(n.y+(v+18)/5)*cam.z;if(!c.hidden){c.style.left=X(AR.x)+'px';c.style.top=Y(AR.y)+'px';c.style.width=AR.w*k+'px';c.style.height=AR.h*k+'px';}{const k2=$('cracked');k2.toggleAttribute('hidden',c.hidden||!fresh(n));if(!k2.hasAttribute('hidden')){k2.setAttribute('style',c.getAttribute('style'));const m=JSON.stringify((n.p.marks||[]).map(m=>[m.pts,m.seed,m.k==='leak'?m.hot||.1:0]).sort((a,b)=>!a[2]-!b[2]));if(k2._m!==m){k2._m=m;k2.innerHTML=`<g class="dr">${JSON.parse(m).map(([l,s,hot])=>{const at=l.map(p=>[AR.x+clamp(p[0],0,1)*AR.w,AR.y+clamp(p[1],0,1)*AR.h]);if(hot)return Crack.heat(at,s|0,hot).svg;const q=Crack.stone(at,s|0);return `<path class="chasm" d="${q.hole}"/>${q.svg}`;}).join('')}</g>`;}}}$('tools').style.left=X(300)+'px';$('tools').style.top=Math.min(bs.h-46-low(),n.type==='device'?cam.y+(n.y+108)*cam.z:Y(382)+8)+'px';}
/* traces, small pictures and bytes inside an opened part */
const RGB3=['#e8604f','#46b862','#5b86f0'];
Drawn.feed(id=>stages[id]);
function paintNear(n){const g=gOf(n.id);if(!g)return;const s=stages[n.id];if(s&&s.before&&fresh(n)){if(!drag&&Drawn.stale(n)){redraw(n);return;}const e=g.querySelector('.env'),q=g.querySelector('.order');if(e)e.innerHTML=Drawn.env(n)||(n.type==='waveform'?Drawn.sound(n,s.before):'');if(q)q.classList.toggle('idle',s.before.kind==='file');}else if(s&&s.before){const o=[...g.querySelectorAll('.wv:not(.rk)')];if(o.length){const sh=scrH(n.type),w=scrW(n.type),whole=n.type==='waveform',tr=(p,y0,h)=>{const b=p.bytes,N=w/2,row=p.width?p.width*3*Math.floor(p.height*.55):b.length>>1,len=p.width?p.width*3:3000;let d='';for(let i=0;i<N;i++){const v=b[whole?Math.floor(i/N*b.length):row+Math.floor(i/N*len/3)*3]||0;d+=(i?'L':'M')+(80+i*2)+' '+f1(y0+h-3-v/255*(h-6));}return d;};if(!sorts(n.type)){o[0].setAttribute('d',tr(s.before,36,sh/2));o[1].setAttribute('d',tr(s.after,36+sh/2,sh/2));}
  /* red, green and blue as they are worked through: side by side all the way, or one after the other */
  else{const planar=n.p.order==='planar',sound=(p,y0,h)=>{if(!p.width)return `<path d="${tr(p,y0,h)}"/>`;const W=p.width,H=p.height,one=whole?W*H:W,r0=whole?0:W*Math.floor(H*.55),K=w/2;return RGB3.map((col,c)=>{const a=planar?Math.ceil(K*c/3):0,b=planar?Math.ceil(K*(c+1)/3):K;let d='';for(let i=a;i<b;i++)d+=(i>a?'L':'M')+(80+i*2)+' '+f1(y0+h-3-p.bytes[(r0+Math.min(one-1,Math.floor((planar?i/K*3-c:i/K)*one)))*3+c]/255*(h-6));return `<path style="stroke:${col}" d="${d}"/>`;}).join('')+(planar?`<path class="cutp" d="M${80+w/3} ${y0+3}v${h-6}M${80+w*2/3} ${y0+3}v${h-6}"/>`:'');};
   o[0].innerHTML=sound(s.before,36,sh/2);o[1].innerHTML=sound(s.after,36+sh/2,sh/2);const q=g.querySelector('.order');if(q)q.classList.toggle('idle',s.before.kind==='file');}}}
 g.querySelectorAll('.ith').forEach(i=>{const m=i.dataset.s==='b'?media.find(k=>k.id===(n.p.b==='next'?Folder.after(S.file)[0]:n.p.b)):curMedia();if(!m)return;if(i.dataset.i){const f=+i.dataset.i,t=m.stills=m.stills||new Map();if(!t.has(f))t.set(f,m.at(150,100,f).then(p=>{const c=document.createElement('canvas');c.width=150;c.height=100;const x=c.getContext('2d'),im=x.createImageData(150,100);for(let a=0,b=0;b<im.data.length;a+=3,b+=4){im.data[b]=p.bytes[a];im.data[b+1]=p.bytes[a+1];im.data[b+2]=p.bytes[a+2];im.data[b+3]=255;}x.putImageData(im,0,0);return c.toDataURL();}));t.get(f).then(u=>i.setAttribute('href',u),()=>{});}else i.setAttribute('href',m.frames<2&&m._ith||(m._ith=small(m.small(.25),200).toDataURL()));});if(n.type==='video')nowField(g);
 if(n.type==='hex'&&s){hexVals=Array.from({length:128},(_,i)=>s.after.bytes[Math.floor((i+.001)/128*s.after.bytes.length)].toString(16).padStart(2,'0'));g.querySelectorAll('[data-h=byte] text').forEach((t,i)=>t.textContent=hexVals[i]);}}

/* ---------- what is done can be undone; what is left becomes a variant */
/* a step: the state before it, and the variant it belonged to */
function step(j,cur=V.cur,gone){undoL.push({j,cur,gone});if(undoL.length>120)undoL.shift();redoL=[];}
function done(noKick){clearTimeout(we);we=0;prune();S.nodes.forEach(plainP);const j=J();if(j!==last){step(last);last=j;}drawAll();if(!noKick)kick();treeDraw();report();}
function restore(j){const f=S.file;S=JSON.parse(j);S.file=f;last=J();ui.sel.clear();if(ui.open&&!node(ui.open)){ui.open=null;handOff();}drawAll();kick();treeDraw();report();}
function back(from,to){const e=from.pop();if(!e)return;to.push({j:last,cur:V.cur,gone:e.gone});if(e.gone)inOut(e.gone);if(V.list.includes(e.cur))V.cur=e.cur;restore(e.j);}
const undo=()=>{flush();if(!cancel())back(undoL,redoL);},redo=()=>{flush();if(!cancel())back(redoL,undoL);};
/* a dial turned by scrolling or with the arrow keys is one step as soon as it rests, or as soon as something else happens */
const flush=quiet=>{if(!we)return;if(!quiet)return void keep(()=>done());/* the mouse is already down on what is drawn there, so nothing is drawn anew */clearTimeout(we);we=0;S.nodes.forEach(plainP);const j=J();if(j!==last){step(last);last=j;}kick();report();},later=()=>{const on=!we;clearTimeout(we);we=setTimeout(()=>flush(),350);if(on)report();};
/* repairing leaves empty lists behind. Without them a mended part is the same as a new one */
function plainP(n){const p=n.p,L=p.lines,none=k=>delete p[k];['marks','loose','links','drop','patches'].forEach(k=>p[k]&&!p[k].length&&none(k));['z','live'].forEach(k=>p[k]&&!Object.keys(p[k]).length&&none(k));['quant','matrix'].forEach(k=>p[k]&&p[k].every(v=>v==null)&&none(k));
 if(p.wires&&p.wires.routes.join()==='0,1,2,4'&&!p.wires.cut.some(Boolean))none('wires');if(L&&!L.cut.length&&!L.short.length&&(!L.from||L.from.every((v,i)=>v===i)))none('lines');if(n.dev)n.dev.nodes.forEach(plainP);}
const bare=j=>{const s=JSON.parse(j);delete s.file;return JSON.stringify(s);},dirty=()=>V.cur&&bare(J())!==bare(V.cur.j);
/* moving parts around changes the bench, but not the picture: that is no variant */
const still=j=>{const s=JSON.parse(j);delete s.file;s.nodes.forEach(n=>{delete n.x;delete n.y;});return JSON.stringify([s.nodes,s.edges.map(e=>[e.from,e.to,e.port]),s.patch.map(c=>[c.from,c.to,c.port]),s.exp]);},news=()=>!V.cur||still(J())!==still(V.cur.j);
let vid=1;function addVariant(name){const v={id:vid++,parent:V.cur&&V.cur.id,name:name||'Start',j:J(),th:null};V.list.push(v);V.cur=v;treeDraw();report();}
function openVariant(v){flush();if(v===V.cur&&!dirty())return;const was=J(),o=ui.open;ui.open=null;if(o)handOff();if(news())addVariant(o&&node(o)?nameOf(node(o)):'Bench');else if(dirty())V.cur.j=was;const from=V.cur;V.cur=v;const f=S.file;S=JSON.parse(v.j);S.file=f;last=J();if(last!==was||from!==v)step(was,from);ui.sel.clear();drawAll();whole();kick();treeDraw();report();}
/* takes a variant out of the tree, or puts it back. What grew from it hangs on the one before */
function inOut(g){const v=g.v;if(V.list.includes(v)){g.i=V.list.indexOf(v);g.kids=V.list.filter(k=>k.parent===v.id);V.list.splice(g.i,1);g.kids.forEach(k=>k.parent=v.parent);if(left===v){left=null;$('picB')._k='';}}else{V.list.splice(g.i,0,v);g.kids.forEach(k=>k.parent=v.id);}}
function dropVariant(v){if(!v.parent)return;if(ui.open)leave(true);const g={v},was=V.cur;step(last,was,g);inOut(g);if(was===v){V.cur=V.list.find(k=>k.id===v.parent);const f=S.file,s=JSON.parse(V.cur.j);s.file=f;restore(JSON.stringify(s));}else{treeDraw();report();}if(ui.view==='compare')paint();}
/* the left side of Compare: a variant, or nothing for the picture as it was */
const toLeft=v=>{left=v;$('picB')._k='';if(ui.view==='compare'){paint();treeDraw();}else view('compare');},pickV=id=>{const v=V.list.find(k=>k.id===id);v?openVariant(v):toLeft(null);};
function treeDraw(){const box=$('tree');if(box.hidden)return;const kids=id=>V.list.filter(v=>v.parent===id),pos={};let row=0;const go=(v,d)=>{const k=kids(v.id);pos[v.id]=[d,row];k.forEach((c,i)=>{if(i)row++;go(c,d+1);});};kids(null).forEach((v,i)=>{if(i)row++;go(v,0);});let p='',h='';const X=d=>169+d*136,Y=r=>18+r*100;V.list.forEach(v=>{const q=pos[v.id];if(!q)return;if(v.parent){const a=pos[v.parent],y=Y(q[1])+32.5,ax=X(a[0])+97,bx=X(q[0])-1,mx=X(a[0])+116.5;p+=a[1]===q[1]?`M${ax} ${y}H${bx}`:`M${ax} ${Y(a[1])+32.5}H${mx}V${y}H${bx}`;}});
 const sl=box.scrollLeft,st=box.scrollTop;box.innerHTML=`<div id="treeIn" style="width:${Math.max(...Object.values(pos).map(q=>X(q[0])),0)+129}px;height:${Y(row)+96}px"><svg width="1" height="1"><path d="${p}"/></svg></div>`;V.list.forEach(v=>{const q=pos[v.id];if(!q)return;const b=el('button',`<i></i><span>${esc(v.name)}</span>`);b.className='vt'+(v===V.cur?' cur'+(dirty()?' hand':''):'')+(ui.view==='compare'&&left===v?' left':'');b.style.left=X(q[0])+'px';b.style.top=Y(q[1])+'px';b.dataset.v=v.id;b.tabIndex=0;tipOn(b,()=>[v.name,v.parent?`What the camera looked like after you left this part. Click to put it back on the bench, or drag it onto the picture to compare.`:'The camera as you found it.']);if(v.th)b.firstChild.append(v.th);$('treeIn').append(b);});
 {const m=curMedia(),b=el('button','<i></i><span>Original</span>');b.className='vt'+(ui.view==='compare'&&!left?' left':'');b.style.left='33px';b.style.top=Y(0)+'px';b.dataset.v=0;b.tabIndex=0;tipOn(b,()=>['Original','Your picture before it went through the camera. Click to compare with it.']);m._o=m._o||small(m.small(Math.min(1,300/m.w)));b.firstChild.append(m._o);$('treeIn').append(b);}
 box.scrollLeft=sl;box.scrollTop=st;const q=V.cur&&pos[V.cur.id];if(q&&box._cur!==V.cur){box._cur=V.cur;const x=X(q[0]),y=Y(q[1]),W=box.clientWidth,H=box.clientHeight;if(x<sl+20||x+110>sl+W)box.scrollLeft=x+129-W;/* Original stays in sight while there is room */if(y<st+10||y+90>st+H)box.scrollTop=y-18;}}
const copyC=c=>{const k=document.createElement('canvas');k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0);return k;};
/* another picture: all small pictures are made anew, one after the other */
let tj=0;async function allThumbs(miss){const me=++tj;for(const v of V.list){if(miss&&v.th)continue;const g=JSON.parse(v.j);g.file=S.file;const r=await Render.run('back',scene(g),.25);if(me!==tj)return;if(r.image){v.th=small(toCv(r.image));treeDraw();}}}
let sj=0;async function showPic(e){const me=++sj;let m;try{m=await Folder.need(e.id);}catch(x){if(me===sj)toast(x.message);return false;}if(me!==sj||!m)return;if(m.id!==S.file){playing=false;ui.frame=0;}S.file=m.id;last=J();pz={z:1,x:0,y:0};$('pic').style.imageRendering='';$('picB')._k='';kick();allThumbs();folderDraw();return true;}

/* ---------- a clip: playing it, and moving through it
   While it plays every frame is shown, so a heavy camera runs slower the first time. What has been worked out once is kept and runs at full pace */
let playing=false,pj=0,tape=new Map(),tapeOf='',tapeB=0;
function clearTape(){tape.forEach(r=>r.image&&r.image.close());tape=new Map();tapeB=0;}
function play(on=!playing){const m=curMedia();if(m.frames<2||on===playing)return;if(!on){playing=false;pj++;drawTime();return kick();}
 if(eBusy)Render.stop('front',eId);clearTimeout(kt);kt=0;clearTimeout(late);late=0;playing=true;drawTime();run(++pj);}
async function run(me){const m=curMedia(),F=m.frames,ask=(f,st,look,u)=>{const p=Render.run('quick',{...scene(),frame:f},u,look,'play');p.st=st;return p;};let next=new Map(),due=performance.now(),good=null;await scenes();
 while(playing&&me===pj){const st=J()+m.id+mate(),quiet=!ui.open&&ui.view==='image'&&!Scopes.on,look=quiet?null:wants(),f=(ui.frame+1)%F,mode=st+quiet+(look?JSON.stringify(look):'');if(tapeOf!==st){clearTape();tapeOf=st;}
  let r=quiet&&tape.get(f),mine=!!r;if(!r){const p=next.get(f)&&next.get(f).st===mode?next.get(f):ask(f,mode,look,.5);next.delete(f);/* the two after it are worked on while this one is shown */for(let i=1;i<3;i++){const g=(f+i)%F;if(!(quiet&&tape.has(g))&&!(next.get(g)&&next.get(g).st===mode))next.set(g,ask(g,mode,look,.5));}
   const L=ui.view==='compare'?Render.run('back',{...scene(leftCam()),file:m.id,frame:f},.5):null;r=await p;if(L){const l=await L;if(l.image&&playing&&me===pj){toCv(l.image,$('picB'));$('picB')._k='';if(result)result.two=null;}}}
  if(!playing||me!==pj)break;if(r.stopped)continue;
  const wait=due-performance.now();if(wait>2)await new Promise(q=>setTimeout(q,wait-2));await new Promise(requestAnimationFrame);if(!playing||me!==pj)break;due=Math.max(performance.now()-4,due)+1000/m.fps;
  if(quiet&&!mine&&r.image&&J()+m.id+mate()===st){const b=r.image.width*r.image.height*4;if(tapeB+b<4e8){tape.set(f,r);tapeB+=b;mine=true;}}
  ui.frame=f;const was=result&&result.ok;/* an unreadable frame: the one before it stays */if(r.ok||!good){if(r.image)toCv(r.image,$('pic'),mine);if(r.ok)good=r;}else r.hold=true;
  Object.assign(r,{v:ver,st:null,exact:false});result=r;stages=r.stages||{};if(quiet){drawTime();if(was!==r.ok||f===0)layoutPic();bigDraw();}else{drawTime();paint();}}}
function seek(f,moving){const m=curMedia();if(m.frames<2)return;if(playing){playing=false;pj++;}ui.frame=clamp(Math.round(f),0,m.frames-1);drawTime();kick(moving);}
/* the line below the picture: play, the whole clip with its full pictures as marks, and the time */
{const t=$('time'),b=el('button'),l=el('div','<i></i><b></b>'),s=el('span');b.className='ib';b.setAttribute('aria-label','Play');b.onclick=()=>{hideTip();play();};b._tip=()=>[playing?'Pause':'Play','Shows every frame, so a heavy camera runs slower the first time.','Space'];
 l.setAttribute('role','slider');l.setAttribute('aria-label','Place in the clip');t.append(b,l,s);l.onpointerdown=e=>{if(e.button)return;e.preventDefault();l.setPointerCapture(e.pointerId);const go=(q,mv)=>{const r=l.getBoundingClientRect();seek((q.clientX-r.left)/r.width*(curMedia().frames-1),mv);};go(e,true);l.onpointermove=q=>go(q,true);l.onpointerup=l.onpointercancel=()=>{l.onpointermove=l.onpointerup=l.onpointercancel=null;kick();};};}
function drawTime(){const m=curMedia(),t=$('time');if(!m||m.frames<2)return;const [b,l,s]=t.children,F=m.frames,ic=playing?'pause':'play';if(b._i!==ic){b._i=ic;b.innerHTML=ICON[ic];b.setAttribute('aria-label',playing?'Pause':'Play');}
 const n=S.nodes.find(k=>k.type==='video'),gone=n&&n.p.drop||[],marks=n?Scene.reel(F,m.cuts).keys.map(k=>`<u${gone.includes(k)?' class="no"':''} style="left:${k/(F-1)*100}%"></u>`).join(''):'';if(l._m!==marks){l._m=marks;l.firstChild.innerHTML=marks;}
 l.lastChild.style.left=ui.frame/(F-1)*100+'%';l.setAttribute('aria-valuenow',ui.frame+1);const q=x=>{const c=Math.floor(x/m.fps);return Math.floor(c/60)+':'+String(c%60).padStart(2,'0')+'.'+String(Math.floor(x%m.fps+.01)).padStart(2,'0');};s.textContent=q(ui.frame);
 if(ui.open&&node(ui.open)&&node(ui.open).type==='video'){const g=gOf(ui.open);if(g)nowField(g);}}
function nowField(g){let b=null;g.querySelectorAll('[data-i]').forEach(e=>{e.classList.remove('now');if(+e.dataset.i<=ui.frame&&(!b||+e.dataset.i>=+b.dataset.i)&&e.dataset.h)b=e;});if(b)b.classList.add('now');}
function flip(d){hideTip();const l=Folder.list,i=l.findIndex(m=>m.id===(flipTo||S.file));if(l.length<2)return;const e=l[(i+d+l.length)%l.length];flipTo=e.id;showPic(e).then(()=>{if(flipTo===e.id)flipTo=null;});}let flipTo=null;

/* ---------- parts come and go */
const PLACE=n=>({sensor:0,clock:0,adc:1,bus:1,board:1,buffer:1,processor:2,video:2,flash:3,controller:3,fat:3,in:-1,out:9})[n.type]??2.5;
function link(a,b){S.edges=S.edges.filter(e=>e.to!==b);S.edges.push({id:'e'+(uid++),from:a,to:b,port:0});}
function between(n,e){const to=e.to,from=e.from;link(n.id,to);link(from,n.id);}
function usual(n){const c=chain();if(c[0].type!=='in')return null;let i=0;c.forEach((k,j)=>{if(k.type!=='out'&&PLACE(k)<=PLACE(n))i=j;});return inE(c[i+1].id);}
const hits=(x,y,not)=>parts().some(k=>!not.includes(k)&&Math.abs(k.x-x)<W+G[0]*.9&&Math.abs(k.y-y)<Hh+G[1]*1.900);
/* one rule for everything that is put down: the nearest place where there is room. Several parts go there together */
function room(l){let b=[0,0],bd=1e9;for(let r=0;r<60&&r*26-1<bd;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const X=i*G[0],Y=j*G[1],d=Math.hypot(X,Y*1.300)-(j>0?1:0);if(d<bd&&!l.some(n=>hits(n.x+X,n.y+Y,l))){bd=d;b=[X,Y];}}l.forEach(n=>{n.x+=b[0];n.y+=b[1];});}
/* new numbers for everything in a device, on every level, so that two of a kind can be opened on one bench. Returns a way to
   translate the name of a socket, "part.socket" or "device.part.socket" */
function anew(d){const m=new Map(),deep=new Map();d.nodes.forEach(n=>{const i='n'+(uid++);m.set(n.id,i);n.id=i;if(n.dev)deep.set(i,anew(n.dev));});
 const plug=(i,s)=>deep.has(i)?deep.get(i)(s):s;d.edges.forEach(e=>{e.id='e'+(uid++);e.from=m.get(e.from);e.to=m.get(e.to);});(d.patch||[]).forEach(c=>{c.id='c'+(uid++);c.from=m.get(c.from);c.to=m.get(c.to);c.port=plug(c.to,c.port);});
 const name=s=>{const [a,b]=halves(s),i=m.get(a);return i?i+'.'+plug(i,b):s;};d.socks=(d.socks||[]).map(s=>halves(name(s.join('.'))));return name;}
function make(k){if(k.dev){const d=clone(k.dev);anew(d);return newNode('device',{dev:d});}const n=newNode(k.type);if(PARTS[k.type].b)n.p.b='next';return n;}
function addPart(k,p){const n=make(k);let e=null;if(!isI(n)){if(p)e=nearCable(p[0]+60,p[1]+40);e=e||usual(n);}
 if(!p){if(e){const a=node(e.from),b=node(e.to);p=!io(a)&&!io(b)?[(a.x+b.x)/2,(a.y+b.y)/2]:!io(b)?[b.x-150*dir(b),b.y]:!io(a)?[a.x+150*dir(a),a.y]:null;}const l=parts();if(!p)p=l.length?[Math.min(...l.map(k=>k.x))+150,Math.max(...l.map(k=>k.y))+140]:toW(rect().left+bs.w-260,rect().top+110);}
 [n.x,n.y]=p;snap(n);room([n]);S.nodes.push(n);if(e)between(n,e);done();{const r=rect(),[x0,y0]=toW(r.left,r.top),[x1,y1]=toW(r.right,r.bottom-low());if(n.x<x0||n.y<y0||n.x+W>x1||n.y+Hh>y1)whole();}return n;}
/* the cable a part from a drawer goes into: the one under it, or without one the usual place. It lights up beforehand */
const goal=(k,p)=>{const t=k.dev?'device':k.type;return isI({type:t})?null:p&&nearCable(p[0]+60,p[1]+40)||usual({type:t});},lit=e=>{$('cables').querySelectorAll('.hot').forEach(q=>q.classList.remove('hot'));const g=e&&$('cables').querySelector(`[data-e="${e.id}"] .wire`);if(g)g.classList.add('hot');};
/* a device with a sensor in it is a whole camera. A click puts it in the place of the one on the bench, in one step. Loose parts stay */
const camera=d=>d.nodes.some(n=>n.type==='sensor'||!!n.dev&&camera(n.dev));
function instead(k){const run=way(),off=new Set([...run,...signals(run.map(n=>n.id),S.nodes.map(n=>n.id))].map(n=>n.id)),n=make(k),mean=v=>run.reduce((s,q)=>s+q[v],0)/run.length;S.nodes=S.nodes.filter(q=>!off.has(q.id));S.edges=S.edges.filter(e=>!off.has(e.from)&&!off.has(e.to));S.patch=S.patch.filter(c=>!off.has(c.from)&&!off.has(c.to));
 [n.x,n.y]=run.length?[mean('x'),mean('y')]:toW(rect().left+bs.w/2,rect().top+bs.h/2);snap(n);room([n]);S.nodes.push(n);link(first().id,n.id);link(n.id,lastN().id);ui.sel.clear();done();whole();return n;}
const putIn=k=>k.dev&&camera(k.dev)?instead(k):addPart(k);
function nearCable(x,y,not){let b=null,bd=26;$('cables').querySelectorAll('[data-e]').forEach(g=>{const e=S.edges.find(k=>k.id===g.dataset.e);if(!e||not&&(e.from===not||e.to===not))return;const p=g.lastChild,L=p.getTotalLength();for(let i=0;i<=24;i++){const q=p.getPointAtLength(L*i/24),d=Math.hypot(q.x-x,q.y-y);if(d<bd){bd=d;b=e;}}});return b;}
/* the cable closes behind a part that goes away or moves to another cable */
function unhook(id){const a=inE(id);outE(id).forEach(e=>{if(a)e.from=a.from;else S.edges=S.edges.filter(k=>k!==e);});S.edges=S.edges.filter(e=>e.to!==id);}
function remove(ids){ids=[...ids].filter(i=>node(i)&&!/^(in|out)$/.test(node(i).type));if(!ids.length)return;if(ui.open&&ids.includes(ui.open)){ui.open=null;handOff();}ids.forEach(id=>{unhook(id);S.patch=S.patch.filter(c=>c.from!==id&&c.to!==id);S.nodes=S.nodes.filter(n=>n.id!==id);ui.sel.delete(id);});done();}
/* tidy. A camera laid out in readable rows keeps them, every part only moves to the nearest place of an even grid.
   Otherwise the way of the picture is laid out anew, in rows that turn. It starts top left or top right, wherever you started it. Signals stand below the part they work on */
function arrange(anim=true){const P=parts();if(!P.length)return whole();const run=way(),rest=P.filter(n=>!run.includes(n)),pos=new Map(),w=bs.w-130,h=bs.h-low()-96,colW=c=>c<=3?240:c===4?180:150,rowH=(r,z)=>r<2?140:clamp(Math.floor((h/z-Hh-20)/(r-1)/20)*20,140,220);
 /* what stands at about the same height is a row, what stands at about the same distance a column */
 const lanes=(k,m)=>{const g=[];[...P].sort((a,b)=>a[k]-b[k]).forEach(n=>{const l=g[g.length-1];if(l&&n[k]-l.sum/l.n<m){l.sum+=n[k];l.n++;l.has.add(n);}else g.push({sum:n[k],n:1,has:new Set([n])});});return n=>g.findIndex(l=>l.has.has(n));};
 {const col=lanes('x',75),row=lanes('y',70),rows={};P.forEach(n=>(rows[row(n)]=rows[row(n)]||[]).push(n));Object.keys(rows).forEach(r=>{let last=-1;rows[r].sort((a,b)=>a.x-b.x).forEach(n=>{last=Math.max(last+1,col(n));pos.set(n,[last,+r]);});});
  const used=[...new Set([...pos.values()].map(p=>p[0]))].sort((a,b)=>a-b);pos.forEach(p=>p[0]=used.indexOf(p[0]));}
 let good=true,d=0;run.forEach((n,i)=>{const a=pos.get(run[i-1]),b=pos.get(n);if(!a)return;if(b[1]<a[1])good=false;else if(b[1]===a[1]){const q=Math.sign(b[0]-a[0]);if(d&&q!==d)good=false;d=q;}else d=0;});
 if(!good){pos.clear();const left=run[0].x<run.reduce((s,n)=>s+n.x,0)/run.length,aim=n=>{let k=n;for(let i=0;i<9&&k&&!run.includes(k);i++){const c=S.patch.find(c=>c.from===k.id);k=c&&node(c.to);}return run.indexOf(k);};let K=1,bz=0;for(let c=1;c<=Math.min(6,run.length);c++){const r=Math.ceil(run.length/c)+(rest.length?1:0),z=Math.min(1.25,w/((c-1)*colW(c)+W),h/((r-1)*140+Hh+20));if(z>bz*1.02){bz=z;K=c;}}
  const extra={};rest.forEach(n=>{const i=aim(n),r=i<0?1e6:Math.floor(i/K);(extra[r]=extra[r]||[]).push([n,i]);});let y=0;const line=r=>{const l=extra[r];if(!l)return;const used=new Set();l.forEach(([n,i])=>{const t=i<0?0:pos.get(run[i])[0]-1;let c=0;for(let k=0;k<40;k++){c=t+(k&1?(k+1)/2:-k/2);if(c>=0&&!used.has(c))break;}used.add(c);pos.set(n,[c,y]);});y++;};
  for(let r=0;r*K<run.length;r++){const l=run.slice(r*K,r*K+K),rev=left===!!(r%2);l.forEach((n,i)=>pos.set(n,[rev?K-1-i:i,y]));y++;line(r);}line(1e6);}
 const C=Math.max(...[...pos.values()].map(p=>p[0]))+1,Q=Math.max(...[...pos.values()].map(p=>p[1]))+1,cx=colW(C),cy=rowH(Q,Math.min(1.25,w/((C-1)*cx+W)));
 const from=new Map(P.map(n=>[n,[n.x,n.y]])),set=u=>P.forEach(n=>{const a=from.get(n),b=pos.get(n);n.x=a[0]+(b[0]*cx-a[0])*u;n.y=a[1]+(b[1]*cy-a[1])*u;});
 set(1);const j=J();if(j!==last&&anim)step(last);last=j;if(!anim)return;whole();const t0=performance.now(),f=t=>{const u=clamp((t-t0)/260,0,1);set(1-Math.pow(1-u,3));P.forEach(n=>{const g=gOf(n.id);if(g)g.setAttribute('transform',`translate(${n.x} ${n.y})`);});drawCables();drawPorts();if(u<1)requestAnimationFrame(f);else{drawAll();treeDraw();}};requestAnimationFrame(f);}
const cleanup=()=>{if(ui.open)leave(true);arrange();};
/* the shutter: a new exposure. All damage stays where it is and turns out a little differently */
function shoot(){const go=n=>{if(n.type==='device')n.dev.nodes.forEach(go);const d=damage(n);if(d.b||d.l)n.p.seed=rint();};S.nodes.forEach(go);S.exp++;done();$('stage').animate&&$('frame').animate([{opacity:0},{opacity:1}],{duration:110});}
/* repairing puts everything back: damage, dials and choices. What is inside a device keeps its settings, they make the device what it is.
   What is whole stays untouched, so that is no step to undo */
function mendNode(n,all){const p=n.p,D=def(n),hurt=['marks','z','live','links','drop','loose','patches','lines','wires','quant','matrix'];if(all){(D.dials||[]).forEach(k=>{if((p.d[k[0]]??k[4])!==k[4])p.d[k[0]]=k[4];});if(D.sel&&(p.d[D.sel[0]]??1)!==1)p.d[D.sel[0]]=1;if(D.opts&&(p[D.opts[0]]||D.opts[1][0])!==D.opts[1][0])p[D.opts[0]]=D.opts[1][0];['res','fps','order','join'].forEach(k=>delete p[k]);}
 if(hurt.some(k=>p[k]))p.seed=0;hurt.forEach(k=>delete p[k]);if(n.type==='device')n.dev.nodes.forEach(m=>mendNode(m));}
const turned=n=>{const p=n.p,D=def(n);return (D.dials||[]).some(k=>(p.d[k[0]]??k[4])!==k[4])||!!(p.res||p.fps||p.order||p.join)||!!D.sel&&(p.d[D.sel[0]]??1)!==1||!!D.opts&&(p[D.opts[0]]||D.opts[1][0])!==D.opts[1][0];};
function repair(ids){ids.map(node).forEach(n=>mendNode(n,true));done();}
function repairAll(){S.nodes.forEach(n=>mendNode(n,true));done();}

/* ---------- a selection becomes a device */
function rowOf(ids){const l=ids.map(node).filter(n=>n&&!isI(n));if(!l.length)return {why:'Select at least one part on the cable from In to Out.'};const c=chain().filter(n=>l.includes(n));if(c.length!==l.length)return {why:'All parts must be on the cable from In to Out.'};for(let i=1;i<c.length;i++)if(inE(c[i].id).from!==c[i-1].id)return {why:'The parts must follow each other on the cable.'};return {row:c};}
/* the signals plugged into these parts, also through one another. only: just these, and just if they move nothing else */
function signals(ids,only){const has=new Set(ids),l=new Set();for(let n=-1;n!==l.size;){n=l.size;S.patch.forEach(c=>{if((has.has(c.to)||l.has(c.to))&&isI(node(c.from)))l.add(c.from);});}
 if(only){l.forEach(i=>only.includes(i)||l.delete(i));for(let n=-1;n!==l.size;){n=l.size;S.patch.forEach(c=>{if(l.has(c.from)&&!has.has(c.to)&&!l.has(c.to))l.delete(c.from);});}}return S.nodes.filter(n=>l.has(n.id));}
/* sg: the signals that come along. Where another one is plugged in, the socket shows on the outside */
function fold(row,sg=[]){const a=newNode('in'),b=newNode('out'),l=[a,...clone(row),b],socks=[],patch=[],own=new Set([...row,...sg].map(k=>k.id)),fed=new Set();S.patch.forEach(c=>{if(!own.has(c.to))return;if(own.has(c.from)){patch.push({...c});fed.add(c.to+'.'+c.port);}else if(node(c.to).type!=='device')socks.push([c.to,c.port]);});/* what a device inside shows on its outside can still be reached */row.forEach(k=>{if(k.type==='device')socksOf(k).forEach(s=>fed.has(k.id+'.'+s)||socks.push([k.id,s]));});return {nodes:[...l,...clone(sg)],edges:l.slice(1).map((k,i)=>({id:'e'+(uid++),from:l[i].id,to:k.id,port:0})),patch,socks,look:Frank.build(),...from(row)};}
/* a device on the bench, together with the signals plugged into it */
function packed(n){const d=clone(n.dev),sg=signals([n.id]);if(!sg.length)return d;const own=new Set(sg.map(k=>k.id)),name=d.nodes.some(k=>own.has(k.id))?anew(d):s=>s,cable=(c,to,port)=>d.patch.push({id:'c'+(uid++),from:c.from,to,port});d.patch=d.patch||[];d.nodes.push(...clone(sg));
 S.patch.forEach(c=>{if(!own.has(c.from))return;if(own.has(c.to))cable(c,c.to,c.port);else if(c.to===n.id){const [i,s]=halves(name(c.port));cable(c,i,s);d.socks=(d.socks||[]).filter(q=>q[0]!==i||q[1]!==s);}});return d;}
/* a device made of others says so */
function from(row){const l=[],add=q=>{if(q&&q.name&&!l.some(k=>k.name===q.name&&k.by===(q.by||'')))l.push({name:q.name,by:q.by||''});};row.forEach(n=>{if(n.type==='device'){add(n.dev);(n.dev.based||[]).forEach(add);}});(S.groups||[]).forEach(g=>{if(g.ids.some(i=>row.some(n=>n.id===i))){add(g);(g.based||[]).forEach(add);}});return l.length?{based:l.slice(0,6)}:{};}
/* the selected parts, or without a selection the whole camera */
function saveDevice(ids){const all=!ids,q=all?{row:chain().filter(n=>!io(n))}:rowOf(ids);if(q.why)return toast(q.why);if(!q.row.length)return toast('Put a part on the bench first.');
 /* one device alone is not packed into another one: it is saved again as it is now */const again=q.row.length===1&&q.row[0].type==='device'&&q.row[0],sg=signals(q.row.map(n=>n.id)),d=again?{...packed(again),...from(q.row)}:fold(q.row,sg),not=[...new Set((all?parts():ids.map(node)).filter(n=>n&&!q.row.includes(n)&&!sg.includes(n)).map(nameOf))];
 const box=el('div',`<h2>Save as Device</h2><div class="dz"></div><p>Click the device for a new one, right click goes back.</p>${not.length?`<p id="fkNot">Not included: ${esc(not.join(', '))}.</p>`:''}<button class="stage" id="fkStage" aria-label="Device. Click for a new one, right click or Delete goes back."></button><input class="n" id="fkIn" aria-label="Name" placeholder="Name of your device" maxlength="28"><div class="by"><input id="fkBy" aria-label="Creator" placeholder="Creator" maxlength="28"><input id="fkNote" aria-label="Note" placeholder="Note" maxlength="140"></div><div class="row"><span class="gap"></span><button class="bt" id="fkNo">Cancel</button><button class="bt main" id="fkOk">Save</button></div><button id="fkTea" class="tea"><span aria-hidden="true">☕</span> Buy me a coffee</button>`);box.className='box dvb';$('modal').innerHTML='';$('modal').append(box);$('modal').hidden=false;
 const now=Frank.stage($('fkStage'),d.look);/* choosing a drawing leaves the cursor in the name */$('fkStage').onmousedown=e=>e.preventDefault();$('fkBy').value=creator;if(again){$('fkIn').value=d.name||'';$('fkNote').value=(d.note||'').slice(0,140);}
 const close=()=>{$('modal').hidden=true;hideTip();};$('fkNo').onclick=close;$('fkTea').onclick=()=>Mac.send({do:'coffee'});$('fkIn').focus();box.querySelectorAll('input').forEach(i=>i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')$('fkOk').click();if(e.key==='Escape')close();});
 $('fkOk').onclick=()=>{const name=$('fkIn').value.trim()||'Device '+(devs.length+1);creator=$('fkBy').value.trim();report();close();Object.assign(d,{name,look:now(),by:creator,note:$('fkNote').value.trim()});keepDevice({name,dev:bareDevice(d)});/* the device on the bench goes by the new name, so Save Changes finds it */if(again){const {look,by,note}=d;Object.assign(again.dev,{name,look,by,note});done();}shelf='dev';shelfDraw();lines();};}
let creator=window.startCreator||'';
/* a device from your drawer that was changed on the bench can take the place of the old one, which goes to the Trash */
const kept=d=>devs.find(q=>q.file&&q.name===d.name&&(q.dev.by||'')===(d.by||'')),gist=d=>{const id=new Map(d.nodes.map((n,i)=>[n.id,i]));return JSON.stringify([d.look,d.nodes.map(n=>[n.type,n.p,n.dev?gist(n.dev):0]),(d.socks||[]).map(([i,s])=>id.get(i)+'.'+s.replace(/n\d+\./g,'')).sort(),(d.patch||[]).map(c=>id.get(c.from)+'>'+id.get(c.to)+'.'+c.port.replace(/n\d+\./g,'')).sort()]);};
async function saveOver(d){const k=kept(d);if(!k)return;if(!await Mac.send({do:'dropDevice',file:k.file}))return toast('“'+k.name+'” could not be replaced.');k.dev={...bareDevice(d),name:k.name};const f=await Mac.send({do:'keepDevice',name:k.name,text:deviceText(k.dev)});k.file=f||undefined;shelfDraw();toast(f?'“'+k.name+'” is saved. The old one is in the Trash.':'“'+k.name+'” could not be kept in the drawer.');}
const overEntry=(d,why)=>{const k=d&&kept(d);return k||why?[['Save Changes',k&&gist(bareDevice(d))!==gist(bareDevice(k.dev))&&(()=>saveOver(d)),'',why]]:[];};
/* the shelf is kept on this Mac, one file per device. A device never carries a picture along */
function bareDevice(d){d=clone(d);const go=n=>{if(n.p.b!=='next')delete n.p.b;if(n.dev)n.dev.nodes.forEach(go);};d.nodes.forEach(go);return d;}
const deviceText=d=>JSON.stringify({format:'databand device',version:Project.vers(bareDevice(d)),...bareDevice(d)});
function keepDevice(d){devs.unshift(d);Mac.send({do:'keepDevice',name:d.name,text:deviceText(d.dev)}).then(f=>{if(f)d.file=f;else toast('“'+d.name+'” could not be kept in the drawer.');});}
function readDevice(t){const d=JSON.parse(t);if(d.version>2)throw Error('newer');return Check.device(d);}
async function loadDevices(){const l=[];for(const q of await Mac.send({do:'devices'}))try{const d=readDevice(q.text);l.push({name:d.name,dev:d,file:q.file});}catch(e){}if(l.length){devs.push(...l);devs.sort((a,b)=>!!b.file-!!a.file);shelfDraw();}}
const exportDevice=d=>save(new Blob([deviceText(d)]),d.name+'.dbdevice');
async function dropDevice(d){if(!await Mac.send({do:'dropDevice',file:d.file}))return toast('“'+d.name+'” could not be removed.');devs.splice(devs.indexOf(d),1);shelfDraw();toast('“'+d.name+'” is in the Trash.');}
/* the parts shrink to one in their place, with the signals that are in it. The others stay outside, their cables stay in */
function collapse(row,d){const n=newNode('device',{dev:d}),ids=row.map(k=>k.id),a=inE(ids[0]),b=outE(ids[ids.length-1]);n.x=row.reduce((s,k)=>s+k.x,0)/row.length;n.y=row.reduce((s,k)=>s+k.y,0)/row.length;snap(n);const sg=d.nodes.filter(isI).map(k=>k.id);S.patch=S.patch.filter(c=>!sg.includes(c.from));S.nodes=S.nodes.filter(k=>!ids.includes(k.id)&&!sg.includes(k.id));S.nodes.push(n);b.forEach(e=>e.from=n.id);S.edges=S.edges.filter(e=>!ids.includes(e.from)&&(!ids.includes(e.to)));if(a)link(a.from,n.id);S.patch.forEach(c=>{if(ids.includes(c.to)||sg.includes(c.to)){c.port=c.to+'.'+c.port;c.to=n.id;}});ui.sel=new Set([n.id]);done();}
function openUp(id){const n=node(id);/* a file from before could hold numbers that are taken on the bench */if(n.dev.nodes.some(k=>node(k.id))){const name=anew(n.dev);S.patch.forEach(c=>{if(c.to===id)c.port=name(c.port);});}const run=n.dev.nodes.filter(k=>!io(k)&&!isI(k)),l=[...run,...n.dev.nodes.filter(isI)],a=inE(id),o=outE(id);if(ui.open===id){ui.open=null;handOff();}S.nodes=S.nodes.filter(k=>k!==n);
 /* a free field, big enough for all of them */
 const cols=Math.min(3,l.length),rows=Math.ceil(l.length/cols),w=cols*150-30,h=rows*140-60;let best=null,bd=1e9;for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){const x=n.x-(w-W)/2+i*60,y=n.y+j*40,d=Math.hypot(x-n.x,(y-n.y)*1.2);if(d>=bd)continue;if(!parts().some(k=>k.x<x+w+45&&k.x+W>x-45&&k.y<y+h+75&&k.y+Hh>y-75)){bd=d;best=[x,y];}}const [bx,by]=best||[n.x,Math.max(...parts().map(k=>k.y),n.y)+180];
 l.forEach((k,i)=>{k.x=bx+(i%cols)*150;k.y=by+Math.floor(i/cols)*140;snap(k);S.nodes.push(k);if(i&&i<run.length)link(run[i-1].id,k.id);});if(a){S.edges=S.edges.filter(e=>e!==a);link(a.from,run[0].id);}o.forEach(e=>e.from=run[run.length-1].id);S.patch.forEach(c=>{if(c.to===id)[c.to,c.port]=halves(c.port);});S.patch.push(...(n.dev.patch||[]).map(c=>({...c,id:'c'+(uid++)})));
 (S.groups=S.groups||[]).push({id:'g'+(uid++),name:n.dev.name,look:n.dev.look,by:n.dev.by,note:n.dev.note,...(n.dev.based?{based:n.dev.based}:{}),ids:l.map(k=>k.id),socks:n.dev.socks||[],at:[n.x,n.y]});done();whole();}
/* and back: whatever stands between its parts by now is folded in with them */
function ofGroup(g,all){const c=chain(),i=g.ids.filter(id=>!isI(node(id))).map(id=>c.findIndex(n=>n.id===id)),ok=i.length&&i.every(k=>k>=0);if(!ok)return {why:'All parts of '+g.name+' must be on the cable from In to Out.'};
 const row=c.slice(Math.min(...i),Math.max(...i)+1),q=rowOf(row.map(n=>n.id));if(q.why)return q;/* its own signals go in again; to save it, everything that is plugged in */const d=fold(q.row,signals(row.map(n=>n.id),all?null:g.ids));Object.assign(d,{name:g.name,look:g.look,by:g.by,note:g.note,based:g.based});if(!d.based)delete d.based;g.socks.forEach(k=>{if(d.nodes.some(n=>n.id===k[0])&&!d.patch.some(x=>x.to===k[0]&&x.port===k[1])&&!d.socks.some(x=>x[0]===k[0]&&x[1]===k[1]))d.socks.push(k);});return {row:q.row,d};}
function closeUp(gid){const g=(S.groups||[]).find(k=>k.id===gid);if(!g)return;const q=ofGroup(g);if(q.why)return toast(q.why);S.groups=S.groups.filter(k=>k!==g);collapse(q.row,q.d);whole();}
function drawGroups(){let s='';(S.groups||[]).forEach(g=>{const l=g.ids.map(node).filter(Boolean);if(!l.length)return;const fs=Math.max(8.5,Math.min(28,10/cam.z)),x=Math.min(...l.map(n=>n.x))-32,y=Math.min(...l.map(n=>n.y))-18,X=Math.max(...l.map(n=>n.x))+W+32,Y=Math.max(...l.map(n=>n.y))+Hh+fs*1.5+14;s+=`<g class="grp" data-g="${g.id}"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(X-x)}" height="${f1(Y-y)}"/><text class="nm" x="${f1(x+4)}" y="${f1(Y+fs+4)}" font-size="${fs}">${esc(g.name)}</text></g>`;});$('groups').innerHTML=s;/* the edge again, above the cables, so it can always be clicked */$('gtop').innerHTML=s.replace(/<text[^]*?<\/text>/g,'');}
const prune=()=>{if(S.groups)S.groups=S.groups.map(g=>({...g,ids:g.ids.filter(node)})).filter(g=>g.ids.length);};

/* ---------- the hand on the bench */
let drag=null;
bench.addEventListener('pointerdown',e=>{hideTip();closeMenu();if(e.button===2||!e.button&&performance.now()-calm<350)return;if(e.button===1||space)return begin(e,{k:'pan',x:cam.x,y:cam.y});if(e.ctrlKey)return;stopFly();
 const pl=e.target.closest('.pl');if(pl)return begin(e,{k:'plug',q:{...pl.dataset},pid:e.pointerId});
 const wi=e.target.closest('.cbs [data-e],.cbs [data-c]');if(wi){const c=S.edges.find(q=>q.id===wi.dataset.e)||S.patch.find(q=>q.id===wi.dataset.c);if(c)return begin(e,{k:'wire',c,x:cam.x,y:cam.y});}
 const g=e.target.closest('.pt'),n=g&&node(g.dataset.id);
 if(n&&ui.open===n.id){const h=e.target.closest('[data-h]');if(h)return nearDown(e,h,n);return begin(e,{k:'pan',x:cam.x,y:cam.y});}
 if(n){const sel=ui.sel.has(n.id);if(e.shiftKey){sel?ui.sel.delete(n.id):ui.sel.add(n.id);drawAll();return;}const ids=sel?[...ui.sel]:[n.id];return begin(e,{k:'move',id:n.id,ids,from:ids.map(i=>[node(i).x,node(i).y]),was:sel});}
 if(ui.open)return begin(e,{k:'pan',x:cam.x,y:cam.y,leave:true});
 const gr=e.target.closest('.grp');begin(e,{k:'marq',g:gr&&!e.shiftKey?gr.dataset.g:null,keep:e.shiftKey?new Set(ui.sel):new Set()});});
function begin(e,d){drag={...d,sx:e.clientX,sy:e.clientY,moved:false};bench.setPointerCapture(e.pointerId);}
/* Esc or ⌘Z in the middle of it: everything goes back to where it was. carry: the same for something from a drawer */
let carry=null;function cancel(){if(carry){carry();return true;}const d=drag;if(!d)return false;drag=null;live=null;$('marq').setAttribute('hidden','');bench.classList.remove('pulling');if((d.k==='pan'||d.k==='wire')&&d.moved){cam.x=d.x;cam.y=d.y;look();}else if(d.k==='marq')ui.sel=new Set(d.keep);else if(J()!==last){S=JSON.parse(last);kick();}drawAll();return true;}
const beside=e=>{const r=rect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom-low();};
bench.addEventListener('pointermove',e=>{const d=drag;moveHand(e);if(!d)return over(e);/* a slip of a pixel or two turns nothing */if(d.k==='turn'&&!d.moved){if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)>=3){d.moved=true;d.sx=e.clientX;d.sy=e.clientY;}return;}const dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(!d.moved&&Math.hypot(dx,dy)<4&&d.k!=='paint')return;d.moved=true;
 if(d.k==='plug'){pullStart({clientX:d.sx,clientY:d.sy,pointerId:d.pid},d.q);pullMove(e);}
 else if(d.k==='wire'){if(ui.open){cam.x=d.x+dx;cam.y=d.y+dy;look();}}
 else if(d.k==='pan'){cam.x=d.x+dx;cam.y=d.y+dy;look();}
 else if(d.k==='move'){d.ids.forEach((id,i)=>{const n=node(id);n.x=d.from[i][0]+dx/cam.z;n.y=d.from[i][1]+dy/cam.z;gOf(id).setAttribute('transform',`translate(${n.x} ${n.y})`);});drawCables();drawPorts();if(d.ids.length===1&&!isI(node(d.id))){const n=node(d.id),c=nearCable(n.x+60,n.y+40,d.id);if(c)$('cables').querySelector(`[data-e="${c.id}"] .wire`).classList.add('hot');}}
 else if(d.k==='marq'){const r=rect(),x=Math.min(d.sx,e.clientX)-r.left,y=Math.min(d.sy,e.clientY)-r.top,m=$('marq');m.removeAttribute('hidden');m.setAttribute('x',x);m.setAttribute('y',y);m.setAttribute('width',Math.abs(dx));m.setAttribute('height',Math.abs(dy));const a=toW(Math.min(d.sx,e.clientX),Math.min(d.sy,e.clientY)),b=toW(Math.max(d.sx,e.clientX),Math.max(d.sy,e.clientY));ui.sel=new Set(d.keep);parts().forEach(n=>{if(n.x<b[0]&&n.x+W>a[0]&&n.y<b[1]&&n.y+Hh>a[1])ui.sel.add(n.id);gOf(n.id).classList.toggle('sel',ui.sel.has(n.id));});}
 else if(d.k==='pull')pullMove(e);else if(d.k==='rewire')rewireMove(d,e);else if(d.k==='late'){/* sideways or down, as the line hangs */setD(d.n,d.b,d.v+(Math.abs(dx)>Math.abs(dy)?dx:dy)*120/320);redraw(d.n);kick(true);}else if(d.k==='turn'){d.at=d.to&&inPart(e,node(ui.open));turn(d,d.hor?dx:-dy);}else if(d.k==='paint')paintMove(e);else if(d.k==='cell')cellAt(e);});
const up=e=>{const d=drag;if(d&&d.k==='move'&&d.moved&&beside(e))return void cancel();drag=null;if(!d)return;$('marq').setAttribute('hidden','');
 if(d.k==='move'){if(!d.moved){openPart(d.id);return;}const l=d.ids.map(node),n=node(d.id);l.forEach(snap);if(l.length===1&&!isI(n)){const c=nearCable(n.x+60,n.y+40,n.id);if(c){unhook(n.id);between(n,c);}}if(l.some((k,i)=>k.x!==d.from[i][0]||k.y!==d.from[i][1]))room(l);done(true);kick();}
 else if(d.k==='plug'){const q=d.q,c=q.kind==='in'?inE(q.n):q.kind==='ctl'?S.patch.find(k=>k.to===q.n&&k.port===q.s):outE(q.n)[0]||S.patch.find(k=>k.from===q.n);if(c)travel(c,e);}
 else if(d.k==='wire'){if(!d.moved)travel(d.c,e);}
 else if(d.k==='marq'){const g=!d.moved&&d.g;if(!d.moved)ui.sel.clear();if(g)return closeUp(g);drawAll();}
 else if(d.k==='pan'){if(!d.moved&&d.leave){leave();calm=performance.now();}}
 else if(d.k==='rewire'||d.k==='late'){if(!d.moved)press(e,d.h,d.n);else done();}
 else if(d.k==='pull')pullEnd(d);else if(d.k==='paint')paintEnd();else if(d.k==='turn'||d.k==='cell')done();};
bench.addEventListener('pointerup',up);bench.addEventListener('pointercancel',()=>cancel());
/* along the cable: from an opened part to the one at its other end; from the bench to the end you cannot see */
function travel(c,e){const a=node(c.from),b=node(c.to);if(!a||!b)return;if(io(a)||io(b))return;if(ui.open)return openPart(ui.open===a.id?b.id:ui.open===b.id?a.id:farEnd(a,b,e).id);const r=rect(),seen=n=>{const x=cam.x+(n.x+60)*cam.z,y=cam.y+(n.y+40)*cam.z;return x>0&&y>0&&x<r.width&&y<r.height-low();};if(cam.z>1.75||!seen(a)||!seen(b))openPart((seen(a)&&!seen(b)?b:seen(b)&&!seen(a)?a:farEnd(a,b,e)).id);}
const farEnd=(a,b,e)=>{const [x,y]=toW(e.clientX,e.clientY),d=n=>Math.hypot(n.x+60-x,n.y+40-y);return d(a)>d(b)?a:b;};
function over(e){const g=e.target.closest&&(e.target.closest('.pt')||e.target.closest('.pl'));let id=g?g.dataset.id||g.dataset.n:null;const c=e.target.closest&&e.target.closest('.cbs g');if(c){const k=S.edges.find(q=>q.id===c.dataset.e)||S.patch.find(q=>q.id===c.dataset.c);id=k?k.to:null;}if(id!==hovId)hoverPorts(id);}
/* cables */
function pullStart(e,q){let kind=q.kind,n=q.n,s=q.s,was=null;if(kind==='in'){const k=inE(n);if(k){was=k;S.edges=S.edges.filter(x=>x!==k);n=k.from;kind='out';}}else if(kind==='ctl'){const k=S.patch.find(c=>c.to===n&&c.port===s);if(k){was=k;S.patch=S.patch.filter(x=>x!==k);n=k.from;kind='out';}}
 begin(e,{k:'pull',from:{n,kind,s},was});drag.moved=true;bench.classList.add('pulling');drawCables();drawPorts();const src=node(n),inst=isI(src);$('ports').querySelectorAll('.pl').forEach(p=>{const m=node(p.dataset.n),k=p.dataset.kind;const ok=kind==='out'?(p.dataset.n!==n&&(inst?k==='ctl':k==='in')):kind==='in'?(k==='out'&&!isI(m)&&m.id!==n):(k==='out'&&isI(m)&&m.id!==n);p.classList.toggle('ok',ok);});pullMove(e);}
function pullMove(e){const d=drag,[x,y]=toW(e.clientX,e.clientY);let b=null,bd=26/cam.z;$('ports').querySelectorAll('.pl.ok').forEach(p=>{const q=at(node(p.dataset.n),p.dataset.kind,p.dataset.s),r=Math.hypot(q[0]-x,q[1]-y);p.classList.remove('aim');if(r<bd){bd=r;b=p;}});if(b)b.classList.add('aim');d.aim=b;const a=at(node(d.from.n),d.from.kind,d.from.s),t=b?at(node(b.dataset.n),b.dataset.kind,b.dataset.s):[x,y];const c=isI(node(d.from.n))||d.from.kind==='ctl';$('pull').setAttribute('class','wire'+(c?' ctl':''));const D=d.from.kind==='out',B=b?node(b.dataset.n):null,p=dir(node(d.from.n)),q=B&&!c?dir(B):null,A=D?a:t,Z=D?t:a,u=D?p:q||p,v=D?q||p:p,m=Math.max(20,Math.hypot(Z[0]-A[0],Z[1]-A[1])*.35);$('pull').setAttribute('d',c?signal(A,Z):`M${f1(A[0])} ${f1(A[1])}C${f1(A[0]+u*m)} ${f1(A[1])} ${f1(Z[0]-v*m)} ${f1(Z[1])} ${f1(Z[0])} ${f1(Z[1])}`);}
function pullEnd(d){bench.classList.remove('pulling');const a=d.from,b=d.aim&&d.aim.dataset;if(b){let from=a,to={n:b.n,kind:b.kind,s:b.s};if(a.kind!=='out')[from,to]=[to,from];if(to.kind==='ctl'){S.patch=S.patch.filter(c=>!(c.to===to.n&&c.port===to.s));S.patch.push({id:'c'+(uid++),from:from.n,to:to.n,port:to.s});}else link(from.n,to.n);}
 /* a plug that went back to where it was has changed nothing */const was=JSON.parse(last),same=s=>JSON.stringify([s.edges.map(e=>[e.from,e.to,e.port]).sort(),s.patch.map(c=>[c.from,c.to,c.port]).sort()]);if(same(was)===same(S)){S.edges=was.edges;S.patch=was.patch;}done();}
/* turning, pressing and painting on an opened part. A click only ever does more damage; the right button repairs */
function setD(n,k,v){const K=def(n).dials.find(q=>q[0]===k),st=K[6]||1,edge=n.type==='waveform'&&(k==='start'||k==='end'),/* From and To stop at each other */to=clamp(+(Math.round(v/st)*st).toFixed(3),k==='end'&&edge?Math.min(1,+((n.p.d.start??0)+.01).toFixed(3)):K[2],k==='start'&&edge?Math.max(0,+((n.p.d.end??1)-.01).toFixed(3)):K[3]);if((n.p.d[k]??K[4])!==to)n.p.d[k]=to;}
/* resolution and frame rate of the sensor: [now, most]. What stands at the most is not kept, so another picture gets all its own pixels.
   v goes on without steps, so slow scrolling adds up */
const readAt=(n,k)=>{const m=sensorSize(),top=k==='res'?Math.max(m.w,m.h):Math.max(1,Math.round(curMedia().fps||1));return [Math.min(n.p[k]||1e9,top),top];};
Object.assign(window,{readAt,sensorSize});
function readTo(n,k,v,px){const top=readAt(n,k)[1];v=clamp(k==='res'?v*Math.pow(2,px/160):v+px/14,k==='res'?8:1,top);const r=Math.round(v);if(r>=top)delete n.p[k];else n.p[k]=r;return v;}
function turn(d,px){const n=node(ui.open);if(d.read){readTo(n,d.read,d.v,px*2);redraw(n);return kick(true);}if(d.num){const p=n.p,i=d.i,lo=d.key==='quant'?1:-200,hi=d.key==='quant'?255:200;p[d.key]=p[d.key]||[];const v=clamp(Math.round(d.v+px*(d.key==='quant'?.8:1)),lo,hi);/* the number it had when it was new counts as none */p[d.key][i]=v===(d.key==='quant'?qdef(i):i%4?0:100)?null:v;}else if(d.byte!=null){n.p.patches=n.p.patches||[];let q=n.p.patches.find(l=>Math.floor(l.x*128)===d.byte);const v=clamp(Math.round(d.v+px),0,255);if(d.fresh==null)d.fresh=!q;/* back at the byte that was there: nothing is overwritten */if(d.fresh&&v===d.v)n.p.patches=n.p.patches.filter(l=>l!==q);else{if(!q)n.p.patches.push(q={x:(d.byte+.001)/128,v,n:1});q.v=v;}}
 else if(d.to)setD(n,d.key,d.to(d.at));else{const K=def(n).dials.find(q=>q[0]===d.key),R=K[3]-K[2];setD(n,d.key,d.log?d.v*Math.pow(2,px/40):d.v+px*R/(d.hor||190));}redraw(n);kick(true);}
/* sliders lie under the hand: what follows the pointer, and how far it was from the middle of the handle when it took hold */
function follows(n,K,kind,[x,y]){const v=n.p.d[K[0]]??K[4],rail=(at,back,i)=>{const off=[x,y][i]-at(v);return q=>back(q[i]-off);};
 if(kind==='fader')return rail(v=>193.7-1.19*v,q=>(193.7-q)/1.19,1);
 if(kind==='edge')return rail(v=>54+492*v,q=>(q-54)/492,0);
 if(kind==='bar'&&fresh(n))return rail(v=>88+.4*v,q=>(q-88)/.4,0);
 if(kind==='arrows'&&fresh(n))return rail(v=>45+510*v/K[3],q=>(q-45)*K[3]/510,0);
 if(kind==='length')return rail(v=>275-84*(v-1)/49,q=>1+(275-q)*49/84,1);
 if(kind==='cross')return rail(v=>64+2.32*v,q=>(q-64)/2.32,1);
 if(kind==='limit'){const up=y<164?-1:1;return rail(v=>164+up*780/Math.sqrt(v),q=>608400/Math.max(6,(q-164)*up)**2,1);}
 if(kind==='flag'&&fresh(n))return q=>{let b=0,d=1e9;for(let i=0;i<40;i++){const [a,c]=Drawn.cluAt(i),r=Math.hypot(a-q[0],c-q[1]);if(r<d){d=r;b=i;}}return Math.floor((b+1)*2.5);/* whole numbers, and never one cluster too many */};
 return null;}
function nearDown(e,h,n){const k=h.dataset.h,p=n.p,i=+h.dataset.i;
 if(k==='dial'){if(fresh(n)&&h.matches('.idle'))return;const K=def(n).dials.find(q=>q[0]===h.dataset.k),kind=h.dataset.kind,to=follows(n,K,kind,inPart(e,n));return begin(e,{k:'turn',to,key:K[0],v:n.p.d[K[0]]??K[4],hor:kind==='knob'?0:kind==='line'||kind==='flag'||kind==='arrows'?440*cam.z/5:kind==='bar'?160*cam.z/5:320});}
 if(k==='read')return begin(e,{k:'turn',read:h.dataset.k,v:readAt(n,h.dataset.k)[0]});
 if(k==='num')return begin(e,{k:'turn',num:1,key:h.dataset.k,i,v:(p[h.dataset.k]||[])[i]??(h.dataset.k==='quant'?qdef(i):i%4?0:100)});
 if(k==='byte')return begin(e,{k:'turn',byte:i,v:parseInt(hexVals[i],16)||0});
 if(k==='area')return paintStart(e,n);
 if(k==='cell'){begin(e,{k:'cell',seen:new Set()});return cellAt(e);}
 /* the middle of a bus line: pulled along, its bit arrives later. A click still cuts it */
 if(n.type==='bus'&&k==='line'&&!h.matches('.cut,.loose')&&Math.abs(inPart(e,n)[0]-300)<130)return begin(e,{k:'late',n,h:{h:k,b:h.dataset.b},b:'lag'+h.dataset.b,v:(p.d||{})['lag'+h.dataset.b]||0});
 if(n.type!=='board'&&/^(wire|wend|src|dst|line|pin|pinL|clu)$/.test(k)){const q=inPart(e,n);return begin(e,{k:'rewire',n,h:{h:k,b:h.dataset.b,i:h.dataset.i},g:Rewire.grab(n,h,q),was:JSON.stringify(n.p),aim:''});}
 press(e,h.dataset,n);}
/* a wire in the hand: the picture already shows what would happen if it were let go here */
const inPart=(e,n)=>{const [x,y]=toW(e.clientX,e.clientY);return [(x-n.x)*5,(y-n.y)*5-18];};
function rewireMove(d,e){const n=d.n,[x,y]=inPart(e,n),t=Rewire.aim(n,d.g,x,y),id=t?t.kind+t.id:'';if(id!==d.aim){d.aim=id;n.p=JSON.parse(d.was);if(t)Rewire.apply(n,d.g,t);redraw(n);kick(true);}
 const g=gOf(n.id).querySelector('.near'),o=g.querySelector('.rw');if(o)o.remove();if(!t&&d.g.i>=0)g.querySelectorAll(fresh(n)?`[data-w="${d.g.i}"]>path`:n.type==='sensor'?`[data-h=wire][data-i="${d.g.i}"]`:`[data-h=line][data-b="${d.g.i}"] .trc,[data-h=line][data-b="${d.g.i}"] .tr,[data-kind=trace][data-k=lag${d.g.i}] .trc`).forEach(q=>q.style.opacity=.25);const b=document.createElementNS(NS,'g');b.setAttribute('class','rw');b.innerHTML=Rewire.svg(n,d.g,t,x,y);g.append(b);}
function press(e,D,n){const k=D.h,p=n.p,i=+D.i,h={dataset:D};
 if(k==='zone'){const o=h.dataset.live?(p.live=p.live||{}):(p.z=p.z||{});o[h.dataset.k]=harder(n.type,h.dataset.k,o[h.dataset.k]);}
 else if(k==='tool'){ui.tool=D.v;tools();return redraw(n);}
 else if(k==='flip'){if(n.type==='filter'){p.mode=p.mode==='high'?'low':'high';BANDS[p.mode].forEach((v,j)=>p.d['b'+j]=v);}else p.clip=p.clip==='hard'?'wrap':'hard';}
 else if(k==='join'){if(!inUse(n,'b'))return;if(D.v==='×')delete p.join;else p.join=D.v;}
 else if(k==='pad'){p.d.start=i/8;p.d.end=(i+1)/8;}
 else if(k==='order'){if(p.order)delete p.order;else p.order='planar';}
 else if(k==='opt'){const D=def(n),v=h.dataset.v;if(D.opts){if((p[D.opts[0]]||D.opts[1][0])!==v)p[D.opts[0]]=v;}else if((p.d[D.sel[0]]??1)!==+v)p.d[D.sel[0]]=+v;}
 else if(k==='src'||k==='dst'||k==='pinL'||n.type==='board')return;
 else if(k==='line'||k==='pin'){const b=+h.dataset.b,L=p.lines=p.lines||{cut:[],short:[]};p.loose=p.loose||[];if(L.cut.includes(b)){L.cut=L.cut.filter(x=>x!==b);p.loose.push(b);}else if(!p.loose.includes(b))L.cut.push(b);}
 else if(k==='wire'||k==='wend'){p.wires=p.wires||{routes:[0,1,2,4],cut:[0,0,0,0]};p.wires.cut[i]=Math.min(2,p.wires.cut[i]+1);}
 else if(k==='strip'){p.live=p.live||{};p.live[h.dataset.k]=1;}
 else if(k==='uv')ui.uv=!ui.uv;
 else if(k==='clu'){p.links=p.links||[];const x=(i+.5)/40;if(p.links.some(l=>Math.floor(l.x*40)===i))p.links=p.links.filter(l=>Math.floor(l.x*40)!==i);else p.links.push({k:'cross',x,to:0,...{k:'jump',to:(((i*7+11)%40===i+1?i+20:(i*7+11))%40+.5)/40}});}
 else if(k==='iframe'){p.drop=p.drop||[];if(p.drop.includes(i))p.drop=p.drop.filter(f=>f!==i);else p.drop.push(i);}
 else if(k==='pframe')return seek(i);
 else if(k==='isock'){sockToggle(n,h.dataset.n,h.dataset.s);return;}
 else return begin(e,{k:'pan',x:cam.x,y:cam.y});done();}
function sockToggle(n,id,s){const l=n.dev.socks=n.dev.socks||[],i=l.findIndex(q=>q[0]===id&&q[1]===s);if(i<0)l.push([id,s]);else{l.splice(i,1);S.patch=S.patch.filter(c=>!(c.to===n.id&&c.port===id+'.'+s));}done();}
/* right click on an opened part repairs the one thing under the pointer. Beside everything, the menu of the part comes up */
function mend(e,n){hideTip();const h=e.target.closest('[data-h]'),p=n.p,k=h&&h.dataset.h,i=h&&+h.dataset.i,ask=()=>{if(e.clientX!=null)menu(e.clientX,e.clientY,partMenu([n.id]));};if(!h||k==='inner'&&n.type!=='device')return ask();
 if(k==='area'){const q=uv(e,n),far=m=>{const l=m.pts||[[m.x,m.y]];let b=9;l.forEach((a,j)=>{const c=l[j+1]||a,vx=(c[0]-a[0])*1.5,vy=c[1]-a[1],L=vx*vx+vy*vy,u=L?clamp(((q[0]-a[0])*1.5*vx+(q[1]-a[1])*vy)/L,0,1):0;b=Math.min(b,Math.hypot((q[0]-a[0])*1.5-vx*u,q[1]-a[1]-vy*u));});return b;};let m=null,d=.09;(p.marks||[]).forEach(x=>{const y=far(x);if(y<=d){d=y;m=x;}});if(!m)return ask();p.marks=p.marks.filter(x=>x!==m);}
 else if(k==='cell')p.marks=(p.marks||[]).filter(m=>Math.floor(m.x*FC*FR)!==i);
 else if(k==='zone'){const o=h.dataset.live?p.live:p.z;if(o)delete o[h.dataset.k];}
 else if(k==='strip'){if(p.live)delete p.live[h.dataset.k];}
 else if(k==='line'||k==='pin'||k==='pinL'){const b=+h.dataset.b;Rewire.home(n,b);if(n.type==='bus')p.d['lag'+b]=0;if(p.lines){p.lines.cut=p.lines.cut.filter(x=>x!==b);p.lines.short=p.lines.short.filter(x=>!x.includes(b));}p.loose=(p.loose||[]).filter(x=>x!==b);}
 else if(k==='wire'||k==='wend'||k==='dst'){if(p.wires){Rewire.home(n,i);p.wires.cut[i]=0;}}
 else if(k==='src')return;
 else if(k==='clu')p.links=(p.links||[]).filter(l=>Math.floor(l.x*40)!==i);
 else if(k==='dial'){const K=def(n).dials.find(q=>q[0]===h.dataset.k);setD(n,K[0],n.type==='filter'&&K[0]!=='mix'&&BANDS[n.p.mode]&&n.p.d.b0!==undefined?BANDS[n.p.mode][+K[0].slice(1)]:K[4]);}
 else if(k==='iframe')p.drop=(p.drop||[]).filter(f=>f!==i);
 else if(k==='num'){const l=p[h.dataset.k];if(l&&l[i]!=null)l[i]=null;}
 else if(k==='read')delete p[h.dataset.k];
 else if(k==='order')delete p.order;
 else if(k==='byte')p.patches=(p.patches||[]).filter(l=>Math.floor(l.x*128)!==i);
 else if(k==='inner'){const m=n.dev.nodes.find(q=>q.id===h.dataset.i);if(m)mendNode(m);}
 else return ask();done();}
/* stone and flame on the sensor */
const uv=(e,n)=>{const [x,y]=toW(e.clientX,e.clientY);return [((x-n.x)*5-AR.x)/AR.w,((y-n.y)*5-18-AR.y)/AR.h];};
function paintStart(e,n){const q=uv(e,n),fl=ui.tool==='flame';begin(e,{k:'paint'});const m={k:fl?'leak':'scratch',pts:[q.map(v=>+v.toFixed(4))],seed:rint(),hot:fl?.12:undefined,deep:fl?1:undefined};live={m,n,base:stages[n.id]?stages[n.id].after:Scene.rgbOf(curMedia().small(1)),dirty:true,t0:performance.now()};n.p.marks=(n.p.marks||[]).concat(m);liveLoop();}
function liveLoop(){if(!live)return;const L=live;if(L.base.kind==='rgb'&&L.base.width>900)L.base=Bytes.resize(L.base,900,Math.round(900*L.base.height/L.base.width));if(L.m.k==='leak'&&L.m.pts.length<3&&L.m.hot<1){L.m.hot=Math.min(1,.12+(performance.now()-L.t0)/1300);L.dirty=true;}if(L.dirty){L.dirty=false;placeOver();if(L.base.kind==='rgb'){const b=L.base,k=(L.n.p.res||1e9)/Math.max(b.width,b.height);print(k<1?Bytes.resize(Cut.run(Bytes.resize(b,Math.max(1,Math.round(b.width*k)),Math.max(1,Math.round(b.height*k))),L.m,0),b.width,b.height):Cut.run(b,L.m,0));}L.ticks=(L.ticks||0)+1;if(!qBusy&&L.ticks%3===0)kick(true);}requestAnimationFrame(liveLoop);}
function paintMove(e){if(!live)return;const q=uv(e,live.n),l=live.m.pts,p=l[l.length-1];if(q[0]<-.02||q[0]>1.02||q[1]<-.02||q[1]>1.02||Math.hypot(q[0]-p[0],q[1]-p[1])<.004||(live.far=(live.far||0)+Math.hypot(q[0]-p[0],q[1]-p[1]))>Check.FAR-.1)return;l.push([+q[0].toFixed(4),+q[1].toFixed(4)]);live.dirty=true;}
function paintEnd(){live=null;done();}
/* a fast stroke jumps from one place to the next, so every cell on the way between them is hit too */
function cellAt(e){const d=drag,n=node(ui.open);if(!d||!n)return;const [x,y]=d.at||[e.clientX,e.clientY],vx=e.clientX-x,vy=e.clientY-y,k=Math.max(1,Math.ceil(Math.hypot(vx,vy)/4)),l=[];d.at=[e.clientX,e.clientY];for(let j=1;j<=k;j++){const t=document.elementFromPoint(x+vx*j/k,y+vy*j/k),h=t&&t.closest('[data-h=cell]');if(h&&!d.seen.has(h.dataset.i)){d.seen.add(h.dataset.i);l.push(+h.dataset.i);}}
 l.forEach(i=>{const at=m=>Math.floor(m.x*FC*FR)===i,had=(n.p.marks||[]).find(at),worn=ui.tool==='wear'&&had&&/wear|leak/.test(had.k);/* wearing down never makes good what is worse */if(ui.tool==='wear'&&had&&/bad|erase/.test(had.k))return;/* worn twice, a cell loses three times as many bits */n.p.marks=(n.p.marks||[]).filter(m=>!at(m)).concat({k:worn?'leak':ui.tool,x:(i+.5)/(FC*FR),seed:rint()});});if(l.length)redraw(n);}
/* the cursor becomes the tool */
function moveHand(e){const n=ui.open&&node(ui.open),s=n&&n.type==='sensor',a=s&&uv(e,n),on=s&&!space&&(live||e.target.closest&&e.target.closest('[data-h=area]')&&a[0]>=0&&a[0]<=1&&a[1]>=0&&a[1]<=1),h=$('hand');bench.classList.toggle('nocur',!!on);h.hidden=!on;if(on){if(h.dataset.t!==ui.tool){h.dataset.t=ui.tool;h.innerHTML=HAND[ui.tool];}h.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;}}
const handOff=()=>{$('hand').hidden=true;bench.classList.remove('nocur');live=null;};bench.addEventListener('pointerleave',()=>{if(!drag)handOff();hoverPorts(null);});
const TL={sensor:[['blade','Stone','Drag to scratch, click for a nick.'],['flame','Heat','Drag, and the charge runs down. Hold still, and the heat spreads.']],flash:[['bad','Pierce','Kills a cell: its bytes become 0 or 255.'],['wear','Wear Down','Tires a cell out: some bytes lose a bit. A second time, three times as many.'],['erase','Erase','Empties a cell: all its bytes become 255.']]};
function tools(){const n=ui.open&&node(ui.open),l=n&&n.type!=='flash'&&TL[n.type],t=$('tools');t.hidden=!l&&!(n&&n.type==='device');if(t.hidden)return;t.innerHTML='';(l||[]).forEach(([k,name,w])=>{const b=ib(SYM[k],name,w,'',()=>{ui.tool=k;tools();});b._tip=()=>[name,w,'',null,MORE.TOOL[k]];b.setAttribute('aria-pressed',ui.tool===k);t.append(b);});
 if(n.type==='device'){const b=el('button','Open Up');b.className='bt';tipOn(b,()=>['Open Up','Puts the parts of the device on the bench, inside a dotted line. Click the line or the name to close it again.']);b.onclick=()=>openUp(n.id);t.append(b);}placeOver();}

/* ---------- symbols, tips and cards */
function ib(sym,name,text,key,fn){const b=el('button',sym);b.className='ib';b.setAttribute('aria-label',name);tipOn(b,()=>[name,text,key]);b.onclick=()=>{hideTip();fn(b);};return b;}
let tipT,tipFor=null,mouse=[0,0];function tipOn(e,f){e._tip=f;}
const hideTip=()=>{clearTimeout(tipT);$('tip').hidden=true;tipFor=null;};
function place(b,x,y,above){b.hidden=false;const r=b.getBoundingClientRect();b.style.left=clamp(x-(above?r.width/2:-14),8,innerWidth-r.width-8)+'px';let t=above?y-r.height-10:y+18;if(t+r.height>innerHeight-54)t=y-r.height-14;b.style.top=Math.max(8,t)+'px';}
const VIEWT={frequency:'Frequency',phase:'Phase',amplitude:'Amplitude',in:'Input',gain:'Gain',a:'Input A',b:'Socket B',depth:'Depth',clock:'Clock line',readout:'Readout',charge:'Charge',reference:'Reference',black:'Black level',bits:'Steps',bit:'All lines',...Object.fromEntries(Array.from({length:16},(_,i)=>[(i<8?'bit':'lag')+i%8,(i<8?'Line ':'Trace ')+i%8])),write:'Write pin',color:'Colour',motion:'Motion',wireR:'Red wire',wireG:'Green wire',wireB:'Blue wire',wireADDR:'Address wire'};
const UNIT={'modulator.swing':'It only works on clips.'};
/* what a spot does once it is damaged, said the same way for a healthy one and a broken one */
const hurts=(v,t)=>!t?'':(v?'Damaged, ':'If you damage it, ')+t[0].toLowerCase()+t.slice(1);
/* what lies under the pointer: e the thing itself, t its name, w a sentence for the tip, more another one for the card, card: all of a part */
/* inside a part every tip stands below the whole part, under what it explains, so it never covers what you are working on */
const below=(n,e)=>({getBoundingClientRect:()=>{const a=e.getBoundingClientRect(),d=gOf(n.id).querySelector('.dr').getBoundingClientRect();return new DOMRect(a.x,d.y,a.width,d.height);}});
function what(t){if(!t||!t.closest)return null;let q=t.closest('.ib,button,.item,.vt,.dl,[data-tipped]');while(q&&!q._tip)q=q.parentElement;if(q){const r=q._tip();return r&&{e:q,t:r[0],w:r[1],key:r[2],card:r[3],more:r[4]};}
 const tx=t.closest('#inT,#outT');if(tx){const i=tx.id==='inT';return {e:tx,t:i?'In':'Out',w:HOVER[i?'in':'out']};}
 const pl=t.closest('.pl');if(pl){const n=node(pl.dataset.n),s=pl.dataset.s,k=pl.dataset.kind;if(io(n))return {e:pl,t:n.type==='in'?'In':'Out',w:HOVER[n.type],more:MORE.PLUG[k==='in'?'in':'out']};if(k!=='ctl')return {e:pl,t:k==='in'?'In':'Out',w:k==='in'?'The picture comes in here. Drag the plug away to unplug it.':isI(n)?'The signal leaves here. Drag it to a socket on another part.':'The picture leaves here. Drag it to the next part.',more:MORE.PLUG[k==='in'?'in':'out']};let ty=n.type,p=s;if(ty==='device'){let k=n;while(k&&k.type==='device'){const [i,x]=halves(p);k=k.dev.nodes.find(q=>q.id===i);p=x;}ty=k?k.type:ty;}return {e:pl,by:ui.open===n.id&&fresh(n)?below(n,pl):null,t:(VIEWT[p]||p)==='Socket B'?'Socket B':'Socket: '+(VIEWT[p]||p),w:(WORDS.SOCK[ty+'.'+p]||'')+(ty+'.'+p==='osc.b'?'':' Plug a signal in here.')};}
 const gp=t.closest('.grp');if(gp){const q=(S.groups||[]).find(k=>k.id===gp.dataset.g);return q&&{e:gp,t:q.name,w:'These parts belong together. Click the dotted line or the name to close the device again.'};}
 const g=t.closest('.pt');if(!g){const c=t.closest('.cbs g');return c?{e:c,t:c.dataset.e?'Cable':'Signal cable',w:c.dataset.e?'It carries the picture from part to part. Drop a part on it to put it in between.':'It carries a signal that moves a setting while the picture passes by.',more:MORE.CABLE[c.dataset.e?'pic':'sig']}:null;}
 const n=node(g.dataset.id);if(!n)return null;const h=ui.open===n.id&&t.closest('[data-h]');
 const spot=ui.open===n.id&&fresh(n)&&t.closest('[data-tip]');
 if(spot){const id=spot.dataset.tip,h=spot.closest('[data-h]'),k=h&&h.dataset.h,/* the pieces of a broken spot are cut out of whole copies, only this is as large as it looks */box=spot.querySelector('.ck-hit,.ck-line,.pad0')||spot;/* the tip would be in the way of the hand, the card only comes when you ask for it */if(id==='area'&&!alt)return null;
  if(k==='read')return {e:box,by:below(n,box),t:id==='res'?'Resolution':'Frame rate',w:MORE[id]+' Scroll or drag to change it.'};
  const q=Tips.find(drawnAs(n.type),id);if(q){let w=q.w,more;if(k==='zone'){const z=def(n).zones.find(z=>z[0]===h.dataset.k),v=hitsOf(n.type,z[0],zv(n,z));w+=' '+Tips.HURT[v===0?0:v<3?1:2];}
   if(k==='join'&&!inUse(n,'b'))w+=' Needs a cable in socket B.';
   if(k==='dial'){const K=def(n).dials.find(q=>q[0]===h.dataset.k);more=`${dialCap(K,n.p.d[K[0]]??K[4])} now, from ${dialCap(K,K[2])} to ${dialCap(K,K[3])}. Right click resets it.`;}return {e:box,by:below(n,box),t:q.t,w,more};}}
 if(h){const k=h.dataset.h,T=n.type,i=+h.dataset.i,it=(t,w,more)=>({e:h,t,w,more});
  if(k==='dial'){const K=def(n).dials.find(q=>q[0]===h.dataset.k),id=T+'.'+K[0];return it(K[1],((T==='board'?'Pulls this trace longer, so its bit arrives on a later pixel.':WORDS.DIAL[id]||(K[0]==='mix'?'How much of the changed bytes is mixed with the original ones.':''))+' '+(UNIT[id]||'')).trim(),`${dialCap(K,n.p.d[K[0]]??K[4])} now, from ${dialCap(K,K[2])} to ${dialCap(K,K[3])}. Right click puts it back to ${dialCap(K,K[4])}.`);}
  if(k==='zone'){const z=(def(n).zones||[]).find(q=>q[0]===h.dataset.k),v=hitsOf(T,z[0],((z[3]?n.p.live:n.p.z)||{})[z[0]]);return it(z[1],z[2]+'. '+(v<3?`Click to damage it${v?' more':''}.`:'Right click repairs it.'),hurts(v,WORDS.ZONE[T+'.'+z[0]])+(z[3]&&T!=='flash'?' It falls differently with every Shutter.':''));}
  if(k==='iframe')return h.classList.contains('gone')?it('Missing picture','Without it the old picture stays, and the new movement pushes it around. Click to put it back.',MORE.full):it('Full picture','Click to remove it. The old picture then stays, and the new movement pushes it around.',MORE.full);
  if(k==='pframe')return it('Movement','From here to the next full picture only movement and corrections are stored. Click to go there.',MORE.moves);
  /* the tip would be in the way of the hand, the card only comes when you ask for it */if(k==='area')return alt?it('Sensor surface','Every spot is a well that collects light. Drag over it to scratch or heat it, right click repairs the mark under the pointer.'):null;
  if(k==='opt')return it(h.getAttribute('aria-label'),WORDS.OPT[def(n).sel?def(n).sel[1][+h.dataset.v]:h.dataset.v]||'');
  if(k==='strip')return it(STRIP[h.dataset.k],WORDS.STRIPS[h.dataset.k]+((n.p.live||{})[h.dataset.k]?' Right click repairs it.':' Click to damage it.'),MORE.STRIP[h.dataset.k]);
  if(k==='isock')return it(VIEWT[h.dataset.s]||h.dataset.s,'Shows this socket on the outside of the device, so a signal can be plugged in.');
  if(k==='inner'){const m=n.dev.nodes.find(q=>q.id===h.dataset.i);return it(nameOf(m),HOVER[m.type]);}
  if(k==='wire'||k==='wend')return it(['Red','Green','Blue','Address'][i]+' wire','Drag one end to plug it in somewhere else. Click to cut it, click again to leave it loose. Right click repairs it.',MORE.WIRE[i]);
  if(k==='src'||k==='dst')return it(k==='src'?['Red','Green','Blue','Clock','Address'][i]+' source':DST[i]+' out',k==='src'?'Drag from here to an output, and that output reads this source.':'Drag from here to another output, and the two wires change places.');
  if(T==='board'&&k==='line')return it('Trace '+h.dataset.b,'Right click repairs it.');
  if(k==='line'||k==='pin'||k==='pinL')return it('Line '+h.dataset.b,`Worth ${1<<h.dataset.b}. Drag one end to another pin, or pull the middle so its bit arrives later. Click to cut it, click again to leave it loose. Right click repairs it.`,MORE.lines);
  if(k==='read')return it(h.dataset.k==='res'?'Resolution':'Frame rate',MORE[h.dataset.k]+' Scroll or drag to change it.');
  if(k==='order')return it('Byte order',n.p.order?'Planar: first all red values, then all green, then all blue.':'Pixel order: red, green and blue of every pixel lie side by side.',MORE.order);
  if(k==='num')return it(h.dataset.k==='quant'?'JPEG rounding':'Colour matrix',MORE.NUM[h.dataset.k]);if(k==='clu')return it('Cluster '+(i+1),MORE.cluster);if(k==='byte')return it('Byte '+(i+1),MORE.byte);}
 if(ui.open===n.id&&n.type!=='sensor')return alt?{e:g,...partCard(n)}:null;return {e:g,...partCard(n)};}
const devCard=d=>({by:d.by||'',on:(d.based||[]).map(q=>q.name+(q.by?' by '+q.by:'')).join(', '),note:d.note||'',in:d.nodes.filter(n=>n.type!=='in'&&n.type!=='out').map(n=>def(n).name).join(', ')});
const partCard=n=>n.type==='device'?{t:nameOf(n),w:HOVER.device,card:devCard(n.dev)}:{t:nameOf(n),w:HOVER[n.type],card:{what:def(n).long||HOVER[n.type],data:WORDS.PART[n.type],try:MORE.TRY[n.type]}};
/* a card stands on the bench, beside what it explains, and never over the picture */
function placeCard(c,e){c.hidden=false;const w=c.offsetWidth,h=c.offsetHeight,q=e.getBoundingClientRect(),R=rect(),X=Math.max(8,R.right-w-8),Y=Math.max(8,innerHeight-h-54),x=v=>clamp(v,8,X),y=v=>clamp(v,8,Y),mx=x(q.left+q.width/2-w/2),my=y(q.top+q.height/2-h/2),over=([a,b])=>Math.max(0,Math.min(a+w,q.right)-Math.max(a,q.left))*Math.max(0,Math.min(b+h,q.bottom)-Math.max(b,q.top));
 const l=[[x(q.right+14),my],[x(q.left-w-14),my],[mx,y(q.top-h-14)],[mx,y(q.bottom+14)],[8,8],[X,8],[8,Y],[X,Y]].map(p=>[over(p),p]),b=Math.min(...l.map(p=>p[0])),[left,top]=l.find(p=>p[0]===b)[1];c.style.left=left+'px';c.style.top=top+'px';}
function showWhat(){const q=what(document.elementFromPoint(...mouse));if(alt){hideTip();const c=$('card');if(!q||flipping){c.hidden=true;return;}const d=q.card;const H=(t,s)=>s?`<h4>${t}</h4><p>${esc(s)}</p>`:'';c.innerHTML=`<h3>${esc(q.t)}</h3><div class="dz"></div>`+(!d?`<p>${esc(q.w||'')}</p>${q.more?`<p class="lo">${esc(q.more)}</p>`:''}`:'in' in d?(d.by?`<h4>${esc(d.by)}</h4>`:'')+(d.note?`<p>${esc(d.note)}</p>`:'')+H('Inside',d.in)+H('Based on',d.on):`<p>${esc(d.what)}</p>`+H('What it does to the bytes',d.data)+H('Try this',d.try));placeCard(c,q.e);return;}
 if(!q||!q.w)return;const t=$('tip');t.innerHTML=(q.key?`<kbd class="${/[⌘⇧⌥]/.test(q.key)?'sysf':''}">${q.key}</kbd>`:'')+`<b>${esc(q.t)}</b>${esc(q.w)}`;tipFor=q.e;const low=q.e.closest&&q.e.closest('footer,.drawer,#tools,#help'),r=low&&q.e.getBoundingClientRect();if(low)place(t,r.left+r.width/2,r.top,true);else if(q.by){/* below the control and its name, above it where there is no room */t.hidden=false;const b=q.by.getBoundingClientRect(),c=t.getBoundingClientRect(),B=rect(),end=$('shelf').hidden?B.bottom:$('shelf').getBoundingClientRect().top;t.style.left=clamp(b.left+b.width/2-c.width/2,8,B.right-c.width-8)+'px';t.style.top=(b.bottom+8+c.height<end?b.bottom+8:Math.max(8,b.top-c.height-8))+'px';}else place(t,mouse[0],mouse[1]);}
addEventListener('pointermove',e=>{mouse=[e.clientX,e.clientY];if(alt)return showWhat();if(tipFor&&!(e.target instanceof Node&&tipFor.contains(e.target)))hideTip();if(!tipFor){clearTimeout(tipT);if(!e.buttons&&$('menu').hidden)tipT=setTimeout(showWhat,550);}});
let flipping=false;const setAlt=v=>{if(alt===v)return;alt=v;if(!v){$('card').hidden=true;flipping=false;}else showWhat();};
addEventListener('blur',()=>{setAlt(false);space=false;});

/* ---------- the line at the bottom */
const SHS=[['camera','Camera','The parts of a digital camera, in the order in which the picture runs through them.'],['mem','Memory','Where the picture is kept, first as pixels and then as a file.'],['synth','Synth','Effects from the world of music, which treat the bytes of the picture as sound, and an oscillator to move their settings.'],['dev','Devices','Several parts folded into one.']];
const RK=[['damage','Damage','Only the pixels that were hit. Hold the mouse down to see the whole picture.',()=>view('damage')],['scopes','Scopes','Histogram, audio wave or the bare numbers, below the picture. Click them to go on to the next.',()=>scopesKey()],['tree','Variants','Every visit to a part that changed something leaves a variant here. Right click deletes one.',()=>tree()],['folder','Folder','All pictures of the opened folder. Click one to put it into the camera.',()=>folder()]];
const BK={};let push=null;
function key1(box,k,name,text,fn){const b=el('button');b.className='bk';b.tabIndex=0;b.setAttribute('aria-label',name);tipOn(b,()=>[name,text]);b.onclick=()=>{hideTip();fn(b);};b.onpointerdown=e=>{if(!e.button){push=k;lines();}};BK[k]=b;box.append(b);}
function barMake(){const L=$('lineL'),R=$('lineR');L.innerHTML=R.innerHTML='<svg class="under"></svg>';SHS.forEach(([k,n,w])=>key1(L,k,n,w,()=>{shelf=shelf===k?null:k;shelfDraw();lines();dock();}));
 key1(L,'home','Whole Bench','Steps back until you see everything.',()=>whole());key1(L,'shutter','Shutter','Takes the picture again. The damage stays, but what is left to chance falls differently.',()=>shoot());key1(L,'tidy','Clean Up','Lines everything up the way you laid it out.',()=>cleanup());
 RK.forEach(([k,n,w,fn])=>{if(k==='tree'){const b=el('button');b.id='logo';R.append(b);}key1(R,k,n,w,fn);});
 R.append(el('div','<svg class="over"></svg>').firstChild);['pointerup','pointercancel'].forEach(t=>addEventListener(t,()=>{if(push){push=null;lines();}}));}
function lines(){if(!BK.camera)barMake();const w=bs.w,W=Math.max(100,innerWidth-bs.w-2),p=Bar.leftPlan(w),q=Bar.rightPlan(W),set=(e,s)=>{if(e._s!==s)e.innerHTML=e._s=s;},put=(k,x,wd,st,svg)=>{const b=BK[k];b.style.left=x+'px';b.style.width=wd+'px';b.style.zIndex=st?2:1;b.setAttribute('aria-pressed',st===2||push===k&&b.getAttribute('aria-pressed')==='true');set(b,`<svg width="${wd}" height="60">${svg}</svg>`);};
 const U=$('lineL').firstChild,V1=$('lineR').firstChild,O=$('lineR').lastChild;set(U,`<rect class="f-md" width="${w}" height="60"/><path class="o1" d="M0 .5H${w}"/>`);set(V1,Bar.board(W,q));set(O,Bar.lip(W));$('logo').style.left=q.plate[0]+q.plate[1]/2-10.5+'px';
 SHS.forEach(([k,n],i)=>{const st=push===k?1:shelf===k?2:0;put(k,...p.drawers[i],st,Bar.front(p.drawers[i][1],n,shelf===k?2:st));});[['home','Whole Bench'],['shutter','Shutter'],['tidy','Clean Up']].forEach(([k,n],i)=>{const b=p.buttons[i],st=push===k?1:0;put(k,b[0],b[1],st,Bar.push(b,k,n,st));BK[k].style.top=(b[2]?b[2]-15:0)+'px';BK[k].style.height=(b[2]?30:60)+'px';BK[k].firstChild.style.marginTop=(b[2]?15-b[2]:0)+'px';});
 {const named=RK.every(([,n],j)=>n.length*5.1+4<=q.keys[j][1]);RK.forEach(([k,n],i)=>{const on=k==='damage'?ui.view===k:k==='scopes'?Scopes.on:side===k,st=push===k?1:on?2:0;put(k,...q.keys[i],st,Bar.key(q.keys[i][1],k,st,named&&n));});}}
/* what the frame shows: 'image' the picture, 'compare' something else on its left, 'damage' only what was hit. Asking for the one that is there leads back to the picture. x: where the line of Compare stands */
function view(k,x=.5){large(false);const was=ui.view;if(k===was&&k!=='image')k='image';ui.view=k;if(k==='compare')wipe=x;lines();paint();if(was!==k)treeDraw();}
/* the drawer on the picture side holds the variant tree or the folder; its upper edge can be dragged */
function drawer(k){large(false);side=k;$('tree')._cur=null;$('tree').hidden=k!=='tree';$('folder').hidden=k!=='folder';$('edge').hidden=!k;lines();layoutPic();treeDraw();folderDraw();paint();}
const folder=()=>drawer(side==='folder'?null:'folder');
function tree(v=side!=='tree'){drawer(v?'tree':null);}
let fj=0,seen=null;function folderDraw(){const b=$('folder');if(b.hidden)return;const l=Folder.list;if(b._l===l){b.querySelectorAll('.fi').forEach(i=>i.classList.toggle('cur',i.dataset.f===S.file));const c=b.querySelector('.cur');if(c)c.scrollIntoView({block:'nearest'});return;}b._l=l;
 const me=++fj;b.innerHTML='';if(seen)seen.disconnect();/* small pictures are made when you can see them, one after the other */const todo=[];let on=false;const next=async()=>{if(on)return;on=true;while(todo.length&&me===fj){const i=todo.shift(),e=i._e;try{e._th=e._th||await thumbOf(e);if(e._th)i.firstChild.append(e._th);}catch(x){}}on=false;};
 seen=new IntersectionObserver(k=>{k.forEach(q=>{if(q.isIntersecting){seen.unobserve(q.target);todo.push(q.target);}});next();},{root:b,rootMargin:'120px'});
 const add=ib(SYM.folderIn,'Open…','Pictures, clips, a whole folder, or a project.','⌘O',pick);add.classList.add('fadd');{const c=el('div');c.className='fi fopen';c.append(add,el('span','Open…'));b.append(c);}l.forEach(e=>{const i=el('button',`<i></i><span>${esc(e.name)}</span>`);i.className='fi'+(e.id===S.file?' cur':'')+(e.clip||e.frames>1?' film':'');i.dataset.f=e.id;i._e=e;i.onclick=()=>showPic(e);b.append(i);seen.observe(i);});const c=b.querySelector('.cur');if(c)c.scrollIntoView({block:'nearest'});}
async function thumbOf(e){const m=media.find(k=>k.id===e.id);if(m||e.clip)return small((m||await Folder.need(e.id)).small(Math.min(1,300/(m||media.find(k=>k.id===e.id)).w)),220);const f=await e.get(),q=await createImageBitmap(f,{resizeWidth:220,resizeQuality:'medium'}),c=small(q,220);q.close();return c;}
$('edge').addEventListener('pointerdown',e=>{const g=$('edge');g.setPointerCapture(e.pointerId);const y=e.clientY,t=TH();g.onpointermove=m=>{th=Math.max(118,Math.round(t+y-m.clientY));layoutPic();};g.onpointerup=g.onpointercancel=()=>{th=TH();g.onpointermove=null;};});
function shelfDraw(){const b=$('shelf');b.hidden=!shelf;$('help').style.bottom=low()+10+'px';if(!shelf)return;b.innerHTML='';b.className='drawer'+(shelf==='dev'?' dev':'');const add=(k,art,name,tip)=>{const i=el('button',art+`<span>${esc(name)}</span>`);i.className='item';i.tabIndex=0;tipOn(i,()=>tip);i._k=k;i._d=k.dev&&k.of;b.append(i);};
 if(shelf==='dev'){devs.forEach(d=>add({of:d,dev:{...d.dev,name:d.name}},Frank.svg(d.dev.look),d.name,[d.name,camera(d.dev)?'Click it to put it in the place of your camera, or drag it onto a cable.':'Inside: '+devCard(d.dev).in+'. Click it or drag it onto a cable.','',devCard(d.dev)]));const u=el('div');u.className='usb';[['usbOut','Save as Device…','Keeps the selected parts, or the whole camera, here as one part. The bench stays as it is.','',COM.saveDevice],['usbIn','Import Device…','Brings in a device someone gave you as a file.','',askDevice]].forEach(([s,n,w,k,f])=>{const q=el('button',SYM[s]+`<span>${n}</span>`);q.className='bt';tipOn(q,()=>[n,w,k]);q.onclick=()=>{hideTip();f();};u.append(q);});b.append(u);}
 else SHELVES[shelf][1].forEach(t=>add({type:t},Art(t),PARTS[t].name,[PARTS[t].name,HOVER[t],'',partCard({type:t,id:'-',p:{}}).card]));}
$('shelf').addEventListener('pointerdown',e=>{const i=e.target.closest('.item');if(!i||e.button)return;e.preventDefault();hideTip();const to=ev=>{const r=rect(),s=$('shelf').getBoundingClientRect(),[x,y]=toW(ev.clientX,ev.clientY);return ev.clientX<r.right&&ev.clientY<s.top?[x-60,y-40]:null;};
 dragOut(e,i.querySelector('.art').outerHTML,ev=>{const p=to(ev);if(p){if(ui.open)leave(true);addPart(i._k,p);}},()=>{if(ui.open)leave(true);putIn(i._k);},ev=>{const p=ev&&to(ev);lit(p&&goal(i._k,p));});});
$('shelf').addEventListener('pointerover',e=>{if(carry)return;const i=e.target.closest('.item'),k=i&&i._k;lit(k&&!(k.dev&&camera(k.dev))&&goal(k));});$('shelf').addEventListener('pointerleave',()=>{if(!carry)lit(null);});
/* carry something from a drawer to somewhere */
function dragOut(e,art,drop,click,moving){const sx=e.clientX,sy=e.clientY,g=$('ghost');let on=false;const mv=ev=>{if(!on&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<5)return;if(!on){on=true;g.innerHTML='';typeof art==='string'?g.innerHTML=art:g.append(art);g.hidden=false;}g.style.left=ev.clientX+'px';g.style.top=ev.clientY+'px';moving&&moving(ev);},end=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',end);g.hidden=true;carry=null;moving&&moving(null);},up=ev=>{end();on?drop(ev):click();};carry=end;addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',end);}
$('tree').addEventListener('pointerdown',e=>{const b=e.target.closest('.vt');if(!b||e.button)return;e.preventDefault();const v=V.list.find(k=>k.id===+b.dataset.v)||null,c=b.querySelector('canvas');dragOut(e,c?copyC(c):el('span','·'),ev=>{$('rim').classList.remove('dropL');if(ev.clientX>rect().right&&ev.clientY<$('tree').getBoundingClientRect().top)toLeft(v);},()=>pickV(+b.dataset.v),ev=>{$('rim').classList.toggle('dropL',!!ev&&ev.clientY<$('tree').getBoundingClientRect().top&&ev.clientX>rect().right);});});

/* ---------- picture side */
/* Compare: half a dot waits on the left edge. Pulled in, it brings a line with it, and what stands on its left is the picture as it was, or a variant. Pushed back, only the picture is left */
$('wipe').addEventListener('pointerdown',e=>{e.stopPropagation();closeMenu();if(e.button)return;e.preventDefault();hideTip();const w=$('wipe'),r=$('rim').getBoundingClientRect(),dx=e.clientX-r.left-(ui.view==='compare'?wipe*r.width:0);w.setPointerCapture(e.pointerId);
 w.onpointermove=m=>{const p=m.clientX-dx-r.left,on=ui.view==='compare';if(!on&&p<4)return;if(p<4)return view('image');wipe=clamp(p/r.width,0,1);if(on)setWipe();else view('compare',wipe);};w.onpointerup=w.onpointercancel=()=>{w.onpointermove=w.onpointerup=w.onpointercancel=null;};});
$('wipe').dataset.tipped='';tipOn($('wipe'),()=>['Compare','Pull it to the right to see the picture as it was.']);
/* wipe counts from the left edge of the frame. Zoomed in, the picture goes on beyond it: where the line stands in the picture */
const lineAt=()=>vis[0]+wipe*(vis[2]-vis[0]);
function setWipe(){const on=ui.view==='compare',w=$('wipe'),l=$('lab');w.className=on?'':'rest';w.style.left=on?wipe*100+'%':0;$('picB').style.clipPath=on?`inset(0 ${(1-lineAt())*100}% 0 0)`:'';l.hidden=!on;if(on){const t=left?left.name:'Original';if(l.textContent!==t)l.textContent=t;l.style.visibility=wipe*$('rim').clientWidth>l.offsetWidth+18?'':'hidden';scopesSoon();}}
/* a click on the picture makes it large. Zoomed in, dragging moves it. In Damage it shows whole for as long as the mouse stays down */
$('stage').addEventListener('pointerdown',e=>{if(e.button||performance.now()-shut<50||!e.target.closest('#frame'))return;const t0=performance.now(),X=e.clientX,Y=e.clientY,x=X-pz.x,y=Y-pz.y,hold=ui.view==='damage'&&setTimeout(()=>lift(true),110);let far=false;
 const mv=m=>{if(!far&&Math.hypot(m.clientX-X,m.clientY-Y)<4)return;far=true;if(pz.z>1){pz.x=m.clientX-x;pz.y=m.clientY-y;layoutPic();}},up=m=>{if(hold){clearTimeout(hold);lift(false);}removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(m.type==='pointerup'&&!far&&performance.now()-t0<350&&t0-largeAt>350)large();};addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);});
function zoomPic(e,k){const r=$('stage').getBoundingClientRect(),f=$('frame').getBoundingClientRect(),z=clamp(pz.z*k,1,16);if(z===1){pz={z:1,x:0,y:0};return layoutPic();}const q=z/pz.z,cx=f.left+f.width/2,cy=f.top+f.height/2;pz.x+=(e.clientX-cx)*(1-q);pz.y+=(e.clientY-cy)*(1-q);pz.z=z;$('pic').style.imageRendering=z>3?'pixelated':'';layoutPic();}
$('stage').addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey)zoomPic(e,Math.exp(-e.deltaY*.012));else if(pz.z>1){pz.x-=e.deltaX;pz.y-=e.deltaY;layoutPic();}},{passive:false});
/* On a screen that is not Retina, WebKit hands scrolling only to what is painted, so the empty bench stood still. It passes all of it on as soon as the whole page listens */
addEventListener('wheel',e=>{/* a menu does not stay behind when the bench moves away under it */if(Math.abs(e.deltaX)+Math.abs(e.deltaY)>2&&!e.target.closest('#menu'))closeMenu();},{capture:true,passive:true});
bench.addEventListener('wheel',e=>{e.preventDefault();hideTip();if(e.ctrlKey)return zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.012));const up=e.webkitDirectionInvertedFromDevice?1:-1,rd=ui.open&&e.target.closest('[data-h=read]');if(rd){Mac.send({do:'glide',on:false});const n=node(ui.open),k=rd.dataset.k;wv=wk===k&&performance.now()-wt<400?wv:readAt(n,k)[0];/* up is more: where the fingers go counts, whichever way the Mac is set to scroll */wv=readTo(n,k,wv,up*(e.deltaY-e.deltaX));wk=k;wt=performance.now();redraw(n);kick(true);return later();}
 const h=ui.open&&e.target.closest('[data-h=dial],[data-h=num]');if(h&&h.dataset.h==='num'){Mac.send({do:'glide',on:false});const n=node(ui.open),k=h.dataset.k,i=+h.dataset.i,id=k+i,v=(n.p[k]||[])[i]??(k==='quant'?qdef(i):i%4?0:100);wv=(wk===id&&performance.now()-wt<400?wv:0)+up*(e.deltaY-e.deltaX)/3;wk=id;wt=performance.now();const m=Math.trunc(wv);if(m){wv-=m;turn({num:1,key:k,i,v},m);}return later();}if(h&&h.matches('.near .idle'))return;if(h){Mac.send({do:'glide',on:false});const n=node(ui.open),K=def(n).dials.find(q=>q[0]===h.dataset.k);wv=(wk===K[0]&&performance.now()-wt<400?wv:n.p.d[K[0]]??K[4])+up*(e.deltaY-e.deltaX)*Math.max((K[3]-K[2])/700,(K[6]||1)/18);wv=clamp(wv,K[2],K[3]);wk=K[0];wt=performance.now();setD(n,K[0],wv);redraw(n);kick(true);return later();}stopFly();cam.x-=e.deltaX;cam.y-=e.deltaY;look();},{passive:false});let wv=0,wk='',wt=0,we=0;
/* Safari and the app report pinching this way */
let gs=1;['gesturestart','gesturechange','gestureend'].forEach(k=>addEventListener(k,e=>{e.preventDefault();if(k==='gesturestart'){gs=1;return;}const q=e.scale/gs;gs=e.scale;if(e.target.closest('#left'))zoomAt(e.clientX,e.clientY,q);else if(e.target.closest('#right'))zoomPic(e,q);},{passive:false}));
/* the large picture shows what the frame shows: the picture, the damage, or both sides of Compare */
function bigDraw(){const c=$('big');if(c.hidden)return;const p=$('pic'),b=$('picB'),v=ui.view,x=c.getContext('2d'),k=outSize().w<sensorSize().w?Math.ceil(1600/p.width):1,w=c.width=p.width*k,h=c.height=p.height*k;x.imageSmoothingEnabled=k<2;c.style.background=v==='damage'?getComputedStyle($('right')).backgroundColor:'';if(v!=='damage')x.drawImage(p,0,0,w,h);else x.drawImage(b,0,0,w,h);
 if(v==='compare'){const q=Math.round(w*lineAt());x.save();x.beginPath();x.rect(0,0,q,h);x.clip();x.drawImage(b,0,0,w,h);x.restore();const l=Math.max(1,Math.round(w/700));x.fillStyle='#ffbc00';x.fillRect(q-l/2,0,l,h);}}
const bigGone=()=>{const c=$('big');c.hidden=true;c.width=c.height=1;};
function big(on=$('big').hidden){const c=$('big');if(on){c.hidden=false;bigDraw();hideTip();const f=root.requestFullscreen||root.webkitRequestFullscreen;try{const p=f&&f.call(root);p&&p.catch&&p.catch(()=>{});}catch(e){}}else{bigGone();if(document.fullscreenElement)document.exitFullscreen();}}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)bigGone();});$('big').onclick=()=>big(false);
/* files: asked for by the Mac, dropped on the window, or handed over by the Finder. A file is {name, get} */
async function save(b,n){try{const t=await Mac.save(b,n);if(t)toast('Saved '+t+'.');}catch(e){toast('Could not save: '+e.message);}}
/* the picture at the size of the sensor, written as a file by the worker. If the camera gives no picture any more, its last readable state */
const plugged=()=>{if(result&&!result.ok&&result.kind==='nosignal'){toast('No picture arrives. Connect the two red sockets.');return false;}return true;},baseName=n=>n.replace(/\.\w+$/,'').replace(/[/:]/g,'-');
/* the Damage view as a file: of the opened part while you look at one, otherwise of the whole camera */
const cutLook=how=>how==='cut'?{nodes:[],damage:ui.view==='damage'&&ui.open||'',above:dmgT/100*765}:null;
async function exportAs(how){if(!plugged())return;const n=baseName(curMedia().name)+(curMedia().frames>1?'_'+String(ui.frame+1).padStart(4,'0'):''),t=setTimeout(()=>toast('Writing the picture…'),700),r=await Render.run('front',scene(),'exact',cutLook(how),how);clearTimeout(t);if(how==='cut'&&r.any===0)return toast('No damage is above the threshold. Move the dot below the picture to the left to see more.');const f=fileOf(r,n,how);if(f)save(f.blob,f.name);else toast('There is nothing to export.');}
/* one result as a file. What can no longer be read says so in its name */
function fileOf(r,n,how){return r.blob?{blob:r.blob,name:n+(r.ok?how==='cut'?'_damage.png':'_ohp.png':'_unreadable.png'),lost:!r.ok}:null;}
/* what: 'png' the picture, 'cut' only its damage. much: 'one', 'clip' or 'all' */
const exportNow=(what,much,pro)=>much==='clip'?exportClip(pro||what==='cut',what==='cut'):much==='all'?exportFolder(what):exportAs(what);
/* what you see is what you get: the picture, or in Damage only that. A short menu at the button asks how much, then the Mac asks where */
function exportBox(){large(false);if(!plugged())return;const what=ui.view==='damage'?'cut':'png',go=(t,...a)=>[t,()=>exportNow(what,...a)],l=isFilm()?[...(what==='cut'?[]:[go('Clip as MP4','clip')]),go('Clip as ProRes','clip',true),go('This Frame','one')]:[go('This Picture','one'),...(Folder.list.filter(e=>!e.clip&&!(e.frames>1)).length>1?[go('Whole Folder','all')]:[])];
 if(l.length<2)return l[0][1]();const r=exb.getBoundingClientRect();menu(0,r.bottom+3,l);const m=$('menu');m.style.left=r.right-m.offsetWidth+'px';m.firstChild.focus({preventScroll:true});}
/* an open menu has the keys to itself: arrows and Enter work in it, any other key only closes it. In a window Tab goes round and never leaves it */
addEventListener('keydown',e=>{const m=$('menu'),w=$('modal'),go=(l,i,d)=>{if(l.length)l[i<0?d>0?0:l.length-1:(i+d+l.length)%l.length].focus({preventScroll:true});};
 if(!m.hidden){e.stopPropagation();if(/^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key))return;if(!e.metaKey)e.preventDefault();const l=[...m.querySelectorAll('button:not(:disabled)')],i=l.indexOf(document.activeElement),d={ArrowDown:1,ArrowUp:-1}[e.key];if(d)return go(l,i,d);if(/^(Enter| )$/.test(e.key)&&i>=0)return l[i].click();return closeMenu();}
 if(!w.hidden&&e.key==='Tab'){e.preventDefault();e.stopPropagation();const l=[...w.querySelectorAll('button,input,[tabindex]')].filter(b=>!b.disabled&&b.tabIndex>=0&&b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');go(l,l.indexOf(document.activeElement),e.shiftKey?-1:1);}},true);
/* what stands behind a window gets no keys, and the menu bar hears that one is open */
new MutationObserver(()=>{const a=document.activeElement;if(!$('modal').hidden&&a&&a!==document.body&&!$('modal').contains(a))a.blur();report();}).observe($('modal'),{attributes:true,attributeFilter:['hidden']});
/* the whole folder through the camera as it stands now, one after the other, into a new folder. You can go on working meanwhile */
/* the pictures that come with the app */
const own=l=>l.every(e=>e.gen);
let series=null;const folderName=()=>{const l=Folder.list,d=l[0]&&l[0].dir;return own(l)?'Test Pictures':d&&l.every(e=>e.dir===d)?d.replace(/[/:]/g,'-'):Project.title()||'Pictures';};
async function exportFolder(how='png'){if(series)return toast('Something is already being exported.');if(!plugged())return;const g=clone(S),list=Folder.list.slice(),name=folderName()+(how==='cut'?'_damage':'_ohp'),look=cutLook(how);series={stop:false};const me=series,free=Folder.lock([...list.map(e=>e.id),...Render.seconds(g.nodes)]);let t;
 const bar=i=>{$('job').hidden=false;$('job').firstChild.textContent=`Exporting ${i} of ${list.length}`;};
 try{t=await Mac.send({do:'saveFolder',name});if(!t)return;report();let n=0,lost=0,no=[],films=0;
  for(let i=0;i<list.length&&!me.stop;i++){bar(i+1);const e=list[i];if(e.clip||e.frames>1){films++;continue;}try{await Folder.need(e.id);}catch(x){no.push(e.name);continue;}const r=await Render.run('series',{...g,file:e.id,among:list},'exact',look,how);if(me.stop)break;const f=fileOf(r,baseName(e.name),how);if(!f){no.push(e.name);continue;}await Mac.into(t.id,f.name,f.blob);n++;if(f.lost)lost++;}
  const ex=x=>x===1?'1 picture':x+' pictures';
  toast((me.stop?'Stopped. ':'')+(!n?'Nothing was saved.':`Saved ${n===list.length?ex(n):n+' of '+ex(list.length)} in “${t.name}”.`)+(lost?` ${lost} can no longer be read: the name ends in “_unreadable”, and you see the last readable state.`:'')+(films?' Clips are left out. Open one and export it by itself.':'')+(no.length?` ${no.length===1?'“'+no[0]+'”':no.length+' files'} could not be opened.`:''));
 }catch(x){toast('Could not export the folder: '+x.message);}finally{free();series=null;$('job').hidden=true;Render.close('series');if(t)Mac.send({do:'folderDone',id:t.id});report();}}
/* the whole clip at sensor size. Several workers take turns, unless a video chip needs every frame before it */
async function exportClip(pro,alpha){const look=cutLook(alpha&&'cut'),m=curMedia(),F=m.frames,cam=clone(S),list=Folder.list.slice();/* all of it as it is now: you can go to another picture meanwhile */if(F<2)return toast('This is a picture, not a clip.');if(series)return toast('Something is already being exported.');if(!plugged())return;const z=outSize(cam),name=baseName(m.name)+(alpha?'_damage.mov':'_ohp'+(pro?'.mov':'.mp4')),me=series={stop:false};let t,why,done=false,lost=0;const free=Folder.lock([cam.file,...list.map(e=>e.id),...Render.seconds(cam.nodes)]),L=chips(cam.nodes)?1:Math.max(1,Math.min(3,(navigator.hardwareConcurrency||4)-2)),lanes=Array.from({length:L},(_,i)=>'film'+i);me.lanes=lanes;lanes.forEach(k=>Render.lane(k,L>1));
 const say=x=>{$('job').hidden=false;$('job').firstChild.textContent=x;};
 try{if(playing)play(false);t=await Mac.send({do:'saveMovie',name,w:z.w,h:z.h,step:m.step,proRes:!!pro,alpha:!!alpha});if(!t)return;report();if(m.src&&!m.cuts&&chips(cam.nodes)){say('Looking for scenes');await scenes(m,cam.nodes);}
  const g={...cam,cuts:m.cuts,among:list},line=[],t0=performance.now();let next=0,any=false;for(let i=0;i<F&&!me.stop;i++){while(line.length<L*2&&next<F){line.push(Render.run(lanes[next%L],{...g,frame:next},'exact',look,alpha?'cutrgb':'rgb'));next++;}
   const r=await line.shift();if(me.stop)break;if(!r.raw||r.kind==='error')throw Error(r.msg||'A frame could not be worked out.');if(!r.ok)lost++;/* an unreadable frame repeats the one before it. Until there is a readable one, its last readable state */const hold=!r.ok&&any;any=any||r.ok;
   const q=await fetch('/movie/'+t.id,{method:'POST',body:hold?new Uint8Array(0):r.raw});if(!q.ok)throw Error(await q.text());
   const s=(performance.now()-t0)/(i+1)*(F-i-1)/1000;say(`Exporting frame ${i+1} of ${F}`+(i>8&&s>8?', about '+(s>90?Math.round(s/60)+' min':Math.ceil(s/5)*5+' s')+' left':''));}
  done=!me.stop;
 }catch(x){why=x.message||String(x);}finally{free();lanes.forEach(Render.close);if(t){const e=await Mac.send({do:'movieDone',id:t.id,keep:done}).catch(x=>x.message);why=why||e;}series=null;$('job').hidden=true;report();}
 if(t||why)toast(why?'Could not export the clip: '+why:done?`Saved ${t.name}.`+(lost?` ${lost===1?'1 frame':lost+' frames'} can no longer be read. There the one before stays.`:''):'Stopped. Nothing was saved.');}
{const j=$('job');j.append(el('span'),el('button','Stop'));j.lastChild.className='sk1';j.lastChild.onclick=()=>{if(series){series.stop=true;(series.lanes||['series']).forEach(Render.close);}};}
const fromList=l=>l.map(k=>({name:k.name,size:k.size,src:k.id,dir:k.dir,clip:k.clip,get:()=>Mac.read(k)})),NONE='There are no pictures in this folder.',pick=async()=>{const l=await Mac.open('media');if(l.empty)return toast(NONE);take(fromList(l));},askDevice=async()=>take(fromList(await Mac.open('device')));
function addDevice(t){const d=readDevice(t),k=JSON.stringify(bareDevice(d)),same=devs.find(q=>JSON.stringify(bareDevice({...q.dev,name:q.name}))===k);if(same)return toast('“'+d.name+'” is already in the drawer.');keepDevice({name:d.name,dev:d});}
async function take(l){const pr=l.find(f=>/\.(ohp|databand)$/i.test(f.name));if(pr)return Project.open(pr);const dev=l.filter(f=>/\.(dbdevice|json)$/i.test(f.name)),pic=l.filter(f=>!dev.includes(f));for(const f of dev)try{const q=await f.get();if(q.size>5e6)throw 0;addDevice(await q.text());shelf='dev';shelfDraw();lines();}catch(e){toast(e.message==='newer'?'This device was made with a newer version of One Hot Pixel.':'“'+f.name+'” is not a device, or it is damaged.');}
 if(!pic.length)return;/* one more picture joins the ones you opened, a folder or several files take their place, and so does the first one of your own. Until one could be read, all stays as it was */
 const me=++nj,was=Folder.list,f=pic[0],one=pic.length===1&&!f.dir&&!own(was),same=one&&was.find(e=>e.name===f.name&&f.size&&e.size===f.size);if(same)return void showPic(same);
 const n=pic.sort(Folder.order).map(Folder.make);let good=null,bad=0,why='';for(const e of n){try{await Folder.need(e.id);good=e;}catch(x){bad++;why=x.message;}if(me!==nj)return;if(good)break;}
 if(!good)return toast(bad===1?why:`None of the ${bad} files could be read. Your folder stays as it was.`);Folder.own(one?[...Folder.list,good].sort(Folder.order):n);await showPic(good);if(bad)toast(bad===1?'1 file could not be read.':bad+' files could not be read.');if(n.length>1)drawer('folder');else folderDraw();}
let nj=0;
async function dropped(dt){const ent=[...dt.items].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()),files=[...dt.files],out=[];for(let i=0;i<Math.max(ent.length,files.length);i++){const d=ent[i];if(d&&d.isDirectory){const r=d.createReader();for(;;){const l=await new Promise((ok,no)=>r.readEntries(ok,no));if(!l.length)break;for(const f of l)if(f.isFile&&/\.(jpe?g|png|gif|webp|avif|hei[cf]|tiff?|bmp)$/i.test(f.name))out.push({name:f.name,dir:d.name,get:()=>new Promise((ok,no)=>f.file(ok,no))});}}else if(files[i]){const f=files[i];out.push({name:f.name,get:async()=>f});}}return out;}
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',async e=>{e.preventDefault();const l=await dropped(e.dataTransfer);if(l.length)take(l);});

/* ---------- menus */
/* shut: when the last one was closed. The click that closes a menu does nothing else */
let shut=0;const closeMenu=()=>{if(!$('menu').hidden)shut=performance.now();$('menu').hidden=true;};
function menu(x,y,items){hideTip();$('card').hidden=true;const m=$('menu');m.innerHTML='';items.forEach(i=>{if(!i){m.append(el('hr'));return;}const [t,f,k,why,cls]=i,b=el('button',`<span>${esc(t)}${why?`<small>${esc(why)}</small>`:''}</span>${k?`<i class="lead0"></i><kbd>${k}</kbd>`:''}`);b.disabled=!f;if(cls)b.className=cls;b.onclick=()=>{closeMenu();f();};m.append(b);});m.hidden=false;const r=m.getBoundingClientRect();m.style.left=Math.min(x,innerWidth-r.width-8)+'px';m.style.top=Math.max(4,Math.min(y,innerHeight-r.height-8))+'px';}
let eaten=false;addEventListener('pointerdown',e=>{eaten=false;flush(true);if($('menu').hidden||e.target.closest('#menu'))return;closeMenu();if(e.button||e.ctrlKey)return;eaten=true;hideTip();e.stopPropagation();e.preventDefault();},true);
addEventListener('pointerup',()=>{if(eaten)setTimeout(()=>eaten=false,50);},true);addEventListener('click',e=>{if(eaten){eaten=false;e.stopPropagation();e.preventDefault();}},true);
function partMenu(ids){const l=ids.map(node),d=l.some(n=>{const q=damage(n);return q.b||q.l;}),fix=l.some(n=>!/^(in|out)$/.test(n.type)),q=rowOf(ids),one=l.length===1&&l[0];const o=[['Repair',(d||l.some(turned))&&(()=>repair(ids))],['Delete',fix&&(()=>remove(ids)),ui.open?'':'⌫'],null,['Save as Device…',q.row&&(()=>saveDevice(ids)),'',q.why]];if(one&&one.type==='device')o.push(...overEntry(packed(one)),['Open Up',()=>openUp(one.id)],['Export Device…',()=>exportDevice(one.dev)]);/* only in projects from before: there B was chosen by hand */if(one&&PARTS[one.type].b&&one.p.b!=='next')o.push(null,['Next Picture as B',()=>{one.p.b='next';done();}]);return o;}
const scopesKey=()=>{large(false);Scopes.on=!Scopes.on;lines();paint();},
 /* straight to the numbers, and away again */bytesKey=()=>{large(false);const on=numbersOn();Scopes.on=!on;if(!on)Scopes.kind='bytes';lines();paint();};
/* the bare bench: what you need most, and the way to the introduction */
const benchMenu=()=>[['Whole Bench',()=>whole()],['Clean Up',()=>cleanup()],['Shutter',()=>shoot()],['Repair All',()=>repairAll()],null,['Introduction',()=>intro(),'','','go']];
addEventListener('contextmenu',e=>{e.preventDefault();const x=e.clientX,y=e.clientY,t=e.target;const v=t.closest('.vt');if(v){const k=V.list.find(q=>q.id===+v.dataset.v);return menu(x,y,k?[['Open',()=>openVariant(k)],['Put on the Left of Compare',()=>toLeft(k)],...(k.parent?[null,['Delete',()=>dropVariant(k)]]:[])]:[['Put on the Left of Compare',()=>toLeft(null)]]);}const it=t.closest('#shelf .item');if(it&&it._d){const d=it._d;return menu(x,y-60,[['Export Device…',()=>exportDevice({...d.dev,name:d.name})],...(d.file?[['Remove from Drawer',()=>dropDevice(d)]]:[])]);}
 if(!t.closest('#bench'))return;
 if(ui.open){const g=t.closest('.pt');return g&&g.dataset.id===ui.open?mend(e,node(ui.open)):menu(x,y,benchMenu());}
 const pl=t.closest('.pl:not(.empty)'),c=t.closest('.cbs g');if(pl||c){const q=c?(k=>k.id===(c.dataset.e||c.dataset.c)):(k=>pl.dataset.kind==='out'?k.from===pl.dataset.n:pl.dataset.kind==='in'?k.to===pl.dataset.n&&!('port' in k&&typeof k.port==='string'):k.to===pl.dataset.n&&k.port===pl.dataset.s);return menu(x,y,[['Unplug',()=>{S.edges=S.edges.filter(k=>!q(k));S.patch=S.patch.filter(k=>!q(k));done();}]]);}
 const g=t.closest('.pt');if(g){const id=g.dataset.id;if(!ui.sel.has(id)&&ui.open!==id){ui.sel=new Set([id]);drawAll();}return menu(x,y,partMenu(ui.sel.has(id)?[...ui.sel]:[id]));}
 const gp=t.closest('.grp');if(gp)return menu(x,y,[['Close Device',()=>closeUp(gp.dataset.g)],...overEntry(ofGroup(S.groups.find(k=>k.id===gp.dataset.g),true).d),['Keep as Loose Parts',()=>{S.groups=S.groups.filter(k=>k.id!==gp.dataset.g);done(true);}]]);
 menu(x,y,benchMenu());});
const selAll=()=>{if(ui.open)leave();ui.sel=new Set(parts().map(n=>n.id));drawAll();};
/* inside a part the delete key only repairs the spot that has the focus, it never takes the part away */
const selIds=()=>[...ui.sel];
/* the workbench can let the desktop through, the picture side never does. With Reduce transparency on the Mac it stays solid */
let glass=!!window.startGlass,plain=!!window.startPlain;const setGlass=()=>{if(glass&&!plain)root.dataset.glass='';else delete root.dataset.glass;lines();paint();};
/* light: blue ink on paper. dark: white ink. The picture side stays grey in both */
let look1='auto';const sysDark=matchMedia('(prefers-color-scheme: dark)'),theme=t=>{look1=t;const d=t==='auto'?(sysDark.matches?'dark':'light'):t;root.dataset.theme=d;root.dataset.ink=d==='light'?'blue':'white';document.querySelectorAll('.scr').forEach(e=>e.dataset.theme=d);LUT=mkLUT();paint();paintLatent();treeDraw();};sysDark.addEventListener('change',()=>theme(look1));
/* what the menu bar can ask for, and what it has to know */
const COM={new:()=>Project.fresh(),save:()=>Project.save(),saveAs:()=>Project.save(true),open:pick,prev:()=>flip(-1),next:()=>flip(1),export:()=>exportBox(),exportCut:()=>exportNow('cut','one'),play:()=>play(),undo:()=>undo(),redo:()=>redo(),remove:()=>remove(selIds()),selectAll:()=>selAll(),saveDevice:()=>saveDevice(ui.sel.size?[...ui.sel]:null),repairAll:()=>repairAll(),shutter:()=>shoot(),image:()=>view('image'),compare:()=>view('compare'),damage:()=>view('damage'),hex:()=>bytesKey(),tree:()=>tree(),folder:()=>folder(),scopes:scopesKey,big:()=>big(),home:()=>whole(),tidy:()=>cleanup(),auto:()=>theme('auto'),light:()=>theme('light'),dark:()=>theme('dark'),glass:()=>{glass=!glass;setGlass();},about:()=>about(),intro:()=>intro(),manual:()=>Manual.show()};
const inText=()=>/^(INPUT|TEXTAREA)$/.test(document.activeElement&&document.activeElement.tagName);
window.fromMac=(c,a)=>{if(c==='plain'){plain=a.on;setGlass();return void report();}if(c==='opened')return void(a.files.length?take(fromList(a.files)):toast(NONE));if(inText()){if(/^(undo|redo|selectAll)$/.test(c))document.execCommand(c);return;}if(!$('modal').hidden)return;const was=!$('menu').hidden;hideTip();closeMenu();/* a plain key that came while a menu was open has only closed it */if(!COM[c]||was&&a&&a.key)return;flush();alone(c);COM[c]();};
/* the picture on the whole screen covers everything, so it goes before a command whose result it would hide */
const alone=c=>{if(!$('big').hidden&&!/^(big|play|prev|next|shutter|undo|redo|seek)$/.test(c))big(false);};
const report=()=>{Mac.state({edited:Project.edited(),saving:Project.busy,undo:undoL.length>0||!!we,box:!$('modal').hidden,redo:redoL.length>0,remove:selIds().some(i=>node(i)&&!/^(in|out)$/.test(node(i).type)),several:Folder.list.length>1,exporting:!!series,typing:inText(),glass,clear:'glass' in root.dataset,theme:root.dataset.theme,look:look1,creator,title:Project.title()||curMedia().name,split});Project.touch();};let split=0;
addEventListener('focusin',()=>report());addEventListener('focusout',()=>setTimeout(report));
function about(){const m=$('modal');m.hidden=false;m.innerHTML=`<div class="box abt"><div class="flm">${Flame.still}</div><div class="dzt"><div class="dz"></div><h2 style="margin:0">One Hot Pixel</h2><div class="dz"></div></div><p>Build your own little digital camera, and break it. Every fault changes the real bytes of your picture.</p><p>Created by faroschaefer and dan.soer, with the help of Claude.</p>${window.startVersion?`<p>Version ${esc(window.startVersion)}</p>`:''}<button class="tea"><span aria-hidden="true">☕</span> Buy me a coffee</button><div class="row"><button class="bt man">Manual</button><span class="gap"></span><button class="bt main">Close</button></div></div>`;const q=k=>m.querySelector(k);q('.main').onclick=()=>m.hidden=true;q('.bt.man').onclick=()=>Manual.show();q('.tea').onclick=()=>Mac.send({do:'coffee'});}
$('modal').addEventListener('pointerdown',e=>{/* a click beside it must not throw away what was typed */if(e.target===$('modal')&&!$('modal').querySelector('.dvb'))$('modal').hidden=true;});
$('help').innerHTML=SYM.help;const intro=()=>{Mac.send({do:'introduced'});/* the stairs: on straight edges you see best what bends */Intro.show(demo[1].id,shown,()=>Manual.show());};$('help').onclick=intro;tipOn($('help'),()=>['Introduction','Five short pages: how this works, and all shortcuts.']);

/* ---------- keys */
/* Tab walks over the parts and, inside one, over its controls. Enter does what a click does. Drawing again makes new elements, so the place is kept by its number */
const stops=()=>[...$('parts').querySelectorAll('[tabindex]')],keep=fn=>{const i=stops().indexOf(document.activeElement);fn();const a=stops()[i];if(a)a.focus({preventScroll:true});};
function keyed(e,k){const a=document.activeElement;if(!a||a===document.body||e.metaKey||e.ctrlKey||e.altKey)return false;const go=fn=>{e.preventDefault();fn();return true;};
 if(k==='enter'){const i=a.closest('#shelf .item'),v=a.closest('.vt');if(i)return go(()=>{if(ui.open)leave(true);putIn(i._k);});if(v)return go(()=>pickV(+v.dataset.v));}
 const g=a.closest('#parts .pt');if(!g)return false;const n=node(g.dataset.id);if(!n)return false;
 if(a===g){if(k==='enter')return go(()=>{if(io(n))return;openPart(n.id);const s=gOf(n.id).querySelector('[tabindex]');if(s)s.focus({preventScroll:true});});if((k==='backspace'||k==='delete')&&!ui.sel.size)return go(()=>{if(!io(n))remove([n.id]);});return false;}
 const h=a.closest('[data-h]'),t=h&&h.dataset.h;if(!h||ui.open!==n.id||t==='dial'&&fresh(n)&&h.matches('.idle'))return false;const i=+h.dataset.i,turns=/^(dial|read|num|byte)$/.test(t);
 if(k==='enter'&&!turns)return go(()=>keep(()=>press(e,h.dataset,n)));
 if(k==='backspace'||k==='delete')return go(()=>keep(()=>mend({target:a},n)));return false;}
addEventListener('keydown',e=>{if(/INPUT/.test(e.target.tagName))return;const k=e.key.toLowerCase(),c=e.metaKey||e.ctrlKey;if(e.key==='Alt'){e.preventDefault();return setAlt(true);}if(e.altKey&&/^arrow(up|down)$/.test(k)){e.preventDefault();flipping=true;$('card').hidden=true;return flip(k==='arrowup'?-1:1);}
 if(e.key==='Escape'){if(cancel())return;if(!$('big').hidden)return big(false);if(!$('modal').hidden){$('modal').hidden=true;return;}if(!$('menu').hidden)return closeMenu();if(ui.large)return large(false);/* zoomed in, it leads back to the whole picture, unless the pointer is at work in a part */if(pz.z>1&&(!ui.open||$('right').matches(':hover'))){pz={z:1,x:0,y:0};$('pic').style.imageRendering='';return layoutPic();}if(ui.open){const o=ui.open,f=$('parts').contains(document.activeElement);leave();const g=gOf(o);if(f&&g)g.focus({preventScroll:true});return;}ui.sel.clear();return drawAll();}if(!$('modal').hidden)return;if(keyed(e,k))return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)tapped=performance.now();space=true;bench.style.cursor='grab';handOff();return;}
 if(c)return;if(/^arrow(left|right)$/.test(k)&&curMedia().frames>1&&(document.activeElement===document.body||!document.activeElement||$('right').contains(document.activeElement))){e.preventDefault();return seek(ui.frame+(k==='arrowleft'?-1:1)*(e.shiftKey?10:1));}
 const f={f:'big',backspace:'remove',delete:'remove'}[k];if(f&&!e.repeat){e.preventDefault();alone(f);COM[f]();}});
addEventListener('keyup',e=>{if(e.key==='Alt')setAlt(false);if(e.code==='Space'){space=false;bench.style.cursor='';/* a short tap plays, holding it moves the bench */if(performance.now()-tapped<260&&!drag&&!inText()&&$('modal').hidden)play();}});let tapped=0;
$('split').addEventListener('pointerdown',e=>{const s=$('split');s.setPointerCapture(e.pointerId);s.onpointermove=m=>{split=clamp(m.clientX/innerWidth,.34,.74);root.style.setProperty('--sp',split*100+'%');layoutPic();placeOver();};s.onpointerup=()=>{s.onpointermove=null;paint();if(!ui.open)whole(160);else{const o=ui.open,en=enter;ui.open=null;openPart(o,true);enter=en;}};});
addEventListener('resize',()=>{closeMenu();measure();lines();paint();if(ui.open){const o=ui.open,en=enter;ui.open=null;openPart(o,true);enter=en;}else whole(1);});

/* ---------- a camera to begin with, and a drawer of monsters */
const n0=newNode('in'),sn=newNode('sensor'),ck=newNode('clock'),ad=newNode('adc'),pr=newNode('processor'),fm=newNode('flash'),n9=newNode('out'),os=newNode('osc');n0.p.mp=0;
sn.p.marks=[{k:'scratch',seed:4711,pts:[[.18,.62],[.26,.57],[.36,.585],[.47,.53],[.56,.545],[.66,.49]]}];os.p.d.freq=2;os.p.d.level=22;
S={file:demo[0].id,exp:1,nodes:[n0,sn,ck,ad,pr,fm,n9,os],edges:[],patch:[{id:'c0',from:os.id,to:ck.id,port:'phase'}]};[n0,sn,ck,ad,pr,fm,n9].reduce((a,b)=>(link(a.id,b.id),b));
/* three devices to begin with */
const built=(name,look,note,list)=>{const l=list.map(([t,d,p])=>{const n=newNode(t);Object.assign(n.p.d||(n.p.d={}),d);Object.assign(n.p,p);return n;}),a=newNode('in'),b=newNode('out'),k=[a,...l,b];devs.push({name,dev:{name,look,by:'Claude',note,nodes:k,edges:k.slice(1).map((q,i)=>({id:'e'+(uid++),from:k[i].id,to:q.id,port:0})),socks:l.flatMap((n,i)=>(list[i][3]||[]).map(s=>[n.id,s]))}});};
/* part, dials, damage, sockets that show on the outside */
const coarse=Array.from({length:64},(_,i)=>i===0?16:[1,3,8,9,18,24,27].includes(i)?255:null);
built('Contour','a.box.shut.cube.1','Leaves eight steps for every colour, folds the bright ones over and lets only fast changes through. What stays is edges and flat colour.',[['bitcrusher',{bits:3,step:1,mix:100}],['distortion',{drive:320,mix:45}],['filter',{mix:60,...Object.fromEntries(BANDS.high.map((v,i)=>['b'+i,v]))},{mode:'high'}],['bus',{lag5:12,lag7:6}],['adc',{gain:120}]]);
built('Wave','b.boot.lens.wires.1','The clock decides when a pixel is read. Plug an oscillator into the socket in front, and the rows swing with it. The echoes before and after it drag the colours along.',[['delay',{ms:140,feedback:35}],['clock',{},{},['phase']],['bus',{lag7:14}],['adc',{gain:125}],['delay',{ms:9,feedback:25}]]);
built('Blocks','a.slr.bust.film.1','The compression keeps little more than the rough shape of each 8 × 8 block. Then the buffer loses rows and shows older ones instead, and two longer traces pull the colours apart.',[['adc',{gain:110,bits:5}],['processor',{},{quant:coarse}],['buffer',{},{z:{residual:2}}],['bus',{lag6:32,lag7:16}],['processor',{},{z:{chroma:2}}]]);
const shown=devs.find(d=>d.name==='Wave').dev;
measure();[[sn,480,0],[ck,240,0],[ad,0,0],[os,0,220],[pr,0,440],[fm,480,440]].forEach(([n,x,y])=>{n.x=x;n.y=y;});last=J();V.list=[];addVariant('Start');lines();setWipe();theme(window.startTheme||'auto');Flame.start($('logo'));setGlass();if(window.startSplit){split=clamp(window.startSplit,.34,.74);root.style.setProperty('--sp',split*100+'%');}shelf='camera';shelfDraw();lines();drawAll();whole(1);kick();allThumbs();
/* ---------- projects: what belongs to one, and another one in its place */
const sig=()=>JSON.stringify({...S,file:Project.doc?S.file:0})+V.list.length+'/'+(V.cur&&V.cur.id);
/* a project that can't be drawn after all changes nothing */
function put(d){const back=Folder.mark(),old=[S,V,vid,undoL,redoL,last];try{lay(d);}catch(e){back();[S,V,vid,undoL,redoL,last]=old;ui.sel.clear();drawAll();lines();whole(1);kick();treeDraw();folderDraw();throw e;}}
function lay(d){closeMenu();hideTip();tj++;sj++;fj++;flipTo=null;if(ui.open){ui.open=null;handOff();}playing=false;pj++;clearTape();tapeOf='';ui.frame=0;live=null;left=null;$('picB')._k='';large(false);if(ui.view==='compare')view('image');
 Folder.swap(d.list,d.all);S=d.now;V={list:d.variants.map(v=>({id:v.id,parent:v.parent,name:v.name,j:JSON.stringify(v.s),th:null})),cur:null};V.cur=V.list.find(v=>v.id===d.cur);vid=Math.max(...V.list.map(v=>v.id))+1;
 const top=o=>{if(Array.isArray(o))o.forEach(top);else if(o&&typeof o==='object'){const m=typeof o.id==='string'&&/^[a-z](\d+)$/.exec(o.id);if(m)uid=Math.max(uid,+m[1]+1);Object.values(o).forEach(top);}};top([d.now,...d.variants.map(v=>v.s)]);
 ui.sel.clear();undoL=[];redoL=[];last=J();pz={z:1,x:0,y:0};$('pic').style.imageRendering='';drawAll();lines();whole(1);kick();allThumbs();treeDraw();folderDraw();}
const began={now:J(),j:V.cur.j};
Project.start({demo,own:[...demo,...drawn],say:toast,get:()=>({now:J(),variants:V.list,cur:V.cur.id,list:Folder.list}),put,changed:()=>report(),name:()=>curMedia().name.replace(/\.\w+$/,''),
 sig,start:()=>({now:JSON.parse(began.now),variants:[{id:1,parent:null,name:'Start',s:JSON.parse(began.j)}],cur:1,list:demo,all:demo})}).then(()=>{loadDevices();report();/* the first time the app is opened */if(window.startIntro&&$('modal').hidden)intro();Mac.ready();});
window.DB={inFrame,get undoN(){return undoL.length;},get cur(){return V.cur;},frameOn,get left(){return left;},set left(v){left=v;$('picB')._k='';},get stages(){return stages;},get busy(){return isBusy()||!!live;},sensorSize,outSize,get devs(){return devs;},get undoL(){return undoL;},take,exportNow,exportClip,exportBox,numbers,large,get wipe(){return wipe;},set dmgT(v){dmgT=v;maskDamage();},play,seek,get playing(){return playing;},get series(){return series;},toast,what,setAlt,showPic,partMenu,theme,closeUp,openUp,arrange,drawer,mend,get J(){return J();},bareDevice,deviceText,readDevice,get dmgT(){return dmgT;},get side(){return side;},get cut(){return Cut;},get S(){return S;},openPart,leave,view,tree,whole,kick,fold,saveDevice,chain,get V(){return V;},get cam(){return cam;},setShelf(k){shelf=k;shelfDraw();lines();},get slow(){return slow;},addPart,collapse,rowOf,shoot,flip,cleanup,putIn,done,node};
})();

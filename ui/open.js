/* Close up: the worked-out drawings, everything you can turn, press and pull on them, and the hands that work on them.
   Nothing lies in a menu beside the part. Drawings use 600 × 400 units, y from -18 to 382. */
const AR={x:96,y:84,w:300,h:200},SRC=['R','G','B','CLK','ADDR'],DST=['R','G','B','ADDR'],WIRED=[0,1,2,4],srcY=i=>86+i*49,dstY=i=>100+i*56;
/* tools lie on the bench in front of the part. [key, name, shortcut] */
const TOOLS={sensor:[['needle','Needle','n'],['iron','Hot iron','i']],flash:[['bad','Pierce','n'],['wear','Wear down','i'],['erase','Erase',''],['leak','Discharge','']]};
const toolsOf=t=>TOOLS[t]||[];
const hatch=(x,y,w,h,g=9)=>{let d='';for(let i=g;i<w+h;i+=g){const x1=Math.min(i,w),y1=i-x1,y2=Math.min(i,h),x2=i-y2;d+=`M${(x+x1).toFixed(1)} ${(y+y1).toFixed(1)}L${(x+x2).toFixed(1)} ${(y+y2).toFixed(1)}`;}return `<path class="a-h" d="${d}"/>`;};
const VP=(n,y0,y1,x,w=16,h=14)=>Array.from({length:n},(_,i)=>R(x,y0+(y1-y0)*i/(n-1)-h/2,w,h,'a-metal')).join('');
const screw=(x,y,r=8)=>`<circle class="a-metal" cx="${x}" cy="${y}" r="${r}"/><path class="a-grid" d="M${x-r*.7} ${y-r*.7}L${x+r*.7} ${y+r*.7}"/>`;
/* a stretch of a bond wire between u and v, so a cut wire really has two ends */
const bwAt=(y1,y2,v)=>{const a=1-v;return [a*a*a*409+3*a*a*v*445+3*a*v*v*495+v*v*v*538,a*a*a*y1+3*a*a*v*(y1-5)+3*a*v*v*(y2-26)+v*v*v*y2];},bwPart=(y1,y2,u,v)=>'M'+Array.from({length:9},(_,i)=>bwAt(y1,y2,u+(v-u)*i/8).map(q=>q.toFixed(1)).join(' ')).join('L');
const T=(x,y,s,c='')=>`<text class="t ${c}" x="${x}" y="${y}">${esc(s)}</text>`,R=(x,y,w,h,c,rx=0,a='')=>`<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${a}/>`;
const PP=(n,x0,x1,y,w=10,h=14)=>Array.from({length:n},(_,i)=>R(x0+(x1-x0)*i/(n-1)-w/2,y,w,h,'a-metal',1)).join('');

/* ---------- things you turn, press and pick up ---------- */
const dialCap=(k,v)=>+(+v).toFixed(2)+(k[5]||'');
const dialPt=(k,v)=>{const a=(-135+270*clamp((v-k[2])/(k[3]-k[2]),0,1))*Math.PI/180;return `M${(Math.sin(a)*9).toFixed(1)} ${(-Math.cos(a)*9).toFixed(1)}L${(Math.sin(a)*24).toFixed(1)} ${(-Math.cos(a)*24).toFixed(1)}`;};
const slider=(n,k,kind,cls='')=>{const v=(n.p.d||{})[k[0]]??k[4];return `data-h="dial" data-k="${k[0]}" data-kind="${kind}" class="dial hot ${cls}" tabindex="0" role="slider" aria-label="${esc(k[1])}" aria-valuemin="${k[2]}" aria-valuemax="${k[3]}" aria-valuenow="${v}" aria-valuetext="${dialCap(k,v)}"`;};
/* a round dial. A cable on its socket takes over the hand: 'over' */
function dialSVG(n,k,over){const [x,y,s,cap]=dialAt(n.type,k[0]),v=n.p.d[k[0]]??k[4];
 return `<g ${slider(n,k,'knob',over?'over':'')} transform="translate(${x} ${y}) scale(${s})"><rect class="pad0" x="-46" y="-32" width="92" height="${cap?80:106}"/><path class="a-grid" d="M-20 20A28 28 0 1 1 20 20"/><circle class="a-face" r="26"/><path class="ptr" d="${dialPt(k,v)}"/>${cap?'':T(0,49,k[1],'mid')}${T(0,cap?44:68,dialCap(k,v),'mid val')}</g>`;}
const dialsSVG=n=>(def(n).dials||[]).map(k=>dialAt(n.type,k[0])&&!(n.type==='video'&&k[0]==='residual'&&curMedia().frames<2)?dialSVG(n,k):'').join('');
/* a row of keys: one is down */
function keysSVG(n){const D=def(n),l=D.opts||D.sel;if(!l)return '';const c=l[1].length,w=keyW(c),cur=D.opts?Math.max(0,l[1].indexOf(n.p[l[0]]||l[1][0])):n.p.d[l[0]];return l[1].map((o,i)=>keySVG('opt',D.opts?o:i,o,300+(i-c/2)*w+3,168,w-6,28,i===cur,1)).join('');}
const keySVG=(h,v,label,x,y,w,ht,on,toggle)=>`<g data-h="${h}" data-v="${esc(v)}" class="opt hot${on?' on':''}" tabindex="0" role="button"${toggle?` aria-pressed="${!!on}"`:''} aria-label="${esc(label)}">${R(x,y,w,ht,'a-face',3)}${T(x+w/2,y+ht/2+4.5,label,'mid')}</g>`;
/* tools, tip at 0,0, lying to the right */
const toolArt=(k,label)=>{const grip=(x,w,h,c='a-face')=>R(x,-h/2,w,h,c,h/2.6)+T(x+w/2,4.5,label,'mid sm2');return ({
 needle:()=>`<path class="a-inkfill" d="M0 0L34-2.6V2.6Z"/>`+R(34,-4,12,8,'a-metal',1)+grip(46,84,16),
 iron:()=>`<path class="a-line" d="M134 0q12 0 16 7t16 5"/><path class="a-y" d="M0-2L13-5V5L0 2Z"/>`+R(13,-5,30,10,'a-metal',1)+R(43,-8,6,16,'a-face',1)+grip(49,86,19),
 bad:()=>toolArt('needle',label),wear:()=>toolArt('iron',label),
 erase:()=>R(0,-10,22,20,'a-y',2)+R(22,-10,82,20,'a-face',2)+T(63,4.5,label,'mid sm2'),
 leak:()=>`<path class="a-line" d="M126 0q14-1 16 9t14 5"/><path class="a-line" d="M0 0h20"/><circle class="a-y" cx="24" cy="0" r="5"/>`+grip(30,96,16)})[k]();};
const toolPlace=(t,i)=>t==='flash'?[152+i*116,410,.68]:[200+i*190,410,1];
function toolsSVG(n){const l=toolsOf(n.type);if(!l.length)return '';return l.map(([k,label,key],i)=>{const [x,y,s]=toolPlace(n.type,i);return `<g data-h="tool" data-tool="${k}" class="tl hot${ui.tool===k?' on':''}" transform="translate(${x} ${y}) scale(${s})" tabindex="0" role="button" aria-pressed="${ui.tool===k}" aria-label="${label}${key?' ('+key.toUpperCase()+')':''}"><rect class="pad0" x="-6" y="-17" width="156" height="34"/><rect class="spot" x="-6" y="-13" width="142" height="26" rx="4"/><g class="it">${toolArt(k,label)}</g></g>`;}).join('')+'<g id="held" pointer-events="none"></g>';}
/* the tool in your hand: over the part it follows the pointer, otherwise it hovers over its place */
function hold(svg,n,q){const g=svg.querySelector('#held');if(!g)return;const i=toolsOf(n.type).findIndex(k=>k[0]===ui.tool);if(i<0)return;if(g.dataset.t!==ui.tool){g.dataset.t=ui.tool;g.innerHTML=toolArt(ui.tool,toolsOf(n.type)[i][1]);}
 const [x,y,s]=toolPlace(n.type,i);g.setAttribute('transform',q?`translate(${q.x} ${q.y}) scale(${s}) rotate(-38)`:`translate(${x+4} ${y-9}) scale(${s})`);g.classList.toggle('up',!!q);}
function setTool(i){const n=node(ui.open),l=n&&toolsOf(n.type),t=l&&l[i];if(!t||t[0]===ui.tool)return;keep();ui.tool=t[0];const b=boardEl();if(!b)return;b.dataset.tool=ui.tool;b.querySelectorAll('[data-h="tool"]').forEach(g=>{const on=g.dataset.tool===ui.tool;g.classList.toggle('on',on);g.setAttribute('aria-pressed',on);});hold(b,n);}
const boardEl=()=>$('cards').querySelector('.work .board');

/* ---------- the drawings ---------- */
/* where a wire is open: beside its socket, so a plug always has something to hold on to */
const GAP=[[.3,.6],[.22,.46],[.6,.85],[.46,.8]];
function sensorSVG(n){
 const p=n.p,W=p.wires||{routes:WIRED,cut:[0,0,0,0]},lv=p.live||{},seed=p.seed|0,X=u=>AR.x+u*AR.w,Y=v=>AR.y+v*AR.h;let s='';
 for(let i=0;i<7;i++)s+=R(0,44+i*46,14,14,'a-metal')+R(586,44+i*46,14,14,'a-metal');
 s+=`<path class="a-body" d="M12 8H275a25 20 0 0 0 50 0H588V356H12Z"/>`+R(38,26,524,312,'a-well',8)+hatch(40,322,520,14)+hatch(546,32,14,290)+R(66,48,352,274,'a-face')+hatch(68,310,348,10);
 const strip=(k,x,y,w,h,vert,label,lx,ly,anc)=>{let c='';const N=vert?34:50,o=d=>`M${x-5} ${y-6+d}h${w+6}v${h+7}h${-w-6}Z`;for(let i=0;i<N;i++)c+=vert?R(x+2,y+1+i*h/N,w-4,h/N-2.4,'a-metal'):R(x+1+i*w/N,y+2,w/N-2.4,h-4,'a-metal');return `<g data-h="strip" data-k="${k}" class="hot" tabindex="0" role="button" aria-label="${STRIP[k]}${lv[k]?', loose':''}">${R(x-3,y-3,w+6,h+6,'pad0',2)}${lv[k]?`<path class="d-bed" d="M${x} ${y}h${w}v${h}h${-w}Z"/><g class="d-tr"><path class="d-gh" d="${o(0)}"/>${c}</g><g class="d-tr d-tr2"><path class="d-gh" d="${o(6)}"/></g>`:c}</g>`+T(lx,ly,label,anc||'');};
 s+=strip('clock',74,AR.y,14,AR.h,1,'',0,0)+`<text class="t mid" transform="translate(56 ${AR.y+AR.h/2}) rotate(-90)">Clock line</text>`+strip('residue',AR.x,62,AR.w,13,0,'Reset gate',AR.x+AR.w/2,42,'mid')+strip('readout',AR.x,293,AR.w,14,0,'Readout register',AR.x+AR.w/2,333,'mid');
 s+=`<image class="latent" x="${AR.x}" y="${AR.y}" width="${AR.w}" height="${AR.h}" preserveAspectRatio="none"/>`;
 s+=`<g data-h="area">${R(AR.x,AR.y,AR.w,AR.h,'areahit',0,'tabindex="0" role="application" aria-label="Light-sensitive area. Arrow keys move the tool, Enter taps, hold Shift with arrows to scratch."')}`;
 {let g='';for(let i=1;i<24;i++)g+=`M${AR.x+AR.w*i/24} ${AR.y}v${AR.h}`;for(let i=1;i<16;i++)g+=`M${AR.x} ${AR.y+AR.h*i/16}h${AR.w}`;s+=`<path class="a-grid" d="${g}"/>`;}
 (p.marks||[]).forEach((m,i)=>{s+=`<g data-mark="${i}" class="mark m-${m.k}">${Dmg.sensorMark(m,seed,X,Y)}</g>`;});
 s+=`<g data-h="corner" class="hot"><path class="corner" d="M${AR.x} ${AR.y}h34l-34 34z"/><path class="cornerl" d="M${AR.x+34} ${AR.y}l-34 34 26 -8z"/></g></g><g class="cursor" id="cur"></g>`;
 for(let i=0;i<5;i++)s+=`<g data-h="src" data-i="${i}" class="pad hot${W.routes.some((r,j)=>r===i&&W.cut[j]!==1)?' fed':''}" aria-label="Source ${SRC[i]}. Pull to an output">${R(392,srcY(i)-14,28,28,'pad0')}${R(400,srcY(i)-7,14,14,'a-gold',1)}</g>`+T(407,srcY(i)-11,SRC[i],'mid sm2');
 for(let i=0;i<4;i++)s+=R(532,dstY(i)-9,18,18,'a-gold',2,`data-h="dst" data-i="${i}"`)+T(554,dstY(i)+24,(W.routes[i]===WIRED[i]?'':SRC[W.routes[i]]+' → ')+DST[i],'sm end'+(W.routes[i]===WIRED[i]?'':' re'));
 W.routes.forEach((r,i)=>{const y1=srcY(r),y2=dstY(i),d=`M409 ${y1}C445 ${y1-5} 495 ${y2-26} 538 ${y2}`,c=W.cut[i];s+=`<g data-h="wire" data-i="${i}" class="bw w${r}"><path class="wh0" d="${d}"/>${Dmg.wire(y1,y2,c,seed+i*17,r!==WIRED[i],GAP[i])}<circle data-h="wend" data-i="${i}" class="wend" cx="${c===2?536:538}" cy="${c===2?y2-15:y2}" r="7" tabindex="0" role="button" aria-label="${DST[i]} out, fed by ${SRC[r]}${c===1?', cut':c===2?', loose':''}"/></g>`;});
 return s;}
/* where each feature sits on its part */
const ZR={clock:[[48,32,240,90],[312,32,240,90],[48,136,240,90],[312,136,240,90]],adc:[[72,14,146,162],[227,14,146,162],[382,14,146,162],[72,188,146,162],[227,188,146,162],[382,188,146,162]],
 buffer:[[62,50,254,264],[340,50,206,126],[340,188,206,126]],controller:[[112,16,120,160],[240,16,120,160],[368,16,120,160],[112,188,184,160],[304,188,184,160]],processor:[[24,24,80,158],[112,24,80,158],[200,24,80,158]]};
const PINZ={stability:1,reference:1,noise:1,write:1},zv=(n,z)=>((z[3]?(n.p.live||{})[z[0]]:(n.p.z||{})[z[0]])||0);
/* a field that also holds a dial keeps its picture to the left of it */
const picBox=(t,i)=>{const [x,y,w,h]=ZR[t][i];return t==='adc'&&[0,1,2,4].includes(i)?[x+2,y+30,68,104]:[x,y,w,h];};
function cracks(n,z,i){const v=zv(n,z);if(!v)return '';if(!z[3])return Dmg.cracks(ZR[n.type][i],v,n.p.seed|0,i);const [x,y,w,h]=picBox(n.type,i),q=Math.min(w*.3,(h-44)*.42);return Dmg.pin(x+w/2,y+h/2-8,q*.8+2,v);}
function zonesSVG(n){return def(n).zones.map((z,i)=>{const [k,label,desc,live]=z,[x,y,w,h]=ZR[n.type][i],v=zv(n,z);
  return `<g data-h="zone" data-k="${k}" data-live="${live||''}" class="zone hot${v?live?' isl':' isb':''}" tabindex="0" role="button" aria-label="${esc(label)}: ${esc(desc)}. ${live?'Live':'Burned in'} level ${v}">${R(x,y,w,h,'zbox')}${feature(k,...picBox(n.type,i))}${cracks(n,z,i)}<g class="tx">${T(x+8,y+h-9,label,'zl'+(w<130?' sm2':''))}</g></g>`;}).join('');}
function feature(k,x,y,w,h){const cx=x+w/2,cy=y+h/2-8,q=Math.min(w*.3,(h-44)*.42),L=d=>`<path class="a-line" d="${d}"/>`,C=(a,b,r,c='a-face')=>`<circle class="${c}" cx="${a}" cy="${b}" r="${r}"/>`,G=(a,b,ww,hh,nx,ny)=>{let d='';for(let i=1;i<nx;i++)d+=`M${a+ww*i/nx} ${b}v${hh}`;for(let i=1;i<ny;i++)d+=`M${a} ${b+hh*i/ny}h${ww}`;return `<path class="a-grid" d="${d}"/>`;};
 if(PINZ[k])return R(cx-q*1.05,cy-q*1.05,q*2.1,q*2.1,'a-face')+hatch(cx-q*1.05,cy-q*1.05,q*2.1,q*2.1,8)+C(cx,cy,q*.8)+C(cx,cy,q*.34,'a-y')+L(`M${cx+q*1.05} ${cy}H${x+w-8}`);
 const F={
  crystal:()=>R(x+12,y+10,w-24,h-46,'a-y',(h-46)/2)+R(x+24,y+20,w-48,h-66,'a-face',(h-66)/2)+L(`M${cx-q*1.7} ${cy}h${q}M${cx+q*.7} ${cy}h${q}M${cx-q*.7} ${cy-q*.6}v${q*1.2}M${cx+q*.7} ${cy-q*.6}v${q*1.2}`)+R(cx-q*.4,cy-q*.45,q*.8,q*.9,'a-metal'),
  sync:()=>{const u=(w-60)/6,t=cy-q*.6,b=cy+q*.6;return C(x+18,b,7,'a-metal')+C(x+w-18,b,7,'a-metal')+`<path class="a-sigc" d="M${x+25} ${b}h${u}V${t}h${u}V${b}h${u}V${t}h${u}V${b}h${u*1.7}"/><path class="a-sig" d="M${x+25} ${b}h${u}V${t}h${u}V${b}h${u}V${t}h${u}V${b}h${u*1.7}"/>`;},
  pulses:()=>{let p='',n=8,a=x+20,ww=w-40;for(let i=0;i<n;i++){const X=a+ww*(i+.5)/n;p+=R(X-6,y+12,12,12,'a-metal')+R(X-6,y+h-44,12,12,'a-metal');}let d=`M${a+16} ${cy+12}`;for(let i=0;i<6;i++)d+=`h${ww/16}v-24h${ww/16}v24`;return p+R(a,y+24,ww,h-68,'a-face')+L(d);},
  gain:()=>L(`M${x+8} ${cy}h${w-16}`)+`<path class="a-y" d="M${cx-q} ${cy-q}L${cx+q} ${cy}L${cx-q} ${cy+q}Z"/>`+L(`M${cx-q*.75} ${cy-q*.35}h${q*.4}M${cx-q*.55} ${cy-q*.55}v${q*.4}M${cx-q*.75} ${cy+q*.35}h${q*.4}`),
  black:()=>R(cx-q*1.3,cy-q,q*2.6,q*2,'a-face')+hatch(cx-q*1.3,cy+q*.3,q*2.6,q*.7,7)+L(`M${cx-q*1.3} ${cy+q*.3}h${q*2.6}`)+`<path class="a-dash" d="M${cx-q*1.3} ${cy-q*.4}h${q*2.6}"/>`,
  codes:()=>{let d=`M${cx-q*1.4} ${cy+q}`;for(let i=0;i<6;i++)d+=`h${q*.46}v${-q*.36}`;return hatch(cx-q*1.4,cy+q*1.02,q*2.8,q*.28,7)+`<path class="a-sigc" d="${d}"/><path class="a-sig" d="${d}"/>`;},
  hold:()=>C(cx,cy,q)+`<path class="a-inkfill" d="M${cx-q*.6} ${cy-q*.8}A${q} ${q} 0 0 0 ${cx-q*.6} ${cy+q*.8}Z"/>`+L(`M${cx-q*.05} ${cy-q*.5}v${q}M${cx+q*.2} ${cy-q*.5}v${q}M${cx+q*.2} ${cy}h${q*.5}`),
  residual:()=>{let c='';const nx=8,ny=7,W0=w-28,H0=h-68;for(let i=0;i<nx*ny;i++)c+=R(x+14+(i%nx)*W0/nx+2,y+26+Math.floor(i/nx)*H0/ny+2,W0/nx-4,H0/ny-4,i%9===2||i%13===5?'a-y':'a-metal');return c;},
  overflow:()=>C(cx,cy,q*.95)+Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return L(`M${cx+Math.cos(a)*q*.75} ${cy+Math.sin(a)*q*.75}L${cx+Math.cos(a)*q*.95} ${cy+Math.sin(a)*q*.95}`);}).join('')+L(`M${cx+q*.5} ${cy-q*.1}a${q*.5} ${q*.5} 0 1 0 -${q*.2} ${q*.5}m-1-${q*.25}l1 ${q*.25}l-${q*.28} ${q*.06}`),
  demosaic:()=>R(cx-q,cy-q,q*2,q*2,'a-face')+[0,1,2,3].map(i=>R(cx-q+(i%2)*q,cy-q+Math.floor(i/2)*q,q/2,q/2,'a-y')+hatch(cx-q/2+(i%2)*q,cy-q/2+Math.floor(i/2)*q,q/2,q/2,5)).join('')+G(cx-q,cy-q,q*2,q*2,4,4),
  tone:()=>R(cx-q,cy-q,q*2,q*2,'a-face')+G(cx-q,cy-q,q*2,q*2,4,4)+`<path class="a-sigc" d="M${cx-q} ${cy+q}C${cx} ${cy+q} ${cx} ${cy-q} ${cx+q} ${cy-q}"/><path class="a-sig" d="M${cx-q} ${cy+q}C${cx} ${cy+q} ${cx} ${cy-q} ${cx+q} ${cy-q}"/>`,
  chroma:()=>C(cx-q*.4,cy+q*.3,q*.62)+C(cx+q*.4,cy+q*.3,q*.62)+`<circle class="a-line" cx="${cx}" cy="${cy-q*.35}" r="${q*.62}"/><circle class="a-line" cx="${cx-q*.4}" cy="${cy+q*.3}" r="${q*.62}"/>`,
  ecc:()=>R(cx-q,cy-q,q*2,q*2,'a-face')+L(`M${cx-q*.55} ${cy}l${q*.4} ${q*.45} ${q*.75}-${q*.95}`),
  address:()=>Array.from({length:6},(_,i)=>R(cx-q*1.2,cy-q+i*q*.36,q*.5,q*.2,'a-metal')+L(`M${cx-q*.7} ${cy-q*.9+i*q*.36}H${cx+q*.1}`)).join('')+R(cx+q*.1,cy-q*1.1,q,q*2.2,'a-face')+hatch(cx+q*.1,cy-q*1.1,q,q*2.2,8),
  sequence:()=>[0,1,2].map(i=>R(cx-q*1.25+i*q*.88,cy-q*.4,q*.72,q*.8,i===1?'a-y':'a-face')+L(`M${cx-q*.89+i*q*.88} ${cy-q*.15}v${q*.3}`)).join('')+L(`M${cx-q*.9} ${cy+q*.75}h${q*1.8}l-${q*.2}-${q*.15}m${q*.2} ${q*.15}l-${q*.2} ${q*.15}`),
  bad:()=>R(cx-q*1.3,cy-q,q*2.6,q*2,'a-face')+G(cx-q*1.3,cy-q,q*2.6,q*2,6,4)+R(cx-q*.43,cy-q*.5,q*.43,q*.5,'a-inkfill')+R(cx+q*.43,cy,q*.43,q*.5,'a-inkfill')};
 return (F[k]||F.ecc)();}
const lineY=i=>44+i*39;
/* a trace on the mainboard. Pull it: the longer it gets, the more of it lies in folds and the later its bit arrives */
function traceSVG(n,r){const K=def(n).dials[r],y=lineY(r),v=(n.p.d||{})[K[0]]||0;return `<g ${slider(n,K,'trace')} data-y="${y}">${R(8,y-17,584,34,'pad0')}<path class="trc" d="${folded(y,v)}"/>${R(46,y-10,26,20,'a-metal',2)}${R(528,y-10,26,20,'a-metal',2)}${T(24,y+4,'b'+(7-r),'mid')}${T(577,y+4,String(128>>r),'mid')}${T(92,y-6,v?dialCap(K,v):'','val')}</g>`;}
function linesSVG(n){const p=n.p,L=p.lines||{cut:[],short:[]},lo=p.loose||[];let s=n.type==='bus'?`<path class="a-body" d="M45 12H80V27H520V12H555V352H520V337H80V352H45Z"/>`+hatch(82,328,436,8)+R(45,12,30,340,'a-face')+R(525,12,30,340,'a-face'):`<path class="a-body" d="M10-6H530L590 22V370H110L10 322Z"/>`+screw(32,17,11)+screw(565,345,11)+R(220,102,110,120,'a-face')+hatch(222,104,106,116,12)+R(360,192,80,110,'a-face')+hatch(362,194,76,106,12)+R(40,24,45,310,'a-face')+R(515,62,45,266,'a-face');for(let r=0;r<8;r++){const b=7-r,y=lineY(r),c=L.cut.includes(b),l=lo.includes(b),late=n.type==='board',pin=late?'':`data-h="pin" data-b="${b}"`;if(late&&!c&&!l){s+=traceSVG(n,r);continue;}s+=`<g data-h="line" data-b="${b}" class="bit hot${c?' cut':''}${l?' loose':''}" tabindex="0" role="button" aria-label="Bit ${b}, worth ${1<<b}${c?', cut':l?', loose':''}">${R(8,y-17,584,34,'pad0')}${Dmg.track(y,c,l,n.p.seed+b)}${R(46,y-10,26,20,'a-metal',2,pin)}${R(528,y-10,26,20,'a-metal',2,pin)}${T(24,y+4,'b'+b,'mid')}${T(577,y+4,String(1<<b),'mid')}</g>`;}
 L.short.forEach(([a,b],i)=>{const x=150+i*34;s+=`<g data-h="short" data-i="${i}" class="short">${Dmg.bodge(x,lineY(7-a),lineY(7-b),[0,1,2,3,4,5,6,7].map(lineY),i*31+7)}</g>`;});return s;}
const FC=28,FR=13;
function cellsSVG(n){const m=n.p.marks||[],cw=544/FC,ch=286/FR;let D='',s=VP(11,27,337,0,13,15)+VP(11,27,337,587,13,15)+R(13,6,574,352,'a-body');for(let i=0;i<FC*FR;i++){const c=i%FC,r=Math.floor(i/FC),k=m.filter(x=>Math.floor(x.x*FC*FR)===i).pop();s+=`<rect data-h="cell" data-i="${i}" class="cell${i<2?' head':''}${k?' k-'+k.k:''}" x="${28+c*cw+1}" y="${36+r*ch+1}" width="${cw-2}" height="${ch-2}" rx="1.5"/>`;if(k)D+=Dmg.cell[k.k](28+c*cw+1,36+r*ch+1,cw-2,ch-2,k.seed|0);}
 s+=`<g class="dm" pointer-events="none">${D}</g>`;const lv=(n.p.live||{}).power||0;s+=`<path class="headl" d="M28 ${36+ch+2}H${28+2*cw}"/>`+T(28+2*cw+4,36+ch*.68,'Header','sm hd')+`<g data-h="zone" data-k="power" data-live="1" class="hot${lv?' isl':''}" tabindex="0" role="button" aria-label="Power pin. Live level ${lv}">${R(28,327,196,24,'a-face')}${R(36,332,20,14,'a-y')}${Dmg.pin(46,339,8,lv)}${T(64,344,'Power pin','')}</g>`;return s;}
const CX=10,CY=4;const cpos=i=>{const r=Math.floor(i/CX),c=r%2?CX-1-i%CX:i%CX;return [62+c*53,64+r*66];};
const chainAt=v=>{const u=clamp(v/100,0,1)*CX*CY,i=clamp(Math.ceil(u)-1,0,CX*CY-1);return cpos(i);};
function chainSVG(n){const L=n.p.links||[],N=CX*CY;let s=`<path class="a-body" d="M8 20V6H200l20-16H350l20 16H592V358H8Z"/>`;for(let i=0;i<N-1;i++){const l=L.find(k=>Math.floor(k.x*N)===i);const [a,b]=cpos(i),[c,d]=cpos(i+1);if(l){s+=Dmg.snapped([a,b],[c,d]);continue;}s+=`<path class="a-sigc" d="M${a} ${b}L${c} ${d}"/><path class="a-sig" d="M${a} ${b}L${c} ${d}"/>`;}
 for(let i=0;i<N;i++){const [x,y]=cpos(i),l=L.some(k=>Math.floor(k.x*N)===i);s+=`<g data-h="clu" data-i="${i}" class="clu hot${l?' re':''}${i>=Math.ceil((n.p.d.size??100)/100*N)?' past':''}">${R(x-15,y-15,30,30,'a-face',4)}${T(x,y+4,i+1,'mid')}</g>`;}
 if(n.p.b){for(let i=0;i<CX;i++)s+=`<g data-h="cluB" data-i="${i}" class="clu b">${R(62+i*53-15,313,30,30,'a-well',4)}${T(62+i*53,332,'B'+(i+1),'mid')}</g>`;}
 L.forEach(l=>{const i=Math.floor(l.x*N),[a0,b0]=cpos(i),a=a0+13,b=b0+13;if(l.k==='end')return;const [c,d]=l.k==='cross'?[62+Math.floor(l.to*CX)*53,313]:cpos(l.k==='loop'?0:Math.floor(l.to*N)).map(v=>v-13);s+=`<g pointer-events="none">${Dmg.jumper(a,b,c,d,i)}</g>`;});
 const v=n.p.d.size??100,K=def(n).dials[0],[fx,fy]=chainAt(v);return s+`<g ${slider(n,K,'flag')} transform="translate(${fx} ${fy})"><rect class="pad0" x="-26" y="12" width="52" height="30"/><path class="a-y" d="M-22 19H-6L0 12L6 19H22V37H-22Z"/>${T(0,32,dialCap(K,v),'mid sm2 val ink1')}</g>`;}
const QY=[16,11,10,16,24,40,51,61,12,12,14,19,26,58,60,55,14,13,16,24,40,57,69,56,14,17,22,29,51,87,80,62,18,22,37,56,68,109,103,77,24,35,55,64,81,104,113,92,49,64,78,87,103,121,120,101,72,92,95,98,112,100,103,99],QC=[17,18,24,47,99,99,99,99,18,21,26,66,99,99,99,99,24,26,56,99,99,99,99,99,47,66,99,99,99,99,99,99].concat(Array(32).fill(99));
const qdef=(i)=>Math.max(1,Math.floor(((i<64?QY[i]:QC[i-64])*24+50)/100));
function ispSVG(n){const q=n.p.quant||[],m=n.p.matrix||[],o=ui.uv?64:0;let s=Array.from({length:14},(_,i)=>`<circle class="a-metal" cx="${30+i*41.500}" cy="-9" r="6"/><circle class="a-metal" cx="${30+i*41.500}" cy="373" r="6"/>`).join('')+R(8,6,584,352,'a-body')+zonesSVG(n);s+=T(60,212,'Colour matrix','');for(let i=0;i<9;i++){const v=m[i]??(i%4===0?100:0),x=60+(i%3)*76,y=222+Math.floor(i/3)*42;s+=`<g data-h="num" data-k="matrix" data-i="${i}" class="num hot${m[i]!=null?' re':''}" tabindex="0" role="spinbutton" aria-label="Colour matrix row ${Math.floor(i/3)+1} column ${i%3+1}" aria-valuenow="${v}">${R(x,y,70,36,'a-face',3)}<path class="stick" d="M${x+70} ${y+25}v11h-11Z"/>${T(x+35,y+23,v,'mid')}</g>`;}['R','G','B'].forEach((c,i)=>s+=T(44,245+i*42,c,'mid'));
 s+=T(312,32,'JPEG rounding table')+`<g data-h="uv" class="hot" tabindex="0" role="button" aria-label="Switch between brightness and colour table">${R(476,16,100,24,'a-face',3)}${T(526,32,ui.uv?'Colour':'Brightness','mid')}</g>`;for(let i=0;i<64;i++){const v=q[o+i],x=312+(i%8)*33.4,y=48+Math.floor(i/8)*37;s+=`<g data-h="num" data-k="quant" data-i="${o+i}" class="num q hot${v!=null?' re':''}" tabindex="${i?-1:0}" role="spinbutton" aria-label="Rounding ${i%8+1}, ${Math.floor(i/8)+1}" aria-valuenow="${v??qdef(o+i)}">${R(x,y,30.4,34,'a-face',2)}<rect class="lvl" x="${x}" y="${y+34-Math.min(34,(v??qdef(o+i))/255*34)}" width="30.4" height="${Math.min(34,(v??qdef(o+i))/255*34)}"/><path class="stick" d="M${x+30.4} ${y+25}v9h-9Z"/>${T(x+15.2,y+22,v??qdef(o+i),'mid sm')}</g>`;}return s;}
/* the film above, what moves it below */
function gopSVG(n){const m=curMedia(),D=n.p.drop||[],K=def(n).dials.find(k=>k[0]==='passes');let s=PP(12,50,550,-8,12,14)+PP(12,50,550,358,12,14)+R(8,6,584,352,'a-body');if(m.frames>1){for(let i=0;i<m.frames;i++){const r=Math.floor(i/12),c=i%12,x=28+c*45.5+(c?10:0),y=22+r*54,key=c===0,d=D.includes(i);s+=key?`<g data-h="iframe" data-i="${i}" class="ifr hot${d?' gone':''}" tabindex="0" role="button" aria-label="Full picture at frame ${i+1}${d?', removed':''}">${R(x,y,46,46,'a-face',3)}${d?Dmg.torn(x,y,46,i):`<image x="${x+3}" y="${y+3}" width="40" height="40" preserveAspectRatio="xMidYMid slice" class="ith" data-i="${i}"/>`}</g>`:`<g data-h="pframe" data-i="${i}" class="pfr${ui.frame===i?' now':''}">${R(x,y+8,36,30,'a-well',3)}<path class="arr" d="M${x+10} ${y+23}h14l-5-5m5 5l-5 5"/></g>`;}}
 else{s+=R(36,22,214,144,'a-face',3)+R(350,22,214,144,'a-face',3)+`<image x="40" y="26" width="206" height="136" preserveAspectRatio="xMidYMid slice" class="ith" data-s="a"/>`+(n.p.b?`<image x="354" y="26" width="206" height="136" preserveAspectRatio="xMidYMid slice" class="ith" data-s="b"/>`:'')+`<path class="arr" d="M272 94h54l-12-12m12 12l-12 12"/>`+T(44,182,'A','')+T(560,182,'B','end');const v=n.p.d.passes||0;s+=`<g ${slider(n,K,'arrows')}>${R(28,190,544,40,'a-well',4)}`;for(let i=0;i<16;i++)s+=`<path class="arr${i<v?' on':''}" d="M${46+i*33.2} 200l10 10-10 10"/>`;s+='</g>';}return s+dialsSVG(n);}
function hexSVG(n){const P=n.p.patches||[];let s=R(8,6,584,352,'a-body');const N=16*8;for(let i=0;i<N;i++){const x=28+(i%16)*34.2,y=50+Math.floor(i/16)*36,p=P.find(k=>Math.floor(k.x*N)===i);s+=`<g data-h="byte" data-i="${i}" class="num hot${p?' re':''}">${R(x,y,31,32,'a-face',2)}<path class="stick" d="M${x+31} ${y+23}v9h-9Z"/>${T(x+15.5,y+21,p?p.v.toString(16).padStart(2,'0'):(hexVals[i]??'··'),'mid')}</g>`;}return s;}
let hexVals=[];
/* an effect or a data tool: what comes in, what goes out, and everything that changes it */
function faceSVG(n){const D=def(n),fx=D.g==='fx';let s=R(40,12,520,340,'a-body',fx?22:0)+screw(60,32,7)+screw(540,32,7)+screw(60,332,7)+screw(540,332,7)+R(80,36,440,120,'a-screen')+`<path class="a-dark" d="M80 96h440"/><path class="wv in" d=""/><path class="wv" d=""/><g class="onscr">${R(81,37,24,20,'a-dkbg')}${R(81,97,34,20,'a-dkbg')}${T(88,52,'In')}${T(88,112,'Out')}</g>`+keysSVG(n);
 /* the stretch that is edited: two lines on the screen, to be pulled */
 if(n.type==='waveform')s+=['start','end'].map(k=>{const K=D.dials.find(d=>d[0]===k),v=n.p.d[k]??K[4];return `<g ${slider(n,K,'line')} transform="translate(${80+440*v} 0)"><rect class="pad0" x="-9" y="24" width="18" height="136"/><path class="cutln" d="M0 30V156"/><path class="a-y" d="${k==='start'?'M0 24h13l-13 15Z':'M0 24h-13l13 15Z'}"/></g>`;}).join('');
 return s+dialsSVG(n);}
/* an instrument: its own screen, its own dials, nothing beside it. Each input goes in where it takes over */
function rackSVG(n){const D=def(n),K=D.dials,t=waveOf(n.id),J=SOCKDIAL[n.type],own={};for(const p in J)if(Sig.into(S,n.id,p)&&n.type==='modulator'&&p!=='depth')own[J[p]]=1;
 let s=R(10,12,580,340,'a-body',8)+screw(30,32,6)+screw(570,32,6)+screw(30,332,6)+screw(570,332,6)+R(100,38,290,170,'a-screen')+`<path class="a-dash" d="M100 123h290"/><path class="wv rk" data-wv="${n.id}" data-near="1" d="${Sig.trace(t,100,38,290,170,145)}"/>`;
 const w=D.opts&&(n.p[D.opts[0]]||D.opts[1][0]);
 s+=n.type==='amp'?'<path class="a-y" d="M445 60L535 106L445 152Z"/><path class="a-line" d="M60 123h40"/>':`<circle class="a-y" cx="490" cy="92" r="46"/><g class="ink">${n.type==='osc'?Art.glyph(w,490,92,28):w==='×'?'<path class="a-line" d="M466 68l48 48M514 68l-48 48"/>':w==='+'?'<path class="a-line" d="M456 92h68M490 58v68"/>':T(490,99,w,'mid big')}</g>`;
 if(D.opts)s+=D.opts[1].map((o,i)=>`<g data-h="opt" data-v="${o}" class="opt hot${o===w?' on':''}" tabindex="0" role="button" aria-pressed="${o===w}" aria-label="${o}">${R(405+i*35,164,33,34,'a-face',2)}${n.type==='osc'?Art.glyph(o,421.5+i*35,181,10):T(421.5+i*35,186,o,'mid sm2')}</g>`).join('');
 for(const p in J){const x=rackX(J[p],K.length);s+=`<path class="a-line" d="M${x-40} 267h12"/>`;}
 return s+K.map((k,i)=>dialSVG(n,k,own[i])).join('');}
const scaled=(t,n)=>`<g class="big" transform="translate(0 -18) scale(5)">${Art(t,n).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</g>`;
const inSVG=n=>{const m=n.p.mode||'image';return scaled('in')+[['open','Open',84,68],['clip','Clip',156,52],['series','Series',212,62]].map(([k,l,x,w])=>keySVG('do',k,l,x,312,w,32)).join('')+[['image','Picture',312,72],['raw','Raw',388,52],['gray','Grey',444,56]].map(([k,l,x,w])=>keySVG('mode',k,l,x,312,w,32,m===k,1)).join('');};
const deviceSVG=n=>scaled('device',n)+n.dev.nodes.filter(k=>k.type!=='in'&&k.type!=='out').slice(0,7).map((k,i)=>Art(k.type,k).replace('<svg ',`<svg x="${330+i*38}" y="394" width="34" height="23" `)).join('')+keySVG('do','unpack','Open up',200,390,104,30);
/* the damage, reduced to what is still legible from across the bench */
function farDamage(n){const p=n.p,X=u=>AR.x+clamp(u,0,1)*AR.w,Y=v=>AR.y+clamp(v,0,1)*AR.h,seed=p.seed|0;let s='';const D=d=>`<path class="a-dmh" d="${d}"/><path class="a-dm" d="${d}"/>`,xx=(x,y,r=16)=>D(`M${x-r} ${y-r}l${2*r} ${2*r}M${x+r} ${y-r}l${-2*r} ${2*r}`),gh=d=>`<g class="d-tr"><path class="d-gh" d="${d}"/></g>`;
 if(n.type==='sensor'){(p.marks||[]).forEach(m=>s+=Dmg.sensorMark(m,seed,X,Y,1));const l=p.live||{};const lift=(x,y,w,h)=>`<path class="d-gap" d="M${x-6} ${y-6}h${w+12}v${h+12}h${-w-12}Z"/><path class="d-bed" d="M${x} ${y}h${w}v${h}h${-w}Z"/>`+gh(`M${x-8} ${y-9}h${w}v${h}h${-w}Z`);if(l.clock)s+=lift(74,84,14,200);if(l.readout)s+=lift(96,293,300,14);if(l.residue)s+=lift(96,62,300,13);return s;}
 const Z=def(n).zones;if(Z&&ZR[n.type])Z.forEach((z,i)=>{const v=zv(n,z),[x,y,w,h]=picBox(n.type,i);if(!v)return;if(z[3]){const q=Math.min(w*.3,(h-44)*.42);s+=Dmg.pin(x+w/2,y+h/2-8,q*.8+4,Math.min(v,3),1);}else s+=Dmg.cracks(ZR[n.type][i],v,seed,i,1);});
 if(p.lines){p.lines.cut.forEach(b=>{const y=lineY(7-b);s+=`<path class="d-gap" d="M264 ${y-8}h72v16h-72Z"/><path class="d-redl" d="M264 ${y}l25-12M264 ${y}l27 7M336 ${y}l-25-8M336 ${y}l-23 12"/>`;});p.lines.short.forEach(([a,b],i)=>s+=Dmg.bodge(150+i*34,lineY(7-a),lineY(7-b),[],i*31+7,1));}(p.loose||[]).forEach(b=>{const y=lineY(7-b);s+=`<path class="d-gap" d="M236 ${y-7}h128v14h-128Z"/><path class="a-line" d="M226 ${y}C262 ${y} 262 ${y-26} 300 ${y-26}S338 ${y} 374 ${y}"/>`+gh(`M236 ${y}C262 ${y} 268 ${y-12} 300 ${y-12}S338 ${y} 364 ${y}`);});
 if(n.type==='flash'){(p.marks||[]).forEach(m=>{const i=Math.floor(m.x*FC*FR);s+=(m.k==='bad'?`<path class="d-gap" d="${Dmg.dot(28+(i%FC+.5)*544/FC,36+(Math.floor(i/FC)+.5)*22,17)}"/>`:'')+Dmg.cell[m.k](28+(i%FC)*544/FC-3,36+Math.floor(i/FC)*22-3,25,27,m.seed|0,1);});if((p.live||{}).power)s+=Dmg.pin(46,339,15,Math.min(p.live.power,3),1);}
 (p.links||[]).forEach(l=>{const N=CX*CY,[a,b]=cpos(Math.floor(l.x*N));if(l.k==='end'){s+=`<path class="d-gap" d="${Dmg.dot(a+26,b,18)}"/><path class="d-redl" d="M${a+20} ${b-20}l10 13-12 10 10 15"/>`;return;}const [c,d]=l.k==='cross'?[62+Math.floor(l.to*CX)*53,328]:cpos(l.k==='loop'?0:Math.floor(l.to*N));s+=Dmg.jumper(a,b,c,d,7,1);});
 (p.drop||[]).forEach(i=>s+=`<path class="d-gap" d="M34 ${24+Math.floor(i/12)*54}h40v40h-40Z"/>`+Dmg.torn(36,26+Math.floor(i/12)*54,36,i));if(n.type==='video'&&p.d.passes)s+=D(`M36 210h${33*p.d.passes}`);
 (p.patches||[]).forEach(k=>{const i=Math.floor(k.x*128);{const x=43+(i%16)*34.2,y=66+Math.floor(i/16)*36;s+=`<path class="d-sol" d="M${x-18} ${y-16}l36-3 3 32-36 3Z"/><path class="d-red" d="M${x+9} ${y+14}l11 1 1-11Z"/>`;};});(p.quant||[]).forEach((v,i)=>{if(v!=null){const x=327+(i%8)*33.4,y=65+Math.floor((i%64)/8)*37;s+=`<path class="d-sol" d="M${x-17} ${y-17}l34-3 3 34-34 3Z"/><path class="d-red" d="M${x+8} ${y+15}l11 1 1-11Z"/>`;};});(p.matrix||[]).forEach((v,i)=>{if(v!=null){const x=95+(i%3)*76,y=240+Math.floor(i/3)*42;s+=`<path class="d-sol" d="M${x-32} ${y-17}l64-3 3 34-64 3Z"/><path class="d-red" d="M${x+23} ${y+15}l11 1 1-11Z"/>`;};});
 return s;}
function nearSVG(n){const t=n.type,D=def(n);return Sig.isI(n)?rackSVG(n):t==='sensor'?sensorSVG(n)+toolsSVG(n):D.view==='lines'?linesSVG(n):D.view==='cells'?cellsSVG(n)+toolsSVG(n):D.view==='chain'?chainSVG(n):D.view==='isp'?ispSVG(n):D.view==='gop'?gopSVG(n):D.view==='hex'?hexSVG(n):t==='device'?deviceSVG(n):t==='in'?inSVG(n):t==='out'?scaled(t,n)+keySVG('do','export','Export PNG',240,283,120,29):t==='clock'?R(24,4,552,356,'a-body',10)+screw(40,342,7)+screw(560,342,7)+`<path class="a-sigc" d="M288 77H312M168 122V136M432 122V136"/><path class="a-sig" d="M288 77H312M168 122V136M432 122V136"/>`+zonesSVG(n)+stubs('clock')+dialsSVG(n):t==='buffer'?PP(12,45,555,-3,14,20)+PP(12,45,555,347,14,20)+`<path class="a-body" d="M14 16H586V348H14V212a30 30 0 0 0 0-60Z"/>`+hatch(16,336,568,10)+zonesSVG(n):t==='adc'?PP(12,90,510,-14,12,14)+PP(12,90,510,364,12,14)+VP(8,30,334,46,14,13)+VP(8,30,334,540,14,13)+R(60,0,480,364,'a-body')+zonesSVG(n)+stubs('adc')+dialsSVG(n):t==='controller'?PP(10,126,474,-14,12,14)+PP(10,126,474,364,12,14)+VP(8,30,334,82,14,13)+VP(8,30,334,504,14,13)+R(96,0,408,364,'a-body')+zonesSVG(n):faceSVG(n);}
/* the short lead from a socket to the dial it works on */
const stubs=t=>Object.entries(SOCK[t]).map(([p,q])=>{const d=dialAt(t,p),[x,y]=q.at;return `<path class="a-line" d="M${x} ${y}L${x===d[0]?x+' '+(d[1]-26*d[2]):(d[0]-26*d[2])+' '+y}"/>`;}).join('');

/* the pictures you can put in lie in front of the input */
function drawFiles(){const el=$('files'),n=ui.open&&node(ui.open),on=!!n&&n.type==='in'&&media.length>1;if(el.hidden!==!on)el.hidden=!on;if(!on){el.innerHTML='';return;}
 el.innerHTML=media.map(m=>`<button data-m="${m.id}" aria-pressed="${m.id===S.file}" aria-label="${esc(m.name)}" title="${esc(m.name)}, ${m.kind==='clip'?m.frames+' frames':m.w+' × '+m.h}"></button>`).join('');el.querySelectorAll('[data-m]').forEach(b=>{b.append(thumbCanvas(media.find(m=>m.id===b.dataset.m).canvas(0,.25),'th'));b.onclick=()=>useMedia(b.dataset.m);});}
/* the drawing of the part in front of you; it is the same card, only near */
function paintBoard(host,n){if(toolsOf(n.type).length&&!toolsOf(n.type).some(k=>k[0]===ui.tool))ui.tool=toolsOf(n.type)[0][0];
 host.innerHTML=`<svg class="board b-${n.type}" data-tool="${ui.tool}" viewBox="0 -18 600 400">${nearSVG(n)}</svg>`;const b=host.firstChild;b.querySelectorAll('[data-h][aria-label]').forEach(g=>{const l=TIP(g,n);if(!l)return;const t=document.createElementNS('http://www.w3.org/2000/svg','title');t.textContent=l;g.prepend(t);});wireBoard(b,n);hold(b,n);paintCanvases(n,host);afterRender();}
const STRIP={clock:'Clock line',readout:'Readout register',residue:'Reset gate'};
const TIP=(g,n)=>{const l=g.getAttribute('aria-label'),k=g.dataset.h;return k==='dial'||k==='opt'||k==='wend'||k==='do'?'':l.replace(/ (Burned in|Live) level 0/,'')+({strip:'. Click to loosen, drag along it to break',line:n.type==='board'?'. Click to mend':'. Click: loose, cut, whole',zone:''}[k]||'');};
function updateWaves(){document.querySelectorAll('#cards [data-wv]').forEach(p=>{const t=waveOf(p.dataset.wv);if(t)p.setAttribute('d',p.dataset.near?Sig.trace(t,100,38,290,170,145):Sig.trace(t,20,11.2,58,34,58));});}
function paintCanvases(n,el){const m=curMedia(),put=(c,s,w,h,ink)=>{const k=w+'u';if(!s[k]){const t=Scene.mk(w,h),x=t.getContext('2d');x.drawImage(s,0,0,w,h);if(ink){/* print the picture in ink on yellow */const D=x.getImageData(0,0,w,h),d=D.data;for(let i=0;i<d.length;i+=4){const v=Math.min(1,Math.pow((d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255,.72)*1.1);d[i]=30+225*v;d[i+1]=22+(188-22)*v;d[i+2]=10*(1-v);}x.putImageData(D,0,0);}s[k]=t.toDataURL('image/jpeg',.85);}c.setAttribute('href',s[k]);};const l=el.querySelector('.latent');if(l)put(l,m.canvas(ui.frame,.5),450,300,1);el.querySelectorAll('.ith').forEach(c=>{const b=c.dataset.s==='b'?media.find(k=>k.id===n.p.b):m;if(b)put(c,b.canvas(c.dataset.i?+c.dataset.i:(b===m?ui.frame:0),.25),225,150);});}
/* what goes in and what comes out, as bytes: the worker picks them out of the picture */
function afterRender(){const n=ui.open&&node(ui.open),t=n&&result&&result.trace;if(!t||t.id!==n.id)return;const b=boardEl();if(!b)return;
 if(n.type==='hex'){hexVals=Array.from(t.a.subarray(0,128),v=>v.toString(16).padStart(2,'0'));b.querySelectorAll('[data-h="byte"]').forEach((g,i)=>{if(!g.classList.contains('re'))g.querySelector('text').textContent=hexVals[i];});return;}
 const wv=(p,y)=>{let d='';for(let i=0;i<p.length;i++)d+=(i?'L':'M')+(82+i*1.6).toFixed(1)+' '+(y-(p[i]/255-.5)*50).toFixed(1);return d;},ps=b.querySelectorAll('.wv');if(ps[0]){ps[0].setAttribute('d',wv(t.a,66));ps[1].setAttribute('d',wv(t.b,126));}}
function testClip(){let m=media.find(k=>k.kind==='clip');if(!m){m=Scene.clip();media.push(m);}return m;}
function testSeries(){let l=media.filter(k=>k.series==='test');if(!l.length){l=Scene.series();l.forEach(k=>k.series='test');media.push(...l);}return l;}
const DO={open:()=>askPictures(),clip:()=>useMedia(testClip().id),series:()=>useMedia(testSeries()[0].id),export:()=>exportPicture(),unpack:n=>unpack(n.id)};

/* ---------- hands on the part ---------- */
/* each turn by hand is a step of its own; key presses on one dial add up to one */
let turns=0;const turnId=f=>f==='turn'?'#'+(++turns):'';
const DID={bad:'Pierced',wear:'Wore down',erase:'Erased',leak:'Discharged'};
function wireBoard(svg,n){const p=n.p,D=def(n),SV='http://www.w3.org/2000/svg',pt=e=>{const b=svg.isConnected?svg:boardEl()||svg,m=b.getScreenCTM().inverse(),q=svg.createSVGPoint();q.x=e.clientX;q.y=e.clientY;return q.matrixTransform(m);},hh=e=>e.target.closest&&e.target.closest('[data-h]');
 const temp=(cls,tag='path')=>{const g=document.createElementNS(SV,tag);g.setAttribute('class',cls);g.setAttribute('pointer-events','none');svg.insertBefore(g,svg.querySelector('#held'));return g;};
 const at=e=>{const el=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.closest&&x.closest('[data-h]')&&svg.contains(x));return el&&el.closest('[data-h]');};
 const W=()=>p.wires||(p.wires={routes:[...WIRED],cut:[0,0,0,0]});
 const addMark=(m,label)=>{(p.marks=p.marks||[]).push({seed:rint(),...m});commit(label);};
 /* the tool in hand follows the pointer over what it works on */
 if(toolsOf(n.type).length){svg.addEventListener('pointermove',e=>{const h=hh(e),k=h&&h.dataset.h;hold(svg,n,k==='area'||k==='cell'||k==='strip'||ui.dragging==='tool'?pt(e):null);});svg.addEventListener('pointerleave',()=>{if(ui.dragging!=='tool')hold(svg,n);});}

 /* --- dials of every shape: round ones, lines on a screen, the flag on the file chain, a row of arrows */
 const dk=h=>D.dials.find(k=>k[0]===h.dataset.k);
 const paint=(h,K,v)=>{const kind=h.dataset.kind,val=h.querySelector('.val');h.setAttribute('aria-valuenow',v);h.setAttribute('aria-valuetext',dialCap(K,v));if(val)val.textContent=dialCap(K,v);
  if(kind==='knob')h.querySelector('.ptr').setAttribute('d',dialPt(K,v));else if(kind==='line')h.setAttribute('transform',`translate(${80+440*v} 0)`);else if(kind==='trace'){h.querySelector('.trc').setAttribute('d',folded(+h.dataset.y,v));if(!v)val.textContent='';}else if(kind==='arrows')h.querySelectorAll('.arr').forEach((a,i)=>a.classList.toggle('on',i<v));
  else{h.setAttribute('transform',`translate(${chainAt(v).join(' ')})`);svg.querySelectorAll('.clu').forEach(c=>{if(c.dataset.h==='clu')c.classList.toggle('past',+c.dataset.i>=Math.ceil(v/100*CX*CY));});}};
 const turn=(h,v,final)=>{const K=dk(h),st=K[6]||1;if(K[0]==='start')v=Math.min(v,(p.d.end??1)-.02);if(K[0]==='end')v=Math.max(v,(p.d.start??0)+.02);v=+clamp(Math.round(v/st)*st,K[2],K[3]).toFixed(3);p.d[K[0]]=v;paint(h,K,v);if(!ui.waveT)ui.waveT=requestAnimationFrame(()=>{ui.waveT=0;updateWaves();});if(final)commit(nameOf(n)+': '+K[1].toLowerCase()+' '+dialCap(K,v),{co:n.id+K[0]+turnId(final)});else refresh(true);};
 /* where the hand points, for dials that are a place and not a knob */
 const place={line:q=>(q.x-80)/440,arrows:q=>Math.ceil((q.x-36)/33.2),flag:q=>{let b=0,bd=1e9;for(let i=0;i<CX*CY;i++){const [x,y]=cpos(i),d=Math.hypot(x-q.x,y+20-q.y);if(d<bd){bd=d;b=i;}}return (b+1)/(CX*CY)*100;}};
 svg._dial=h=>{const K=dk(h);return {min:K[2],max:K[3],get:()=>p.d[K[0]]??K[4],set:(v,f)=>turn(h,v,f)};};

 /* --- a plain click, or Enter: the same for hand and keys */
 const bump=(k,live)=>{const o=live?(p.live=p.live||{}):(p.z=p.z||{});o[k]=(o[k]||0)>=5?0:(o[k]||0)+1;const z=(D.zones||[]).find(q=>q[0]===k);commit((o[k]?live?'Loosened ':'Damaged ':'Mended ')+(z?z[1].toLowerCase():k),{co:n.id+k+live});};
 /* whole, loose, cut, whole */
 const wireTap=i=>{const w=W();w.cut[i]=[2,0,1][w.cut[i]];commit(['Mended the ','Cut the ','Loosened the '][w.cut[i]]+DST[i]+' wire');};
 /* on the mainboard only what an older camera brought along can still be mended */
 const lineTap=b=>{const L=p.lines=p.lines||{cut:[],short:[]},lo=p.loose||[];if(n.type==='board'){p.loose=lo.filter(x=>x!==b);L.cut=L.cut.filter(x=>x!==b);commit('Mended trace '+b);return;}if(lo.includes(b)){p.loose=lo.filter(x=>x!==b);L.cut.push(b);commit('Cut bit line '+b);}else if(L.cut.includes(b)){L.cut=L.cut.filter(x=>x!==b);commit('Mended bit line '+b);}else{p.loose=[...lo,b];commit('Loosened bit line '+b);}};
 const setLink=(i,l)=>{p.links=(p.links||[]).filter(x=>Math.floor(x.x*CX*CY)!==i);if(l)p.links.push({x:(i+.001)/(CX*CY),...l});};
 const press=h=>{const k=h.dataset.h,i=+h.dataset.i,v=h.dataset.v;
  if(k==='opt'){if(D.opts)p[D.opts[0]]=v;else p.d[D.sel[0]]=+v;commit(nameOf(n)+': '+h.getAttribute('aria-label'),{co:n.id+'opt'});}
  else if(k==='mode'){p.mode=v;commit('Input read as '+h.getAttribute('aria-label').toLowerCase(),{co:'mode'});}
  else if(k==='do')DO[v](n);
  else if(k==='tool')setTool(toolsOf(n.type).findIndex(q=>q[0]===h.dataset.tool));
  else if(k==='zone')bump(h.dataset.k,h.dataset.live);
  else if(k==='wire'||k==='wend')wireTap(i);
  else if(k==='line'||k==='pin')lineTap(+h.dataset.b);
  else if(k==='short'){p.lines.short.splice(i,1);commit('Removed a short');}
  else if(k==='uv'){ui.uv=!ui.uv;redrawPart();}
  else if(k==='pframe'){seek(i);redrawPart();}
  else if(k==='strip'){const s=h.dataset.k;p.live=p.live||{};p.live[s]=p.live[s]?0:1;commit((p.live[s]?'Loosened the ':'Fixed the ')+STRIP[s].toLowerCase());}
  else if(k==='clu'){const on=(p.links||[]).some(l=>Math.floor(l.x*CX*CY)===i);setLink(i,on?null:{k:'end'});commit(on?`Mended the link at cluster ${i+1}`:`File ends at cluster ${i+1}`);}
  else if(k==='iframe'){if(!i){toast('The first full picture has to stay, otherwise there is nothing to move.');return;}p.drop=p.drop||[];p.drop=p.drop.includes(i)?p.drop.filter(x=>x!==i):[...p.drop,i];commit((p.drop.includes(i)?'Removed':'Restored')+' full picture '+(i+1));}};

 /* --- numbers and bytes */
 const numDef=(key,i)=>key==='quant'?qdef(i):i%4===0?100:0;
 const reset=h=>{const i=+h.dataset.i,k=h.dataset.h,key=h.dataset.k;if(k==='dial')turn(h,dk(h)[4],true);else if(k==='num'){(p[key]||[])[i]=null;commit('Reset a number');}else if(k==='byte'){p.patches=(p.patches||[]).filter(l=>Math.floor(l.x*128)!==i);commit('Restored a byte');}};
 svg.addEventListener('dblclick',e=>{const h=hh(e);if(h&&/^(dial|num|byte)$/.test(h.dataset.h))reset(h);});

 svg.addEventListener('pointerdown',e=>{if(e.button)return;const h=hh(e),k=h&&h.dataset.h,q=pt(e);if(!k)return;
  if(k==='dial'){e.preventDefault();h.focus({preventScroll:true});const K=dk(h),abs=place[h.dataset.kind];let v=p.d[K[0]]??K[4],x=e.clientX,y=e.clientY;
   drag(e,{start(){document.body.classList.add('turning');},move(ev){v=abs?clamp(abs(pt(ev)),K[2],K[3]):clamp(v+((y-ev.clientY)+(ev.clientX-x))*(K[3]-K[2])/(ev.shiftKey?900:190),K[2],K[3]);x=ev.clientX;y=ev.clientY;turn(h,v);},end(){document.body.classList.remove('turning');turn(h,v,'turn');},click(ev){if(h.dataset.kind==='arrows')turn(h,abs(pt(ev)),'turn');}});return;}
  if(k==='num'||k==='byte'){const isB=k==='byte',key=h.dataset.k,i=+h.dataset.i;let v,lo=0,hi=255,cur,fresh=false;if(isB){p.patches=p.patches||[];cur=p.patches.find(l=>Math.floor(l.x*128)===i);if(!cur){fresh=true;cur={x:(i+.001)/128,v:255-(parseInt(hexVals[i],16)||0),n:1};}v=cur.v;}else{p[key]=p[key]||[];v=p[key][i]??numDef(key,i);if(key==='quant')lo=1;else{lo=-200;hi=200;}}let y=e.clientY;
   const put=(nv,f)=>{const r=Math.round(nv);if(isB){if(fresh){p.patches.push(cur);fresh=false;}cur.v=r;}else p[key][i]=r;h.querySelector('text').textContent=isB?r.toString(16).padStart(2,'0'):r;h.classList.add('re');f?commit(isB?'Overwrote a byte':(key==='quant'?'Rounding ':'Colour matrix ')+r,{co:n.id+k+key+i}):refresh(true);};
   drag(e,{move(ev){v=clamp(v+(y-ev.clientY)*(key==='quant'?1.4:1.6),lo,hi);y=ev.clientY;put(v);},end(){put(v,true);},click(ev){if(ev.detail<2)put(isB?v:key==='quant'?Math.min(255,v*2+20):clamp(v+40,lo,hi),true);}});return;}
  if(k==='clu'){const i=+h.dataset.i,N=CX*CY,[ax,ay]=cpos(i),g=temp('lk re');drag(e,{move(ev){const m=pt(ev);g.setAttribute('d',`M${ax} ${ay}Q${(ax+m.x)/2+20} ${(ay+m.y)/2-30} ${m.x} ${m.y}`);},end(ev){g.remove();const t=at(ev);if(!t||(t.dataset.h!=='clu'&&t.dataset.h!=='cluB'))return;const j=+t.dataset.i;if(t.dataset.h==='cluB')setLink(i,{k:'cross',to:(j+.001)/CX});else if(j===0)setLink(i,{k:'loop'});else if(j!==i)setLink(i,{k:'link',to:(j+.001)/N});else return;commit(t.dataset.h==='cluB'?`Cluster ${i+1} jumps into file B`:j===0?`Cluster ${i+1} loops to the start`:`Cluster ${i+1} jumps to ${j+1}`);},click(){g.remove();press(h);}});return;}
  if(k==='cell'){const done=new Set(),add=c=>{const i=+c.dataset.i;if(done.has(i))return;done.add(i);const m={k:ui.tool,x:(i+.001)/(FC*FR),seed:rint()};(p.marks=p.marks||[]).push(m);c.classList.add('k-'+ui.tool);svg.querySelector('.dm').insertAdjacentHTML('beforeend',Dmg.cell[m.k](+c.getAttribute('x'),+c.getAttribute('y'),544/FC-2,20,m.seed));};add(h);let L0=q;ui.dragging='tool';
   drag(e,{move(ev){const m=pt(ev),b=done.size,N=Math.max(1,Math.ceil(Math.hypot(m.x-L0.x,m.y-L0.y)/6));for(let j=1;j<=N;j++){const c=Math.floor((L0.x+(m.x-L0.x)*j/N-28)/(544/FC)),r=Math.floor((L0.y+(m.y-L0.y)*j/N-36)/22),t=c>=0&&c<FC&&r>=0&&r<FR&&svg.querySelector(`[data-h="cell"][data-i="${r*FC+c}"]`);if(t)add(t);}L0=m;if(done.size!==b)refresh(true);},end(){commit(`${DID[ui.tool]} ${done.size} cells`);},click(){commit(`${DID[ui.tool]} a cell`);}},'tool');return;}
  if(k==='pin'){const a=+h.dataset.b,g=temp('shortd');drag(e,{move(ev){const m=pt(ev);g.setAttribute('d',`M${q.x} ${lineY(7-a)}L${m.x} ${m.y}`);},end(ev){g.remove();const r=clamp(Math.round((pt(ev).y-44)/39),0,7),b=7-r;if(b!==a){const L=p.lines=p.lines||{cut:[],short:[]};if(!L.short.some(s=>s.includes(a)&&s.includes(b)))L.short.push([a,b]);commit(`Shorted bit ${a} to bit ${b}`);}},click(){g.remove();press(h);}});return;}
  /* bond wires. From a source: one more wire to the output you let go over. From an output's end: that output takes
     whatever source you reach, or the same as the output you reach. Nothing else changes. Let go in the open: pulled off */
  if(k==='src'||k==='wend'){e.preventDefault();const i=+h.dataset.i,from=k==='src',w=W(),r=from?i:w.routes[i],g=temp('w pullw');let over=null;const pads=svg.querySelectorAll('.a-gold');
   const find=m=>{for(let z=0;z<4;z++)if(Math.hypot(m.x-541,m.y-dstY(z))<27)return ['dst',z];if(!from)for(let z=0;z<5;z++)if(Math.hypot(m.x-407,m.y-srcY(z))<24)return ['src',z];return null;};
   drag(e,{start(){if(!from)h.parentNode.style.opacity=.25;},move(ev){const m=pt(ev);over=find(m);const [ax,ay]=from||!over||over[0]==='dst'?[409,srcY(r)]:[538,dstY(i)],[bx,by]=over?over[0]==='dst'?[538,dstY(over[1])]:[409,srcY(over[1])]:[m.x,m.y];g.setAttribute('d',`M${ax} ${ay}Q${(ax+bx)/2} ${Math.min(ay,by)-24} ${bx} ${by}`);pads.forEach(x=>{const P=x.closest('[data-h]');x.classList.toggle('hit1',!!over&&P.dataset.h===over[0]&&+P.dataset.i===over[1]);});},
    end(){g.remove();pads.forEach(x=>x.classList.remove('hit1'));const feed=(o,src)=>{const same=w.routes[o]===src&&!w.cut[o];w.routes[o]=src;w.cut[o]=0;same?redrawPart():commit(`${SRC[src]} feeds ${DST[o]} out`);};
     if(!over){if(from)return;w.cut[i]=1;commit(`Pulled the wire off ${DST[i]} out`);redrawPart();return;}
     if(over[0]==='src')feed(i,over[1]);else feed(over[1],r);},click(){g.remove();if(!from)press(h);}});return;}
  if(k==='corner'){const c=svg.querySelector('.cornerl');const g=(ev)=>{const m=pt(ev),x=clamp(m.x,AR.x+10,AR.x+AR.w),y=clamp(m.y,AR.y+10,AR.y+AR.h);c.setAttribute('d',`M${x} ${AR.y}L${AR.x} ${y}L${x} ${y}z`);return {k:'cfa',x:(x-AR.x)/AR.w,y:(y-AR.y)/AR.h};};drag(e,{move:g,end(ev){addMark(g(ev),'Peeled the colour filter');},click(){addMark({k:'cfa',x:.2,y:.2},'Peeled the colour filter');}});return;}
  if(k==='strip'){const s=h.dataset.k;drag(e,{end(){addMark({k:s,x:clamp((q.x-AR.x)/AR.w,0,1),y:clamp((q.y-AR.y)/AR.h,0,1)},'Broke the '+STRIP[s].toLowerCase());},click(){press(h);}});return;}
  if(k==='area'){e.preventDefault();const uv=m=>[clamp((m.x-AR.x)/AR.w,0,1),clamp((m.y-AR.y)/AR.h,0,1)],iron=ui.tool==='iron',seed=rint(),pts=[uv(q)],g=temp('mark','g'),t0=performance.now(),own=(seed^(p.seed|0))|0;let last=q,m0=null,held=0;
   /* cells go while you press, in the place and shape they will keep */
   const [hx,hy]=(([u,v])=>[AR.x+clamp(u,0,1)*AR.w,AR.y+clamp(v,0,1)*AR.h])(Pipe.spot({x:pts[0][0],y:pts[0][1],seed},p.seed|0)),melt=iron?setInterval(()=>{const b=held;held=performance.now()-t0;if(b<450)g.innerHTML=Dmg.trace.hold(hx,hy,held,own);},30):0;
   const draw=()=>{g.innerHTML=Dmg.trace.drag(Pipe.strokePts(m0,p.seed|0).map(c=>[AR.x+clamp(c[0],0,1)*AR.w,AR.y+clamp(c[1],0,1)*AR.h]),own,ui.tool);};let dT=0;
   drag(e,{start(){clearInterval(melt);m0={k:iron?'leak':'scratch',pts,seed};(p.marks=p.marks||[]).push(m0);},
    move(ev){for(const c of (ev.getCoalescedEvents?ev.getCoalescedEvents():[]).concat(ev)){const m=pt(c);if(Math.hypot(m.x-last.x,m.y-last.y)<2.5)continue;pts.push(uv(m).map(v=>+v.toFixed(4)));last=m;}if(!dT)dT=requestAnimationFrame(()=>{dT=0;if(g.isConnected)draw();});refresh(true);},
    end(){g.remove();if(pts.length<2){p.marks.pop();redrawPart();return;}if(pts.length>80){const s=pts.length/80;m0.pts=Array.from({length:80},(_,i)=>pts[Math.floor(i*s)]);}commit(iron?'Charge leak on the sensor':'Scratched the sensor');},
    click(){clearInterval(melt);g.remove();const long=performance.now()-t0>450,[x,y]=pts[0];if(!iron)addMark({k:'dead',x,y,seed},'Dead pixel');else addMark({k:long?'bloom':'stuck',x,y,seed},long?'Burned until it bloomed':'Stuck pixel');},cancel(){clearInterval(melt);g.remove();}},'tool');return;}
  drag(e,{click(){press(h);}});});

 // keyboard: every feature is focusable; on the light-sensitive area arrows move the tool
 let cur=[.5,.5],stroke=null;svg.addEventListener('keydown',e=>{const h=hh(e);if(!h)return;const k=h.dataset.h,go=e.key==='Enter'||e.key===' ';
  if(k==='dial'){const K=dk(h),q={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:10,PageDown:-10}[e.key];if(q){e.preventDefault();turn(h,(p.d[K[0]]??K[4])+q*Math.max(K[6]||1,(K[3]-K[2])/100),true);}if(e.key==='Home'){e.preventDefault();turn(h,K[4],true);}return;}
  if(go&&k!=='area'&&k!=='num'&&k!=='byte'){e.preventDefault();press(h);return;}
  const a={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(k==='num'&&a){e.preventDefault();const i=+h.dataset.i,key=h.dataset.k;p[key]=p[key]||[];const v=(p[key][i]??numDef(key,i))+(a[0]-a[1])*5;p[key][i]=clamp(v,key==='quant'?1:-200,key==='quant'?255:200);commit('Set number '+p[key][i],{co:n.id+'num'+key+i});return;}
  if(k==='num'&&(e.key==='Home'||e.key==='Backspace')){e.preventDefault();e.stopPropagation();reset(h);return;}
  if(k!=='area')return;const c=svg.querySelector('#cur');if(a){e.preventDefault();if(e.shiftKey&&!stroke)stroke=[[...cur]];cur=[clamp(cur[0]+a[0]*.02,0,1),clamp(cur[1]+a[1]*.03,0,1)];if(stroke)stroke.push([...cur]);const x=AR.x+cur[0]*AR.w,y=AR.y+cur[1]*AR.h;hold(svg,n,{x,y});c.innerHTML=`<path class="xh" d="M${x-10} ${y}h20M${x} ${y-10}v20"/>${stroke?`<path class="live-scr" d="${stroke.map((s,i)=>(i?'L':'M')+(AR.x+s[0]*AR.w)+' '+(AR.y+s[1]*AR.h)).join('')}"/>`:''}`;}
  if(go){e.preventDefault();addMark({k:ui.tool==='iron'?'stuck':'dead',x:cur[0],y:cur[1]},ui.tool==='iron'?'Stuck pixel':'Dead pixel');}});
 svg.addEventListener('keyup',e=>{if(e.key==='Shift'&&stroke){const s=stroke;stroke=null;if(s.length>1)addMark({k:ui.tool==='iron'?'leak':'scratch',pts:s},'Scratched the sensor');}});}

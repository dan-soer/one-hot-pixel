/* Files come from strangers. Nothing from them is used as it is: everything is read here piece by piece, and only
   what a camera can have is taken over. Numbers stay in their range, unknown things fall away, a broken structure is refused.
   What this app has written itself passes unchanged. */
const Check=(function(){
 const WAS={feedback:55,mix:70};
 const bad=why=>{throw Error(why||'damaged');},obj=o=>o&&typeof o==='object'&&!Array.isArray(o),list=(a,max)=>Array.isArray(a)?a.length>max?bad('too large'):Array.from(a):[];
 const num=(v,a,b)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):null,int=(v,a,b)=>{v=num(v,a,b);return v===null?null:Math.round(v);};
 const text=(v,max)=>typeof v==='string'?v.slice(0,max):'',id=v=>typeof v==='string'&&/^[a-z]\d{1,9}$/.test(v)?v:bad();
 const some=(a,f,max)=>list(a,max).map(f).filter(v=>v!==null&&v!==undefined);
 /* the same keys in the same order, each through its own check */
 const pick=(o,rules)=>{const r={};for(const k of Object.keys(o)){const f=Object.prototype.hasOwnProperty.call(rules,k)&&rules[k];if(!f)continue;const v=f(o[k]);if(v!==null&&v!==undefined)r[k]=v;}return r;};
 const plus=(o,d)=>{const r={...o};for(const k in d)if(!(k in r))r[k]=d[k];return r;};
 const steps=o=>{if(!obj(o))return null;const r={};for(const k of Object.keys(o).slice(0,40))if(/^[a-z]{1,16}$/i.test(k)){const v=int(+o[k],0,9);/* more than 5 only the write pin of the controller, see STEPS */if(v!==null)r[k]=v;}return r;};
 const MARK=/^(scratch|leak)$/,CELL=/^(bad|wear|erase|leak|flip)$/,seed=v=>int(v,-2147483648,4294967295);
 /* the hand can't draw further than this in one go, see paintMove in app.js. The engine takes a step every half pixel, so a longer way would fill the memory */
 const FAR=100,short=l=>{let d=0;for(let i=1;i<l.length;i++){d+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);if(d>FAR)return l.slice(0,i);}return l;};
 const marks=type=>a=>some(a,m=>{if(!obj(m)||!(type==='flash'?CELL:MARK).test(m.k))return null;const r=pick(m,{k:v=>v==='flip'?'leak':v/* its first name */,x:v=>num(v,0,1),y:v=>num(v,0,1),seed,hot:v=>num(v,0,1),deep:v=>v===1?1:null,pts:v=>some(v,q=>Array.isArray(q)&&num(q[0],-1,2)!==null&&num(q[1],-1,2)!==null?[num(q[0],-1,2),num(q[1],-1,2)]:null,20000)});if(r.pts)r.pts=short(r.pts);
  if(type==='flash')return r.x===undefined?null:r;return r.pts&&r.pts.length?r:null;},5000);
 const lines=v=>int(v,0,7);
 function dials(type){const P=PARTS[type],R={};(P.dials||[]).forEach(k=>R[k[0]]=v=>num(v,k[2],k[3]));if(P.sel)R[P.sel[0]]=v=>int(v,0,P.sel[1].length-1);return R;}
 /* media: turns what stands for a picture in the file into the id it has here, or null */
 function settings(type,p,media){const P=PARTS[type],R={seed,b:v=>v==='next'?v:media(v),z:steps,live:steps,d:v=>obj(v)?pick(v,dials(type)):null,
   marks:marks(type),wires:v=>obj(v)&&Array.isArray(v.routes)&&Array.isArray(v.cut)?{routes:[0,1,2,3].map(i=>int(v.routes[i],0,4)??[0,1,2,4][i]),cut:[0,1,2,3].map(i=>int(v.cut[i],0,2)??0)}:null,
   lines:v=>obj(v)?{cut:some(v.cut,lines,64),short:some(v.short,q=>Array.isArray(q)&&lines(q[0])!==null&&lines(q[1])!==null?[lines(q[0]),lines(q[1])]:null,64),...(Array.isArray(v.from)&&v.from.length===8&&v.from.every(q=>lines(q)!==null)?{from:v.from.map(lines)}:{})}:null,
   loose:v=>some(v,lines,64),drop:v=>some(v,q=>int(q,0,1e7),9999),
   links:v=>some(v,l=>obj(l)&&/^(link|jump|cross|end|loop)$/.test(l.k)&&num(l.x,0,.9999)!==null&&(l.k==='end'||num(l.to,0,.9999)!==null)?pick(l,{k:q=>q,x:q=>num(q,0,.9999),to:q=>num(q,0,.9999)}):null,2000),
   patches:v=>some(v,l=>obj(l)&&num(l.x,0,.99999)!==null&&int(l.v,0,255)!==null?pick(l,{x:q=>num(q,0,.99999),v:q=>int(q,0,255),n:q=>int(q,1,1e6)}):null,2000),
   quant:v=>list(v,128).map(q=>int(q,1,255)),matrix:v=>list(v,9).map(q=>int(q,-200,200))};
  if(type==='in'){R.mp=v=>[0,1,3,6,12,24].includes(v)?v:null;}
  if(type==='sensor'){R.res=v=>int(v,8,30000);R.fps=v=>int(v,1,60);}
  if(type==='osc')R.join=v=>/^(×|\+|AM|gate|XOR)$/.test(v)?v:null;
  if(P.g==='fx'||type==='waveform')R.order=v=>v==='planar'?v:null;
  if(P.opts)R[P.opts[0]]=v=>P.opts[1].includes(v)?v:null;
  const r=pick(p,R);if(P.dials){r.d=r.d||{};/* a delay from before the wobble dial: what it does not say meant something else then */const was=type==='delay'&&r.d.wobble===undefined?WAS:{};/* and a filter without sliders has only its cutoff */const bare=type==='filter'&&r.d.b0===undefined;P.dials.forEach(k=>{if(bare&&/^b\d$/.test(k[0]))return;if(r.d[k[0]]===undefined)r.d[k[0]]=was[k[0]]??k[4];});}if(P.sel){r.d=r.d||{};if(r.d[P.sel[0]]===undefined)r.d[P.sel[0]]=1;}if(P.opts&&r[P.opts[0]]===undefined)r[P.opts[0]]=P.opts[1][0];return r;}
 const by=v=>text(v,28),note=v=>text(v,240),name=v=>text(v,40)||'Device',socks=v=>some(v,s=>Array.isArray(s)&&/^[a-z]\d{1,9}$/.test(s[0])&&/^[\w.]{1,120}$/.test(s[1])?[s[0],s[1]]:null,400);
 const based=v=>some(v,q=>obj(q)?{name:name(q.name),by:by(q.by)}:null,20);
 /* the input modulator existed for a day; its cable is joined again where it sat */
 const retired=o=>{const old=o.nodes.filter(n=>obj(n)&&n.type==='input').map(n=>n.id);if(!old.length)return o;let edges=o.edges.filter(obj).map(e=>({...e}));for(const i of old){const a=edges.find(e=>e.to===i);edges=edges.filter(e=>e!==a&&(a||e.from!==i));edges.forEach(e=>{if(e.from===i)e.from=a.from;});}
  return {...o,nodes:o.nodes.filter(n=>!obj(n)||n.type!=='input'),edges,patch:list(o.patch,4000).filter(c=>obj(c)&&!old.includes(c.to))};};
 /* parts and cables, on the bench or inside a device */
 function parts(o,media,depth,count){if(depth>8)bad('too deep');if(!Array.isArray(o.nodes)||!Array.isArray(o.edges)||!o.nodes.length)bad();o=retired(o);
  const has=new Map(),nodes=list(o.nodes,1000).map(n=>{if(!obj(n)||typeof n.type!=='string'||!Object.prototype.hasOwnProperty.call(PARTS,n.type)||!obj(n.p)||++count.n>4000)bad();const r=pick(n,{id,type:v=>v,x:v=>num(v,-1e5,1e5),y:v=>num(v,-1e5,1e5),p:v=>settings(n.type,v,media),dev:v=>n.type==='device'?device(v,media,depth+1,count):null});if(!r.id||has.has(r.id)||r.type==='device'&&!r.dev)bad();r.x=r.x??0;r.y=r.y??0;has.set(r.id,r);return r;});
  if(nodes.filter(n=>n.type==='in').length!==1||nodes.filter(n=>n.type==='out').length!==1)bad();
  const used=new Set(),taken=new Set(),once=v=>{v=id(v);if(used.has(v))bad();used.add(v);return v;},isI=n=>Sig.isI(n);
  const edges=some(o.edges,e=>{if(!obj(e))bad();const a=has.get(e.from),b=has.get(e.to),p=e.port===1?1:0;if(!a||!b||a.type==='out'||b.type==='in'||isI(a)||isI(b)||taken.has(b.id+'/'+p))return null;taken.add(b.id+'/'+p);return pick(e,{id:once,from:v=>v,to:v=>v,port:v=>v===1?1:0,conv:v=>/^(raw|planar|clean|decode)$/.test(v)?v:null,cut:v=>v?1:null});},4000);
  const patch=some(o.patch,c=>{if(!obj(c))return null;const a=has.get(c.from),b=has.get(c.to);if(!a||!b||!isI(a)||typeof c.port!=='string'||!/^([a-z]\d{1,9}\.){0,8}[A-Za-z]\w{0,20}$/.test(c.port))return null;if(b.type!=='device'&&!(isI(b)?Sig.TYPES[b.type]:(PARTS[b.type].sockets||[]).concat(PARTS[b.type].old||[])).includes(c.port))return null;return pick(c,{id:once,from:v=>v,to:v=>v,port:v=>v});},4000);
  return {nodes,edges,patch,has};}
 function device(d,media=()=>null,depth=0,count={n:0}){if(!obj(d))bad();const q=parts(d,media,depth,count);
  return pick(plus(d,{look:'',name:''}),{name,by,note,look:v=>Frank.from(v,text(d.name,40)),nodes:()=>q.nodes,edges:()=>q.edges,patch:()=>q.patch,socks:v=>socks(v).filter(s=>q.has.has(s[0])),based});}
 /* one state of the bench */
 function state(s,media){if(!obj(s))bad();const q=parts(s,media,0,{n:0});
  return pick(plus(s,{file:null,exp:1,patch:[]}),{file:v=>media(v)??undefined,exp:v=>int(v,0,1e9)??1,nodes:()=>q.nodes,edges:()=>q.edges,patch:()=>q.patch,
   groups:v=>some(v,g=>{if(!obj(g))return null;const l=some(g.ids,i=>q.has.has(i)?i:null,1000);return l.length?pick(plus(g,{look:''}),{id,name,by,note,look:k=>Frank.from(k,text(g.name,40)),ids:()=>l,socks,based,at:k=>Array.isArray(k)?[num(k[0],-1e5,1e5)??0,num(k[1],-1e5,1e5)??0]:null}):null;},400)});}
 return {state,device,text,int,FAR};
})();

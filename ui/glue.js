/* What the drawings taken over from the app expect to find around them. */
const $=id=>document.getElementById(id),clone=o=>JSON.parse(JSON.stringify(o)),rint=()=>Math.floor(Math.random()*2147483647),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let S=null,uid=1,media=[],result=null;
const ui={open:null,view:'image',tool:'blade',frame:0,uv:false,dmg:'A',sel:new Set()};
const node=id=>S.nodes.find(n=>n.id===id),def=n=>PARTS[n.type],curMedia=()=>media.find(m=>m.id===S.file)||media[0],isI=n=>Sig.isI(n);
const nameOf=n=>{if(!n)return 'nothing';if(n.type==='device')return n.dev.name;const l=S.nodes.filter(k=>k.type===n.type),i=l.indexOf(n);return def(n).name+(l.length>1&&i>0?' '+(i+1):'');};
const waveOf=id=>S&&S.nodes.some(n=>n.id===id)?Sig.tables(S,ui.frame,curMedia().fps||12)[id]:null;
/* cuts off the first name: "n5.n7.phase" is the socket "n7.phase" of part n5 */
const halves=s=>{const i=s.indexOf('.');return i<0?[s,'']:[s.slice(0,i),s.slice(i+1)];};
/* a socket of a device is "part inside.socket" */
const socksOf=n=>n.type==='device'?(n.dev.socks||[]).map(s=>s.join('.')):isI(n)?Sig.TYPES[n.type]:PARTS[n.type].sockets||[];
function damage(n){const p=n.p;let b=(p.marks||[]).length,l=0;Object.values(p.z||{}).forEach(v=>b+=v);Object.values(p.live||{}).forEach(v=>l+=v?1:0);if(p.wires)p.wires.cut.forEach(c=>{if(c===1)b++;if(c===2)l++;});if(p.wires)p.wires.routes.forEach((r,i)=>{if(r!==[0,1,2,4][i])b++;});if(p.lines&&p.lines.from)p.lines.from.forEach((v,i)=>{if(v!==i)b++;});if(p.lines)b+=p.lines.cut.length+p.lines.short.length;l+=(p.loose||[]).length;b+=(p.links||[]).length+(p.drop||[]).length+(p.patches||[]).length;[p.quant,p.matrix].forEach(l=>(l||[]).forEach(v=>{if(v!=null)b++;}));if(n.type==='device')n.dev.nodes.forEach(k=>{const d=damage(k);b+=d.b;l+=d.l;});return {b,l};}
function newNode(type,extra){const d=PARTS[type],n={id:'n'+(uid++),type,x:0,y:0,p:{seed:0}};if(d.dials){n.p.d={};d.dials.forEach(k=>n.p.d[k[0]]=k[4]);}if(d.sel){n.p.d=n.p.d||{};n.p.d[d.sel[0]]=1;}if(d.opts)n.p[d.opts[0]]=d.opts[1][0];return Object.assign(n,extra);}
/* the new names of round 5 */
(function(){const D=(t,k)=>PARTS[t].dials.find(d=>d[0]===k),N=(t,k,l)=>D(t,k)[1]=l;
 N('osc','freq','Frequency');N('osc','level','Amplitude');N('modulator','freq','Frequency A');N('modulator','freqB','Frequency B');
 N('feedback','passes','Passes');N('feedback','mix','Feedback');N('video','pull','Motion vectors');N('video','residual','Residual');
 /* Drift needs time to pass */IDLE.osc={swing:()=>stills()};IDLE.modulator={swing:()=>stills()};})();

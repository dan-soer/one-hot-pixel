/* Variants and undo are two different things.
   Undo goes back one gesture at a time. A variant is kept when you exit a tool: when you take another one,
   lean back, or move on to another part. Work without a tool is collected until then, too.
   H.list holds every gesture: {s: the camera as text, base: the variant it grew from, label, co}. */
let H=null;
const HMAX=300;
function initTree(label){const id='v1',s=JSON.stringify(S);V={nodes:{},order:[id],cur:id,n:1};V.nodes[id]={id,parent:null,label:label||'Untouched',s};H={list:[{s,base:id,label:''}],i:0,now:null};}
const here=()=>H.list[H.i],dirty=()=>here().s!==V.nodes[V.cur].s;
/* does the picture still look like the variant it grew from? A clip is only seen one frame at a time, so there it counts as new */
const same=()=>{const v=V.nodes[V.cur],q=H.now;return !!q&&q.s===here().s&&q.sum!==null&&q.sum===v.sum;};
/* what the variant is called: the last thing done to the picture, how often, and how much else there was */
function title(l){const minor=/^(Placed|Cable:|Moved|Rerouted|Unplugged|Replugged|Patched|Restored|Reconnected|Converter|Took)/,big=l.filter(t=>!minor.test(t)),u=big.length?big:l,t=u[u.length-1],k=u.filter(x=>x===t).length,o=new Set(u.filter(x=>x!==t)).size;return t+(k>1?' ×'+k:'')+(o?`, ${o} more`:'');}
/* one finished gesture */
function commit(label,o={}){
 const s=JSON.stringify(S),h=here();if(s===h.s)return;
 H.list.length=H.i+1;
 if(o.co&&h.co===o.co&&dirty()){h.s=s;h.label=label;}
 else{H.list.push({s,base:V.cur,label,co:o.co});if(H.list.length>HMAX)H.list.shift();H.i=H.list.length-1;}
 refresh();drawAll();}
/* the tool goes down: what was finished with it becomes a variant */
function keep(){
 if(!H||loading)return;flushDial();if(!dirty()||same())return;const h=here(),twin=V.order.find(k=>V.nodes[k].parent===V.cur&&V.nodes[k].s===h.s);
 if(twin)V.cur=twin;
 else{const l=[];for(let i=H.i;i>0&&H.list[i].base===V.cur&&H.list[i].s!==V.nodes[V.cur].s;i--)l.unshift(H.list[i].label);
  const id='v'+(++V.n),v=V.nodes[id]={id,parent:V.cur,label:title(l.length?l:[h.label]),s:h.s};if(H.now&&H.now.s===h.s){v.thumb=H.now.thumb;v.bad=H.now.bad;v.sum=H.now.sum;}V.order.push(id);V.cur=id;}
 h.base=V.cur;drawTree();report();setTimeout(fillThumbs,120);}
let loading=false;
function load(h){S=JSON.parse(h.s);V.cur=h.base;if(ui.open&&!node(ui.open)){loading=true;ui.open=null;loading=false;fly(home);}ui.frame=Math.min(ui.frame,curMedia().frames-1);refresh();drawAll();}
function goto(id){if(!V.nodes[id])return;keep();if(id===V.cur)return;H.list.length=H.i+1;H.list.push({s:V.nodes[id].s,base:id,label:'Open '+V.nodes[id].label});H.i=H.list.length-1;load(here());}
const undo=()=>{flushDial();if(H.i>0){H.i--;load(here());}},redo=()=>{flushDial();if(H.i<H.list.length-1){H.i++;load(here());}};
const canUndo=()=>H.i>0,canRedo=()=>H.i<H.list.length-1;
/* picture of the work in hand, reused when it becomes a variant */
function pictured(sig,thumb,bad,sum=null){const v=V.nodes[V.cur];if(v.s===sig){const p=V.nodes[v.parent];v.sum=sum;
  /* kept before its picture was ready, and now it turns out to look like the one before: back into the hand */
  if(p&&!v.named&&sum!==null&&p.sum===sum&&V.order[V.order.length-1]===v.id&&here().s===sig){V.order.pop();delete V.nodes[v.id];V.cur=p.id;H.list.forEach(h=>{if(h.base===v.id)h.base=p.id;});H.now={s:sig,thumb:v.thumb||thumb(),bad,sum};drawTree();report();return;}
  if(!v.thumb){v.thumb=thumb();v.bad=bad;drawTree();}}else if(here().s===sig&&!(H.now&&H.now.s===sig)){H.now={s:sig,thumb:thumb(),bad,sum};drawTree();}}
const report=()=>Mac.state({edited:V.order.length>1||dirty(),undo:canUndo(),redo:canRedo(),undoes:canUndo()?here().label:'',redoes:canRedo()?H.list[H.i+1].label:'',part:chosen()?nameOf(chosen()):'',view:ui.view,typing:inText(),title:curMedia().name,creator:ui.creator||'',theme:document.documentElement.dataset.theme,look:ui.look||'auto',split});
/* opening, changing or closing a part always ends the tool that was in use there */
{let open=null;Object.defineProperty(ui,'open',{get:()=>open,set(v){if(v!==open){open=v;keep();}}});}

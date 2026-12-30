/* Replugging inside an opened part: the bond wires of the sensor, the lines of the data bus and the mainboard, the clusters
   of the file table. Every output has one feed, a source can feed several outputs. Pull a wire at the end you want to move:
   - its far end onto another output: the two wires change places
   - its near end onto another source, or a source onto an output: that output now reads from there
   app.js follows the hand; here is only what is where, and what a drop does. Points are in the units of the drawings. */
const Rewire=(function(){
 const LINES=/^(bus|board)$/,feeds=n=>n.type==='sensor'?(n.p.wires?n.p.wires.routes:WIRED).slice():feedOf(n.p);
 const outs=n=>fresh(n)?n.type==='sensor'?[0,1,2,3].map(i=>[526,Drawn.outAt(i),i]):n.type==='bus'?[7,6,5,4,3,2,1,0].map(b=>[534,Drawn.lineAt(7-b),b]):n.type==='fat'?Array.from({length:CX*CY},(_,i)=>[...Drawn.cluAt(i),i]).concat(n.p.b?Array.from({length:Drawn.FILEB},(_,i)=>[...Drawn.bAt(i),'B'+i]):[]):[]:n.type==='sensor'?[0,1,2,3].map(i=>[538,dstY(i),i]):LINES.test(n.type)?[7,6,5,4,3,2,1,0].map(b=>[541,lineY(7-b),b]):n.type==='fat'?Array.from({length:CX*CY},(_,i)=>[...cpos(i),i]).concat(n.p.b?Array.from({length:CX},(_,i)=>[62+i*53,328,'B'+i]):[]):[];
 const srcs=n=>fresh(n)?n.type==='sensor'?WIRED.map(i=>[406,Drawn.padAt(i),i]):n.type==='bus'?[7,6,5,4,3,2,1,0].map(b=>[66,Drawn.lineAt(7-b),b]):[]:n.type==='sensor'?[0,1,2,3,4].map(i=>[407,srcY(i),i]):LINES.test(n.type)?[7,6,5,4,3,2,1,0].map(b=>[59,lineY(7-b),b]):[];
 /* what the hand takes hold of. {end, i: the wire, k: its source, at: the end that stays} */
 function grab(n,h,[x]){const k=h.dataset.h,f=feeds(n);
  if(n.type==='fat')return {end:'out',i:+h.dataset.i,at:fresh(n)?Drawn.cluAt(+h.dataset.i):cpos(+h.dataset.i)};
  const out=i=>({end:'out',i,k:f[i],at:srcs(n).find(q=>q[2]===f[i])}),src=(s,i=f.indexOf(s))=>({end:'src',i,k:s,at:i<0?srcs(n).find(q=>q[2]===s):outs(n).find(q=>q[2]===i),from:srcs(n).find(q=>q[2]===s)});
  if(k==='src'||k==='pinL')return src(+(h.dataset.b??h.dataset.i));if(k==='dst'||k==='wend'||k==='pin')return out(+(h.dataset.b??h.dataset.i));
  const i=+(h.dataset.b??h.dataset.i);return x>(n.type==='sensor'?473:300)?out(i):src(f[i],i);}
 function aim(n,g,x,y){let b=null,d=n.type==='fat'?26:n.type==='sensor'?27:34;const see=(l,kind)=>l.forEach(q=>{const r=Math.hypot(q[0]-x,q[1]-y);if(r<d&&!(kind===g.end&&q[2]===(kind==='out'?g.i:g.k))){d=r;b={kind,id:q[2],at:q};}});see(outs(n),'out');see(srcs(n),'src');return b;}
 function apply(n,g,t){const p=n.p;
  if(n.type==='fat'){const x=(g.i+.5)/(CX*CY),B=(''+t.id)[0]==='B';p.links=(p.links||[]).filter(l=>Math.floor(l.x*CX*CY)!==g.i).concat({k:B?'cross':'jump',x,to:B?(+t.id.slice(1)+.5)/(fresh(n)?Drawn.FILEB:CX):(t.id+.5)/(CX*CY)});return;}
  const f=feeds(n),swap=g.end==='out'&&t.kind==='out',i=swap?t.id:t.kind==='out'?t.id:g.i;if(i<0)return;
  if(swap)[f[g.i],f[t.id]]=[f[t.id],f[g.i]];else f[i]=t.kind==='src'?t.id:g.k;
  /* a wire that was plugged in anew holds. What the other one had, goes with it */
  if(n.type==='sensor'){const c=p.wires?p.wires.cut.slice():[0,0,0,0];if(swap)c[g.i]=c[t.id];c[i]=0;p.wires={routes:f,cut:c};if(f.every((v,j)=>v===WIRED[j])&&!c.some(Boolean))delete p.wires;return;}
  const L=p.lines||{cut:[],short:[]},move=l=>{const o=(l||[]).filter(b=>b!==i&&(!swap||b!==g.i));if(swap&&(l||[]).includes(t.id))o.push(g.i);return o;};
  p.lines={cut:move(L.cut),short:L.short,...(f.every((v,b)=>v===b)?{}:{from:f})};if(p.loose)p.loose=move(p.loose);if(!p.lines.cut.length&&!p.lines.short.length&&!p.lines.from)delete p.lines;if(p.loose&&!p.loose.length)delete p.loose;
  if(swap&&LINES.test(n.type)&&p.d){const a='lag'+g.i,b='lag'+t.id;[p.d[a],p.d[b]]=[p.d[b],p.d[a]];}}
 /* back to where it was when the part was new */
 function home(n,i){if(n.type==='sensor'){if(n.p.wires)n.p.wires.routes[i]=WIRED[i];}else if(n.p.lines&&n.p.lines.from){n.p.lines.from[i]=i;if(n.p.lines.from.every((v,b)=>v===b))delete n.p.lines.from;}}
 /* the loose end in the hand, or a ring around where it goes in */
 const svg=(n,g,t,x,y)=>`<g class="rw" pointer-events="none">${t?`<circle cx="${t.at[0]}" cy="${t.at[1]}" r="${n.type==='fat'?21:15}"/>`:`<path class="rw0" d="M${g.at[0]} ${g.at[1]}L${x} ${y}"/><path d="M${g.at[0]} ${g.at[1]}L${x} ${y}"/><circle class="rwe" cx="${x}" cy="${y}" r="6"/>`}</g>`;
 return {grab,aim,apply,home,svg,feeds};
})();

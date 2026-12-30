/* Control signals. Instruments are nodes of the graph; g.patch holds the control cables
   {id, from, to, port}. One run of a signal spans one whole picture, first byte to last.
   Everything is worked out sample by sample, so a loop works like a wire with a tiny delay:
   each instrument sees what the other one put out one step earlier. */
const Sig=(function(){
 const N=65536,W=Bytes.wave,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),b8=n=>Math.max(0,Math.min(255,Math.round(n)));
 const TYPES={osc:['frequency','phase','amplitude','b'],amp:['in','gain'],modulator:['a','b','depth']};
 const JOIN={'×':(a,b)=>a*b,'+':(a,b)=>(a+b)/2,AM:(a,b)=>a*(.5+.5*b),gate:(a,b)=>b>0?a:0,XOR:(a,b)=>(b8((a+1)*127.5)^b8((b+1)*127.5))/127.5-1};
 const isI=n=>!!(n&&TYPES[n.type]);
 const into=(g,id,port)=>(g.patch||[]).find(c=>c.to===id&&c.port===port);
 /* working order from source to socket. The cable that was plugged in last and closed a circle is the loop */
 function order(g){const list=g.nodes.filter(isI),at=id=>list.find(n=>n.id===id),fwd=[],back=new Set(),done=new Set(),out=[];
  const leads=(a,b,seen=new Set())=>a===b||(!seen.has(a)&&(seen.add(a),fwd.some(c=>c.from===a&&leads(c.to,b,seen))));
  for(const c of g.patch||[])if(at(c.from)&&at(c.to)){if(leads(c.to,c.from))back.add(c.id);else fwd.push(c);}
  const go=n=>{if(done.has(n.id))return;done.add(n.id);fwd.filter(c=>c.to===n.id).forEach(c=>go(at(c.from)));out.push(n);};list.forEach(go);return {out,back};}
 /* every instrument that has a say in what arrives at a node */
 function upstream(g,id,seen=new Set()){for(const c of g.patch||[])if(c.to===id&&!seen.has(c.from)&&isI(g.nodes.find(n=>n.id===c.from))){seen.add(c.from);upstream(g,c.from,seen);}return seen;}
 const slim=(g,ids)=>JSON.stringify([g.nodes.filter(n=>ids.has(n.id)).map(n=>[n.id,n.type,n.p]),(g.patch||[]).filter(c=>ids.has(c.from)).map(c=>[c.from,c.to,c.port])]);
 const key=(g,id)=>{const u=upstream(g,id);return u.size?slim(g,u):'';};
 const memo=new Map();
 function tables(g,frame,fps){
  const all=new Set(g.nodes.filter(isI).map(n=>n.id));if(!all.size)return {};const k=slim(g,all)+frame+'/'+fps;let r=memo.get(k);if(r){memo.delete(k);memo.set(k,r);return r;}
  r={};const {out}=order(g),M=out.map(n=>{const d=n.p.d||{},t=r[n.id]=new Float32Array(N);return {n,t,d,type:n.type,ph:0,phB:0,drift:frame/(fps||12)*(d.swing||0),last:0,in:{}};});
  M.forEach(m=>TYPES[m.type].forEach(p=>{const c=into(g,m.n.id,p);m.in[p]=c?M.find(q=>q.n.id===c.from)||null:null;}));
  const step=1/(N-1);
  for(let i=0;i<N;i++)for(const m of M){const d=m.d,I=m.in;let v;
   if(m.type==='osc'){v=W(m.n.p.wave||'sine',m.ph+(d.phase||0)/360+m.drift+(I.phase?I.phase.last*.5:0),1)*(d.level??60)/100;if(I.amplitude)v*=Math.max(0,1+I.amplitude.last);/* a second oscillator in B: the key says how the two become one */if(I.b)v=JOIN[m.n.p.join||'×'](v,I.b.last);m.ph+=(d.freq||0)*(I.frequency?Math.pow(2,2*I.frequency.last):1)*step;}
   else if(m.type==='amp'){v=(I.in?I.in.last:0)*(d.gain??150)/100;if(I.gain)v*=1+I.gain.last;v+=(d.bias||0)/100;const l=(d.clip??100)/100;v=clamp(v,-l,l);}
   else{const a=I.a?I.a.last:W('sine',m.ph+m.drift),b=I.b?I.b.last:W('triangle',m.phB),q=clamp((d.depth??80)/100*(I.depth?1+I.depth.last:1),0,1),w=m.n.p.mode||'×',y=w==='×'?a*b:w==='AM'?a*(.5+.5*b):w==='XOR'?(b8((a+1)*127.5)^b8((b+1)*127.5))/127.5-1:w==='gate'?(b>0?a:0):(a+b)/2;v=a*(1-q)+y*q;m.ph+=(d.freq||0)*step;m.phB+=(d.freqB||0)*step;}
   m.last=m.t[i]=clamp(v,-1,1);}
  memo.set(k,r);while(memo.size>40)memo.delete(memo.keys().next().value);return r;}
 const at=(t,u)=>{const x=clamp(u,0,1)*(N-1),i=x|0;return i>=N-1?t[N-1]:t[i]+(t[i+1]-t[i])*(x-i);};
 /* what a part gets for each of its sockets */
 function attach(g,n,frame,fps){const l=(g.patch||[]).filter(c=>c.to===n.id&&isI(g.nodes.find(k=>k.id===c.from)));if(!l.length)return [];const T=tables(g,frame,fps);return l.map(c=>{const t=T[c.from];return {port:c.port,at:u=>at(t,u),sample:(i,k)=>at(t,i/Math.max(1,k-1))};});}
 /* the trace on the screen: highest and lowest value per column, so fast swings show as a band */
 function trace(t,x,y,w,h,cols){let d='';if(!t)return `M${x} ${y+h/2}h${w}`;const Y=v=>(y+h/2-v*h*.44).toFixed(1);for(let c=0;c<cols;c++){const a=Math.floor(c*N/cols),b=Math.floor((c+1)*N/cols),s=Math.max(1,Math.floor((b-a)/60));let lo=9,hi=-9,li=0,hi_=0;for(let i=a;i<b;i+=s){const v=t[i];if(v<lo){lo=v;li=i;}if(v>hi){hi=v;hi_=i;}}const X=q=>(x+q/N*w).toFixed(1),p=li<hi_?[[li,lo],[hi_,hi]]:[[hi_,hi],[li,lo]];p.forEach(q=>d+=(d?'L':'M')+X(q[0])+' '+Y(q[1]));}return d;}
 return {TYPES,isI,into,order,upstream,key,tables,attach,trace,at};
})();

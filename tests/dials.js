// Every dial on every part: in sight, on top, and turned by two fingers without a click.
await idle();const bad=[];let count=0;const base=JSON.stringify(S);
for(const [t,D] of Object.entries(PARTS)){if(!D.dials||!D.dials.length||t==='device')continue;const k=DB.addPart({type:t}),id=k.id;DB.openPart(id);await wait(380);
 const want=D.dials.map(k=>k[0]).filter(k=>t!=='video'||k!=='residual'),hs=new Set([...document.querySelectorAll('#parts .open [data-h="dial"]')].map(h=>h.dataset.k));
 for(const k of want){if(!hs.has(k)){bad.push(t+'.'+k+' missing');continue;}count++;const h=()=>el(`#parts .open [data-h="dial"][data-k="${k}"]`),K=D.dials.find(q=>q[0]===k),val=()=>node(id).p.d[k]??K[4],a=val(),m=mid(h().querySelector('.pad0,.a-well')||h()),top=document.elementFromPoint(...m);
  if(!h().contains(top)){bad.push(t+'.'+k+' covered');continue;}const dir=a>=K[2]+(K[3]-K[2])*.7?-4:4;await Mac.send({do:'wheel',x:m[0],y:m[1],dx:0,dy:dir,phase:1});for(let i=0;i<5;i++)await Mac.send({do:'wheel',x:m[0],y:m[1],dx:0,dy:dir,phase:2});await Mac.send({do:'wheel',x:m[0],y:m[1],dx:0,dy:0,phase:4});await wait(260);if(val()===a)bad.push(t+'.'+k+' stuck at '+a);}
 DB.leave(true);const s=JSON.parse(base);S.nodes=s.nodes;S.edges=s.edges;S.patch=s.patch;DB.done(true);}
ok(!bad.length&&count>40,'every dial on every part is in reach and turns by scrolling ('+count+')',bad.join(', '));
await done();

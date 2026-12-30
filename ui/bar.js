/* The bar at the bottom, in two halves of 60 px height. Left: a cabinet with drawers and mechanical buttons.
   Right: one keyboard, part of the black device above it. This file only draws; app.js puts the drawings into real buttons.
   st: 0 at rest, 1 being pushed, 2 stays on. */
const Bar=(function(){
 const f=v=>Math.round(v*100)/100,H=60;
 const R=(x,y,w,h,c)=>`<rect class="${c}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/>`,P=(d,c)=>`<path class="${c}" d="${d}"/>`,C=(x,y,r,c)=>`<circle class="${c}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`,T=(x,y,s,c)=>`<text class="${c}" x="${f(x)}" y="${f(y)}">${s.toUpperCase()}</text>`,G=(x,y,s)=>`<g transform="translate(${f(x)} ${f(y)})">${s}</g>`;
 const D=(k,x,y,z,c='')=>`<g class="sg ${c}" transform="translate(${f(x-z/2)} ${f(y-z/2)}) scale(${f(z/20*1000)/1000})">${SYM.raw[k]}</g>`;
 /* ---- left: drawer fronts. An open one stands out towards you and carries a yellow label */
 const pull=(x,y)=>P(`M${x-13} ${y}V${y+1}Q${x-12} ${y+9} ${x} ${y+9}T${x+13} ${y+1}V${y}`,'f-ink o1');
 function front(w,n,st){const t=n.length*5.3,lab=(y,c)=>T(w/2,y,n,'lb'+c);
  if(st!==2)return R(2.5,7.5+(st?1.5:0),w-5,45,'f-hi o1')+pull(w/2,7.5+(st?1.5:0))+lab(st?41.5:40,'');
  const m=Math.max(1,Math.min(9.5,(w-t-12)/2));
  return R(-1,-1,w+2,17,'f-dr')+P(`M-1.5 .5V15M${w+1.5} .5V15`,'o2')+R(1,9,w-2,5,'dith')+R(w+2,17,3,40,'dith')+R(-2,14.5,w+4,42,'f-hi o2')+pull(w/2,14.5)+R(m,33.5,w-2*m,16,'yy')+lab(45,' onY');}
 /* round buttons. Pushed, the button is smaller and deeper and a dark gap shows around it. Locked, a yellow ring lies in the gap */
 function round(x,y,z,k,st){const r=z-2,q=z/19;
  return C(x,y,z-.5,'b-md')+(st?C(x,y,r-.2,'b-ink')+(st===2?C(x,y,r-1.6,'b-y'):'')+C(x,y+(st===1?.8:0),r-3.6*q-.3,'b-md'):C(x,y+.8,r-1.2,'b-md')+C(x,y-1.4,r-1.2,'b-hi'))+D(k,x,y+(st===1?.8:st?0:-1.4),(st?17:18.5)*q,st?'on':'');}
 const named=(w,k,n,st)=>round(w/2,24,19,k,st)+T(w/2,53,n,'lb'+(st?' on':''));
 /* the left half gives way: first the space in the middle, then the width of the drawers, and below 460 px the buttons form a triangle without names */
 const TRI=[[15,42],[37,18.5],[59,42]];
 function leftPlan(w){const row=w>=460,m=w>=700?14:row?5:4,mom=w>=700?72:62,b=row?3*mom+6:82,reg=Math.min(110,(w-2*m-b)/4);
  return {row,drawers:[0,1,2,3].map(i=>[m+i*reg,reg]),buttons:[0,1,2].map(i=>row?[w-m-(3-i)*mom,mom]:[w-m-74+TRI[i][0]-15,30,TRI[i][1]])};}
 const push=(b,k,n,st)=>b.length>2?round(15,b[2],15,k,st):named(b[1],k,n,st);
 /* ---- right: all keys stand side by side in one board; its front edge LIP hides their feet. Down, a key sinks and part of its dotted front disappears. Only the symbol lights up */
 /* the tops of the keys go on where the edge of the cabinet ends, and the front edge lies level with the bottom of the drawers */
 const LIP=52,TOP=38,FR=14,UP=LIP-TOP-FR,DOWN=7,HELD=9;
 const block=(w,d,c)=>{const y=UP+d+TOP;return P(`M0 ${UP+d}H${f(w)}V${y}H0Z`,c+' bz')+P(`M0 ${y}H${f(w)}V${LIP}H0Z`,'f-md bz')+R(.6,y+1.5,w-1.2,LIP-y-2.7,'dk');};
 /* the name stands below the symbol as long as it fits */
 const key=(w,k,st,n)=>{const d=st===1?HELD:st?DOWN:0,t=n&&n.length*5.1+4<=w;return G(.5,.5,block(w,d,'f-hi')+D(k,w/2,UP+d+(t?14:TOP/2),Math.min(t?18:20,w-8),st===2?'lit':st?'on':'')+(t?T(w/2,UP+d+33,n,'lb'+(st?' on':'')):''));};
 /* the space between Damage and the keys for what opens below is closed with a plate. The logo stands on it, with the name below as long as there is room */
 function rightPlan(w){const g=w>=340?80:32,q=(w-1-g)/4,X=i=>i===0?-1:Math.round(i*q+g),e=Math.round(q);return {keys:Array.from({length:4},(_,i)=>[X(i),(i===0?e:X(i+1))-X(i)]),plate:[e,X(1)-e]};}
 const board=(w,p)=>G(p.plate[0]+.5,.5,block(p.plate[1],0,'plt')+(p.plate[1]>70?T(p.plate[1]/2,UP+33,'One Hot Pixel','lb'):''));
 const lip=w=>R(0,LIP+.5,w,H-LIP,'f-md')+P(`M0 ${LIP+.5}H${w}`,'bz');
 return {H,leftPlan,rightPlan,front,push,key,board,lip};
})();

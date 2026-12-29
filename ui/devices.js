/* Frankenstein cameras: half animal or plant, half camera. 120 x 80 units.
   Every one has an outer body, an inner body, a lens and two attachments. look = {outer,inner,lens,a,b,s} */
const Frank=(function(){
 const f=v=>(Math.round(v*10)/10)+'',H=(s,k)=>DataEngine.hash(((s|0)+Math.imul(k+1,0x9e3779b1))|0),TAU=Math.PI*2;
 const P=(d,c='line')=>`<path class="a-${c}" d="${d}"/>`,B=(x,y,w,h,c='body',rx=0)=>`<rect class="a-${c}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}"/>`,C=(x,y,r,c='face')=>`<circle class="a-${c}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`,E=(x,y,a,b,c='face')=>`<ellipse class="a-${c}" cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(b)}"/>`;
 const G=(x,y,r,s,k=1)=>`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${k})">${s}</g>`;
 const ray=(x,y,n,a,b,o=0)=>{let d='';for(let i=0;i<n;i++){const t=o+i/n*TAU;d+=`M${f(x+Math.cos(t)*a)} ${f(y+Math.sin(t)*a)}L${f(x+Math.cos(t)*b)} ${f(y+Math.sin(t)*b)}`;}return d;};
 const screw=(x,y,r=1.5)=>C(x,y,r,'metal')+P(`M${f(x-r*.6)} ${f(y-r*.6)}l${f(r*1.2)} ${f(r*1.2)}`,'grid');
 const stitch=(p,n=5)=>{let d='';for(let i=1;i<p.length;i++){const [x,y]=p[i-1],[X,Y]=p[i],l=Math.hypot(X-x,Y-y),k=Math.max(1,Math.round(l/n)),u=(X-x)/l,v=(Y-y)/l;for(let j=0;j<k;j++){const a=x+(X-x)*(j+.5)/k,b=y+(Y-y)*(j+.5)/k;d+=`M${f(a-v*2.2)} ${f(b+u*2.2)}L${f(a+v*2.2)} ${f(b-u*2.2)}`;}}return P('M'+p.map(q=>q.join(' ')).join('L'))+P(d);};
 const petals=(x,y,n,r,w,c,o=0)=>{let s='';for(let i=0;i<n;i++)s+=G(x,y,o+i*360/n,P(`M0 0C${-w} ${f(-r*.35)} ${f(-w*.9)} ${f(-r*.85)} 0 ${-r}C${f(w*.9)} ${f(-r*.85)} ${w} ${f(-r*.35)} 0 0Z`,c)+P(`M0 ${f(-r*.5)}V${f(-r*.86)}`,'grid'));return s;};
 /* outer bodies. c: where lens and inner body sit; a, b: where something can be bolted on (x, y, angle) */
 const outer={
  'Frog':{c:[60,50],a:[60,20,0],b:[103,37,36],d:()=>
   P('M20 66Q8 74 5 79H24L30 70M100 66Q112 74 115 79H96L90 70','body')+P('M9 79l2-3M14 79l1-3.500M19 79v-3M111 79l-2-3M106 79l-1-3.500M101 79v-3','grid')
   +P('M9 50C9 36 17 29 24 27C22 12 45 9 47 23Q60 19 73 23C75 9 98 12 96 27C103 29 111 36 111 50C111 66 90 74 60 74S9 66 9 50Z','body')
   +C(35,21,8.500)+C(35,21,5.600,'y')+E(35,21,4,1.500,'inkfill')+C(85,21,8.500)+C(85,21,5.800,'metal')+C(85,21,3,'inkfill')+P(ray(85,21,8,6.200,8),'grid')
   +P('M12 55Q22 66 34 67M108 55Q98 66 86 67')+C(21,40,2.600,'metal')+C(15.500,46,1.500,'metal')+C(25,33.500,1.300,'metal')+C(100,41,2.300,'metal')+C(105,47,1.400,'metal')+P('M55 24.500l1.500 1.500M65 24.500l-1.500 1.500')},
  'Snail':{c:[66,41],a:[92,15,28],b:[13,46,-14],d:()=>
   P('M3 74Q3 66 9 63L8 49Q8 42 14 42T20 49L24 60Q34 66 46 66H96Q108 67 117 75Q100 79 60 79H10Q3 79 3 74Z','face')+P('M14 74q3 2 6 0t6 0 6 0 6 0 6 0 6 0 6 0 6 0 6 0 6 0 6 0 6 0 6 0 6 0 6 0','grid')+P('M7.500 58q3 2 6 0')
   +P('M66 3C88 3 103 20 103 41C103 60 90 72 66 72C42 72 29 60 29 41C29 20 44 3 66 3Z','body')
   +P('M66 8C85 8 98 22 98 41C98 57 86 67 66 67C48 67 35 57 35 42C35 28 46 17 62 17','grid')+P(ray(66,40,22,33,36.500),'line')
   +B(56,-1,20,5,'metal',1)+P('M60-1v5M64-1v5M68-1v5M72-1v5','grid')+screw(38,60)+screw(94,60)},
  'Owl':{c:[60,53],a:[60,14,0],b:[98,22,34],d:()=>
   P('M22 40Q6 52 14 74L30 68M98 40Q114 52 106 74L90 68','face')+P('M12 60l8-4M13 67l9-5M108 60l-8-4M107 67l-9-5')
   +P('M24 6Q30 14 40 15H80Q90 14 96 6Q100 22 98 44C97 66 82 77 60 77S23 66 22 44Q20 22 24 6Z','body')
   +C(40,25,10.500)+C(40,25,6.500,'y')+C(40,25,3,'inkfill')+P(ray(40,25,14,8,10.500),'grid')+C(80,25,10.500)+C(80,25,7,'metal')+P(ray(80,25,6,2.500,7),'line')+C(80,25,2.500,'inkfill')
   +[0,1,2].map(j=>[-2,-1,0,1,2].map(i=>P(`M${f(60+i*9+(j%2?4.500:0)-4.500)} ${64+j*4}q4.500 5.500 9 0`,'grid')).join('')).join('')+P('M44 77v3M48 77v3M72 77v3M76 77v3')},
  'Fish':{c:[52,43],a:[50,14,-8],b:[86,64,142],d:()=>
   P('M88 42L114 18Q108 42 116 68L88 46Z','face')+P('M94 40L110 25M95 43H110M94 46L111 61')+P('M34 17Q44 2 66 6Q62 14 72 20Z','face')+P('M42 15l5-8M50 15l4-10M58 16l3-9')
   +P('M4 46Q20 14 54 14Q82 16 94 43Q82 70 54 73Q20 72 4 46Z','body')
   +[0,1,2].map(i=>[0,1,2,3,4].map(j=>P(`M${76+i*5-Math.abs(j-2)*2} ${29+j*6}q5 3 0 6`,'grid')).join('')).join('')
   +C(20,37,5)+C(20,37,2.800,'y')+C(20.500,37,1.300,'inkfill')+P('M4 46L13 48.500M29 28Q24 43 30 60')+P('M44 72L50 79L58 72','face')},
  'Beetle':{c:[60,48],a:[60,12,0],b:[93,31,34],d:()=>
   P('M24 38L8 30L4 36M22 52L5 52L1 59M26 65L12 72L11 79M96 38L112 30L116 36M98 52L115 52L119 59M94 65L108 72L109 79')
   +P('M42 16Q44 4 60 4T78 16Z','metal')+P('M46 7Q36 5 33-3M74 7Q84 5 87-3')+C(33,-3,1.500,'y')+C(87,-3,1.500,'y')+C(51,11,2,'inkfill')+C(69,11,2,'inkfill')
   +P('M30 25Q34 14 60 14T90 25Z','face')+P('M60 25H30Q17 38 21 54Q27 76 60 78Z','body')+P('M60 25H90Q103 38 99 54Q93 76 60 78Z','body')
   +[[33,34,3.200],[28,49,2.600],[34,64,3]].map(([x,y,r])=>C(x,y,r,'y')+C(120-x,y,r,'inkfill')).join('')+P('M44 27Q38 48 45 73M76 27Q82 48 75 73','grid')},
  'Cactus':{c:[60,38],a:[60,7,0],b:[25,24,-14],d:()=>
   P('M32 48Q19 48 19 36V28Q19 22 25 22T31 28V34Q31 37 34 37','body')+P('M88 54Q103 54 103 42V34Q103 28 97 28T91 34V39Q91 43 87 43','body')+P('M25 26v15M97 32v15','grid')
   +P('M30 66V36C30 14 42 6 60 6S90 14 90 36V66Z','body')+P('M38 66V34Q40 16 48 10M49 66V56M60 66V58M71 66V56M82 66V34Q80 16 72 10','grid')
   +P([[34,28],[33,44],[34,56],[43,16],[77,16],[86,28],[87,46],[86,57],[22,32],[100,38],[26,43],[96,50]].map(([x,y])=>`M${x-2} ${y-2}l4 4M${x+2} ${y-2}l-4 4`).join(''))
   +P('M30 65H90L86 79H34Z','metal')+B(27,62,66,6,'y',1)+P('M39 73h42','grid')+stitch([[52,73],[68,73]],5)}
 };
 /* inner bodies: the camera that was put into the animal. Drawn around 0,0 */
 const inner={
  'Rangefinder':()=>B(-28,-17,56,35,'face',3)+B(-28,-9,56,20,'metal')+P(Array.from({length:13},(_,i)=>`M${-26+i*4.300} -9l-1.500 20`).join(''),'grid')+B(-24,-15,9,4.500,'inkfill',1)+B(13,-15,11,4.500,'y',1)+C(-20,14.500,1.500,'inkfill')+P('M14 14.500h9'),
  'Bellows':()=>{let s=B(-29,-19,58,38,'metal',1);for(let i=0;i<5;i++)s+=P(`M${-27+i*2.800} ${-17+i*1.300}H${27-i*2.800}V${17-i*1.300}H${-27+i*2.800}Z`,i%2?'face':'body');return s+screw(-26.500,-16.500,1.200)+screw(26.500,-16.500,1.200)+screw(-26.500,16.500,1.200)+screw(26.500,16.500,1.200);},
  'Film reels':()=>B(-30,-14,60,29,'face',4)+[-19,19].map(x=>C(x,0,11.500,'metal')+[0,1,2].map(i=>C(x+Math.cos(i*2.094-.5)*6.300,Math.sin(i*2.094-.5)*6.300,2.700,'inkfill')).join('')+C(x,0,1.500,'y')).join('')+P('M-27 12H27M-27 14H27','grid'),
  'Circuit':()=>P(Array.from({length:8},(_,i)=>`M${-21+i*6} -21v42`).join(''))+P([-12,-4,4,12].map(y=>`M-29 ${y}h58`).join(''))+B(-25,-17,50,34,'inkfill',2)+B(-22,-14,44,28,'metal',1)+P('M-22-9h6l4 4M22-9h-6l-4 4M-22 9h6l4-4M22 9h-6l-4-4')+C(-18,-11.500,1.300,'y')+C(18,11.500,1.300,'y'),
  'Flower':()=>petals(0,0,12,26,6.500,'face',15)+petals(0,0,12,22,5.500,'y')+C(0,0,14.500,'metal'),
  'Leaves':()=>petals(0,0,7,30,9,'metal',10)+petals(0,0,7,24,7.500,'face',36)+C(0,0,14.500,'body'),
  'Honeycomb':()=>{let s='';for(let r=-2;r<=2;r++)for(let q=-2;q<=2;q++){const x=q*10.400+(r&1?5.200:0),y=r*9;if(Math.hypot(x,y*1.350)>27)continue;let d='';for(let i=0;i<6;i++)d+=(i?'L':'M')+f(x+Math.sin(i*TAU/6)*6)+' '+f(y+Math.cos(i*TAU/6)*6);s+=P(d+'Z',(q*3+r*5+20)%4===0?'y':'face');}return s;}
 };
 const ring=(q=14)=>C(0,0,q,'body')+C(0,0,q*.8)+C(0,0,q*.42,'inkfill')+P(`M${f(-q*.56)} ${f(-q*.2)}A${f(q*.6)} ${f(q*.6)} 0 0 1 ${f(-q*.1)} ${f(-q*.59)}`);
 const lens={
  'Glass':()=>C(0,0,15.500,'metal')+P(ray(0,0,28,13.800,15.500),'grid')+ring(13.500),
  'Iris':()=>{let d='',h='';for(let i=0;i<7;i++){const a=i*TAU/7,b=a+1.350;d+=`M${f(Math.cos(a)*12)} ${f(Math.sin(a)*12)}L${f(Math.cos(b)*4.500)} ${f(Math.sin(b)*4.500)}`;h+=(i?'L':'M')+f(Math.cos(b)*4.500)+' '+f(Math.sin(b)*4.500);}return C(0,0,15,'body')+C(0,0,12,'y')+P(d)+P(h+'Z','inkfill');},
  'Reptile eye':()=>C(0,0,15.500,'body')+P(ray(0,0,18,12.500,15),'line')+C(0,0,12,'y')+P(ray(0,0,24,5.500,10.500,.1),'grid')+P('M0-10.500Q5.500 0 0 10.500Q-5.500 0 0-10.500Z','inkfill')+C(-4,-5,1.700),
  'Compound eye':()=>{let s=C(0,0,15.500,'body')+C(0,0,13.500,'inkfill');for(let r=-3;r<=3;r++)for(let q=-3;q<=3;q++){const x=q*4.300+(r&1?2.150:0),y=r*3.700;if(Math.hypot(x,y)<11.500)s+=C(x,y,1.900,(q*5+r*3+30)%7===0?'y':'metal');}return s;},
  'Flytrap':()=>{let t='';for(let i=-4;i<=4;i++){const x=i*3.700,y=Math.sqrt(1-(x/18)**2)*12;t+=`M${f(x)} ${f(-y)}L${f(x+.8)} ${f(-y+6)}L${f(x+2)} ${f(-y+.300)}M${f(x)} ${f(y)}L${f(x+.8)} ${f(y-6)}L${f(x+2)} ${f(y-.300)}`;}return E(0,0,18.500,14,'body')+E(0,0,16,10.500,'y')+C(0,0,6.500,'face')+C(0,0,3.600,'inkfill')+P(t,'face');},
  'Cracked':()=>ring(15)+P('M3-2L7-10M3-2L13 2M3-2L1 6L4 13M3-2L-7-1L-12 4M8.500 0L9 8'),
  'Shell':()=>{let d='M0 0';for(let i=1;i<=46;i++){const t=i*.42,r=i*.285;d+=`L${f(Math.cos(t)*r)} ${f(Math.sin(t)*r)}`;}return C(0,0,15,'body')+C(0,0,13.300)+P(d)+C(0,0,2.700,'y');}
 };
 /* attachments grow upwards from 0,0 */
 const at={
  'Flash':()=>P('M0 0V-7')+B(-4,-9,8,3,'metal')+B(-8,-21,16,12,'body',1.500)+P('M-8-21L0-15L8-21M-8-9L0-15L8-9','grid')+C(0,-15,3.400,'y'),
  'Eye stalks':()=>P('M-3 1Q-2-8-9-15L-6-17Q1-10 0 0Q1-9 9-18L12-15.500Q4-8 4 1Z','body')+C(-8.500,-18,5)+C(-9,-18.500,2.600,'y')+C(-9.300,-18.500,1.200,'inkfill')+C(11.500,-20,4.500)+C(12,-20.500,1.900,'inkfill'),
  'Mushroom':()=>P('M-3 1Q-1-6-3-12H4Q2-6 4 1Z','face')+P('M-13-11Q-12-25 0.500-25T14-11Q0-7-13-11Z','y')+E(-5,-17,2.200,1.700,'body')+E(3,-20,2,1.400,'body')+E(8,-14.500,1.900,1.400,'body')+P('M-6-10l1 3M0-9.500V-7M6-10l-1 3','grid'),
  'Crab claw':()=>P('M-3 2L-4-7L3-8L4 2Z','metal')+P('M-3-7Q-14-13-8-24Q-4-29 2-28Q-3-22-1-17L3-20Q7-26 12-22Q13-11 4-7Z','body')+P('M-1-17l-1.500-1.500M0-22l-2-.5M4.500-20l1.500 1.500M8-21l0 2')+C(0,-10,1.500,'y'),
  'Wind-up key':()=>B(-1.800,-9,3.600,10,'metal')+P('M0-10C-15-1-15-23 0-14C15-23 15-1 0-10Z','y')+C(-7,-12,2.300,'body')+C(7,-12,2.300,'body'),
  'Fern':()=>{let d='M0 1Q-1-14 7-26',l='';for(let i=0;i<7;i++){const y=-3-i*3.200,x=(i*i)*.150-.3,k=9.500-i*1.150;l+=P(`M${f(x)} ${f(y)}q${f(-k*.5)} -4 ${f(-k)} -2.500q${f(k*.4)} 3.500 ${f(k)} 2.500ZM${f(x)} ${f(y)}q${f(k*.5)} -4.500 ${f(k)} -4q${f(-k*.4)} 4 ${f(-k)} 4Z`,i%3===1?'y':'face');}return l+P(d);},
  'Dish':()=>P('M0 1V-7M-3 1L0-5L3 1')+C(0,-15,10,'body')+P(ray(0,-15,12,3.500,9.500),'grid')+C(0,-15,6,'metal')+P('M0-15L6-23')+C(6.500,-23.500,1.800,'y'),
  'Moth wing':()=>P('M0 1C-3-10-18-14-20-25C-8-30 2-20 1-8C4-22 12-28 20-22C19-11 6-8 0 1Z','body')+C(-11,-20,3.600,'y')+C(-11,-20,1.500,'inkfill')+C(12,-18.500,2.800,'y')+C(12,-18.500,1.200,'inkfill')+P('M0-1Q-4-12-15-16M1-3Q5-13 15-14','grid'),
  'Tentacle':()=>P('M-4 1Q-6-13 3-17Q10-21 6-25Q1-27 1-22Q-4-26 2-30Q12-32 13-23Q13-15 6-12Q2-9 4 1Z','body')+[[0,-3],[-.500,-7],[1,-11],[5,-14],[8.500,-18]].map(([x,y],i)=>C(x,y,1.600-i*.150,'y')).join('')
 };
 const KIT={outer:Object.keys(outer),inner:Object.keys(inner),lens:Object.keys(lens),a:Object.keys(at),b:Object.keys(at)};
 const WHAT={outer:'Outer body',inner:'Inner body',lens:'Lens',a:'First attachment',b:'Second attachment'};
 /* what is inside pulls at the choice */
 const LIKES={sensor:['Reptile eye','Compound eye','Frog'],clock:['Wind-up key','Iris'],adc:['Circuit','Beetle'],bus:['Circuit'],board:['Circuit','Beetle'],buffer:['Honeycomb'],processor:['Rangefinder','Compound eye'],video:['Film reels','Fish'],flash:['Flash','Bellows'],controller:['Circuit'],fat:['Shell'],osc:['Dish'],amp:['Flower'],modulator:['Tentacle'],delay:['Snail','Shell'],filter:['Leaves','Fish'],reverb:['Bellows','Snail'],flanger:['Moth wing'],compressor:['Crab claw'],bitcrusher:['Cracked','Honeycomb'],distortion:['Cactus','Flytrap'],format:['Mushroom'],waveform:['Film reels'],mixer:['Eye stalks'],hex:['Honeycomb'],feedback:['Shell','Owl']};
 function build(s,types=[]){const w={};types.forEach(t=>(LIKES[t]||[]).forEach(k=>w[k]=1.7));let i=0;const pick=(k,no)=>{let best=null,b=-1;KIT[k].forEach((n,j)=>{const v=H(s,i*40+j)*(w[n]||1);if(n!==no&&v>b){b=v;best=n;}});i++;return best;};const a=pick('a');return {s,outer:pick('outer'),inner:pick('inner'),lens:pick('lens'),a,b:pick('b',a)};}
 function swap(k,look){const o={...look},K=KIT[k],no=k==='a'?o.b:k==='b'?o.a:null;let i=K.indexOf(o[k]);do{i=(i+1)%K.length;}while(K[i]===no);o[k]=K[i];return o;}
 function draw(q,hit){if(!q||!outer[q.outer])q=build(q&&q.s||1);const g=(k,s)=>hit?`<g class="fk" data-fk="${k}">${s}</g>`:s,O=outer[q.outer],[x,y]=O.c;
  return g('a',G(...O.a,at[q.a]()))+g('b',G(...O.b,at[q.b]()))+g('outer',O.d())+g('inner',G(x,y,0,inner[q.inner](),.92))+g('lens',G(x,y,0,lens[q.lens]()));}
 const svg=(q,cls='art',hit)=>`<svg class="${cls}" viewBox="-4 -24 128 106">${draw(q,hit)}</svg>`;
 return {build,swap,draw,svg,KIT,WHAT,at:q=>outer[q.outer],edge:()=>[0,120]};
})();

/* The measuring screen below the picture. A click goes on to the next one: histogram, audio wave, numbers.
   The first two draw the bytes they are given: what is to be seen in the frame at the moment. app.js picks the numbers. */
const Scopes=(function(){
 const LIST=[['hist','Histogram','How many pixels are dark, medium and bright, for red, green and blue. Click for the audio wave.'],['wave','Audio wave','The bytes of the picture as the sound they would make. Click for the numbers.'],['bytes','Bytes','The bare numbers in the middle of what you see. Changed ones are red. Click for the histogram.']];
 const css=k=>getComputedStyle(document.getElementById('scopes')).getPropertyValue(k).trim();
 function fit(c){const r=c.getBoundingClientRect(),q=devicePixelRatio||1,w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));if(c.width!==w*q||c.height!==h*q){c.width=w*q;c.height=h*q;}const x=c.getContext('2d');x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,w,h);return [x,w,h];}
 const dots=(x,a,b,c,d)=>{x.setLineDash([1,3]);x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();x.setLineDash([]);};
 const D={
  hist(c,p){const [x,w,h]=fit(c),b=p.bytes,N=128,H=[0,1,2].map(()=>new Float32Array(N)),st=3*Math.max(1,Math.floor(b.length/3/90000));for(let i=0;i+2<b.length;i+=st){H[0][b[i]>>1]++;H[1][b[i+1]>>1]++;H[2][b[i+2]>>1]++;}
   const L=10,W=w-26,B=h-10,T=h-22;x.strokeStyle=css('--mu');x.lineWidth=1;[.25,.5,.75].forEach(k=>dots(x,L+W*k+.5,8,L+W*k+.5,B));dots(x,L,B+.5,L+W,B+.5);
   const m=Math.max(1,...H.map(k=>[...k.slice(1,-1)].sort((a,b)=>b-a)[2]));/* where the three meet they mix, so a grey picture gives a grey line */x.globalCompositeOperation=document.documentElement.dataset.theme==='light'?'multiply':'lighter';['#e8604f','#46b862','#5b86f0'].forEach((col,i)=>{x.strokeStyle=col;x.lineWidth=1.1;x.beginPath();for(let k=0;k<N;k++)x[k?'lineTo':'moveTo'](L+W*(k+.5)/N,B-Math.min(1.04,H[i][k]/m)*T);x.stroke();});x.globalCompositeOperation='source-over';},
  wave(c,p,order){const [x,w,h]=fit(c),b=p.bytes,L=8,W=Math.max(8,Math.floor(w-24)),m=h/2,A=h/2-9;x.strokeStyle=css('--mu');x.lineWidth=1;dots(x,L,m+.5,L+W,m+.5);const n=b.length/3|0,flat=order==='planar',N=Math.ceil(W/2),lines=['','',''].map(()=>[]);
   if(n)for(let i=0;i<N;i++){const e=flat?Math.min(2,Math.floor(i*3/N)):i%3,u0=flat?i*3/N-e:i/N,u1=u0+(flat?3:1)/N,a=Math.min(n-1,Math.floor(u0*n)),z=Math.min(n,Math.max(a+1,Math.floor(u1*n))),st=Math.max(1,Math.floor((z-a)/120));let lo=255,hi=0;for(let j=a;j<z;j+=st){const v=b[j*3+e];if(v<lo)lo=v;if(v>hi)hi=v;}lines[e].push([L+i*2+.5,m-(hi/255-.5)*2*A-.5,m-(lo/255-.5)*2*A+.5]);}
   lines.forEach((l,e)=>{x.strokeStyle=['#e8604f','#46b862','#5b86f0'][e];x.beginPath();l.forEach(([X,a,z])=>{x.moveTo(X,a);x.lineTo(X,z);});x.stroke();});}
 };
 let on=false,at=0;
 function draw(p,order,numbers){const box=$('scopes'),[k,n,w]=LIST[at],to=LIST[(at+1)%LIST.length][1];if(box.dataset.k!==k){box.dataset.k=k;const had=box.contains(document.activeElement);box.innerHTML='';const f=document.createElement('figure');f.className='flip';f.dataset.tipped='';f._tip=()=>[n,w];f.innerHTML=(k==='bytes'?'<pre id="bytes"></pre>':`<canvas data-s="${k}"></canvas>`)+`<figcaption>${n}</figcaption>`;f.tabIndex=0;f.setAttribute('role','button');f.setAttribute('aria-label',`${n}. Show ${to}`);f.onclick=()=>turn();f.onkeydown=e=>{if(e.key==='Enter'){e.stopPropagation();turn();}};box.append(f);if(had)f.focus({preventScroll:true});}
  if(!on)return;if(k!=='bytes'){if(p)D[k](box.querySelector('canvas'),p,order);return;}
  const b=$('bytes'),W=box.clientWidth-34;b.style.lineHeight=(box.clientHeight-12)/4+'px';const per=Math.max(3,Math.floor(W/20/3)*3),l=numbers(per,4);b.classList.toggle('say',typeof l==='string');b.innerHTML=typeof l==='string'?l:l.map(q=>q.map(([v,c])=>{const h=v.toString(16).padStart(2,'0');return c?`<b>${h}</b>`:h;}).join(' ')).join('\n');}
 /* the window has to know, because the numbers need the picture as it was */let turn=()=>{at=(at+1)%LIST.length;};
 return {draw,get on(){return on;},set on(v){on=v;},get kind(){return LIST[at][0];},set kind(k){at=LIST.findIndex(l=>l[0]===k);},set turned(f){turn=()=>{at=(at+1)%LIST.length;f();};}};
})();

/* The measuring screens below the picture: histogram, vectorscope and audio wave.
   Each one draws the bytes of the finished picture into a canvas of its own. */
const Scopes=(function(){
 const LIST=[['hist','Histogram','G','How many pixels are dark, medium and bright, for red, green and blue.'],['vector','Vectorscope','V','The colours of the picture as a cloud. The further out, the stronger the colour.'],['wave','Audio Wave','A','The bytes of the picture as the sound they would make, from the first to the last.']];
 const css=k=>getComputedStyle(document.getElementById('scopes')).getPropertyValue(k).trim();
 function fit(c){const r=c.getBoundingClientRect(),q=devicePixelRatio||1,w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));if(c.width!==w*q||c.height!==h*q){c.width=w*q;c.height=h*q;}const x=c.getContext('2d');x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,w,h);return [x,w,h];}
 const dots=(x,a,b,c,d)=>{x.setLineDash([1,3]);x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();x.setLineDash([]);};
 const D={
  hist(c,p){const [x,w,h]=fit(c),b=p.bytes,N=128,H=[0,1,2].map(()=>new Float32Array(N)),st=3*Math.max(1,Math.floor(b.length/3/90000));for(let i=0;i+2<b.length;i+=st){H[0][b[i]>>1]++;H[1][b[i+1]>>1]++;H[2][b[i+2]>>1]++;}
   const L=10,W=w-26,B=h-10,T=h-22;x.strokeStyle=css('--mu');x.lineWidth=1;[.25,.5,.75].forEach(k=>dots(x,L+W*k+.5,8,L+W*k+.5,B));dots(x,L,B+.5,L+W,B+.5);
   const m=Math.max(1,...H.map(k=>[...k.slice(1,-1)].sort((a,b)=>b-a)[2]));['#e8604f','#46b862','#5b86f0'].forEach((col,i)=>{x.strokeStyle=col;x.lineWidth=1.1;x.beginPath();for(let k=0;k<N;k++)x[k?'lineTo':'moveTo'](L+W*(k+.5)/N,B-Math.min(1.04,H[i][k]/m)*T);x.stroke();});},
  vector(c,p){const [x,w,h]=fit(c),b=p.bytes,cx=w/2,cy=h/2,R=Math.min(w,h)/2-7,n=Math.max(1,Math.floor(b.length/3/26000))*3,pt=(r,g,u)=>[cx+(-.169*r-.331*g+.5*u)/128*R*1.05,cy-(.5*r-.419*g-.081*u)/128*R*1.05];
   x.strokeStyle=css('--mu');x.lineWidth=1;x.setLineDash([1,3]);x.beginPath();x.arc(cx,cy,R,0,7);x.stroke();x.setLineDash([]);dots(x,cx+.5,cy-R,cx+.5,cy+R);dots(x,cx-R,cy+.5,cx+R,cy+.5);
   [[191,0,0],[191,191,0],[0,191,0],[0,191,191],[0,0,191],[191,0,191]].forEach(q=>{const [u,v]=pt(...q);x.strokeRect(Math.round(u)-2.5,Math.round(v)-2.5,5,5);});
   x.globalAlpha=.55;let last='';for(let i=0;i+2<b.length;i+=n){const r=b[i],g=b[i+1],u=b[i+2],[X,Y]=pt(r,g,u),k=Math.max(r,g,u,1),f=v=>70+(v/k*185|0)&~15,col=`rgb(${f(r)},${f(g)},${f(u)})`;if(col!==last)x.fillStyle=last=col;x.fillRect(X,Y,1,1);}x.globalAlpha=1;},
  wave(c,p){const [x,w,h]=fit(c),b=p.bytes,L=8,W=Math.max(8,Math.floor(w-24)),m=h/2,A=h/2-9;x.strokeStyle=css('--mu');x.lineWidth=1;dots(x,L,m+.5,L+W,m+.5);x.strokeStyle=css('--k');x.beginPath();const S=b.length/W,st=Math.max(1,Math.floor(S/180));
   for(let i=0;i<W;i+=2){let lo=255,hi=0;for(let j=Math.floor(i*S),e=Math.floor((i+1)*S);j<e;j+=st){const v=b[j];if(v<lo)lo=v;if(v>hi)hi=v;}x.moveTo(L+i+.5,m-(hi/255-.5)*2*A-.5);x.lineTo(L+i+.5,m-(lo/255-.5)*2*A+.5);}x.stroke();}
 };
 const on=new Set();
 function draw(p){const box=$('scopes'),want=LIST.filter(l=>on.has(l[0]));const key=want.map(l=>l[0]).join();if(box.dataset.k!==key){box.dataset.k=key;box.innerHTML=want.map(l=>`<figure class="${l[0]==='vector'?'sq':''}"><canvas data-s="${l[0]}"></canvas><figcaption>${l[1]}</figcaption></figure>`).join('');}
  if(!want.length||!p)return;box.querySelectorAll('canvas').forEach(c=>D[c.dataset.s](c,p));}
 return {LIST,on,draw,toggle(k){on.has(k)?on.delete(k):on.add(k);}};
})();

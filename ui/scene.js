/* The pictures that go into the camera: opened ones, the samples, and the ones the first versions drew themselves */
const Scene=(function(){
 const H=Bytes.hash;
 function grain(c,amt,seed){const x=c.getContext('2d'),im=x.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4){const n=(H(i*7+seed)-.5)*amt;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}x.putImageData(im,0,0);}
 const PAL={
  dusk:{sky:['#16203f','#5a3f6d','#d8685a','#ffc27a'],sun:'#fff0c4',far:['#4a3a5e','#33304f','#1f2239'],win:'#ffd27a',water:['#e88c68','#4a3a66','#101830'],lit:.62},
  noon:{sky:['#3d86c6','#7fb6dc','#c9e2ea','#f4f2e4'],sun:'#ffffff',far:['#8faeb8','#6d8f97','#41616b'],win:'#dcecf0',water:['#bcd9df','#4d8ea6','#1e4e68'],lit:.25},
  night:{sky:['#04060f','#0a1230','#1b2a55','#40406b'],sun:'#e8ecff',far:['#151b38','#0d1228','#070a18'],win:'#ffc55c',water:['#33406f','#0f1836','#04060e'],lit:.8}
 };
 function harbour(c,t,name){
  const P=PAL[name||'dusk'],w=c.width,h=c.height,x=c.getContext('2d'),hz=h*.6,pan=t*.22;
  let g=x.createLinearGradient(0,0,0,hz);P.sky.forEach((s,i)=>g.addColorStop(i/3,s));x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<26;i++){const cy=h*(.08+H(i+5)*.38),cx=((H(i*3+1)*1.4-pan*.3+2)%1.4-.2)*w,cw=w*(.08+H(i+9)*.22);x.globalAlpha=.10+H(i)*.14;x.fillStyle=i%3?P.sky[3]:P.sky[1];x.beginPath();x.ellipse(cx,cy,cw,h*(.004+H(i+2)*.014),0,0,7);x.fill();}
  x.globalAlpha=1;const sx=w*(.68-pan*.15),sy=h*.41;g=x.createRadialGradient(sx,sy,0,sx,sy,h*.34);g.addColorStop(0,P.sun);g.addColorStop(.13,P.sun);g.addColorStop(.16,P.sky[3]+'aa');g.addColorStop(1,P.sky[3]+'00');x.fillStyle=g;x.fillRect(0,0,w,hz);
  for(let l=0;l<2;l++){x.fillStyle=P.far[l];x.beginPath();x.moveTo(0,hz);for(let i=0;i<=60;i++){const u=i/60+pan*(.3+l*.25);x.lineTo(i/60*w,hz-h*(.09-l*.03)-h*.06*Math.sin(u*5+l*2)-h*.025*Math.sin(u*17+l)-h*.008*Math.sin(u*53));}x.lineTo(w,hz);x.fill();}
  for(let i=0;i<34;i++){const bx=((H(i*11+3)*1.5-pan*.8+3)%1.5-.25)*w,bw=w*(.022+H(i*5)*.045),bh=h*(.07+Math.pow(H(i*17+2),2.2)*.36);x.fillStyle=P.far[2];x.fillRect(bx,hz-bh,bw,bh);if(H(i+77)>.6)x.fillRect(bx+bw*.45,hz-bh-h*.05,Math.max(1,w*.002),h*.05);
   const nx=Math.max(2,Math.round(bw/(w*.0085))),ny=Math.round(bh/(h*.021));for(let a=0;a<nx;a++)for(let b=1;b<ny;b++)if(H(i*991+a*31+b*7)<P.lit*.62){x.fillStyle=H(a+b*9+i)>.82?'#8fd6ff':P.win;x.globalAlpha=.45+H(a*b+i)*.55;x.fillRect(bx+(a+.28)*bw/nx,hz-bh+b*h*.021,bw/nx*.5,h*.009);}x.globalAlpha=1;}
  // water: actual mirror of the skyline, broken into ripples
  g=x.createLinearGradient(0,hz,0,h);P.water.forEach((s,i)=>g.addColorStop(i/2,s));x.fillStyle=g;x.fillRect(0,hz,w,h-hz);
  x.globalAlpha=.5;for(let y=0;y<h-hz;y+=2){const s=hz-y*1.35;if(s<0)break;const off=Math.sin(y*.21+t*9)*(1+y*.045)+Math.sin(y*.047+t*5)*3;x.drawImage(c,0,s,w,2,off,hz+y,w,2);}x.globalAlpha=1;
  for(let i=0;i<150;i++){const y=hz+Math.pow(H(i*3+8),1.6)*(h-hz),k=(y-hz)/(h-hz);x.globalAlpha=.14+.3*H(i);x.fillStyle=i%4?P.sky[3]:P.far[2];x.fillRect(((H(i*13)+t*.05*k)%1)*w,y,w*(.01+k*.08*H(i+4)),Math.max(1,h*.003*(1+k)));}x.globalAlpha=1;
  const boat=(bx,by,s,col)=>{x.save();x.translate(bx,by+Math.sin(t*7+bx)*s*.03);x.scale(s,s);x.fillStyle=col;x.beginPath();x.moveTo(-1,0);x.lineTo(1.1,0);x.lineTo(.8,.32);x.lineTo(-.75,.32);x.fill();x.fillStyle='#f3efe4';x.fillRect(-.45,-.42,.62,.42);x.fillStyle='#1c2336';x.fillRect(-.36,-.31,.18,.14);x.fillRect(-.1,-.31,.18,.14);x.fillStyle=col;x.fillRect(.32,-1.35,.045,1.35);x.fillStyle='#fffaf0';x.beginPath();x.moveTo(.4,-1.3);x.lineTo(1.02,-.12);x.lineTo(.4,-.12);x.fill();x.fillStyle=P.win;x.fillRect(.31,-1.43,.07,.07);x.restore();};
  boat(w*(.16+t*.5),h*.75,h*.105,'#c9402f');boat(w*(.86-t*.24),h*.69,h*.055,'#2f7f87');
  x.fillStyle='#0b0d15';x.fillRect(0,h*.945,w,h*.055);for(let i=0;i<9;i++){const px=((i/8.2-pan*1.4+2)%1.09)*w;x.fillRect(px,h*.86,w*.007,h*.1);}x.fillRect(0,h*.865,w,h*.007);
 }
 function garden(c,t){
  const w=c.width,h=c.height,x=c.getContext('2d');let g=x.createLinearGradient(0,0,w*.3,h);g.addColorStop(0,'#0e3a3a');g.addColorStop(.5,'#1d5a3a');g.addColorStop(1,'#0a2118');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){const r=h*(.03+H(i*3)*.09);x.globalAlpha=.10+H(i)*.2;x.fillStyle=['#ffe27a','#8fe0b0','#ff8f6b','#d5f0ff'][i%4];x.beginPath();x.arc(((H(i*7)+t*.12)%1)*w,H(i*5+1)*h*.8,r,0,7);x.fill();}x.globalAlpha=1;
  const cols=[['#ff5a36','#ffb02e'],['#ff7fb0','#ffe3ec'],['#ffd23a','#ff8a1f'],['#7a5cff','#d3c7ff'],['#f5f1e8','#ffd86b']];
  const F=[];for(let i=0;i<21;i++)F.push({x:H(i*19+2),y:.24+H(i*23+7)*.72,r:.055+H(i*29)*.10,c:cols[Math.floor(H(i*31)*5)],s:i});F.sort((a,b)=>a.r-b.r);
  for(const f of F){const sway=Math.sin(t*6+f.s)*.02+t*.16*(f.r*6),fx=((f.x+sway)%1.1)*w,fy=(f.y-t*.10*f.r*5)*h,r=f.r*h*(1+t*.25);
   x.strokeStyle='#2f7a3c';x.lineWidth=r*.09;x.beginPath();x.moveTo(fx,fy);x.quadraticCurveTo(fx+r*.4,fy+r*2,fx-r*.1,h*1.05);x.stroke();
   const n=9+Math.floor(H(f.s+3)*8);for(let ring=0;ring<2;ring++)for(let k=0;k<n;k++){x.save();x.translate(fx,fy);x.rotate(k/n*6.2832+ring*.2+f.s+t*.8);const gg=x.createLinearGradient(0,0,r*1.1,0);gg.addColorStop(0,f.c[1]);gg.addColorStop(1,f.c[0]);x.fillStyle=gg;x.beginPath();x.ellipse(r*(.62-ring*.2),0,r*(.52-ring*.13),r*.2,0,0,7);x.fill();x.strokeStyle='rgba(20,0,20,.25)';x.lineWidth=Math.max(.6,r*.012);x.stroke();x.restore();}
   x.fillStyle='#4a2810';x.beginPath();x.arc(fx,fy,r*.24,0,7);x.fill();for(let k=0;k<22;k++){const a=k*2.4,q=r*.045*Math.sqrt(k);x.fillStyle=k%2?'#ffcf4a':'#8a4a18';x.fillRect(fx+Math.cos(a)*q,fy+Math.sin(a)*q,Math.max(1,r*.03),Math.max(1,r*.03));}}
 }
 const mk=(w,h)=>{if(typeof document==='undefined')return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const draw=(w,h,...a)=>{const c=mk(w,h),x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';/* a sensor knows no transparency: what is see-through lies on white */x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(...a,0,0,w,h);return c;};
 function rgbOf(c){const w=c.width,h=c.height,o=new Uint8Array(w*h*3),x=c.getContext('2d');/* in strips, so a large picture is never there twice */for(let y=0,k=0;y<h;y+=512){const d=x.getImageData(0,y,w,Math.min(512,h-y)).data;for(let i=0;i<d.length;i+=4,k+=3){o[k]=d[i];o[k+1]=d[i+1];o[k+2]=d[i+2];}}return {kind:'rgb',bytes:o,width:w,height:h,order:'interleaved'};}
 /* A picture: W0 x H0 is its own size. The window and the previews work with base, a copy of at most 1600 pixels.
    Only the worker that computes the exact result opens the file again, in full size */
 const SMALL=1600,PIC={harbour,garden,/* the test clip: a pan over the harbour, then a cut to the garden */film(c,t){t<.5?harbour(c,t*1.8,'dusk'):garden(c,t*2-1);}};let uid=0;
 /* Where the chip puts its full pictures: every now and then, and wherever a new scene begins. The clip is shown in 48 fields */
 function reel(F,cuts){const N=Math.min(48,F),at=i=>Math.floor(i*F/N),every=F>240?4:12,slot=Array.from({length:N},(_,i)=>({f:at(i),key:i%every===0}));for(const c of cuts||[]){if(c<1||c>=F)continue;let i=Math.min(N-1,Math.floor(c*N/F));while(i<N-1&&at(i+1)<=c)i++;while(at(i)>c)i--;if(i===0||slot[i].cut)i=Math.min(N-1,i+1);if(!slot[i].cut)slot[i]={f:c,key:true,cut:true};}return {slot,keys:slot.filter(s=>s.key).map(s=>s.f)};}
 /* Frames of a clip, as the Mac reads them. Those already seen are remembered, and the next one is asked for early */
 const room={bytes:14e7};
 function reading(m){const seen=new Map();let sum=0,last='';const get=(w,h,f)=>{const k=w+'x'+h+'/'+f;let p=seen.get(k);if(p){seen.delete(k);seen.set(k,p);return p;}
   p=(async()=>{const r=await fetch(`/frame/${self.name||'window'}/${m.src}/${w}/${h}/${f}`);if(!r.ok)throw Error(await r.text());return {kind:'rgb',bytes:new Uint8Array(await r.arrayBuffer()),width:w,height:h,order:'interleaved'};})();p.size=w*h*3;p.catch(()=>{if(seen.delete(k))sum-=p.size;});seen.set(k,p);sum+=p.size;for(const [q,o] of seen){if(sum<=room.bytes||seen.size<4)break;seen.delete(q);sum-=o.size;}return p;};
  return async(w,h,f)=>{const p=get(w,h,f);if(last===w+'x'+(f-1)&&f+1<m.frames)get(w,h,f+1);last=w+'x'+f;return p;};}
 function item(d){const m={frames:1,kind:'photo',id:'m'+(++uid),...d},made=new Map();
  m.canvas=(w,h,f=0)=>{const k=w+'x'+h+(f?'/'+f:'');let c=made.get(k);if(c)return c;if(m.gen){c=mk(w,h);PIC[m.gen[0]](c,m.frames>1?f/m.frames:m.gen[1],m.gen[2]);grain(c,15,3+f);}else c=draw(w,h,m.base);if(made.size>(m.frames>1?60:5))made.delete(made.keys().next().value);made.set(k,c);return c;};
  m.small=k=>m.canvas(Math.max(8,Math.round(m.w*k)),Math.max(8,Math.round(m.h*k)));
  const s=m.gen?1:Math.min(1,SMALL/Math.max(m.W0,m.H0));m.w=Math.round(m.W0*s);m.h=Math.round(m.H0*s);
  m.parcel=async()=>({id:m.id,name:m.name,W0:m.W0,H0:m.H0,gen:m.gen,file:m.file,kind:m.kind,frames:m.frames,fps:m.fps,src:m.src,base:m.base&&await createImageBitmap(m.base)});
  /* the pixels at a given size. At full size nothing is resampled, a few pixels at the edge may fall away */
  const film=m.src&&reading(m);let last=null;m.at=async(w,h,f=0)=>{if(film)return film(w,h,f);const k=w+'x'+h+'/'+f;if(last&&last.k===k)return last.p;let p;
   if(m.gen||w<=m.w&&h<=m.h||!m.file)p=rgbOf(m.canvas(w,h,f));
   else{let b=null;try{b=await createImageBitmap(m.file);}catch(e){}const W=m.W0-w,H=m.H0-h,c=!b?m.canvas(w,h):W>=0&&H>=0&&W<16&&H<16?draw(w,h,b,W>>1,H>>1,w,h):draw(w,h,b);b&&b.close();p=rgbOf(c);c.width=c.height=0;made.clear();}
   last={k,p};return p;};
  return m;}
 const photo=(name,...gen)=>item({name,gen,W0:900,H0:600});
 /* The pictures of the first versions, drawn by the app. They are no longer in the folder, but projects made with them still open */
 const series=()=>[['001_dusk.jpg','harbour',.12,'dusk'],['002_noon.jpg','harbour',.45,'noon'],['003_garden.jpg','garden',.2],['004_night.jpg','harbour',.7,'night'],['005_garden.jpg','garden',.75]].map(l=>photo(...l));
 const clip=()=>item({name:'harbour-garden.mov',kind:'clip',gen:['film'],W0:900,H0:600,frames:48,fps:12,step:[1,12],cuts:[24]});
 /* opens a file: its size and the small copy */
 async function peek(file){const b=await createImageBitmap(file),k=Math.min(1,SMALL/Math.max(b.width,b.height)),r={W0:b.width,H0:b.height,base:draw(Math.round(b.width*k),Math.round(b.height*k),b)};b.close();return r;}
 return {item,series,clip,reel,peek,mk,rgbOf,room};
})();

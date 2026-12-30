/* What each part does to the bytes, one function per part. Damage comes from a seed, so it stays where it is.
   q holds the faults and settings, q.wires the signals plugged in, q.keep tables that all passes over a large picture share. */
const Faults=(function(){
 const {TAU,clamp,mod,b8,hash}=Bytes,any=o=>Object.values(o||{}).some(Boolean);
 /* a signal at every sample, worked out once for all passes. ports: which sockets count */
 function tap(q,port,n){const l=(q.wires||[]).filter(a=>a.port===port);if(!l.length)return null;const K=q.keep||(q.keep={}),k='tap '+port+n;if(K[k])return K[k];
  const o=K[k]=new Float64Array(n);for(const a of l)for(let i=0;i<n;i++)o[i]+=a.sample(i,n);if(l.length>1)for(let i=0;i<n;i++)o[i]=clamp(o[i],-2,2);return o;}
 const table=(q,k,make)=>{const K=q.keep||(q.keep={});return K[k]||(K[k]=make());};

 // ---------- sensor
 /* bond wires: what each colour is read from, and signals that shift the readout */
 function wires(p,q){const R=q.routes||[0,1,2,4],cut=q.cut||[];if(R.every((v,i)=>v===[0,1,2,4][i])&&!cut.some(Boolean)&&!(q.wires||[]).length)return p;
  const w=p.width,h=p.height,n=w*h,a=p.bytes,o=new Uint8Array(n*3),sig=(i,s)=>s===3?(i%2?255:0):s===4?(i&255):a[i*3+s];
  const clk=tap(q,'clock',n),rd=tap(q,'readout',n*3),chg=tap(q,'charge',n),W=['wireR','wireG','wireB'].map(k=>tap(q,k,n)),row=cut[3]?null:tap(q,'wireADDR',n);
  if(!cut[3]&&R[3]===4&&!(q.wires||[]).length){for(let c=0;c<3;c++){const s=R[c];if(cut[c])continue;if(s<3)for(let i=c,j=s,e=n*3;i<e;i+=3,j+=3)o[i]=a[j];else for(let i=0;i<n;i++)o[i*3+c]=sig(i,s);}return {...p,bytes:o};}
  for(let i=0;i<n;i++){let ad=i;if(cut[3])ad=0;else if(R[3]===3)ad=mod(i*2,n);else if(R[3]!==4)ad=mod(i+sig(i,R[3])-128,n);
   if(clk)ad=mod(ad+Math.round(clk[i]*w*.12),n);if(row)ad=mod(ad+Math.round(row[i]*h*.25)*w,n);const e=chg?chg[i]*66:0;
   for(let c=0;c<3;c++){let v=cut[c]?0:sig(ad,R[c]);const m=W[c];if(m)v*=1+m[i];o[i*3+c]=m||rd||chg?b8(v+(rd?rd[i*3+c]*100:0)+e):v;}}
  return {...p,bytes:o};}
 /* the spot the damage really hits: a little beside the place that was touched */
 const spot=(m,seed)=>{const s=(m.seed^seed)|0,r=k=>hash(s+Math.imul(k+1,0x9e3779b1));return [m.x+(r(20)-.5)*.018,m.y+(r(21)-.5)*.018];};
 /* broken wells, rows and columns. cell: how many pixels of this sensor make one of the usual size */
 function wells(p,q,cell=1){if(!(q.faults||[]).length)return p;const w=p.width,h=p.height,o=new Uint8Array(p.bytes);
  for(const f of q.faults){const seed=((f.seed|0)^(q.seed|0))|0,r=k=>hash(seed+Math.imul(k+1,0x9e3779b1)),cx=clamp(Math.round(f.x*(w-1)+(r(20)-.5)*Math.max(1,w*.018)),0,w-1),cy=clamp(Math.round(f.y*(h-1)+(r(21)-.5)*Math.max(1,h*.018)),0,h-1);
   const kind=f.kind,ch=Math.floor(r(9)*3),mode=Math.floor(r(14)*3),amount=.3+r(7)*.7;let rx=Math.max(1,Math.round(w*(.002+r(3)*.035))),ry=Math.max(1,Math.round(h*(.002+r(4)*.035)));
   const area=(x0,y0,x1,y1,fn)=>{for(let y=Math.max(0,y0);y<=Math.min(h-1,y1);y++)for(let x=Math.max(0,x0);x<=Math.min(w-1,x1);x++)fn(x,y,(y*w+x)*3);};
   if(kind==='dead'||kind==='stuck'){rx=Math.max(1,Math.min(16*cell,Math.round(w*(.0001+r(3)*.007))));ry=Math.max(1,Math.min(16*cell,Math.round(h*(.0001+r(4)*.007))));
    area(cx-rx,cy-ry,cx+rx,cy+ry,(x,y,i)=>{const d=((x-cx)/rx)**2+((y-cy)/ry)**2;if(d>1||((x!==cx||y!==cy)&&hash(seed+x+y*w)>1-d*.7))return;for(let c=0;c<3;c++)if(kind==='dead'||c===ch||r(8)>.7)o[i+c]=kind==='dead'?0:255;});
   }else if(kind==='row'||kind==='column'){const row=kind==='row',L=row?w:h,th=Math.max(1,Math.round((row?h:w)*(.001+r(5)*.045))),len=Math.max(1,Math.round(L*(.28+r(1)*.72))),start=clamp((row?cx:cy)-Math.floor(len*r(2)),0,Math.max(0,L-len)),lo=Math.max(0,(row?cy:cx)-Math.floor(th/2)),hi=Math.min((row?h:w)-1,lo+th-1);
    for(let l=lo;l<=hi;l++)for(let j=start;j<start+len;j++){if(hash(seed+Math.floor(j/Math.max(1,L*.04))+Math.imul(cell>1?lo+Math.floor((l-lo)/cell):l,347))<r(6)*.3)continue;const i=((row?l:j)*w+(row?j:l))*3;for(let c=0;c<3;c++)if(mode!==2||c===ch)o[i+c]=mode===0?0:mode===1?255:o[i+c]^Math.floor(255*amount);}
   }else if(kind==='clock'){const y0=clamp(cy-Math.floor(h*r(4)*.15),0,h-1),y1=Math.min(h-1,y0+Math.max(1,Math.round(h*(.03+r(5)*.6)))),st=Math.max(1,Math.round(w*(.001+r(8)*.07))),hold=r(6)>.5,b=o.slice(y0*w*3,(y1+1)*w*3);
    const div=Math.max(1,Math.round((1+r(3)*6)*cell));area(0,y0,w-1,y1,(x,y,i)=>{const j=((y-y0)*w+(hold?Math.floor(x/st)*st:mod(x+st*Math.floor((y-y0)/div),w)))*3;o[i]=b[j];o[i+1]=b[j+1];o[i+2]=b[j+2];});
   }else if(kind==='readout'){const y0=clamp(cy-Math.floor(h*r(4)*.1),0,h-1),y1=Math.min(h-1,y0+Math.max(1,Math.floor(h*(.06+r(5)*.65)))),st=Math.max(1,Math.floor(h*(.005+r(8)*.11))),b=new Uint8Array(o),k=r(7)>.5?-1:2;
    for(let y=y0;y<=y1;y++){const j=mod(y0+(y-y0)*k+st,h)*w*3;o.set(b.subarray(j,j+w*3),y*w*3);}
   }else if(kind==='cfa'){const big=r(8)>.6;rx=big?w:Math.max(1,Math.round(w*(.08+r(3)*.45)));ry=big?h:Math.max(1,Math.round(h*(.08+r(4)*.45)));const from=[0,1,1,2],to=[10,11,12,13].map(k=>Math.floor(r(k)*3));if(to.every((c,i)=>c===from[i]))to[0]=2;
    area(cx-rx,cy-ry,cx+rx,cy+ry,(x,y,i)=>{const k=(y%2)*2+x%2;if(to[k]!==from[k])o[i+from[k]]=o[i+to[k]];});
   }else if(kind==='leak'||kind==='bloom'||kind==='residue'){const down=r(6)>.2,X=kind==='bloom'?Math.max(1,Math.floor(w*(.025+r(4)*.2))):Math.max(2,rx*4),Y=kind==='bloom'?Math.max(2,Math.floor(h*(.1+r(3)*.6))):Math.max(2,ry*4),b=new Uint8Array(o),st=Math.max(1,Math.round((down?h:w)*(.002+r(7)*.08)));
    area(cx-X,cy-Y,cx+X,cy+Y,(x,y,i)=>{const mix=clamp((1-Math.max(Math.abs(x-cx)/X,Math.abs(y-cy)/Y))*amount,0,1);if(mix<.02)return;const s=kind==='residue'?(Math.max(0,y-st*2)*w+x)*3:down?(Math.max(0,y-st)*w+x)*3:(y*w+Math.max(0,x-st))*3;
     for(let c=0;c<3;c++){const v=b[i+c],m=b[s+c];o[i+c]=b8(kind==='bloom'?v+Math.max(0,m-150)*mix*1.6:v*(1-mix)+m*mix);}});}}
  return {...p,bytes:o};}

 function clock(p,q){const F=q.faults||{},f=(q.frequency??100)/100,ph=q.phase||0,M=(q.wires||[]).length;if(f===1&&!ph&&!any(F)&&!M)return p;
  const a=p.bytes,w=p.width,h=p.height,n=a.length,seed=q.seed|0,o=new Uint8Array(n),fm=tap(q,'frequency',n),pm=tap(q,'phase',n),X=new Int32Array(w),st=F.pulses?Math.max(1,F.pulses*2):0;
  for(let y=0;y<h;y++){const drift=(hash(seed+y*13)-.5)*((F.crystal||0)*w*.015+(F.stability||0)*w*.03),sync=(F.sync||0)*Math.floor(hash(seed+Math.floor(y/8))*w*.04),r=y*w*3;
   for(let x=0,i=r;x<w;x++,i+=3){let v=Math.floor(x*Math.max(.1,f+(fm?fm[i]:0)*.2)+ph*w/360+drift+sync+(pm?pm[i]*w*.1:0));if(st)v=Math.floor(v/st)*st;const j=r+mod(v,w)*3;o[i]=a[j];o[i+1]=a[j+1];o[i+2]=a[j+2];}}
  return {...p,bytes:o};}

 // ---------- samples
 function measure(a,o,n,G,R,B,L,T){for(let i=0;i<n;i++){const l=L[i];let v=(a[i]*G[i]+B[i])/R[i];v=v<0?0:v>255?255:v;o[i]=T[(v/255*l+.5|0)/l*255+.5|0];}}
 function adc(p,q){const F=q.faults||{},bits=clamp(Math.round(q.bits??8),1,12),gain=(q.gain??100)/100,ref0=(q.reference??100)/100,black=q.black??0;
  if(bits===8&&gain===1&&ref0===1&&!black&&!any(F)&&!(q.wires||[]).length)return p;
  const a=p.bytes,n=a.length,o=new Uint8Array(n),seed=q.seed|0,gm=tap(q,'gain',n),rm=tap(q,'reference',n),bm=tap(q,'black',n),sm=tap(q,'bits',n);
  const steps=b=>{const L=[];for(let k=0;k<=12;k++)L.push(2**k-1);return L[b];};
  const code=v=>F.codes&&hash(seed+v*173)<Math.min(.8,.11*F.codes)?b8(v+(hash(seed+v*19)>.5?1:-1)*Math.min(120,12*F.codes)):v;
  /* what a voltage becomes, as a table for all values that share gain, reference and black level */
  const ladder=(k)=>{let g=gain,ref=Math.max(.08,ref0),off=black,b=bits;const i=k*512;if(F.reference)ref*=Math.max(.15,1+(hash(seed+Math.floor(i/2048))-.5)*Math.min(1.6,F.reference*.35));if(F.gain)g*=1+.15*F.gain*(hash(seed+k+37)-.3);if(F.black)off+=(hash(seed+Math.floor(i/4096)+73)-.5)*Math.min(175,35*F.black);if(F.bits)b=Math.max(1,b-F.bits);
   const L=steps(b),t=new Uint8Array(256);for(let v=0;v<256;v++)t[v]=code(b8(Math.round(clamp((v*g+off)/ref,0,255)/255*L)/L*255));return t;};
  if(gm||rm||bm||sm){const T=table(q,'code',()=>Uint8Array.from({length:256},(_,v)=>code(v))),[G,R,B,L]=table(q,'moving',()=>{const t=[0,0,0,0].map(()=>new Float64Array(n));
    for(let i=0;i<n;i++){let g=gain+(gm?gm[i]:0)*.9,ref=Math.max(.08,ref0+(rm?rm[i]:0)*.7),off=black+(bm?bm[i]:0)*100,b=sm?clamp(bits+Math.round(sm[i]*4),1,12):bits;
     if(F.reference)ref*=Math.max(.15,1+(hash(seed+Math.floor(i/2048))-.5)*Math.min(1.6,F.reference*.35));if(F.gain)g*=1+.15*F.gain*(hash(seed+Math.floor(i/512)+37)-.3);if(F.black)off+=(hash(seed+Math.floor(i/4096)+73)-.5)*Math.min(175,35*F.black);if(F.bits)b=Math.max(1,b-F.bits);t[0][i]=g;t[1][i]=ref;t[2][i]=off;t[3][i]=(1<<b)-1;}return t;});
   measure(a,o,n,G,R,B,L,T);
  }else if(F.reference||F.gain||F.black){const T=table(q,'ladders',()=>Array.from({length:Math.ceil(n/512)},(_,k)=>ladder(k)));for(let k=0,i=0;i<n;k++){const t=T[k],e=Math.min(n,i+512);for(;i<e;i++)o[i]=t[a[i]];}}
  else{const t=table(q,'ladder',()=>ladder(0));for(let i=0;i<n;i++)o[i]=t[a[i]];}
  const N=F.noise?table(q,'noise',()=>{const A=Math.min(255,18*F.noise),t=new Int16Array(n);for(let i=0;i<n;i++)t[i]=Math.round((hash(seed+i*31)-.5)*A);return t;}):null;
  /* a value that sticks is the last one that was written, noise and all */
  if(F.hold){const per=Math.max(2,Math.round(30/F.hold)),st=Math.min(12,F.hold*2,per-1);for(let i=0;i<n;i++){let v=i&&i%per<st?o[i-1]:o[i];if(N){v+=N[i];v=v<0?0:v>255?255:v;}o[i]=v;}}
  else if(N)for(let i=0;i<n;i++){const v=o[i]+N[i];o[i]=v<0?0:v>255?255:v;}
  return {...p,bytes:o};}
 /* eight lines. lag: how many values later a line arrives. step: how far apart two values of one colour lie */
 function bus(p,q){const opens=q.opens||[],shorts=q.shorts||[],seed=q.seed|0,n=p.bytes.length,late=[],from=q.from&&q.from.some((v,b)=>v!==b)?q.from:null;let a=p.bytes;
  for(let b=0;b<8;b++){const d=(q.lag||[])[b]||0,t=tap(q,'lag'+b,n);if(d||t)late.push([1<<b,d,t]);}
  if(!opens.some(Boolean)&&!shorts.length&&!(q.wires||[]).length&&!late.length&&!from)return p;
  /* lines that were plugged in elsewhere: each bit goes out with the worth of the place it arrives at */
  if(from){const T=Uint8Array.from({length:256},(_,v)=>from.reduce((s,k,b)=>s|(v>>k&1)<<b,0));a=a.map(v=>T[v]);}
  const o=new Uint8Array(a),step=q.step||3;
  for(const [m,d,t] of late)for(let i=0;i<n;i++){const j=i-(t?Math.max(0,Math.round(d+t[i]*q.swing)):d)*step;o[i]=o[i]&~m|(j>=0?a[j]&m:0);}
  let mask=255;opens.forEach((v,b)=>{if(v)mask&=~(1<<b);});if(mask<255)for(let i=0;i<n;i++)o[i]&=mask;
  shorts.forEach((s,k)=>{const A=1<<s.a,B=1<<s.b,S=seed+(s.seed|0),T=table(q,'short'+k,()=>{const t=new Uint8Array(n);for(let i=0;i<n;i++)t[i]=hash(S+i)<.8?1:0;return t;});for(let i=0;i<n;i++)if(T[i]){const v=o[i];o[i]=v&A?v|B:v&~B;}});
  const all=tap(q,'bit',n);if(all)for(let i=0;i<n;i++)o[i]^=b8(Math.abs(all[i])*255);
  for(let b=0;b<8;b++){const t=tap(q,'bit'+b,n);if(t)for(let i=0;i<n;i++)if(t[i]>0)o[i]^=1<<b;}
  return {...p,bytes:o};}
 /* contacts that open and close: q.lines, new with every exposure */
 function flaky(p,q){const o=new Uint8Array(p.bytes),n=o.length,blk=Math.max(96,Math.floor(n/90));for(let b=0;b*blk<n;b++){let m=0;for(const l of q.lines)if(hash(q.seed+b*31+l*7)<.4)m^=1<<l;if(m)for(let i=b*blk,e=Math.min(n,i+blk);i<e;i++)o[i]^=m;}return {...p,bytes:o};}
 function buffer(p,q,other){const F=q.faults||{},a=p.bytes,n=a.length,seed=q.seed|0;if(!any(F)&&!(q.wires||[]).length)return p;const o=new Uint8Array(a),b=other&&other.bytes.length?other.bytes:null,m=tap(q,'write',n);
  const size=Math.max(3,Math.floor(n/Math.max(8,160/(1+(F.write||0)+(F.residual||0))))),cut=Math.min(.74,((F.write||0)+(F.residual||0))*.13);
  for(let s=0,k=0;s<n;s+=size,k++)if(hash(seed+k*177)<cut+Math.max(0,m?m[s]:0)*.4)for(let i=s,e=Math.min(n,s+size);i<e;i++)o[i]=b?b[i%b.length]:F.residual?a[mod(i-size*3,n)]:0;
  if(F.overflow){const cap=Math.max(3,Math.floor(n/(1+Math.min(5,F.overflow)*.55)));for(let i=0;i<n-cap;i++)o[i]=o[(i+cap)%n];}
  return {...p,bytes:o};}

 // ---------- picture
 const blocks=(a,o,w,h,c,blk)=>{for(let y=0,j=c;y<h;y++){const R=Math.floor(y/blk)*blk*w;for(let x=0;x<w;x++,j+=3)o[j]=a[(R+x-x%blk)*3+c];}};
 const weigh=(a,o,c,[A,B,C],sm,tone)=>{for(let j=0,n=a.length;j<n;j+=3){const v=A[a[j]]+B[a[j+1]]+C[a[j+2]];o[j+c]=tone[b8(sm?v+sm[j]*55:v)];}};
 const pull=(a,o,w,h,c,off,sm,tone)=>{for(let y=0,j=0;y<h;y++){const ny=clamp(y+(c===2?off:0),0,h-1)*w;for(let x=0;x<w;x++,j+=3){let v=a[j+c];if(off)v=(v+a[(ny+clamp(x+(c===1?-off:off),0,w-1))*3+(c+(x+y)%2)%3])/2;o[j+c]=tone[b8(sm?v+sm[j]*55:v)];}}};
 function processor(p,q){const F=q.faults||{},mat=q.matrix||[],has=v=>v!==undefined&&v!==null;if(!any(F)&&!mat.some(has)&&!(q.wires||[]).length)return p;
  const a=p.bytes,o=new Uint8Array(a.length),w=p.width,h=p.height,seed=q.seed|0,sm=tap(q,'color',a.length);
  const tone=Uint8Array.from({length:256},(_,v)=>F.tone&&hash(seed+v*173)<Math.min(.65,F.tone*.1)?b8(v+(hash(seed+v*17)-.5)*100):v),blk=F.chroma?1+Math.min(8,F.chroma*2):0;
  for(let c=0;c<3;c++){const off=F.demosaic?1+Math.floor(hash(seed+c*73)*Math.min(8,F.demosaic*2)):0,M=[0,1,2].some(k=>has(mat[c*3+k]))?[0,1,2].map(k=>mat[c*3+k]??(c===k?100:0)):null;
   if(blk&&c!==1)blocks(a,o,w,h,c,blk);else if(M)weigh(a,o,c,M.map(m=>Float64Array.from({length:256},(_,v)=>v*m/100)),sm,tone);else pull(a,o,w,h,c,off,sm,tone);}
  return {...p,bytes:o};}

 // ---------- file. scale: how many times more bytes a row in the file of a larger sensor takes. Its pages and blocks grow with it
 function flash(p,q,scale=1){const o=new Uint8Array(p.bytes),n=o.length,seed=q.seed|0;if(!n)return p;
  for(const f of q.faults||[]){const r=k=>hash((f.seed|0)^seed^Math.imul(k+1,7919)),size=Math.max(1,Math.min(n,Math.floor(8+r(2)*Math.min(n*.025,65536*scale)))),at=clamp(Math.floor((f.x??r(1))*n),0,n-size);
   if(f.kind==='erase')o.fill(255,at,at+size);else if(f.kind==='bad')for(let i=at;i<at+size;i++)o[i]=r(i)>.5?0:255;else for(let i=at;i<at+size;i++)if(r(i+17)<(f.kind==='wear'?.12:.36))o[i]^=1<<Math.min(7,Math.floor(r(i+217)*8));}
  return {...p,bytes:o};}
 /* the voltage drops while the file is written: some pages stay empty, now and then the header too */
 function power(p,q,scale=1){const o=new Uint8Array(p.bytes),pg=512*scale,pages=Math.ceil(o.length/pg);for(let i=0;i<2*q.power;i++){const k=2+Math.floor((.72+.28*hash(q.seed+i*7))*(pages-3));o.fill(255,k*pg,Math.min(o.length,k*pg+90*scale));}if(hash(q.seed+99)<.16)o.fill(255,0,512);return {...p,bytes:o};}
 /* the blocks with the header are kept twice, like in a real one, so a bad controller never costs the whole picture */
 function controller(p,q,scale=1){const F=q.faults||{},a=p.bytes,o=new Uint8Array(a),n=a.length,seed=q.seed|0,bs=512*scale,blocks=Math.ceil(n/bs);
  for(let k=Math.ceil(700/bs);k<blocks;k++){let v=k;const rx=hash(seed+k*173);if(F.address&&rx<Math.min(.75,F.address*.14))v=Math.floor(hash(seed+k+79)*blocks)%blocks;if(F.sequence&&rx<Math.min(.9,F.sequence*.12))v=Math.max(0,k-1-F.sequence);const e=Math.min(n,(k+1)*bs);
   if(v!==k)for(let j=0;k*bs+j<e;j++)o[k*bs+j]=a[(v*bs+j)%n];if(F.write&&rx<Math.min(.7,F.write*.17))o.fill(255,k*bs,e);
   if(F.ecc||F.bad){const pr=Math.min(.4,(F.ecc||0)*.0004+(F.bad||0)*.0015)/scale;for(let j=k*bs;j<e;j++)if(hash(seed+j*23)<pr)o[j]^=1<<Math.min(7,Math.floor(hash(seed+j*29)*8));}}
  return {...p,bytes:o};}
 /* a real FAT16 card in memory: boot sector, two tables, directory, clusters. The table is damaged, then the file is read back */
 function fat(p,q,other){const A=p.bytes,B=other?other.bytes:new Uint8Array(0),CS=1024,uA=Math.max(1,Math.ceil(A.length/CS)),uB=Math.ceil(B.length/CS),count=Math.max(4090,uA+uB+16);if(count>60000)throw Error('The file is too large for the card.');
  const fs=Math.ceil((count+2)*2/512),ds=1+2*fs+4,total=ds+count*2,vol=new Uint8Array(total*512),dv=new DataView(vol.buffer),t0=512,t1=(1+fs)*512,root=(1+2*fs)*512,data=ds*512,w16=(o,v)=>dv.setUint16(o,v,true),w32=(o,v)=>dv.setUint32(o,v,true),str=(o,s)=>{for(let i=0;i<s.length;i++)vol[o+i]=s.charCodeAt(i);};
  vol.set([0xeb,0x3c,0x90]);str(3,'DATABAND');w16(11,512);vol[13]=2;w16(14,1);vol[16]=2;w16(17,64);if(total<65536)w16(19,total);else w32(32,total);vol[21]=0xf8;w16(22,fs);w16(24,32);w16(26,64);vol[36]=0x80;vol[38]=0x29;w32(39,0x200004);str(43,'DATABAND   ');str(54,'FAT16   ');vol[510]=0x55;vol[511]=0xaa;
  const set=(c,v)=>{w16(t0+c*2,v);w16(t1+c*2,v);};set(0,0xfff8);set(1,0xffff);const file=(at,name,b,first,num)=>{str(root+at,name);vol[root+at+11]=0x20;w16(root+at+26,first);w32(root+at+28,b.length);for(let i=0;i<num;i++)set(first+i,i===num-1?0xffff:first+i+1);vol.set(b,data+(first-2)*CS);};
  file(0,'SOURCE  JPG',A,2,uA);if(uB)file(32,'OTHER   JPG',B,2+uA,uB);
  for(const f of q.faults||[]){const c=2+Math.min(uA-1,Math.max(0,Math.floor((f.x??.5)*uA))),to=2+Math.min(uA-1,Math.floor((f.to??.75)*uA));if(f.kind==='end')set(c,0xffff);else if(f.kind==='link'||f.kind==='jump')set(c,to);else if(f.kind==='cross')set(c,uB?2+uA+Math.min(uB-1,Math.floor((f.to??0)*uB)):to);else if(f.kind==='loop')set(c,2);else if(f.kind==='size')w32(root+28,Math.max(0,Math.min(count*CS,Math.floor(A.length*(f.factor??.5)))));}
  const size=dv.getUint32(root+28,true),out=new Uint8Array(Math.min(size,count*CS)),seen=new Set();let c=dv.getUint16(root+26,true),n=0;while(c>=2&&c<count+2&&n<size&&!seen.has(c)){seen.add(c);const at=data+(c-2)*CS,k=Math.min(CS,size-n);out.set(vol.subarray(at,at+k),n);n+=k;c=dv.getUint16(t0+c*2,true);}
  return {...p,bytes:out.slice(0,n)};}

 // ---------- sound: the bytes as samples between -1 and 1, 44100 a second
 const RATE=44100;
 /* Each effect fills o, the finished samples, from a, the ones that come in. x is the clean sample, m how much of the effect
    is mixed in, d the rest. Echoes read from o, so they hear themselves. Small functions of their own, because that is faster */
 const cut1=v=>v<-1?-1:v>1?1:v;
 const FX={
  delay(a,o,n,m,d,q){const t=Math.max(1,Math.round((q.ms||40)*RATE/1000)),f=(q.feedback??40)/100;
   /* Wobble: the echo comes up to 8 ms later and back again, 0.6 times a second. With hardly any time it is what the Flanger did */
   if(q.wobble>0){const T=table(q,'wobble',()=>{const s=new Int32Array(n),p=q.wobble/100;for(let i=0;i<n;i++)s[i]=t+Math.round(RATE*.008*p*(.5+.5*Math.sin(TAU*.6*i/RATE)));return s;});for(let i=0;i<n;i++){const x=a[i],w=T[i];o[i]=cut1(x*d+(x+(i>=w?o[i-w]:0)*f)*m);}return;}
   for(let i=0;i<n;i++){const x=a[i];o[i]=cut1(x*d+(x+(i>=t?o[i-t]:0)*f)*m);}},
  reverb(a,o,n,m,d,q){const [A,B,C,D]=[1,2,3,4].map(k=>Math.round((q.decay||300)*RATE/1000*k/5)),[e,f,g,h]=[1,2,3,4].map(k=>Math.pow((q.diffusion??55)/100,k)/2);
   for(let i=0;i<n;i++){const x=a[i];let s=0;if(i>=A){s+=o[i-A]*e;if(i>=B){s+=o[i-B]*f;if(i>=C){s+=o[i-C]*g;if(i>=D)s+=o[i-D]*h;}}}o[i]=cut1(x*d+(x+s)*m);}},
  /* nine sliders: the signal is split where two neighbours meet, and every stretch comes back as loud as its slider stands. All at 100 % is the signal itself.
     A filter from before the sliders has a cutoff instead */
  filter(a,o,n,m,d,q){if(q.b0!==undefined){const g=Array.from({length:9},(_,i)=>(q['b'+i]??100)/100),K=Float64Array.from({length:8},(_,i)=>1-Math.exp(-TAU*63*2**(i+.5)/RATE)),G=Float64Array.from({length:8},(_,i)=>g[i]-g[i+1]),L=new Float64Array(8),top=g[8];
    for(let i=0;i<n;i++){const x=a[i];let y=top*x;for(let j=0;j<8;j++)y+=G[j]*(L[j]+=K[j]*(x-L[j]));o[i]=cut1(x*d+y*m);}return;}
   const k=1-Math.exp(-TAU*(q.cutoff||1000)/RATE),hi=q.mode==='high',band=q.mode==='band';let low=0;for(let i=0;i<n;i++){const x=a[i];low+=k*(x-low);o[i]=cut1(x*d+(hi?x-low:band?(x-low)*.6:low)*m);}},
  flanger(a,o,n,m,d,q){const f=(q.feedback??40)/100,T=table(q,'slide',()=>{const t=new Int32Array(n),k=q.rateHz??.5,p=(q.depth??50)/100;for(let i=0;i<n;i++)t[i]=Math.max(1,Math.round(RATE*.001*(1+p*8*(.5+.5*Math.sin(TAU*k*i/RATE)))));return t;});for(let i=0;i<n;i++){const x=a[i],t=T[i];o[i]=cut1(x*d+(x+(i>=t?o[i-t]:0)*f)*m);}},
  compressor(a,o,n,m,d,q){const up=4*RATE/1000,down=60*RATE/1000,th=(q.threshold??40)/100,r=q.ratio||4;let e=0;for(let i=0;i<n;i++){const x=a[i],v=x<0?-x:x;e+=v>e?(v-e)/up:(v-e)/down;o[i]=cut1(x*d+(e>th?x*((th+(e-th)/r)/(e>.001?e:.001)):x)*m);}},
  bitcrusher(a,o,n,m,d,q){const L=2**clamp(q.bits??4,1,16)/2,st=Math.max(1,Math.round(q.step||3));for(let i=0;i<n;){const y=Math.round(a[i]*L)/L*m;for(const e=Math.min(n,i+st);i<e;i++)o[i]=cut1(a[i]*d+y);}},
  distortion(a,o,n,m,d,q){const k=(q.drive??300)/100,w=q.clip||'wrap',T=new Float32Array(256);for(let v=0;v<256;v++){const x=(v-128)/128,y=x*k;T[v]=cut1(x*d+(w==='wrap'?mod(y+1,2)-1:w==='soft'?Math.tanh(y):clamp(y,-1,1))*m);}for(let i=0;i<n;i++)o[i]=T[a[i]*128+128];},
  waveform(a,o,n,m,d,q){const lo=clamp(Math.floor((q.start??0)*n),0,n),hi=clamp(Math.ceil((q.end??1)*n),lo,n),len=hi-lo,op=q.action||'reverse';o.set(a);if(!len)return;
   if(op==='invert'||op==='crush'){for(let i=lo;i<hi;i++){const x=a[i];o[i]=cut1(x*d+(op==='invert'?-x:Math.round(x*4)/4)*m);}return;}
   const back=op==='reverse',per=op==='repeat'?Math.max(1,Math.floor(len*(q.repeat||15)/100)):len;let k=back?len-1:op==='shift'?Math.round(len*(q.shift||10)/100)%len:0;for(let i=lo;i<hi;i++){o[i]=cut1(a[i]*d+a[lo+k]*m);if(back)k--;else if(++k===per)k=0;}}
 };
 const toSound=(b,a,n)=>{for(let i=0;i<n;i++)a[i]=(b[i]-128)/128;},toBytes=(o,b,n)=>{for(let i=0;i<n;i++){const v=o[i]*128+128.5|0;b[i]=v>255?255:v;}};
 let bufA=new Float32Array(0),bufO=bufA;
 function sound(type,p,q){const n=p.bytes.length,out=new Uint8Array(n),m=(q.mix??100)/100;if(!n)return p;if(bufA.length!==n){bufA=new Float32Array(n);bufO=new Float32Array(n);}toSound(p.bytes,bufA,n);FX[type](bufA,bufO,n,m,1-m,q);toBytes(bufO,out,n);return {...p,bytes:out};}
 /* telephone companding, G.711 */
 function law(u,f){if(f==='mulaw'){u=~u&255;let t=((u&15)<<3)+132;t<<=(u>>4)&7;return (u&128?132-t:t-132)/32768;}u^=0x55;const g=(u>>4)&7;let t=((u&15)<<4)+(g?0x108:8);if(g>1)t<<=g-1;return (u&128?t:-t)/32768;}
 const laws={};
 function format(p,q){const f=['u8','alaw','mulaw','s16'][q.format??1],a=p.bytes,o=new Uint8Array(a);if(f==='u8')return p;if(f==='s16'){for(let i=0;i+1<o.length;i+=2){o[i]=a[i+1];o[i+1]=a[i];}return {...p,bytes:o};}
  const T=laws[f]||(laws[f]=Uint8Array.from({length:256},(_,v)=>{const x=(v-128)/128;let b=0,e=2;for(let j=0;j<256;j++){const r=Math.abs((clamp(Math.round(x*32768+32768),0,65535)-32768)/32768-law(j,f));if(r<e){e=r;b=j;}}return b;}));for(let i=0;i<o.length;i++)o[i]=T[a[i]];return {...p,bytes:o};}

 // ---------- data
 function mixer(p,q,other){const a=p.bytes,b=other.bytes,m=b.length,o=new Uint8Array(a.length),mix=clamp((q.mix??50)/100,0,1),mode=q.mode||0,blk=Math.max(1,Math.round(p.width*3*(q.block??8)));
  if(mode===3){const M=table(q,'mask',()=>Uint8Array.from({length:a.length},(_,i)=>hash(i+1)<mix?1:0));for(let i=0;i<a.length;i++)o[i]=M[i]?b[i%m]:a[i];}else for(let i=0;i<a.length;i++){const v=b[i%m];o[i]=mode===1?a[i]^(Math.round(v*mix)&255):mode===2?Math.floor(i/blk)%2?b8(a[i]*(1-mix)+v*mix):a[i]:b8(a[i]*(1-mix)+v*mix);}return {...p,bytes:o};}
 function feedback(p,q){const x=p.bytes,n=x.length,k=Math.max(1,Math.round(q.passes??4)),s=Math.round(p.width*(q.shift??3)/100)*3+p.width*6,m=q.mix??45,dry=1-m/100;const T=new Uint8Array(65536);for(let u=0,i=0;u<256;u++)for(let v=0;v<256;v++)T[i++]=u*dry+v*m/100;let a=x;for(let i=1;i<=k;i++){const o=new Uint8Array(n);mixed(x,a,o,T,s%n);a=o;}return {...p,bytes:a};}
 function mixed(x,a,o,T,l){for(let j=0,n=x.length;j<n;j++){o[j]=T[x[j]<<8|a[l]];if(++l===n)l=0;}}
 function hex(p,q){const o=new Uint8Array(p.bytes),n=o.length;for(const h of q.patches||[]){const at=Math.min(n-1,Math.floor(h.x*n));for(let i=0;i<(h.n||1)&&at+i<n;i++)o[at+i]=h.v;}return {...p,bytes:o};}
 return {any,spot,wires,wells,clock,adc,bus,flaky,buffer,processor,flash,power,controller,fat,sound,format,mixer,feedback,hex};
})();

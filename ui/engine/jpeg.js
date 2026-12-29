/* The file: our own JPEG writer and reader (baseline, ITU T.81).
   The writer puts a restart marker after every row of blocks, so damage in the file ends at the next row.
   The reader never gives up because of damaged picture data. It reads on, whatever comes out, like a camera would.
   It is our own so that a damaged file looks the same on every Mac. Only a file whose header cannot be understood is lost. */
const Jpeg=(function(){
 const hex=s=>Uint8Array.from(s.match(/../g),h=>parseInt(h,16));
 const ZZ=Uint8Array.of(0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63);   // place in the file -> place in the block
 /* the example tables of the standard */
 const QY=hex('100b0a101828333d0c0c0e131a3a3c370e0d1018283945380e11161d3357503e121625384468674d182337405168715c31404e5767797865485c5f6270646763'),
  QC=hex('1112182f6363636312151a4263636363181a38636363636 32f42636363636363'.replace(/ /g,'')+'63'.repeat(32)),
  DC='000102030405060708090a0b',
  HT=[[0x00,'00010501010101010100000000000000',DC],
   [0x10,'0002010303020403050504040000017d','01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa'],
   [0x01,'00030101010101010101010000000000',DC],
   [0x11,'00020102040403040705040400010277','0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'.replace(/ /g,'')]].map(([id,n,v])=>({id,n:hex(n),v:hex(v)}));
 const AAN=[1,1.387039845,1.306562965,1.175875602,1,.785694958,.5411961,.275899379];
 /* code and length of every symbol, packed as code<<5|length */
 const codes=t=>{const o=new Uint32Array(256);let c=0,k=0;for(let l=1;l<=16;l++){for(let i=0;i<t.n[l-1];i++)o[t.v[k++]]=c++<<5|l;c<<=1;}return o;};
 const ENC=HT.map(codes),table=(base,quality,own,at)=>{const s=quality<50?Math.floor(5000/quality):200-quality*2;return Uint8Array.from(base,(v,i)=>{const o=own&&own[at+i];return Math.max(1,Math.min(255,o!=null?Math.round(o):Math.floor((v*s+50)/100)));});};

 // ---------- writing. quant: 128 numbers or holes, the two rounding tables, luminance first
 function encode(p,quality=88,quant){
  const w=p.width,h=p.height,src=p.bytes,T=[table(QY,quality,quant,0),table(QC,quality,quant,64)],F=T.map(t=>Float64Array.from(t,(v,i)=>1/(v*AAN[i>>3]*AAN[i&7]*8)));
  let out=new Uint8Array(Math.max(4096,w*h>>1)),n=0,acc=0,bits=0;
  const room=k=>{if(n+k>out.length){const b=new Uint8Array(Math.max(out.length*2,n+k));b.set(out);out=b;}},put=(...l)=>{room(l.length);for(const v of l)out[n++]=v;},seg=(m,...l)=>put(255,m,l.length+2>>8,l.length+2&255,...l);
  put(255,0xD8);seg(0xE0,74,70,73,70,0,1,1,0,0,1,0,1,0,0);
  seg(0xDB,0,...Array.from(ZZ,i=>T[0][i]),1,...Array.from(ZZ,i=>T[1][i]));
  seg(0xC0,8,h>>8,h&255,w>>8,w&255,3,1,0x11,0,2,0x11,1,3,0x11,1);
  seg(0xC4,...HT.flatMap(t=>[t.id,...t.n,...t.v]));
  const across=Math.ceil(w/8),down=Math.ceil(h/8);seg(0xDD,across>>8,across&255);seg(0xDA,3,1,0,2,0x11,3,0x11,0,63,0);
  const flush=()=>{while(bits>=8){const b=acc>>>bits-8&255;out[n++]=b;if(b===255)out[n++]=0;bits-=8;}acc&=(1<<bits)-1;};
  const put16=(v,l)=>{acc=acc<<l|v;bits+=l;if(bits>=8)flush();};
  const D=[new Float64Array(64),new Float64Array(64),new Float64Array(64)],[Y,U,V]=D,Q=new Int32Array(64);
  function block(d,f,dc,ac,pred){
   for(let i=0;i<64;i+=8)line(d,i,1);for(let i=0;i<8;i++)line(d,i,8);
   let last=0;for(let i=0;i<64;i++){const j=ZZ[i],v=d[j]*f[j],q=Q[i]=v>0?v+.5|0:v-.5|0;if(q)last=i;}
   let v=Q[0]-pred,a=v<0?-v:v,s=32-Math.clz32(a),c=dc[s];put16(c>>>5,c&31);if(s)put16(v<0?v+(1<<s)-1:v,s);
   let run=0;for(let i=1;i<=last;i++){v=Q[i];if(!v){run++;continue;}while(run>15){c=ac[0xF0];put16(c>>>5,c&31);run-=16;}a=v<0?-v:v;s=32-Math.clz32(a);c=ac[run<<4|s];put16(c>>>5,c&31);put16(v<0?v+(1<<s)-1:v,s);run=0;}
   if(last<63){c=ac[0];put16(c>>>5,c&31);}return Q[0];}
  for(let by=0;by<down;by++){room(across*1200+16);let a=0,b=0,c=0;
   for(let bx=0;bx<across;bx++){
    for(let y=0,k=0;y<8;y++){const r=Math.min(h-1,by*8+y)*w;for(let x=0;x<8;x++,k++){const X=bx*8+x,i=(r+(X<w?X:w-1))*3,R=src[i],G=src[i+1],B=src[i+2];Y[k]=.299*R+.587*G+.114*B-128;U[k]=-.16874*R-.33126*G+.5*B;V[k]=.5*R-.41869*G-.08131*B;}}
    a=block(Y,F[0],ENC[0],ENC[1],a);b=block(U,F[1],ENC[2],ENC[3],b);c=block(V,F[1],ENC[2],ENC[3],c);}
   if(bits)put16((1<<8-bits)-1,8-bits);if(by<down-1){out[n++]=255;out[n++]=0xD0+by%8;}}
  put(255,0xD9);return out.slice(0,n);
 }
 /* cosine transform of one line of eight (Arai, Agui, Nakajima) */
 function line(d,o,s){const a=d[o],b=d[o+s],c=d[o+2*s],e=d[o+3*s],f=d[o+4*s],g=d[o+5*s],h=d[o+6*s],k=d[o+7*s],t0=a+k,t7=a-k,t1=b+h,t6=b-h,t2=c+g,t5=c-g,t3=e+f,t4=e-f;
  let p=t0+t3,q=t0-t3,r=t1+t2,u=t1-t2;d[o]=p+r;d[o+4*s]=p-r;const z1=(u+q)*.707106781;d[o+2*s]=q+z1;d[o+6*s]=q-z1;
  p=t4+t5;r=t5+t6;u=t6+t7;const z5=(p-u)*.382683433,z2=.5411961*p+z5,z4=1.306562965*u+z5,z3=r*.707106781,z11=t7+z3,z13=t7-z3;d[o+5*s]=z13+z2;d[o+3*s]=z13-z2;d[o+s]=z11+z4;d[o+7*s]=z11-z4;}

 // ---------- reading
 /* for every 16 bits that can come next: how many of them belong to the code, and what it stands for. 0: there is no such code */
 function lookup(n,v){const o=new Uint16Array(65536);let c=0,k=0;for(let l=1;l<=16;l++){for(let i=0;i<n[l-1];i++,c++,k++){const a=c<<16-l;if(a>65535)return o;o.fill(l<<8|(v[k]||0),a,Math.min(65536,a+(1<<16-l)));}c<<=1;}return o;}
 const known=new Map();const lookupOf=(n,v)=>{const k=n.join()+'/'+v.join();let t=known.get(k);if(!t){t=lookup(n,v);if(known.size>12)known.clear();known.set(k,t);}return t;};
 const lost=m=>{throw Error(m||'The header of the file is damaged.');};
 const scaled=q=>Float32Array.from(q,(v,z)=>v*AAN[z>>3]*AAN[z&7]/8);
 function header(d,most){const Q=[],H=[];let p=2,F=null,every=0;
  if(d[0]!==255||d[1]!==0xD8)lost();
  for(;;){while(p<d.length&&d[p]!==255)p++;while(d[p]===255)p++;if(p>=d.length)lost();const m=d[p++];if(!m||m===1||m>=0xD0&&m<=0xD8)continue;if(m===0xD9)lost();const len=d[p]<<8|d[p+1],e=Math.min(d.length,p+len);let i=p+2;if(len<2)continue;
   if(m===0xDB)while(i<e){const t=d[i++],q=new Float32Array(64);for(let k=0;k<64;k++){const z=ZZ[k];q[z]=(t>>4?d[i++]<<8|d[i++]:d[i++])*AAN[z>>3]*AAN[z&7]/8;}Q[t&3]=q;}
   else if(m===0xC4)while(i+17<=e){const t=d[i++],n=d.subarray(i,i+16);let k=0;for(const v of n)k+=v;i+=16;if(k>256)break;H[t&0x13]=lookupOf(n,d.subarray(i,i+k));i+=k;}
   else if(m===0xDD)every=d[i]<<8|d[i+1];
   else if(m===0xC0||m===0xC1){F={h:d[i+1]<<8|d[i+2],w:d[i+3]<<8|d[i+4],c:[]};const n=d[i+5];if(!F.w||!F.h||F.w*F.h>most||n!==1&&n!==3)lost();for(let k=0;k<n;k++){const o=i+6+k*3,c={id:d[o],h:d[o+1]>>4,v:d[o+1]&15,q:d[o+2]&3};if(!c.h||!c.v||c.h>4||c.v>4)lost();F.c.push(c);}}
   else if(m>0xC0&&m<0xD0&&m!==0xC8&&m!==0xCC)lost();
   else if(m===0xDA){if(!F)lost();const n=d[i++];for(let k=0;k<n&&k<F.c.length;k++){const id=d[i++],t=d[i++],c=F.c.find(q=>q.id===id)||F.c[k];c.dc=H[t>>4&3];c.ac=H[0x10|t&3];}/* a table that did not survive: the reader takes the usual one, as cameras do that leave the tables out */
     F.c.forEach((c,k)=>{const b=k?2:0;c.dc=c.dc||lookupOf(HT[b].n,HT[b].v);c.ac=c.ac||lookupOf(HT[b+1].n,HT[b+1].v);c.t=Q[c.q]||scaled(table(k?QC:QY,88));});return {F,every,at:e};}
   p=e;}}
 function decode(d,most=60e6){
  const {F,every,at}=header(d,most),{w,h,c:C}=F,one=C.length===1;if(one)C[0].h=C[0].v=1;const hm=Math.max(...C.map(c=>c.h)),vm=Math.max(...C.map(c=>c.v)),plain=C.every(c=>c.h===1&&c.v===1),
   mw=Math.ceil(w/8/hm),mh=Math.ceil(h/8/vm),total=mw*mh,ri=every||total,out=new Uint8Array(w*h*3),N=d.length,K=new Float32Array(64);
  C.forEach(c=>{c.s=mw*c.h*8;c.row=new Uint8ClampedArray(c.s*c.v*8).fill(128);c.p=0;});
  let p=at,acc=0,bits=0,over=0,end=false;   // over: bits asked for after the data of this stretch had run out
  const isRst=v=>(v&0xF8)===0xD0;
  /* 0xFF counts as data unless a restart marker follows, so a stray one does not end the row */
  const fill=()=>{while(bits<=16){let b=0;if(p>=N||d[p]===255&&(p+1>=N||isRst(d[p+1])))over+=8;else{b=d[p++];if(b===255&&d[p]===0)p++;}acc=(acc<<8|b)&0xFFFFFFF;bits+=8;}};
  const spent=()=>over>0&&bits<over;
  function block(c,X,Y){const t=c.t;let ac=0;
   if(!end){fill();let q=c.dc[acc>>bits-16&65535],s=q&15;bits-=q>>8||16;if(s){fill();bits-=s;const v=acc>>bits&(1<<s)-1;c.p+=v<1<<s-1?v-(1<<s)+1:v;}
    if(spent())end=true;else for(let k=1;k<64;){fill();q=c.ac[acc>>bits-16&65535];bits-=q>>8||16;s=q&15;const r=q>>4&15;if(!s){if(r===15&&q){k+=16;continue;}break;}k+=r;if(k>63)break;fill();bits-=s;if(spent()){end=true;break;}const v=acc>>bits&(1<<s)-1,z=ZZ[k++];K[z]=(v<1<<s-1?v-(1<<s)+1:v)*t[z];ac=1;}}
   const o=c.row,S=c.s,dc=c.p*t[0];let a=Y*8*S+X*8;
   if(!ac){const v=dc+128;for(let y=0;y<8;y++,a+=S)o.fill(v,a,a+8);return;}
   K[0]=dc;for(let i=0;i<8;i++)if(K[i+8]||K[i+16]||K[i+24]||K[i+32]||K[i+40]||K[i+48]||K[i+56])back(i,8);else{const v=K[i];K[i+8]=K[i+16]=K[i+24]=K[i+32]=K[i+40]=K[i+48]=K[i+56]=v;}
   for(let y=0;y<64;y+=8,a+=S){back(y,1);for(let x=0;x<8;x++)o[a+x]=K[y+x]+128;}
   K.fill(0);}
  function back(o,s){const a=K[o],b=K[o+s],c=K[o+2*s],e=K[o+3*s],f=K[o+4*s],g=K[o+5*s],m=K[o+6*s],n=K[o+7*s];
   let t0=a+f,t1=a-f,t3=c+m,t2=(c-m)*1.414213562-t3;const e0=t0+t3,e3=t0-t3,e1=t1+t2,e2=t1-t2,z3=g+e,z0=g-e,z1=b+n,z2=b-n,o7=z1+z3,z5=(z0+z2)*1.847759065,o6=z5-z0*2.61312593-o7,o5=(z1-z3)*1.414213562-o6,o4=z5-z2*1.0823922-o5;
   K[o]=e0+o7;K[o+7*s]=e0-o7;K[o+s]=e1+o6;K[o+6*s]=e1-o6;K[o+2*s]=e2+o5;K[o+5*s]=e2-o5;K[o+3*s]=e3+o4;K[o+4*s]=e3-o4;}
  function show(r){const y1=Math.min(h,(r+1)*8*vm);for(let y=r*8*vm,q=0;y<y1;y++,q++){let j=y*w*3;
    if(one){const a=C[0].row,i=q*C[0].s;for(let x=0;x<w;x++,j+=3)out[j]=out[j+1]=out[j+2]=a[i+x];continue;}
    const [A,B,D]=C,a=A.row,b=B.row,e=D.row,ia=(q*A.v/vm|0)*A.s,ib=(q*B.v/vm|0)*B.s,ie=(q*D.v/vm|0)*D.s;
    for(let x=0;x<w;x++,j+=3){const Y=a[ia+(plain?x:x*A.h/hm|0)],U=b[ib+(plain?x:x*B.h/hm|0)]-128,V=e[ie+(plain?x:x*D.h/hm|0)]-128,R=Y+1.402*V+.5,G=Y-.344136*U-.714136*V+.5,L=Y+1.772*U+.5;out[j]=R<0?0:R>255?255:R;out[j+1]=G<0?0:G>255?255:G;out[j+2]=L<0?0:L>255?255:L;}}}
  /* goes on at the next restart marker. A row that is missing in the file is not made up: the reader still holds the row
     before it and shows that again */
  const seek=()=>{for(;p<N-1;p++)if(d[p]===255&&isRst(d[p+1]))return d[p+1]&7;p=N;return -1;};
  /* a marker a little ahead means rows are missing: leave them. A little behind: these rows were shown already, pass over
     them. Anything else is a stretch from another place in the file: show it here */
  let want=0,blank=0,ahead=false;
  for(let m=0,x=0,r=0;m<total;m++){
   if(m&&m%ri===0){acc=bits=over=0;end=false;C.forEach(c=>c.p=0);if(blank)blank--;
    if(!blank){if(ahead)ahead=false,p+=2;else for(;;){const got=seek(),gap=got-want&7;if(got<0)blank=Infinity;else if(gap===1||gap===2){blank=gap;ahead=true;}else{p+=2;if(gap>5)continue;}break;}}
    want=want+1&7;}
   if(!blank)for(const c of C)for(let v=0;v<c.v;v++)for(let u=0;u<c.h;u++)block(c,x*c.h+u,v);
   if(++x===mw){show(r++);x=0;}}
  return {kind:'rgb',bytes:out,width:w,height:h,order:'interleaved'};
 }
 return {encode,decode};
})();

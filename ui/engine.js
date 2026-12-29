/* databand2000.04: byte-domain processing, not a cosmetic glitch filter. */
function createDataEngine(){
  const TAU=Math.PI*2, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), mod=(v,n)=>((v%n)+n)%n;
  const bytes=v=>new Uint8Array(v), b8=v=>Math.round(clamp(v,0,255)), wrap=v=>mod(Math.round(v),256);
  const hash=n=>{n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967295;};
  function wave(type,t,seed=1){let f=mod(t,1);if(type==='square')return f<.5?1:-1;if(type==='triangle')return 1-4*Math.abs(f-.5);if(type==='saw')return 2*f-1;if(type==='noise')return 2*hash((Math.floor(t*4096)+seed)|0)-1;return Math.sin(TAU*f);}
  function copy(p,data,more={}){return {...p,...more,bytes:data};}
  function rgbOk(p){return p.kind==='rgb'&&p.width>0&&p.height>0&&p.bytes.length===p.width*p.height*3;}
  function reorder(p,order){
    if(p.kind!=='rgb'||!order||order==='keep'||p.order===order)return p;
    if(!rgbOk(p))throw Error('RGB stream length no longer matches its dimensions. Add an Interpret node to reshape it.');
    const n=p.width*p.height,out=new Uint8Array(p.bytes.length),a=p.bytes;
    if(order==='planar')for(let i=0;i<n;i++){out[i]=a[3*i];out[n+i]=a[3*i+1];out[2*n+i]=a[3*i+2];}
    else for(let i=0;i<n;i++){out[3*i]=a[i];out[3*i+1]=a[n+i];out[3*i+2]=a[2*n+i];}
    return copy(p,out,{order});
  }
  function rawRaster(p,width=1000,order='interleaved',gray=false){
    width=clamp(Math.round(+width||1000),1,8192);
    const count=Math.ceil(p.bytes.length/(gray?1:3)),height=Math.max(1,Math.ceil(count/width)),n=width*height;
    if(height>16000||n>60000000)throw Error('Raster is too large. Increase the width or use a shorter input.');
    let out=new Uint8Array(n*3);
    if(gray)for(let i=0;i<Math.min(n,p.bytes.length);i++){if(order==='planar')out[i]=out[n+i]=out[2*n+i]=p.bytes[i];else out[3*i]=out[3*i+1]=out[3*i+2]=p.bytes[i];}
    else out.set(p.bytes);
    return copy(p,out,{kind:'rgb',width,height,order,mime:'application/octet-stream',padding:gray?n-p.bytes.length:out.length-p.bytes.length});
  }
  function sourceBytes(p,q){return reorder(p,q.order||'keep');}
  function range(a,q){
    const l=a.length,lo=clamp(Math.floor((q.start??0)*l),0,l),hi=clamp(Math.ceil((q.end??1)*l),lo,l);return [lo,hi];
  }
  function transform(type,p,q={},other=null){
    if(!p)throw Error('No input connected.');
    if(type==='sensor'){if(q.resolution==='custom')p=resizeRGB(p,q.sensorWidth,q.sensorHeight);return sensor(p,q);}
    if(type==='adc')return adc(p,q);if(type==='clock')return clock(p,q);if(type==='buffer')return buffer(p,q,other);if(type==='processor')return processor(p,q);
    if(type==='flash'||type==='controller')return storage(p,q,type);if(type==='fat')return fatVolume(p,q,other);if(type==='format')return audioFormat(p,q);
    if(['osc','amp','modulator','wave','delay','filter','reverb','flanger','compressor','bitcrush','distortion'].includes(type))return audioFX(type,p,q,other);
    if(type==='memory')return memory(p,q);
    if(type==='bus'||type==='board')return bus(p,q);
    if(type==='hex')return hex(p,q);
    if(type==='mixer')return mixer(p,q,other);
    p=sourceBytes(p,q);const a=p.bytes,out=bytes(a),[lo,hi]=range(a,q),n=hi-lo;
    if(n===0)return copy(p,out);
    const rate=+q.rate||p.sampleRate||44100;
    if(type==='osc'){
      const amp=clamp(+q.level/100,0,1),freq=+q.freq||1,phase=(+q.phase||0)/360,seed=q.seed|0;
      for(let i=lo;i<hi;i++){const w=wave(q.wave,((i-lo)/Math.max(1,n-1))*freq+phase,seed),v=a[i];
        if(q.op==='xor')out[i]=v^b8((w+1)*127.5*amp);
        else if(q.op==='ring')out[i]=b8(128+(v-128)*(1-amp+amp*w));
        else if(q.op==='replace')out[i]=b8(v*(1-amp)+(128+127*w)*amp);
        else out[i]=wrap(v+w*127*amp);
      }
    }else if(type==='delay'){
      const len=Math.max(1,Math.round((+q.ms||10)*rate/1000)),mix=clamp(+q.mix/100,0,1),feedback=clamp(+q.feedback/100,0,.98);
      for(let i=lo;i<hi;i++){const v=a[i]-128,del=i-len>=lo?out[i-len]-128:0;out[i]=b8(128+v*(1-mix)+mix*(v+feedback*del));}
    }else if(type==='filter'){
      const f=clamp(+q.cutoff||500,1,rate*.49),alpha=1-Math.exp(-TAU*f/rate),mix=clamp(+q.mix/100,0,1);let state=a[lo]-128;
      for(let i=lo;i<hi;i++){const v=a[i]-128;state+=alpha*(v-state);const y=q.mode==='high'?v-state:state;out[i]=b8(128+v*(1-mix)+y*mix);}
    }else if(type==='wave'){
      const mix=clamp(+q.mix/100,0,1),rep=Math.max(1,Math.round(n*clamp(+q.repeat/100||.15,.001,1))),levels=clamp(Math.round(+q.levels||8),2,256);
      for(let i=lo;i<hi;i++){const v=a[i];let y=v;
        if(q.action==='reverse')y=a[hi-1-(i-lo)];
        if(q.action==='invert')y=255-v;
        if(q.action==='repeat')y=a[lo+mod(i-lo,rep)];
        if(q.action==='crush')y=Math.round(v*(levels-1)/255)*255/(levels-1);
        if(q.action==='shift')y=a[lo+mod(i-lo+Math.round(n*(+q.shift||10)/100),n)];
        if(q.action==='hold')y=128;
        if(q.action==='draw'&&Array.isArray(q.curve)&&q.curve.length>1){let t=(i-lo)/Math.max(1,n-1)*(q.curve.length-1),k=Math.floor(t);y=(q.curve[k]*(1-(t-k))+(q.curve[Math.min(k+1,q.curve.length-1)])*(t-k))*255;}
        out[i]=b8(v*(1-mix)+y*mix);
      }
    }
    return copy(p,out);
  }
  function hex(p,q){
    let out=bytes(p.bytes);
    for(const patch of (q.patches||[])){
      let at=Math.round(+patch.offset||0);if(at<0||at>out.length)throw Error('Hex patch offset outside stream: '+at);
      const data=Uint8Array.from((patch.data||[]).map(b=>+b&255)),op=patch.op;
      if(op==='insert'){const n=new Uint8Array(out.length+data.length);n.set(out.subarray(0,at));n.set(data,at);n.set(out.subarray(at),at+data.length);out=n;}
      else if(op==='delete'){const count=clamp(Math.round(+patch.count||1),0,out.length-at);const n=new Uint8Array(out.length-count);n.set(out.subarray(0,at));n.set(out.subarray(at+count),at);out=n;}
      else {let n=Math.min(data.length,out.length-at);for(let i=0;i<n;i++)out[at+i]=op==='xor'?out[at+i]^data[i]:data[i];}
    }
    return copy(p,out);
  }
  // Every fault mutates real sample bytes. Seeds make physical-style damage
  // repeatable; the upstream packet always remains unchanged.
  function sensor(p,q){
    if(!rgbOk(p))throw Error('Sensor requires RGB raster data. Connect Interpret before the camera.');
    const routes=q.routes||[0,1,2,4],cut=q.cut||[false,false,false,false],w=p.width,h=p.height,n=w*h;
    if(routes.every((v,i)=>v===[0,1,2,4][i])&&!cut.some(Boolean)&&!(q.faults||[]).length&&!hasMod(q))return p;
    let a=reorder(p,'interleaved').bytes,out=new Uint8Array(a.length);
    const signal=(i,s)=>s===3?(i%2?255:0):s===4?(i&255):a[i*3+s];
    // what is plugged in, socket by socket. A signal on a bond wire turns up or down what that wire carries;
    // on the ADDR wire it makes the readout ask for other rows. A cut wire carries nothing, so nothing changes.
    const clk=tap(q,'clock'),rd=tap(q,'readout'),chg=tap(q,'charge'),wire=['wireR','wireG','wireB'].map(k=>tap(q,k,true)),row=cut[3]?null:tap(q,'wireADDR',true);
    for(let i=0;i<n;i++){let addr=i;
      if(cut[3])addr=0;
      else if(routes[3]===3)addr=mod(i*2,n);
      else if(routes[3]!==4)addr=mod(i+signal(i,routes[3])-128,n);
      if(clk)addr=mod(addr+Math.round(clk(i,n)*w*.12),n);
      if(row)addr=mod(addr+Math.round(row(i,n)*h*.25)*w,n);
      const e=chg?chg(i,n)*66:0;
      for(let c=0;c<3;c++){let v=cut[c]?0:signal(addr,routes[c]);if(wire[c])v*=1+wire[c](i,n);out[i*3+c]=wire[c]||rd||chg?b8(v+(rd?rd(i*3+c,n*3)*100:0)+e):v;}
    }
    for(const f of q.faults||[]){
      const seed=((f.seed|0)^(q.seed|0))|0,r=k=>hash(seed+Math.imul(k+1,0x9e3779b1));
      let cx=clamp(Math.round((f.x??r(1))*(w-1)+(r(20)-.5)*Math.max(1,w*.018)),0,w-1),cy=clamp(Math.round((f.y??r(2))*(h-1)+(r(21)-.5)*Math.max(1,h*.018)),0,h-1);
      const kind=f.kind,channel=Math.floor(r(9)*3),mode=Math.floor(r(14)*3),amount=.3+r(7)*.7;
      let radiusX=Math.max(1,Math.round(w*(.002+r(3)*.035))),radiusY=Math.max(1,Math.round(h*(.002+r(4)*.035)));
      const sample=(x,y,c)=>out[(clamp(y,0,h-1)*w+clamp(x,0,w-1))*3+c];
      const write=(x,y,c,v)=>{out[(y*w+x)*3+c]=b8(v)};
      const area=(x0,y0,x1,y1,fn)=>{for(let y=Math.max(0,y0);y<=Math.min(h-1,y1);y++)for(let x=Math.max(0,x0);x<=Math.min(w-1,x1);x++)fn(x,y);};
      if(kind==='dead'||kind==='stuck'){
        radiusX=Math.max(1,Math.min(16,Math.round(w*(.0001+r(3)*.007))));
        radiusY=Math.max(1,Math.min(16,Math.round(h*(.0001+r(4)*.007))));
        area(cx-radiusX,cy-radiusY,cx+radiusX,cy+radiusY,(x,y)=>{const d=((x-cx)/radiusX)**2+((y-cy)/radiusY)**2;
          if(d>1||((x!==cx||y!==cy)&&hash(seed+x+y*w)>1-d*.7))return;
          for(let c=0;c<3;c++)if(kind==='dead'||c===channel||r(8)>.7)write(x,y,c,kind==='dead'?0:255);
        });
      }else if(kind==='row'||kind==='column'){
        const row=kind==='row',length=row?w:h,thickness=Math.max(1,Math.round((row?h:w)*(.001+r(5)*.045))),len=Math.max(1,Math.round(length*(.28+r(1)*.72))),start=clamp((row?cx:cy)-Math.floor(len*r(2)),0,Math.max(0,length-len)),pos=row?cy:cx;
        const lo=Math.max(0,pos-Math.floor(thickness/2)),hi=Math.min((row?h:w)-1,lo+thickness-1);
        for(let l=lo;l<=hi;l++)for(let j=start;j<start+len;j++){
          if(hash(seed+Math.floor(j/Math.max(1,length*.04))+Math.imul(l,347))<r(6)*.3)continue;
          const x=row?j:l,y=row?l:j;
          for(let c=0;c<3;c++)if(mode!==2||c===channel)write(x,y,c,mode===0?0:mode===1?255:(sample(x,y,c)^Math.floor(255*amount)));
        }
      }else if(kind==='clock'){
        const y0=clamp(cy-Math.floor(h*r(4)*.15),0,h-1),y1=Math.min(h-1,y0+Math.max(1,Math.round(h*(.03+r(5)*.6)))),step=Math.max(1,Math.round(w*(.001+r(8)*.07))),hold=r(6)>.5,before=bytes(out);
        area(0,y0,w-1,y1,(x,y)=>{const read=hold?Math.floor(x/step)*step:mod(x+step*Math.floor((y-y0)/Math.max(1,Math.round(1+r(3)*6))),w);let i=(y*w+read)*3;for(let c=0;c<3;c++)write(x,y,c,before[i+c]);});
      }else if(kind==='readout'){
        const y0=clamp(cy-Math.floor(h*r(4)*.1),0,h-1),y1=Math.min(h-1,y0+Math.max(1,Math.floor(h*(.06+r(5)*.65)))),step=Math.max(1,Math.floor(h*(.005+r(8)*.11))),before=bytes(out);
        area(0,y0,w-1,y1,(x,y)=>{const rY=mod(y0+(y-y0)*(r(7)>.5?-1:2)+step,h);for(let c=0;c<3;c++)write(x,y,c,before[(rY*w+x)*3+c]);});
      }else if(kind==='cfa'){
        const large=r(8)>.6;radiusX=large?w:Math.max(1,Math.round(w*(.08+r(3)*.45)));radiusY=large?h:Math.max(1,Math.round(h*(.08+r(4)*.45)));
        const from=[0,1,1,2],to=[(Math.floor(r(10)*3)),(Math.floor(r(11)*3)),(Math.floor(r(12)*3)),(Math.floor(r(13)*3))];
        if(to.every((c,i)=>c===from[i]))to[0]=2;
        area(cx-radiusX,cy-radiusY,cx+radiusX,cy+radiusY,(x,y)=>{const k=(y%2)*2+x%2,src=to[k],dest=from[k];if(src!==dest)write(x,y,dest,sample(x,y,src));});
      }else if(kind==='leak'||kind==='bloom'||kind==='residue'){
        const vertical=r(6)>.2,rx=kind==='bloom'?Math.max(1,Math.floor(w*(.025+r(4)*.2))):Math.max(2,radiusX*4),ry=kind==='bloom'?Math.max(2,Math.floor(h*(.1+r(3)*.6))):Math.max(2,radiusY*4),before=bytes(out),read=(x,y,c)=>before[(clamp(y,0,h-1)*w+clamp(x,0,w-1))*3+c];
        area(cx-rx,cy-ry,cx+rx,cy+ry,(x,y)=>{
          const dist=Math.max(Math.abs(x-cx)/rx,Math.abs(y-cy)/ry),mix=clamp((1-dist)*amount,0,1);if(mix<.02)return;
          const step=Math.max(1,Math.round((vertical?h:w)*(.002+r(7)*.08))),sx=vertical?x:x-step,sy=vertical?y-step:y;
          for(let c=0;c<3;c++){
            const v=read(x,y,c),neighbor=read(sx,sy,c);
            if(kind==='bloom')write(x,y,c,v+Math.max(0,neighbor-150)*mix*1.6);
            else if(kind==='residue')write(x,y,c,v*(1-mix)+read(x,Math.max(0,y-step*2),c)*mix);
            else write(x,y,c,v*(1-mix)+neighbor*mix);
          }
        });
      }
    }
    return reorder(copy(p,out,{order:'interleaved'}),p.order);
  }
  function bus(p,q){
    const opens=q.opens||[],shorts=q.shorts||[],seed=q.seed|0;const src=p.bytes,step=q.step||3,late=[]; // databand2001: a trace that is too long hands over the bit of an earlier pixel
    for(let b=0;b<8;b++){const d=(q.lag||[])[b]||0,t=tap(q,'lag'+b,true);if(d||t)late.push([1<<b,d,t]);}
    if(!opens.some(Boolean)&&!shorts.length&&!hasMod(q)&&!late.length)return p;const out=bytes(p.bytes);
    const all=tap(q,'bit'),line=Array.from({length:8},(_,b)=>[1<<b,tap(q,'bit'+b,true)]).filter(l=>l[1]); // a signal on one line flips that bit while it is above zero
    for(let i=0;i<out.length;i++){
      let v=out[i];for(const [m,d,t] of late){const j=i-(t?Math.max(0,Math.round(d+t(i,out.length)*q.swing)):d)*step;v=v&~m|(j>=0?src[j]&m:0);}
      for(let b=0;b<8;b++)if(opens[b])v&=~(1<<b);
      for(const s of shorts){const a=Math.max(0,Math.min(7,s.a|0)),b=Math.max(0,Math.min(7,s.b|0));if(hash(seed+i+(s.seed|0))<.8){if(v&(1<<a))v|=1<<b;else v&=~(1<<b);}}
      if(all)v^=b8(Math.abs(all(i,out.length))*255);for(const [m,t] of line)if(t(i,out.length)>0)v^=m;out[i]=v;
    }
    return copy(p,out);
  }
  function memory(p,q){
    let out=bytes(p.bytes);if(!out.length)return copy(p,out);
    for(const f of q.faults||[]){
      const seed=(q.seed|0)^(f.seed|0),r=k=>hash(seed+k*7919),len=out.length,block=Math.max(1,Math.min(len,Math.round(16+r(2)*Math.min(65536,len*.025)))),at=Math.min(len-block,Math.floor((f.x??r(1))*Math.max(0,len-block))),src=Math.floor(r(3)*Math.max(0,len-block));
      if(f.kind==='erase')out.fill(r(9)>.5?0:255,at,at+block);
      else if(f.kind==='flip')for(let i=at;i<at+block;i++)out[i]^=1<<Math.floor(r(i+5)*8);
      else if(f.kind==='swap'){const a=out.slice(at,at+block),b=out.slice(src,src+block);out.set(b,at);out.set(a,src);}
      else out.set(out.slice(src,src+block),at);
    }
    return copy(p,out);
  }
  function mixer(p,q,other){
    if(!other||!other.bytes.length)throw Error('Connect a second data source to mixer input B.');
    const a=p.bytes,b=other.bytes,out=bytes(a),mix=clamp(+q.mix/100,0,1),block=Math.max(1,Math.round(+q.block||256));
    for(let i=0;i<a.length;i++){const v=b[i%b.length];if(q.mode==='xor')out[i]=a[i]^(Math.round(v*mix)&255);
      else if(q.mode==='weave')out[i]=(Math.floor(i/block)%2===0)?a[i]:b8(a[i]*(1-mix)+v*mix);
      else if(q.mode==='replace')out[i]=hash(i+(q.seed||1))<mix?v:a[i];else out[i]=b8(a[i]*(1-mix)+v*mix);
    }return copy(p,out);
  }
  function parseWav(p){
    const a=p.bytes,v=new DataView(a.buffer,a.byteOffset,a.byteLength);if(a.length<44||String.fromCharCode(...a.subarray(0,4))!=='RIFF'||String.fromCharCode(...a.subarray(8,12))!=='WAVE')return null;
    let format=0,channels=0,rate=0,bits=0,start=-1,len=0;
    for(let i=12;i+8<=a.length;){const id=String.fromCharCode(...a.subarray(i,i+4)),sz=v.getUint32(i+4,true);if(id==='fmt '&&sz>=16&&i+24<=a.length){format=v.getUint16(i+8,true);channels=v.getUint16(i+10,true);rate=v.getUint32(i+12,true);bits=v.getUint16(i+22,true);}else if(id==='data'){start=i+8;len=Math.min(sz,a.length-start);break;}let next=i+8+sz+(sz%2);if(next<=i)break;i=next;}
    if(start<0||!channels||!rate||!([8,16,24,32].includes(bits))||!([1,3].includes(format))||(format===3&&bits!==32))return null;
    const stride=bits/8,out=new Uint8Array(Math.floor(len/stride));for(let i=0;i<out.length;i++){const j=start+i*stride;let s=0;
      if(format===3)s=b8((clamp(v.getFloat32(j,true),-1,1)+1)*127.5);
      else if(bits===8)s=a[j];
      else if(bits===16)s=b8((v.getInt16(j,true)/32768+1)*127.5);
      else if(bits===24){let x=a[j]|a[j+1]<<8|a[j+2]<<16;if(x&0x800000)x-=0x1000000;s=b8((x/8388608+1)*127.5);}
      else s=b8((v.getInt32(j,true)/2147483648+1)*127.5);out[i]=s;
    }return {...p,bytes:out,kind:'file',sampleRate:rate*channels,audioRate:rate,channels,mime:'application/octet-stream'};
  }
  // v04 signal plumbing. Physically attached instruments are evaluated as sample
  // streams, directed to the selected terminal/variable, never as overlay pixels.
  function inst(q,i,n,depth=0){
    if(depth>8)return 0;
    if(q.sample)return q.sample(i,n); // design prototype: a finished control signal from signals.js
    const t=i/Math.max(1,n-1),type=q.type||'osc',p=q.params||q,amp=(+p.level||0)/100;
    if(type==='amp'){
      let x=p.input?inst(p.input,i,n,depth+1):wave(p.wave||'sine',t*(p.freq||3));
      return clamp((+p.polarity?-1:1)*x*(p.gain??100)/100+(+p.bias||0)/100,-(p.clip??100)/100,(p.clip??100)/100);
    }
    if(type==='modulator'){
      const a=p.a?inst(p.a,i,n,depth+1):wave(p.wave||'sine',t*(p.freq||3)),b=p.b?inst(p.b,i,n,depth+1):wave(p.waveB||'triangle',t*(p.freqB||7));
      const d=(p.depth??70)/100;let y=p.mode==='ring'?a*b:p.mode==='am'?a*(.5+.5*b):p.mode==='xor'?((b8((a+1)*127.5)^b8((b+1)*127.5))/127.5-1):p.mode==='gate'?(b>0?a:0):(a+b)/2;
      return clamp(a*(1-d)+y*d,-1,1);
    }
    return clamp(wave(p.wave||'sine',t*(+p.freq||3)+(+p.phase||0)/360,p.seed||1)*amp+(+p.bias||0)/100,-1,1);
  }
  function modulation(q,port,i,n){let s=0;for(const a of q.attachments||[])if(a.port===port||a.port==='signal')s+=inst(a.instrument||a,i,n);return clamp(s,-2,2);}
  // the same for one socket, or null if nothing is plugged in there. own: a socket of its own, not reached by 'signal'
  function tap(q,port,own){const l=(q.attachments||[]).filter(a=>a.port===port||(!own&&a.port==='signal'));return l.length?(i,n)=>{let s=0;for(const a of l)s+=inst(a.instrument||a,i,n);return clamp(s,-2,2);}:null;}
  function hasMod(q){return (q.attachments||[]).length>0;}
  function resizeRGB(p,w,h){
    if(!rgbOk(p))throw Error('Needs decoded RGB raster data.');
    w=clamp(Math.round(+w||p.width),1,8192);h=clamp(Math.round(+h||p.height),1,16000);
    if(w*h>60000000)throw Error('Sensor resolution exceeds 60 MP.');
    if(w===p.width&&h===p.height)return p;
    const a=reorder(p,'interleaved').bytes,out=new Uint8Array(w*h*3);
    for(let y=0;y<h;y++){const sy=Math.min(p.height-1,Math.floor((y+.5)*p.height/h));for(let x=0;x<w;x++){const sx=Math.min(p.width-1,Math.floor((x+.5)*p.width/w)),i=(sy*p.width+sx)*3,j=(y*w+x)*3;out[j]=a[i];out[j+1]=a[i+1];out[j+2]=a[i+2];}}
    return reorder(copy(p,out,{width:w,height:h,order:'interleaved'}),p.order);
  }
  function adc(p,q){
    if(!rgbOk(p))throw Error('A/D converter needs virtual sensor samples.');
    if((q.bits??8)===8&&(q.gain??100)===100&&(q.reference??100)===100&&!q.black&&!q.noise&&!Object.values(q.faults||{}).some(Boolean)&&!hasMod(q))return p;const a=p.bytes,out=bytes(a),seed=q.seed|0,n=a.length,loss=Object.entries(q.faults||{}),bits=clamp(Math.round(q.bits??8),1,12),gain=(q.gain??100)/100,reference=(q.reference??100)/100,black=(q.black??0),noise=(q.noise??0);
    const faults=Object.fromEntries(loss);
    for(let i=0;i<n;i++){
      let v=a[i],g=gain+modulation(q,'gain',i,n)*.9,ref=Math.max(.08,reference+modulation(q,'reference',i,n)*.7),offset=black+modulation(q,'black',i,n)*100,b=clamp(bits+Math.round(modulation(q,'bits',i,n)*4),1,12);
      if(faults.reference)ref*=Math.max(.15,1+(hash(seed+Math.floor(i/2048))-0.5)*Math.min(1.6,faults.reference*.35));
      if(faults.gain)g*=1+.15*faults.gain*(hash(seed+Math.floor(i/512)+37)-.3);
      if(faults.black)offset+=(hash(seed+Math.floor(i/4096)+73)-.5)*Math.min(175,35*faults.black);
      if(faults.bits)b=Math.max(1,b-faults.bits);
      let levels=2**b-1;
      v=b8(Math.round(clamp((v*g+offset)/ref,0,255)/255*levels)/levels*255);
      if(faults.codes&&hash(seed+v*173)<Math.min(.8,.11*faults.codes))v=b8(v+(hash(seed+v*19)>.5?1:-1)*Math.min(120,12*faults.codes));
      if(faults.hold&&i%Math.max(2,Math.round(30/faults.hold))<Math.min(12,faults.hold*2,Math.max(2,Math.round(30/faults.hold))-1)&&i>0)v=out[i-1];
      if(faults.noise||noise)v=b8(v+(hash(seed+i*31)-.5)*Math.min(255,noise+18*(faults.noise||0)));
      out[i]=v;
    }
    return copy(p,out);
  }
  function clock(p,q){
    if(!rgbOk(p))throw Error('Clock generator needs pixel samples.');
    const a=reorder(p,'interleaved').bytes,w=p.width,h=p.height,out=bytes(a),F=q.faults||{},seed=q.seed|0;
    const freq=(q.frequency??100)/100,phase=q.phase||0;
    if(freq===1&&!phase&&!Object.values(F).some(Boolean)&&!hasMod(q))return p;
    for(let y=0;y<h;y++){
      const drift=(hash(seed+y*13)-.5)*((F.crystal||0)*w*.015+(F.stability||0)*w*.03),sync=(F.sync||0)*Math.floor(hash(seed+Math.floor(y/8))*w*.04);
      for(let x=0;x<w;x++){
        const i=(y*w+x)*3,m=modulation(q,'frequency',i,a.length),shift=modulation(q,'phase',i,a.length)*w*.1;
        let xx=Math.floor(x*Math.max(.1,freq+m*.2)+phase*w/360+drift+sync+shift);
        if(F.pulses)xx=Math.floor(xx/Math.max(1,F.pulses*2))*Math.max(1,F.pulses*2);
        xx=mod(xx,w);let j=(y*w+xx)*3;out[i]=a[j];out[i+1]=a[j+1];out[i+2]=a[j+2];
      }
    }return reorder(copy(p,out,{order:'interleaved'}),p.order);
  }
  function buffer(p,q,other){
    const a=p.bytes,out=bytes(a),F=q.faults||{},seed=q.seed|0,n=a.length;if(!n)return p;
    const prev=other?.bytes?.length?other.bytes:null;
    const active=Object.values(F).some(Boolean)||hasMod(q);if(!active)return p;
    let size=Math.max(3,Math.floor(n/Math.max(8,160/(1+(F.write||0)+(F.residual||0))))),cut=Math.min(.74,((F.write||0)+(F.residual||0))*.13);
    for(let start=0;start<n;start+=size){
      const idx=Math.floor(start/size),r=hash(seed+idx*177),mix=modulation(q,'write',start,n);
      if(r<cut+Math.max(0,mix)*.4){for(let i=start;i<Math.min(n,start+size);i++)out[i]=prev?prev[i%prev.length]:(F.residual?(a[mod(i-size*3,n)]):0);}
    }
    if(F.overflow){const capacity=Math.max(3,Math.floor(n/(1+Math.min(5,F.overflow)*.55)));for(let i=0;i<n-capacity;i++)out[i]=out[(i+capacity)%n];}
    return copy(p,out);
  }
  function processor(p,q){
    if(!rgbOk(p))throw Error('Image processor needs an RGB image.');
    if(!Object.values(q.faults||{}).some(Boolean)&&!(q.matrix||[]).some(a=>a!==null&&a!==undefined)&&!(q.lut||[]).length&&!hasMod(q))return p;
    const a=reorder(p,'interleaved').bytes,out=bytes(a),F=q.faults||{},N=p.width*p.height,w=p.width,h=p.height,seed=q.seed|0,mat=q.matrix||[],lut=q.lut||[];
    const l=new Int16Array(256).fill(-1);for(const f of lut)if(f.index>=0&&f.index<256)l[f.index]=clamp(f.value,0,255);
    for(let i=0;i<N;i++){const j=i*3,x=i%w,y=Math.floor(i/w),s=modulation(q,'color',j,a.length);
      for(let c=0;c<3;c++){
        let v=a[j+c];
        if(F.demosaic){let off=1+Math.floor(hash(seed+c*73)*Math.min(8,F.demosaic*2)),nx=clamp(x+(c===1?-off:off),0,w-1),ny=clamp(y+(c===2?off:0),0,h-1);v=(v+a[(ny*w+nx)*3+(c+((x+y)%2))%3])/2;}
        if(mat[c*3]!==undefined&&mat[c*3]!==null||mat[c*3+1]!==undefined&&mat[c*3+1]!==null||mat[c*3+2]!==undefined&&mat[c*3+2]!==null){v=0;for(let k=0;k<3;k++)v+=a[j+k]*(mat[c*3+k]??(c===k?100:0))/100;}
        v=b8(v+s*55);
        if(F.tone&&hash(seed+v*173)<Math.min(.65,F.tone*.1))v=b8(v+(hash(seed+v*17)-.5)*100);
        if(l[v]!==-1)v=l[v];
        if(F.chroma&&c!==1){const block=1+Math.min(8,F.chroma*2),i0=(Math.floor(y/block)*block*w+Math.floor(x/block)*block)*3;v=a[i0+c];}
        out[j+c]=v;
      }
    }return reorder(copy(p,out,{order:'interleaved'}),p.order);
  }
  function storage(p,q,type){
    const a=p.bytes,out=bytes(a),n=a.length,seed=q.seed|0;if(!n)return p;
    if(type==='flash'){
      for(const f of q.faults||[]){
        const r=k=>hash((f.seed|0)^seed^Math.imul(k+1,7919)),size=Math.max(1,Math.min(n,Math.floor(8+r(2)*Math.min(n*.025,65536)))),at=clamp(Math.floor((f.x??r(1))*n),0,n-size);
        if(f.kind==='erase')out.fill(255,at,at+size);
        else if(f.kind==='bad')for(let i=at;i<at+size;i++)out[i]=r(i)>.5?0:255;
        else for(let i=at;i<at+size;i++)if(r(i+17)<(f.kind==='wear'?.12:.36))out[i]^=1<<Math.min(7,Math.floor(r(i+217)*8));
      }
    }else{
      const F=q.faults||{},bs=512,blocks=Math.ceil(n/bs),b=bytes(out);
      for(let k=0;k<blocks;k++){let v=k,rx=hash(seed+k*173);
        if(F.address&&rx<Math.min(.75,F.address*.14))v=Math.floor(hash(seed+k+79)*blocks)%blocks;
        if(F.sequence&&rx<Math.min(.9,F.sequence*.12))v=Math.max(0,k-1-F.sequence);
        if(v!==k)for(let j=0;j<bs&&k*bs+j<n;j++)out[k*bs+j]=b[(v*bs+j)%n];
        if(F.write&&rx<Math.min(.7,F.write*.17))out.fill(255,k*bs,Math.min(n,(k+1)*bs));
        if(F.ecc||F.bad){const prob=Math.min(.4,(F.ecc||0)*.0004+(F.bad||0)*.0015);for(let j=k*bs;j<Math.min(n,(k+1)*bs);j++)if(hash(seed+j*23)<prob)out[j]^=1<<Math.min(7,Math.floor(hash(seed+j*29)*8));}
      }
    }
    return copy(p,out);
  }
  // Real FAT16 volume: two FATs, boot sector, root directory and actual file clusters.
  // The host filesystem is never touched. Only this in-memory disk image is altered.
  function fatVolume(p,q,other){
    const A=p.bytes,B=other?.bytes||new Uint8Array(0),CS=1024,SA=2,usedA=Math.max(1,Math.ceil(A.length/CS)),usedB=B.length?Math.ceil(B.length/CS):0;let count=Math.max(4090,usedA+usedB+16);
    if(count>60000)throw Error('Virtual FAT16 card supports up to about 58 MB of selected file data.');
    const fatS=Math.ceil((count+2)*2/512),rootS=4,dataS=1+2*fatS+rootS,total=dataS+count*SA,vol=new Uint8Array(total*512),dv=new DataView(vol.buffer),fat0=512,fat1=(1+fatS)*512,root=(1+2*fatS)*512,data=dataS*512;
    const w16=(o,v)=>dv.setUint16(o,v,true),w32=(o,v)=>dv.setUint32(o,v,true),r16=o=>dv.getUint16(o,true),r32=o=>dv.getUint32(o,true),str=(o,s)=>{for(let i=0;i<s.length;i++)vol[o+i]=s.charCodeAt(i);};
    vol[0]=0xeb;vol[1]=0x3c;vol[2]=0x90;str(3,'DATABAND');w16(11,512);vol[13]=SA;w16(14,1);vol[16]=2;w16(17,64);if(total<65536)w16(19,total);else w32(32,total);vol[21]=0xf8;w16(22,fatS);w16(24,32);w16(26,64);vol[36]=0x80;vol[38]=0x29;w32(39,0x200004);str(43,'DATABAND   ');str(54,'FAT16   ');vol[510]=0x55;vol[511]=0xaa;
    const fat=(c,v)=>{w16(fat0+c*2,v);w16(fat1+c*2,v);};fat(0,0xfff8);fat(1,0xffff);
    const ext=p.mime==='image/jpeg'?'JPG':p.mime==='image/png'?'PNG':'BIN';
    const makeFile=(off,name,arr,first,num)=>{str(root+off,name);vol[root+off+11]=0x20;w16(root+off+26,first);w32(root+off+28,arr.length);for(let i=0;i<num;i++)fat(first+i,i===num-1?0xffff:first+i+1);vol.set(arr,data+(first-2)*CS);};
    makeFile(0,'SOURCE  '+ext,A,2,usedA);if(usedB)makeFile(32,'OTHER   BIN',B,2+usedA,usedB);
    for(const f of q.faults||[]){
      const c=2+Math.min(usedA-1,Math.max(0,Math.floor((f.x??.5)*usedA))),otherC=2+Math.min(usedA-1,Math.floor((f.to??.75)*usedA));
      if(f.kind==='end')fat(c,0xffff);
      else if(f.kind==='link')fat(c,otherC);
      else if(f.kind==='cross')fat(c,usedB?2+usedA+Math.min(usedB-1,Math.floor((f.to??0)*usedB)):otherC);
      else if(f.kind==='loop')fat(c,2);
      else if(f.kind==='size')w32(root+28,Math.max(0,Math.min(count*CS,Math.floor(A.length*(f.factor??.5)))));
    }
    const size=r32(root+28),parts=[],seen=new Set();let c=r16(root+26),len=0,broken='';
    while(c>=2&&c<count+2&&c<0xfff8&&len<size){if(seen.has(c)){broken='Circular FAT chain; stopped at first repeated cluster.';break;}seen.add(c);let pos=data+(c-2)*CS,take=Math.min(CS,size-len);parts.push(vol.subarray(pos,pos+take));len+=take;let next=r16(fat0+c*2);if(next>=0xfff8)break;c=next;}
    if(len<size&&!broken)broken='FAT chain ended before directory file size.';
    const out=new Uint8Array(len);let pos=0;for(const b of parts){out.set(b,pos);pos+=b.length;}
    return copy(p,out,{kind:'file',volume:vol,fatInfo:{clusters:usedA,otherClusters:usedB,expected:size,actual:len,broken}});
  }
  // G.711 companding, actual sample conversion and endian-aware signed samples.
  function decodeComp(u,fmt){if(fmt==='mulaw'){u=(~u)&255;let t=((u&15)<<3)+132;t<<=(u>>4)&7;return ((u&128)?132-t:t-132)/32768;}u^=0x55;let t=(u&15)<<4,seg=(u>>4)&7;t+=seg?0x108:8;if(seg>1)t<<=seg-1;return ((u&128)?t:-t)/32768;}
  let compTables={};
  function compEncode(v,fmt){if(!compTables[fmt]){let t=new Uint8Array(65536),d=Array.from({length:256},(_,i)=>decodeComp(i,fmt));for(let i=0;i<65536;i++){let x=(i-32768)/32768,b=0,e=2;for(let j=0;j<256;j++){let r=Math.abs(x-d[j]);if(r<e){e=r;b=j;}}t[i]=b;}compTables[fmt]=t;}return compTables[fmt][clamp(Math.round(v*32768+32768),0,65535)];}
  function samples(p){
    const fmt=p.sampleFormat||'u8',off=clamp(Math.round(p.headerBytes||0),0,p.bytes.length),sz=fmt==='s16'?2:1,le=p.endian!=='big',n=Math.floor((p.bytes.length-off)/sz),v=new Float32Array(n),dv=new DataView(p.bytes.buffer,p.bytes.byteOffset,p.bytes.byteLength);
    for(let i=0;i<n;i++){let j=off+i*sz;v[i]=fmt==='s16'?dv.getInt16(j,le)/32768:fmt==='mulaw'||fmt==='alaw'?decodeComp(p.bytes[j],fmt):(p.bytes[j]-128)/128;}
    return {v,fmt,off,sz,le,tail:p.bytes.subarray(off+n*sz)};
  }
  function packSamples(p,v,s,fmt=s.fmt,le=s.le){
    const sz=fmt==='s16'?2:1,n=s.off+v.length*sz+s.tail.length,a=new Uint8Array(n),dv=new DataView(a.buffer);a.set(p.bytes.subarray(0,s.off));a.set(s.tail,s.off+v.length*sz);
    for(let i=0;i<v.length;i++){let x=clamp(v[i],-1,1),j=s.off+i*sz;if(fmt==='s16')dv.setInt16(j,clamp(Math.round(x*32768),-32768,32767),le);else if(fmt==='mulaw'||fmt==='alaw')a[j]=compEncode(x,fmt);else a[j]=b8(128+x*128);}
    return copy(p,a,{sampleFormat:fmt,endian:le?'little':'big',headerBytes:s.off});
  }
  function audioFormat(p,q){
    if(q.conversion==='convert'){
      const f=packSamples({...p,headerBytes:q.headerBytes??p.headerBytes},samples({...p,headerBytes:q.headerBytes??p.headerBytes}).v,samples({...p,headerBytes:q.headerBytes??p.headerBytes}),q.format,q.endian!=='big');return {...f,sampleRate:+q.rate||44100,channels:+q.channels||1};
    }return {...p,sampleFormat:q.format||'u8',endian:q.endian||'little',headerBytes:clamp(+q.headerBytes||0,0,p.bytes.length),sampleRate:+q.rate||44100,channels:+q.channels||1};
  }
  function audioFX(type,p,q,other){
    p=sourceBytes(p,q);const s=samples(p),a=s.v,n=a.length;if(!n)return p;let out=new Float32Array(a);const lo=clamp(Math.floor((q.start??0)*n),0,n),hi=clamp(Math.ceil((q.end??1)*n),lo,n),len=hi-lo,rate=+q.rate||p.sampleRate||44100,mix=(q.mix??100)/100;
    if(type==='wave'&&['cut','duplicate','stretch','transplant'].includes(q.action)){
      let block=a.slice(lo,hi),b;if(q.action==='cut')b=new Float32Array(0);else if(q.action==='duplicate'){b=new Float32Array(block.length*2);b.set(block);b.set(block,block.length);}else if(q.action==='transplant')b=other?samples(other).v:block;else{b=new Float32Array(Math.max(1,Math.round(block.length*(q.stretch||150)/100)));for(let i=0;i<b.length;i++)b[i]=block[Math.min(block.length-1,Math.floor(i*block.length/b.length))]||0;}
      out=new Float32Array(lo+b.length+n-hi);out.set(a.subarray(0,lo));out.set(b,lo);out.set(a.subarray(hi),lo+b.length);return packSamples(p,out,s);
    }
    let low=0,env=0;const alpha=1-Math.exp(-TAU*(q.cutoff||1000)/rate),delay=Math.max(1,Math.round((q.ms||40)*rate/1000)),fb=(q.feedback??40)/100;
    for(let i=lo;i<hi;i++){let x=a[i],y=x,t=(i-lo)/Math.max(1,len),w=wave(q.wave||'sine',t*(q.freq||3)+(q.phase||0)/360,q.seed||1);
      if(type==='osc'){let v=w*(q.level??0)/100;y=q.op==='ring'?x*(1-(q.level??0)/100+v):q.op==='replace'?x*(1-(q.level??0)/100)+v:q.op==='xor'?((b8(128+x*127)^b8((v+1)*127.5))-128)/128:mod(x+v+1,2)-1;}
      else if(type==='amp'){y=clamp(x*(q.gain??100)/100*(+q.polarity?-1:1)+(q.bias||0)/100,-(q.clip??100)/100,(q.clip??100)/100);}
      else if(type==='modulator'){const m=inst({type:'modulator',params:q},i,n);y=q.mode==='ring'?x*m:q.mode==='am'?x*(m+1)/2:q.mode==='xor'?((b8(128+x*127)^b8((m+1)*127.5))-128)/128:q.mode==='gate'?(m>0?x:0):clamp(x+m,-1,1);}
      else if(type==='delay')y=x+(i-delay>=lo?out[i-delay]:0)*fb;
      else if(type==='reverb'){let sum=0;for(let k=1;k<=4;k++){const d=Math.round((q.decay||300)*rate/1000*k/5);if(i-d>=lo)sum+=out[i-d]*Math.pow((q.diffusion??55)/100,k)/2;}y=x+sum;}
      else if(type==='filter'){low+=alpha*(x-low);y=q.mode==='high'?x-low:q.mode==='band'?(x-low)*.6:low;}
      else if(type==='flanger'){let d=Math.max(1,Math.round(rate*.001*(1+((q.depth??50)/100)*8*(.5+.5*Math.sin(TAU*(q.rateHz??.5)*i/rate)))));y=x+(i-d>=lo?out[i-d]:0)*fb;}
      else if(type==='compressor'){let v=Math.abs(x),atk=Math.max(1,(q.attack||4)*rate/1000),rel=Math.max(1,(q.release||60)*rate/1000);env+=(v-env)/(v>env?atk:rel);let thr=(q.threshold??40)/100,g=env>thr?(thr+(env-thr)/(q.ratio||4))/Math.max(.001,env):1;y=x*g;}
      else if(type==='bitcrush'){let levels=2**clamp(q.bits??4,1,16),step=Math.max(1,Math.round(q.step||3));y=Math.round(a[lo+Math.floor((i-lo)/step)*step]*(levels/2))/(levels/2);}
      else if(type==='distortion'){let v=x*(q.drive??300)/100;y=q.clipMode==='wrap'?mod(v+1,2)-1:q.clipMode==='soft'?Math.tanh(v):clamp(v,-1,1);}
      else if(type==='wave'){let op=q.action;
        if(op==='reverse')y=a[hi-1-(i-lo)];else if(op==='invert')y=-x;else if(op==='hold'||op==='silence')y=0;else if(op==='repeat')y=a[lo+mod(i-lo,Math.max(1,Math.floor(len*(q.repeat||15)/100)))];else if(op==='crush')y=Math.round(x*(q.levels||8)/2)/((q.levels||8)/2);else if(op==='shift')y=a[lo+mod(i-lo+Math.round(len*(q.shift||10)/100),len)];else if(op==='draw'&&q.curve?.length>1){let t=(i-lo)/Math.max(1,len-1)*(q.curve.length-1),k=Math.floor(t);y=(q.curve[k]*(1-(t-k))+q.curve[Math.min(k+1,q.curve.length-1)]*(t-k))*2-1;}}
      out[i]=clamp(x*(1-mix)+y*mix,-1,1);
    }return packSamples(p,out,s);
  }

  async function runGraph(graph,env){
    const fb=graph.nodes.filter(n=>n.type==='feedback');if(!fb.length)return runPass(graph,env,{});let previous={},result;const rounds=Math.min(12,Math.max(1,...fb.map(n=>Math.round(+n.params.passes||3))));for(let k=0;k<rounds;k++){result=await runPass(graph,env,previous);if(result.error)return result;previous=result.stages;}return result;
  }
  async function runPass(graph,env,previous){
    const nodes=new Map(graph.nodes.map(n=>[n.id,n])),stages={},before={},visiting=new Set();
    function input(id,port=0){const edge=graph.edges.find(e=>e.to===id&&Number(e.port||0)===port&&!e.cut);if(!edge)throw Error('Missing cable to '+(nodes.get(id)?.type||id)+(port?' input B':''));return visit(edge.from);}
    async function visit(id){
      if(stages[id])return stages[id];if(visiting.has(id))throw Error('Feedback cable creates a cycle. Cut it to restore an acyclic data path.');const n=nodes.get(id);if(!n)throw Error('Unknown node');visiting.add(id);
      let p,q=n.params||{};try{
        if(n.type==='source')p=await env.source(q,id);
        else {const a=await input(id);before[id]=a;
          if(n.type==='output')p=a;
          else if(n.type==='feedback'){const e=graph.edges.find(e=>e.to===id&&+e.port===1&&!e.cut);const b=e?previous[e.from]:null;p=b?mixer(a,{mode:'blend',mix:q.mix??35},b):a;}
          else if(n.type==='custom'){if((env.depth||0)>12)throw Error('Custom device nesting limit reached.');if(!q.graph||!q.entry)throw Error('Invalid custom device.');const inner=await runGraph(q.graph,{...env,depth:(env.depth||0)+1,source:(s,k)=>k===q.entry?Promise.resolve(a):env.source(s,k)});if(inner.error)throw Error((q.name||'Custom device')+': '+inner.error);p=inner.result;}
          else if(n.type==='interpret'){
            if(q.mode==='image')p=a.kind==='rgb'?(rgbOk(a)?reorder(a,q.order):(()=>{throw Error('RGB length mismatch. Choose raw raster mode to reshape.')})()):await env.decode(a,q);
            else if(q.mode==='pcm'){const pcm=parseWav(a)||await env.pcm(a);p=rawRaster(pcm,q.width,q.order,false);}
            else p=rawRaster(a,q.width,q.order,q.mode==='gray');
          }else if(n.type==='encode')p=await env.encode(a,q);
          else if(n.type==='processor'){
            p=env.transform?await env.transform(n.type,a,q,null):transform(n.type,a,q,null);
            if(q.format==='jpeg'||q.format==='png'||(q.quant||[]).some(x=>x!=null))p=await env.encode(p,{...q,format:q.format==='png'?'png':'jpeg'});
          }else if(['flash','controller','fat'].includes(n.type)){
            const dirty=(q.faults||[]).length>0||Object.values(q.faults||{}).some(Boolean)||q.force;
            if(!dirty)p=a;else {let raw=a.kind==='rgb'?await env.encode(a,{format:'jpeg',quality:92}):a;const e=graph.edges.find(e=>e.to===id&&Number(e.port||0)===1&&!e.cut);const b=e?await visit(e.from):q.otherFile?await env.source({file:q.otherFile},id+'B'):null;let other=b?.kind==='rgb'?await env.encode(b,{format:'jpeg',quality:92}):b;p=env.transform?await env.transform(n.type,raw,q,other):transform(n.type,raw,q,other);}
          }else {const e=graph.edges.find(e=>e.to===id&&Number(e.port||0)===1&&!e.cut);let b=e?await visit(e.from):q.otherFile?await env.source({file:q.otherFile},id+'B'):null;if(n.type==='mixer'&&!b)throw Error('Connect a second input to mixer.');if(n.type==='buffer'&&b?.kind==='file')b=await env.decode(b,{order:'interleaved'});p=env.transform?await env.transform(n.type,a,q,b):transform(n.type,a,q,b);}
        }
        stages[id]=p;return p;
      }finally{visiting.delete(id);}
    }
    try{const id=graph.nodes.find(n=>n.type==='output'&&n.id===graph.activeOutput)?.id||graph.nodes.find(n=>n.type==='output')?.id;if(!id)throw Error('Add an Output node.');return {result:await visit(id),stages,before,error:null};}
    catch(e){return {result:null,stages,before,error:String(e.message||e)};}
  }
  return {wave,hash,reorder,rawRaster,rgbOk,resizeRGB,transform,parseWav,runGraph,inst,modulation,fatVolume,samples};
}
const DataEngine=createDataEngine();

/* The ground everything stands on: numbers, chance, and packets of bytes.
   A packet is {kind:'rgb'|'file', width, height, order, bytes}. Nothing in this folder knows about the screen. */
const Bytes=(function(){
 const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mod=(v,n)=>((v%n)+n)%n,b8=v=>v<=0?0:v>=255?255:Math.round(v);
 /* chance that always falls the same way: the same number in, the same number between 0 and 1 out */
 const hash=n=>{n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967295;};
 function wave(type,t,seed=1){const f=mod(t,1);if(type==='square')return f<.5?1:-1;if(type==='triangle')return 1-4*Math.abs(f-.5);if(type==='saw')return 2*f-1;if(type==='noise')return 2*hash((Math.floor(t*4096)+seed)|0)-1;return Math.sin(TAU*f);}
 const whole=p=>p.kind==='rgb'&&p.width>0&&p.height>0&&p.bytes.length===p.width*p.height*3;
 /* the three colours one after the other instead of pixel by pixel, read as pixels all the same */
 function planar(p){const n=p.width*p.height,a=p.bytes,o=new Uint8Array(n*3);for(let i=0;i<n;i++){o[3*i]=a[i];o[3*i+1]=a[n+i];o[3*i+2]=a[2*n+i];}return {...p,bytes:o};}
 /* any bytes, taken for pixels */
 /* the other way: all red values first, then all green, then all blue */
 function planes(p){const n=p.width*p.height,a=p.bytes,o=new Uint8Array(n*3);for(let i=0,j=0;i<n;i++,j+=3){o[i]=a[j];o[n+i]=a[j+1];o[2*n+i]=a[j+2];}return {...p,bytes:o};}
 function raster(bytes,width){const h=Math.max(1,Math.ceil(Math.ceil(bytes.length/3)/width)),o=new Uint8Array(width*h*3);o.set(bytes);return {kind:'rgb',bytes:o,width,height:h,order:'interleaved'};}
 function resize(p,w,h){if(w===p.width&&h===p.height)return p;const a=p.bytes,o=new Uint8Array(w*h*3),X=new Int32Array(w);for(let x=0;x<w;x++)X[x]=Math.min(p.width-1,Math.floor((x+.5)*p.width/w))*3;
  for(let y=0,j=0;y<h;y++){const r=Math.min(p.height-1,Math.floor((y+.5)*p.height/h))*p.width*3;for(let x=0;x<w;x++,j+=3){const i=r+X[x];o[j]=a[i];o[j+1]=a[i+1];o[j+2]=a[i+2];}}return {...p,bytes:o,width:w,height:h};}
 /* ---------- large pictures
    Every part was tuned on a picture of about 900 x 600. A larger sensor is read out in several passes: pass (0,0) takes
    every c-th pixel of every c-th row, pass (1,0) the pixels beside them, and so on. Each pass is a picture of the size
    the parts know, so a fault looks the same at 1 and at 24 megapixels, and no detail is lost. */
 const REF=540000;
 /* megapixels of the sensor. 0: the picture's own size, for a clip at most 3. Cameras from before that say nothing had 3 */
 const mega=(mp,clip)=>mp===0?clip?3:24:mp??3;
 function plan(W,H,mp){const px=W*H,lim=Math.min(mp||24,24)*1e6;
  if(px<=lim){const q=Math.sqrt(px/REF);if(q<1.5)return {w:W,h:H,cell:1};
   /* full size: no resampling, at most a few pixels at the edge fall away. Take the number of passes that loses least */
   let best=null;for(let c=Math.max(1,Math.ceil(q*.75));c<=q*1.34;c++){const w=W-W%c,h=H-H%c,cost=(1-w*h/px)*400+Math.abs(Math.log(c/q));if(!best||cost<best.cost)best={w,h,cell:c,cost};}return {w:best.w,h:best.h,cell:best.cell};}
  const k=Math.sqrt(lim/px),c=Math.max(1,Math.round(Math.sqrt(lim/REF)));return {w:Math.max(1,Math.round(W*k/c))*c,h:Math.max(1,Math.round(H*k/c))*c,cell:c};}
 /* the same picture on a sensor with fewer pixels, res on the longer side */
 const fewer=(w,h,cell,res)=>{const l=Math.max(w,h),c=Math.max(1,Math.round(cell*res/l)),s=v=>Math.max(1,Math.round(v*res/l/c))*c;return {w:s(w),h:s(h),cell:c};};
 function thin(p,c,px=0,py=0,into){if(c<2)return p;const w=Math.floor(p.width/c),h=Math.floor(p.height/c),a=p.bytes,o=into||new Uint8Array(w*h*3),s=c*3,row=p.width*3;for(let y=0,j=0;y<h;y++){let i=(y*c+py)*row+px*3;for(let x=0;x<w;x++,j+=3,i+=s){o[j]=a[i];o[j+1]=a[i+1];o[j+2]=a[i+2];}}return {...p,bytes:o,width:w,height:h};}
 /* runs f once for every pass and puts the picture together again. f(packet, pass) also gets a way to take the same pass of
    another picture. If the first pass comes back untouched, so does the whole picture */
 function passes(p,c,f){if(p.kind!=='rgb'||c<2||p.width%c||p.height%c)return f(p,q=>q);let o=null;const w=p.width/c,h=p.height/c,buf=new Uint8Array(w*h*3),s=c*3,row=p.width*3;
  for(let py=0;py<c;py++)for(let px=0;px<c;px++){const q=thin(p,c,px,py,buf),r=f(q,m=>thin(m,c,px,py));if(!o){if(r.bytes===buf)return p;o=new Uint8Array(p.bytes.length);}const a=r.bytes;for(let y=0,j=0;y<h;y++){let i=(y*c+py)*row+px*3;for(let x=0;x<w;x++,j+=3,i+=s){o[i]=a[j];o[i+1]=a[j+1];o[i+2]=a[j+2];}}}
  return {...p,bytes:o};}
 /* The file of a large picture is stored in tiles of t x t blocks, one tile after the other. So a row in the file covers the same
    share of the picture at every size, and damage in the file has the same shape */
 function tiles(p,t){const w=p.width,h=p.height;while(t>1&&Math.ceil(w/8/t)*t*t*8>65000)t--;if(t<2)return {...p,tile:1};const mc=Math.ceil(w/8/t),W=mc*t*t*8,H=Math.ceil(h/8/t)*8,o=new Uint8Array(W*H*3),a=p.bytes;
  each(w,h,t,W,H,(i,x,y)=>{for(let k=0,j=(Math.min(h-1,y)*w+Math.min(w-1,x))*3;k<8;k++,i+=3){o[i]=a[j];o[i+1]=a[j+1];o[i+2]=a[j+2];if(x+k<w-1)j+=3;}});return {...p,bytes:o,width:W,height:H,tile:t};}
 /* back again. If the damage changed the size of the picture, it repeats */
 function untile(p,t,w,h){const mc=Math.ceil(w/8/t),W=mc*t*t*8,H=Math.ceil(h/8/t)*8,a=p.bytes,o=new Uint8Array(w*h*3),same=p.width===W&&p.height===H;
  each(w,h,t,W,H,(i,x,y)=>{if(y>=h||x>=w)return;const n=Math.min(8,w-x);if(!same)i=((i/3/W|0)%p.height*p.width+i/3%W%p.width)*3;for(let k=0,j=(y*w+x)*3;k<n;k++,i+=3,j+=3){o[j]=a[i];o[j+1]=a[i+1];o[j+2]=a[i+2];}});return {...p,bytes:o,width:w,height:h};}
 /* every line of eight pixels: where it lies in the tiled picture, and where in the real one */
 function each(w,h,t,W,H,f){for(let y=0,i=0;y<H;y++)for(let b=0;b<W/8;b++,i+=24){const m=b/(t*t)|0,k=b%(t*t);f(i,(m*t+k%t)*8,((y>>3)*t+(k/t|0))*8+(y&7));}}
 return {tiles,untile,TAU,clamp,mod,b8,hash,wave,whole,planar,planes,raster,resize,mega,plan,fewer,thin,passes};
})();

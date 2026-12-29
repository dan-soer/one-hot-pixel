// The damage alone as a file: the same pixels as in the Damage view, everything else transparent.
await idle();const said=async(re,n=600)=>{for(let i=0;i<n&&!re.test($('toast').textContent);i++)await wait(40);return re.test($('toast').textContent);},hush=()=>{$('toast').textContent='';},full=async()=>{await wait(60);await idle();for(let i=0;i<400&&!result.exact;i++)await wait(20);await wait(100);};
const file=async name=>{const l=await Mac.send({do:'peek',name}),b=await createImageBitmap(await Mac.read(l[0])),c=Scene.mk(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);return x.getImageData(0,0,b.width,b.height);};
const shown=()=>{const c=$('picB');return c.getContext('2d').getImageData(0,0,c.width,c.height);};
const check=async(name,t)=>{const f=await file(name),v=shown(),rgb=result.rgb,k=Math.max(1,Math.floor(f.width/v.width)),W=result.rgb.width;let off=0,wrong=0,seen=0;for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++){const i=(y*f.width+x)*4,q=(Math.min(v.height-1,y/k|0)*v.width+Math.min(v.width-1,x/k|0))*4;if(f.data[i+3]!==v.data[q+3])off++;if(f.data[i+3]){seen++;if(!ui.open){const j=(y*W+x)*3;if(f.data[i]!==rgb.bytes[j]||f.data[i+1]!==rgb.bytes[j+1]||f.data[i+2]!==rgb.bytes[j+2])wrong++;}}}
 ok(!off&&!wrong&&seen>0&&seen<f.width*f.height&&f.width===sensorSize().w,t,[off,wrong,seen,f.width,v.width].join());return seen;};
fromMac('export',{});await said(/^Saved/);const plain=await file('001_dusk_databand.png');ok(plain.data.every((v,i)=>i%4!==3||v===255),'Export Picture has no holes, as before');
fromMac('damage',{});await full();ok($('cap').lastChild.textContent==='Export Damage','the button says what it saves');
hush();await tap($('cap').lastChild);await said(/^Saved/);const a=await check('001_dusk_damage.png','the file has the pixels of the view, and holes elsewhere');await shot('view');
DB.dmgT=25;await wait(100);hush();fromMac('exportCut',{});ok(await said(/^Saved/),'saved again',$('toast').textContent);const b=await check($('toast').textContent.slice(6,-1),'a higher threshold leaves more out');ok(b<a,'fewer pixels',a+' '+b);
DB.dmgT=7;DB.openPart(at('clock').id);await full();hush();fromMac('exportCut',{});await said(/^Saved/);await check($('toast').textContent.slice(6,-1),'with a part open it is the damage of that part');DB.leave();await full();
{const e=S.edges,p=S.patch;S.edges=[{id:'e900',from:at('in').id,to:at('out').id,port:0}];S.patch=[];DB.done();await full();window._e=[e,p];}hush();fromMac('exportCut',{});ok(await said(/No damage is above/),'nothing to see is not saved',$('toast').textContent);[S.edges,S.patch]=window._e;DB.done();await full();
fromMac('image',{});await full();ok($('cap').lastChild.textContent==='Export PNG','in the other views it saves the picture');
hush();fromMac('open',{});await wait(500);await full();fromMac('damage',{});await full();ok(sensorSize().w>result.damage.width,'a large picture is seen in cells');hush();fromMac('exportCut',{});await said(/^Saved/);await check('photo_damage.png','its file has the full size and the same shapes');
hush();fromMac('exportCutFolder',{});ok(await said(/^(Saved|Nothing)/),'folder',$('toast').textContent);
/* a clip: every frame with its holes, as ProRes 4444 */
fromMac('folder',{});if(DB.side!=='folder')fromMac('folder',{});await wait(200);[...document.querySelectorAll('#fhead button')].find(b=>b.textContent==='Test Clip').click();await full();ok($('cap').lastChild.textContent==='Export Damage','the button in a clip');
hush();fromMac('exportCut',{});ok(await said(/^Saved .*_0001_damage\.png/),'one frame of it',$('toast').textContent);hush();await tap($('cap').lastChild);ok(await said(/^Saved harbour-garden_damage\.mov\.$/,1500),'the clip is saved with its holes',$('toast').textContent);
await done();

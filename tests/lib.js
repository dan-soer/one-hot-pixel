// Shared by all tests: mouse, keys, trackpad and reporting. Runs inside the real app window.
let fails=0;const say=t=>Mac.send({do:'log',text:t}),ok=(c,t,x='')=>{if(!c)fails++;return say((c?'ok    ':'FAIL  ')+t+(c?'':'  '+x));};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),idle=async()=>{await wait(150);for(let i=0;i<200&&(DB.busy||!result);i++)await wait(40);await wait(260);};
const M=(type,x,y)=>Mac.send({do:'mouse',type,x,y}),click=async(x,y)=>{await M('down',x,y);await M('up',x,y);await idle();};
const drag2=async(a,b,n=8)=>{await M('down',...a);for(let i=1;i<=n;i++){await M('drag',a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);await wait(12);}await M('up',...b);await idle();};
const el=q=>document.querySelector(q),mid=e=>{const r=(typeof e==='string'?el(e):e).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];},tap=e=>click(...mid(e));
const key=(k,o={})=>Mac.send({do:'key',key:k,...o}).then(idle),shot=name=>Mac.send({do:'shot',name}),cmd=async c=>{fromMac(c,{});await idle();},n=()=>DB.V.list.length;
const at=t=>S.nodes.find(k=>k.type===t),part=t=>el(`#parts [data-id="${at(t).id}"]`),btn=l=>el(`#line [aria-label="${l}"]`);
const area=()=>{const r=el('#parts .open .areahit').getBoundingClientRect();return (u,v)=>[r.x+u*r.width,r.y+v*r.height];};
const right=async(e,x,y)=>{const t=typeof e==='string'?el(e):e,[a,b]=x===undefined?mid(t):[x,y],v=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:a,clientY:b});t.dispatchEvent(v);await wait(30);return v.defaultPrevented;},menuOf=()=>$('menu').hidden?[]:[...document.querySelectorAll('#menu button')].map(b=>b.querySelector('span').firstChild.textContent),choose=async t=>{const b=[...document.querySelectorAll('#menu button')].find(b=>b.querySelector('span').firstChild.textContent===t);if(b)b.click();await idle();return !!b;};
const swipe2=async(x,y,dx,dy,n=8,natural=false)=>{await Mac.send({do:'wheel',x,y,dx,dy,natural,phase:1});for(let i=1;i<n;i++)await Mac.send({do:'wheel',x,y,dx,dy,natural,phase:2});await Mac.send({do:'wheel',x,y,dx:0,dy:0,phase:4});await idle();};
const pinch2=async(x,y,to)=>{const t=document.elementFromPoint(x,y),ev=(k,s)=>t.dispatchEvent(Object.assign(new Event(k,{bubbles:true,cancelable:true}),{scale:s,clientX:x,clientY:y}));ev('gesturestart',1);for(let i=1;i<=8;i++){ev('gesturechange',1+(to-1)*i/8);await wait(12);}ev('gestureend',to);await idle();};
/* the largest difference of any colour: another graphics chip may round by a step or two, another picture is far off */
const apart=(a,b)=>{let m=a.length===b.length?0:999;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m;};
/* until an element has come to rest: how long the bench takes to move depends on how busy the Mac is */
const still=async q=>{let a='',same=0;for(let i=0;i<60&&same<3;i++){const e=el(q),b=e?mid(e).map(Math.round).join():'';same=b&&b===a?same+1:0;a=b;await wait(50);}};
const errs=[];addEventListener('error',e=>errs.push(e.message+' '+(e.filename||'')+':'+e.lineno));addEventListener('unhandledrejection',e=>errs.push(String(e.reason&&e.reason.stack||e.reason)));
addEventListener('securitypolicyviolation',e=>errs.push('CSP '+e.violatedDirective+' '+e.blockedURI));
const done=async()=>{ok(!errs.length,'no script errors',errs.join(' | '));await say(fails?`${fails} FAILED`:'ALL PASSED');};
const synth={kind:'rgb',width:90,height:60,order:'interleaved',bytes:Uint8Array.from({length:90*60*3},(_,i)=>(i*7+Math.floor(i/270)*13)&255)};
const oldDevice=(ports,extra={})=>({nodes:[{id:'n1',type:'in',p:{seed:0}},{id:'n2',type:'sensor',p:{seed:5,...extra}},{id:'n3',type:'out',p:{seed:0}},...ports.map((p,i)=>({id:'i'+i,type:'osc',p:{seed:0,wave:['triangle','square','saw'][i%3],d:{freq:3+i*4,phase:40*i,level:60,swing:.6}}}))],edges:[{id:'e1',from:'n1',to:'n2',port:0},{id:'e2',from:'n2',to:'n3',port:0}],patch:ports.map((p,i)=>({id:'c'+i,from:'i'+i,to:'n2',port:p}))});
const through=async g=>(await Engine.run(g,{exp:1,source:async()=>({key:'synth',pkt:synth})})).rgb.bytes;
const sum=b=>{let a=0,c=1;for(const v of b){a=(Math.imul(a,31)+v)|0;c=(c+(a>>>3))|0;}return (a>>>0)+'/'+(c>>>0);};
/* New Project, and waits until it stands on the bench */
const freshOne=async()=>{const v=DB.V;fromMac('new',{});for(let i=0;i<500&&DB.V===v;i++)await wait(20);await idle();};
/* opens what the test was given, and waits until it is in the camera in place of the samples */
const openMine=async()=>{await fromMac('open',{});for(let i=0;i<500&&(Folder.list.some(e=>e.gen)||!Folder.list.some(e=>e.id===S.file));i++)await wait(20);await idle();};
/* a short clip drawn by the app, where every frame and the change of scene are known. Older projects have it too */
const testClip=async()=>{const c=media.find(m=>m.gen&&m.frames>1);if(!Folder.list.includes(c)){await Mac.send({do:'answer',text:'drop'});await freshOne();Folder.own([...Folder.list.filter(e=>!e.clip),c]);}await DB.showPic(c);};
const exportBtn=()=>[...document.querySelectorAll('#stage button')].find(b=>b.textContent==='Export…');

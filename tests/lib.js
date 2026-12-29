// Shared by all tests: mouse, keys, trackpad and reporting. Runs inside the real app window.
let fails=0;const say=t=>Mac.send({do:'log',text:t}),ok=(c,t,x='')=>{if(!c)fails++;return say((c?'ok    ':'FAIL  ')+t+(c?'':'  '+x));};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),idle=async()=>{await wait(80);for(let i=0;i<200&&(running||want||flight||loadingFiles);i++)await wait(40);await wait(60);};
const M=(type,x,y)=>Mac.send({do:'mouse',type,x,y}),click=async(x,y)=>{await M('down',x,y);await M('up',x,y);await idle();};
const drag2=async(a,b)=>{await M('down',...a);for(let i=1;i<=8;i++){await M('drag',a[0]+(b[0]-a[0])*i/8,a[1]+(b[1]-a[1])*i/8);await wait(12);}await M('up',...b);await idle();};
const mid=e=>{const r=(typeof e==='string'?document.querySelector(e):e).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];},tap=e=>click(...mid(e));
const key=(k,o={})=>Mac.send({do:'key',key:k,...o}).then(idle),shot=name=>Mac.send({do:'shot',name}),n=()=>V.order.length;
const area=()=>{const b=boardEl(),m=b.getScreenCTM();return (u,v)=>[m.a*(AR.x+u*AR.w)+m.e,m.d*(AR.y+v*AR.h)+m.f];};
const errs=[];addEventListener('error',e=>errs.push(e.message));addEventListener('unhandledrejection',e=>errs.push(String(e.reason)));
addEventListener('securitypolicyviolation',e=>errs.push('CSP '+e.violatedDirective+' '+e.blockedURI));

const swipe2=async(x,y,dx,dy,n=8,glide=0)=>{await Mac.send({do:'wheel',x,y,dx,dy,phase:1});for(let i=1;i<n;i++)await Mac.send({do:'wheel',x,y,dx,dy,phase:2});await Mac.send({do:'wheel',x,y,dx:0,dy:0,phase:4});for(let i=0;i<glide;i++)await Mac.send({do:'wheel',x,y,dx,dy,glide:i?2:1});};
const pinch2=async(x,y,to)=>{const t=document.elementFromPoint(x,y),ev=(k,s)=>t.dispatchEvent(Object.assign(new Event(k,{bubbles:true,cancelable:true}),{scale:s,clientX:x,clientY:y}));ev('gesturestart',1);for(let i=1;i<=8;i++){ev('gesturechange',1+(to-1)*i/8);await wait(12);}ev('gestureend',to);};
const done=async()=>{ok(!errs.length,'no script errors',errs.join(' | '));await say(fails?`${fails} FAILED`:'ALL PASSED');};
/* a camera as an earlier version saved it, on a small made-up picture */
const synth={kind:'rgb',width:90,height:60,order:'interleaved',bytes:Uint8Array.from({length:90*60*3},(_,i)=>(i*7+Math.floor(i/270)*13)&255)};
const oldDevice=(ports,extra={})=>({nodes:[{id:'n1',type:'in',p:{seed:0}},{id:'n2',type:'sensor',p:{seed:5,...extra}},{id:'n3',type:'out',p:{seed:0}},...ports.map((p,i)=>({id:'i'+i,type:'osc',p:{seed:0,wave:['triangle','square','saw'][i%3],d:{freq:3+i*4,phase:40*i,level:60,swing:.6}}}))],edges:[{id:'e1',from:'n1',to:'n2',port:0},{id:'e2',from:'n2',to:'n3',port:0}],patch:ports.map((p,i)=>({id:'c'+i,from:'i'+i,to:'n2',port:p}))});
const through=async g=>(await Pipe.run(g,{frame:0,frames:1,fps:12,scale:1,exp:1,srcId:'t',width:90,stages:null,media:()=>null,source:async()=>({key:'synth',pkt:synth})})).rgb.bytes;
const sum=b=>{let a=0,c=1;for(const v of b){a=(Math.imul(a,31)+v)|0;c=(c+(a>>>3))|0;}return (a>>>0)+'/'+(c>>>0);};

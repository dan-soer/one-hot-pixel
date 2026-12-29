/* What you see of the picture, and how much room it gets. */
/* k: 1 shows the whole picture. x, y: the spot of the picture in the middle of the stage. l, r: the part of its width in sight */
const look={k:1,x:.5,y:.5,l:0,r:1};let split=0;
const stageXY=e=>{const r=$('stage').getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2];};
const wide=()=>{const st=$('stage');return Math.min(st.clientWidth-20,(st.clientHeight-20)*(ui.aspect||1.5));};
const picIn=()=>look.k>1.001;
/* puts the frame in place. The spot stays, whatever happens to the size of the window, the picture or the view */
function fit(a){ui.aspect=a;const st=$('stage'),W=st.clientWidth,H=st.clientHeight,F=$('frame'),s=F.style;look.k=clamp(look.k,1,picMax());const w=Math.floor(wide()*look.k),h=Math.floor(w/a),mid=(v,D,S)=>D<=S?.5:clamp(v,S/2/D,1-S/2/D);
 look.x=mid(look.x,w,W);look.y=mid(look.y,h,H);s.width=w+'px';s.height=h+'px';s.transform=picIn()?`translate(${Math.round((.5-look.x)*w)}px,${Math.round((.5-look.y)*h)}px)`:'';
 const l=Math.max(0,look.x*w-W/2),r=Math.max(0,w-look.x*w-W/2),t=Math.max(0,look.y*h-H/2),b=Math.max(0,h-look.y*h-H/2);look.l=l/w;look.r=1-r/w;for(const [k,v] of [['l',l],['r',r],['t',t],['b',b]])s.setProperty('--v'+k,v+'px');
 F.classList.toggle('px',w/$('pic').width*devicePixelRatio>=2);document.body.classList.toggle('picIn',picIn());$('picFit').hidden=!picIn()||ui.view==='hex';$('picFit').textContent=Math.round(w/curMedia().w*100)+' %';if(ui.view==='compare')setWipe(ui.wipe);}
const picMax=()=>Math.max(8,curMedia().w*32/wide());
/* x, y: the pointer, counted from the middle of the stage. spot: what lies under it; one gesture holds on to one spot */
const spotOf=(x,y)=>{const w=wide()*look.k;return [clamp(look.x+x/w,0,1),clamp(look.y+y/w*(ui.aspect||1.5),0,1)];};
function zoomPic(f,x=0,y=0,spot=spotOf(x,y)){if(ui.view==='hex')return;const a=ui.aspect||1.5,k=clamp(look.k*f,1,picMax()),v=wide()*k;look.x=spot[0]-x/v;look.y=spot[1]-y/v*a;look.k=k;fit(a);}
function movePic(dx,dy){const a=ui.aspect||1.5,w=wide()*look.k;look.x-=dx/w;look.y-=dy/w*a;fit(a);}
let glideP=0;
function flyPic(k,x,y){cancelAnimationFrame(glideP);const k0=look.k,t0=performance.now(),at=spotOf(x,y),go=u=>zoomPic(k0*Math.pow(k/k0,u)/look.k,x,y,at);if(reduced.matches||document.hidden){go(1);return;}(function f(t){const u=clamp((t-t0)/180,0,1);go(1-(1-u)*(1-u));if(u<1)glideP=requestAnimationFrame(f);})(t0);}
const wholePic=()=>flyPic(1,0,0);
$('picFit').onclick=wholePic;
const onPic=e=>ui.view!=='hex'&&!e.target.closest('#wipe,#fault,#picFit');
$('stage').addEventListener('wheel',e=>{if(ui.view==='hex')return;e.preventDefault();if(pinch||!picIn())return;const u=e.deltaMode===1?16:1;movePic(-e.deltaX*u,-e.deltaY*u);},{passive:false});
/* one pixel of the picture on one point of the screen, at least twice as large; and back */
$('stage').addEventListener('dblclick',e=>{if(!onPic(e))return;if(picIn())wholePic();else flyPic(Math.max(2,curMedia().w/wide()),...stageXY(e));});
$('stage').addEventListener('pointerdown',e=>{if(e.button||!picIn()||!onPic(e))return;let x=e.clientX,y=e.clientY;const end=()=>document.body.classList.remove('picDrag');drag(e,{start(){document.body.classList.add('picDrag');},move(ev){movePic(ev.clientX-x,ev.clientY-y);x=ev.clientX;y=ev.clientY;},end,cancel:end});});

/* ---------- the line between bench and monitor. split: the bench's share of the width, 0: as designed */
function setSplit(v){const M=$('main'),W=M.clientWidth;split=v?clamp(v,.2,.8):0;M.style.gridTemplateColumns=split?`${clamp(Math.round(split*W),Math.min(545,W-360),W-360)}px minmax(0,1fr)`:'';const l=$('left').offsetWidth;$('left').classList.toggle('slim',l<700);$('monitor').classList.toggle('slim',W-l<470);$('split').setAttribute('aria-valuenow',Math.round(l/W*100));}
/* everything follows while you drag; the parts themselves are only moved, not drawn again */
function follow(){relayout();drawCables();applyCam();if(ui.open&&!ui.manual)snap();if(ui.aspect)fit(ui.aspect);}
const settled=()=>{drawAll();if(result)show();report();};
{const s=$('split');let raf=0;
 s.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();const r=$('main').getBoundingClientRect(),off=e.clientX-$('left').getBoundingClientRect().right;let x=0;document.body.classList.add('splitting');const end=()=>{document.body.classList.remove('splitting');cancelAnimationFrame(raf);raf=0;};
  drag(e,{move(ev){x=ev.clientX;if(!raf)raf=requestAnimationFrame(()=>{raf=0;setSplit((x-off-r.left)/r.width);follow();});},end(ev){end();setSplit((ev.clientX-off-r.left)/r.width);split=$('left').offsetWidth/r.width;follow();settled();},click:end,cancel:end},'split');});
 s.addEventListener('dblclick',()=>{setSplit(0);follow();settled();});
 s.addEventListener('keydown',e=>{const d={ArrowLeft:-.02,ArrowRight:.02}[e.key];if(!d&&e.key!=='Home')return;e.preventDefault();e.stopPropagation();setSplit(d?$('left').offsetWidth/$('main').clientWidth+d:0);follow();settled();});}
addEventListener('resize',()=>setSplit(split));

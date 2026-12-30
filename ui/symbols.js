/* Every symbol of the interface: 20 x 20, one line of 1.6 with square ends, and in every symbol one solid part.
   SYM holds them as small pictures for buttons, SYM.raw as bare shapes for the drawings in bar.js. */
const SYM=(function(){
 const F=d=>`<path class="mf" fill-rule="evenodd" d="${d}"/>`,L=d=>`<path class="ml" d="${d}"/>`,o=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`,b=(x,y,w,h)=>`M${x} ${y}h${w}v${h}h${-w}Z`;
 /* six iris blades with a gap between them */
 const iris=(()=>{const p=(r,a)=>[10+Math.cos(a)*r,10+Math.sin(a)*r],R=8.6,r=3.7;let d='';for(let i=0;i<6;i++){const a=i*Math.PI/3,v=p(r,a),w=p(r,a+Math.PI/3),hit=(q,u)=>{const dx=u[0]-q[0],dy=u[1]-q[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,px=u[0]-10,py=u[1]-10,B=px*ux+py*uy,t=-B+Math.sqrt(B*B-(px*px+py*py-R*R));return [u[0]+ux*t,u[1]+uy*t];},z=p(r,a-Math.PI/3),A=hit(z,v),E=hit(v,w),arc=[1,2,3].map(k=>{const a0=Math.atan2(A[1]-10,A[0]-10);let a1=Math.atan2(E[1]-10,E[0]-10);if(a1<a0)a1+=2*Math.PI;return p(R,a0+(a1-a0)*k/4);}),q=[v,A,...arc,E,w],c=[0,1].map(k=>q.reduce((s,e)=>s+e[k],0)/q.length);d+='M'+q.map(e=>e.map((x,k)=>(c[k]+(x-c[k])*.86).toFixed(2)).join(' ')).join('L')+'Z';}return d;})();
 const S1={
  shutter:F(iris),
  home:L('M1.800 6.500V2.800H6M14 2.800H18.200V6.500M18.200 13.500V17.200H14M6 17.200H1.800V13.500')+F(b(5.500,7,9,6)),
  tidy:F(b(2,5.500,4,6)+b(8,5.500,4,6)+b(14,5.500,4,6))+L('M1 14.300H19M4 14.300V17.500M10 14.300V17.500M16 14.300V17.500'),
  damage:F('M1.500 3.500H9L6.800 8 10 10.500 6.800 13 7.600 16.500H1.500ZM11.300 3.500H18.500V16.500H9.900L9.300 14 12.800 10.500 9.400 7.500Z'),
  scopes:L('M2.300 1.500V17.700H19M4.500 12L7.300 5.500 10.500 13.500 13.500 7 15.500 10.500H19')+F(b(5.500,15.500,1.600,1.600)+b(9.700,15.500,1.600,1.600)+b(13.900,15.500,1.600,1.600)),
  tree:L('M4 10H15M9.500 3.800V16.200M8.700 3.800H15M8.700 16.200H15')+F(b(1,7.500,5,5)+b(14,1.500,4.600,4.600)+b(14,7.700,4.600,4.600)+b(14,13.900,4.600,4.600)),
  folder:F('M1.500 3.500H8L9.700 5.800H18.500V7.200H1.500ZM1.500 8.700H18.500V16.500H1.500Z'+b(4.500,11,4,3)+b(11,11,4,3)),
  usbOut:F('M1 6H8.500V14H1Z'+b(3,9.200,3.500,1.600)+'M9.500 7.800H12V12.200H9.500ZM16.200 6.500L19.700 10 16.200 13.500Z')+L('M13.200 10H17'),
  usbIn:F('M1 6H8.500V14H1Z'+b(3,9.200,3.500,1.600)+'M9.500 7.800H12V12.200H9.500ZM16.700 6.500L13.200 10 16.700 13.500Z')+L('M16 10H19.500'),
  folderIn:F('M1.500 3.500H8L9.700 5.800H18.500V7.200H1.500ZM1.500 8.700H18.500V17H1.500Z'+'M9.200 10h1.600v2h2v1.600h-2v2h-1.600v-2h-2v-1.600h2Z'),
  blade:F('M2 12L4 6.500 8.300 9.500 9 17 4.800 16ZM5 5.500L9 2.500 14.800 3.500 9 8.300ZM10 9.500L15.800 4.500 18.500 9 16.500 15 10.600 17Z'),
  flame:F('M10 18.500C5 18.500 3 15 4 11.500 4.800 9 7 8.300 6.800 5 9 6 9.500 8 9.300 9.300 11.500 7.500 12 4.500 10.800 1.200 15 3.800 17 8.500 16.200 12.800 15.500 16.500 13 18.500 10 18.500ZM10 17C12 15.500 12 13.500 10 11.500 8 13.500 8 15.500 10 17Z'),
  bad:L('M10 1V8')+F('M6.500 6H13.500L10 11.500ZM2 10H6.500L10 15 13.500 10H18V18.500H2Z'),
  wear:F('M1.500 4H9L1.500 11.500ZM11.500 4H16L4 16H1.500V14ZM18.500 4V5.500L8 16H6.500ZM18.500 8.500V16H11Z'),
  erase:F('M9.300 2L17.500 8.500 12.700 13.500 4.500 7ZM3.500 8L11.700 14.500 9.700 16.500H6L1.500 12.500V10Z')+L('M1 18.200H19'),
  help:L('M5.800 7V3H14.200V8.300L10 11V13.800')+F(b(9,16,2,2.500))};
 const o2={};for(const k in S1)o2[k]=`<svg class="sy sg" viewBox="0 0 20 20" aria-hidden="true">${S1[k]}</svg>`;o2.raw=S1;return o2;
})();
/* the two things in your hand. The tip is at 0,0 */
const HAND={
 blade:'<svg viewBox="-3 -25 28 28" width="28" height="28"><path class="hb" d="M0 0L2.500-9 8.500-18.500 16-21.500 22-15.500 21-8 13.500-2.500Z"/><path class="hs" d="M0 0L13.500-2.500 21-8 11-9.500Z"/><path class="he" d="M2.500-9L11-9.500 16-21.500M11-9.500L21-8M11-9.500L0 0"/></svg>',
 flame:'<svg viewBox="-13 -29 26 32" width="26" height="32"><g class="fl1"><path fill="#e63825" d="M0 1C-7 1-10-5-8.500-11-7.500-15-4.500-16-4.500-21-1-19.500-.5-16-.6-14 2.500-17 3.500-23 1.500-28 8-24 11-15 9.500-8 8.500-2 5 1 0 1Z"/></g><g class="fl2"><path fill="#ffbc00" d="M0 .5C-5 .5-6.500-4-5-8-4-10.500-2-11-1.800-14 1-12 1.500-10 1.500-8.500 3.500-10 4-13 3.300-15.500 6.500-12 7.500-7.500 6-4 5-1 3 .5 0 .5Z"/></g><g class="fl3"><path fill="#fff" d="M0 0C-2.800 0-3.500-3-2-5.200-1-6.700-.2-7-.2-8.800 2.500-7 3.500-4 2.700-2 2.200-.5 1.200 0 0 0Z"/></g></svg>'};

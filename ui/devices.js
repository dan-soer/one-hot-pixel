/* Devices: odd little machines. One look is a short code, and everything is worked out from it, so a step back is exact.
   Drawn solid, with one projection for all of them:
   true isometric, ground edges at 30 degrees, no perspective.
   x runs to the lower right, y to the lower left, z up. 0,0 on the ground is the middle of the thing, at the height of the wire. */
const T3=(function(){
 const f=v=>+v.toFixed(2),Q=Math.PI/180,c30=Math.cos(30*Q),R2=Math.SQRT1_2;
 const p3=(x,y,z)=>[(x-y)*c30,(x+y)*.5-z];
 const pts=l=>l.map(([x,y])=>f(x)+' '+f(y)).join('L');
 const poly=(l,c)=>`<path class="${c}" d="M${pts(l)}Z"/>`,line=(l,c='d')=>`<path class="${c}" d="M${pts(l)}"/>`,raw=(d,c)=>`<path class="${c}" d="${d}"/>`;
 const hull=P=>{P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=[],x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const go=l=>{const s=h.length;l.forEach(p=>{while(h.length>=s+2&&x(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p);});h.pop();};go(P);go(P.reverse());return h;};
 const solid=(H,c='b')=>poly(H,c+' nf')+poly(H,'o');
 const ring=(r,z,x=0,y=0,n=48)=>Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI;return p3(x+r*Math.cos(a),y+r*Math.sin(a),z);});
 const at=(r,z,a,x=0,y=0)=>p3(x+r*Math.cos(a),y+r*Math.sin(a),z);
 /* a turned solid standing upright; its profile must be convex */
 const sm=R=>{const o=[];R.slice(0,-1).forEach((p,i)=>{const a=R[Math.max(0,i-1)],q=R[i+1],b=R[Math.min(R.length-1,i+2)];for(let k=0;k<5;k++){const t=k/5,c=j=>.5*(2*p[j]+(q[j]-a[j])*t+(2*a[j]-5*p[j]+4*q[j]-b[j])*t*t+(3*p[j]-a[j]-3*q[j]+b[j])*t*t*t);o.push([Math.max(0,c(0)),c(1)]);}});o.push(R[R.length-1]);return o;};
 const turn=(R,o={})=>{if(o.nt&&R.length>3)R=sm(R);const x=o.x||0,y=o.y||0,H=hull(R.flatMap(([r,z])=>ring(r,z,x,y))),t=R[R.length-1];return solid(H,o.c||'b')+(t[0]>.5&&!o.nt?poly(ring(t[0],t[1],x,y),(o.t||'b')+' e'):'');};
 const arc=(r,z,a0=-45,a1=135,c='d',x=0,y=0)=>line(Array.from({length:25},(_,i)=>at(r,z,(a0+(a1-a0)*i/24)*Q,x,y)),c);
 /* a round bar in any direction. d = unit vector */
 const frame=d=>{const [x,y,z]=d,h=Math.hypot(x,y);const u=h<.01?[1,0,0]:[-y/h,x/h,0],v=[y*u[2]-z*u[1],z*u[0]-x*u[2],x*u[1]-y*u[0]];return [u,v];};
 const loop=(c,d,r,n=48)=>{const [u,v]=frame(d);return Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI,k=r*Math.cos(a),m=r*Math.sin(a);return p3(c[0]+u[0]*k+v[0]*m,c[1]+u[1]*k+v[1]*m,c[2]+u[2]*k+v[2]*m);});};
 const mv=(c,d,l)=>[c[0]+d[0]*l,c[1]+d[1]*l,c[2]+d[2]*l],toward=d=>d[0]+d[1]+d[2]>0;
 const bar=(c,d,r,l,o={})=>{const e=mv(c,d,l),r1=o.r1||r,H=hull([...loop(c,d,r),...loop(e,d,r1)]),t=toward(d);return solid(H,o.c||'b')+poly(t?loop(e,d,r1):loop(c,d,r),(o.t||'b')+' e');};
 /* any outline pulled up from the ground */
 const prism=(P,z,h,o={})=>{const n=P.length;let ar=0;P.forEach((p,i)=>{const q=P[(i+1)%n];ar+=p[0]*q[1]-q[0]*p[1];});if(ar<0)P=P.slice().reverse();
  const E=P.map((p,i)=>{const q=P[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=(q[1]-p[1])/l,ny=-(q[0]-p[0])/l;return {p,q,nx,ny,v:nx+ny>1e-6,d:p[0]+p[1]+q[0]+q[1]};});
  let s='';const cor=(a,b)=>!a.v||!b.v||a.nx*b.nx+a.ny*b.ny<.8;
  /* neighbouring faces without a corner between them are drawn as one strip, so no seams show */
  let st=E.findIndex((e,i)=>e.v&&cor(E[(i+n-1)%n],e));if(st<0)st=0;const runs=[];for(let k=0;k<n;k++){const e=E[(st+k)%n],q=E[(st+k+n-1)%n];if(!e.v)continue;if(!runs.length||cor(q,e))runs.push([]);runs[runs.length-1].push(e);}
  const strip=l=>[...l.map(e=>p3(e.p[0],e.p[1],z)),p3(l[l.length-1].q[0],l[l.length-1].q[1],z),p3(l[l.length-1].q[0],l[l.length-1].q[1],z+h),...l.slice().reverse().map(e=>p3(e.p[0],e.p[1],z+h))];
  runs.map(l=>({l,d:l.reduce((a,e)=>a+e.d,0)/l.length})).sort((a,b)=>a.d-b.d).forEach(({l})=>{s+=poly(strip(l),'b nf');s+=poly(strip(l),'o');});
  return s+poly(P.map(p=>p3(p[0],p[1],z+h)),(o.t||'b')+' oo');};
 const ngon=(n,r,a=0,x=0,y=0)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(a+i/n*2*Math.PI),y+r*Math.sin(a+i/n*2*Math.PI)]);
 const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
 const shadow=(P,dx=10,dy=-5)=>poly(hull([...P.map(p=>p3(p[0],p[1],0)),...P.map(p=>p3(p[0]+dx,p[1]+dy,0))]),'gs');
 return {f,Q,R2,p3,poly,line,raw,hull,ring,turn,arc,loop,bar,prism,ngon,rect,shadow};
})();

const Kit=(function(){
 const {f,Q,R2,p3,poly,line,raw,hull,ring,turn,arc,loop,bar,prism,ngon,rect,shadow}=T3;
 const cs=(a,r)=>[Math.cos(a*Q)*r,Math.sin(a*Q)*r],box=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]],circ=(u,v,r,n=28,q=r)=>Array.from({length:n},(_,i)=>[u+r*Math.cos(i/n*2*Math.PI),v+q*Math.sin(i/n*2*Math.PI)]);
 const nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
 /* ---------- surfaces: where a wall is and which way it looks ---------- */
 const Z=[0,0,1],SF={
  front:(x0,y1,z0)=>({p:(u,v)=>[x0+u,y1,z0+v],n:()=>[0,1,0],U:()=>[1,0,0],V:()=>Z}),
  side:(x1,y1,z0)=>({p:(u,v)=>[x1,y1-u,z0+v],n:()=>[1,0,0],U:()=>[0,-1,0],V:()=>Z}),
  slope:(x0,yf,zf,yb,zb)=>{const l=Math.hypot(yb-yf,zb-zf),V=[0,(yb-yf)/l,(zb-zf)/l],n=[0,V[2],-V[1]];return {p:(u,v)=>[x0+u,yf+V[1]*v,zf+V[2]*v],n:()=>n,U:()=>[1,0,0],V:()=>V};}};
 /* ---------- the pen of one part: its own small world. u right, v up, w out of the wall ---------- */
 function pen(c,U,V,n,g){
  const pt=(u,v,w=0)=>[c[0]+(U[0]*u+V[0]*v+n[0]*w)*g,c[1]+(U[1]*u+V[1]*v+n[1]*w)*g,c[2]+(U[2]*u+V[2]*v+n[2]*w)*g],s2=(u,v,w)=>p3(...pt(u,v,w)),to=(l,w)=>l.map(p=>s2(p[0],p[1],p[2]===undefined?w:p[2]));
  return {g,pt,s2,P:(l,w=0,k='b oo')=>poly(to(l,w),k),D:(u,v,r,w=0,k='b oo')=>poly(to(circ(u,v,r,30),w),k),L:(l,w=0,k='d')=>line(to(l,w),k),
   B:(u,v,w,r,l,o={})=>bar(pt(u,v,w),n,r*g,l*g,{...o,r1:(o.r1||r)*g}),
   S:(a,b,r,o={})=>{const A=pt(...a),B=pt(...b),d=B.map((v,i)=>v-A[i]);return bar(A,nrm(d),r*g,Math.hypot(...d),{...o,r1:(o.r1||r)*g});},
   X:(l,w0,w1,k='b')=>poly(hull([...to(l,w0),...to(l,w1)]),k+' oo')+poly(to(l,w1),k+' e'),
   N:(R,o={})=>{const q=pt(o.u||0,0,o.w||0);return turn(R.map(([r,z])=>[r*g,c[2]+z*g]),{...o,x:q[0],y:q[1]});}};}
 const wallPen=(S,u,v,g)=>pen(S.p(u,v),S.U(u,v),S.V(u,v),S.n(u,v),g),topPen=(x,y,z,g)=>pen([x,y,z],[R2,-R2,0],Z,[R2,R2,0],g);
 /* a soft line through points, sampled; closed or open */
 const cr=(P,closed,n=7)=>{const N=P.length,g=i=>closed?P[(i+N)%N]:P[Math.max(0,Math.min(N-1,i))],o=[];for(let i=0;i<(closed?N:N-1);i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);for(let k=0;k<n;k++){const t=k/n;o.push(b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)));}}if(!closed)o.push(P[N-1]);return o;};
 const front=(x,y,z,g=1)=>wallPen(SF.front(x,y,z),0,0,g),side=(x,y,z,g=1)=>wallPen(SF.side(x,y,z),0,0,g),
  flat=(x,y,z,g=1)=>wallPen({p:()=>[x,y,z],n:()=>[0,0,1],U:()=>[R2,-R2,0],V:()=>[-R2,-R2,0]},0,0,g);
 const g=(s,c)=>`<g class="${c}">${s}</g>`,two=(a,b)=>g(a,'f1')+g(b,'f2');
 /* tubes and hoses: ink underneath, filling on top. widths in drawing units, so they fit at every size */
 const tb=(d,r,k)=>`<path class="tk" style="--r:${f(r*2)}px" d="${d}"/><path class="tf ${k||''}" style="--r:${f(r*2)}px" d="${d}"/>`;
 const D=l=>'M'+l.map(p=>f(p[0])+' '+f(p[1])).join('L');
 const hose=(L,P,r,k,soft=1)=>tb(D((soft?cr(P):P).map(p=>L.s2(p[0],p[1],p[2]||0))),r*L.g,k);
 /* a tube that gets thinner, or a heap of balls: one outline round all of them */
 const heap=(L,B,k='b')=>{const c=B.map(([u,v,r,w])=>[...L.s2(u,v,w||0),r*L.g]);const C=(q,x)=>c.map(([x0,y0,r])=>`<circle class="${q}" cx="${f(x0)}" cy="${f(y0)}" style="--rr:${f(r)}px" r="${f(r)}"/>`).join('');return C('hk')+C(k+' hf');};
 const taper=(L,P,r0,r1,k)=>{const q=cr(P,0,40),n=q.length-1;return heap(L,q.map((p,i)=>[p[0],p[1],r0+(r1-r0)*i/n,p[2]||0]),k);};
 const blob=(L,P,w=0,k='b oo')=>L.P(cr(P,1),w,k),soft=(L,P,w=0,k='d')=>L.L(cr(P),w,k);
 const ball=(L,u,v,r,k='b',w=0)=>{const q=L.s2(u,v,w);return `<circle class="${k} oo" cx="${f(q[0])}" cy="${f(q[1])}" r="${f(r*L.g)}"/>`;};
 const smoke=(L,u,v,w=0,s=1,h=5)=>two(soft(L,[[u,v],[u-2.5*s,v+h],[u+2*s,v+2*h],[u-1*s,v+3*h],[u+2*s,v+4*h]],w,'o no'),soft(L,[[u,v],[u+2.5*s,v+h],[u-2*s,v+2*h],[u+1*s,v+3*h],[u-2*s,v+4*h]],w,'o no'));
 /* a pipe clamp round something upright */
 const clamp=(L,r,z,h=3.5)=>L.N([[r,z],[r,z+h]],{c:'m',t:'m'})+L.S([r*.55,z+h/2,r*.8],[r*.55,z+h/2,r*.8+3.5],1.3,{c:'b'});
 const eye=(L,u,v,r,d,w=0)=>{const n=nrm([d*.55+.55,-d*.55+.55,.35]),c=L.pt(u,v,w),R=r*L.g;const q=k=>c.map((x,i)=>x+n[i]*R*k);return ball(L,u,v,r,'wt',w)+poly(loop(q(.82),n,R*.55,28),'y')+poly(loop(q(.93),n,R*.27,20),'i');};

 const wheel=(F,r,w,a)=>{let s=F.P(circ(0,0,r,64),-w,'o no');for(let i=0;i<20;i++){const [u,v]=cs(i*18+a,r);s+=F.L([[u,v,-w],[u,v,w]],0,'d');}for(let i=0;i<5;i++)s+=F.L([[0,0],cs(i*72+a*4,r)],-w,'d');return s;};
 const disc=(L,r,cv,set)=>{const c=L.pt(0,cv,0),R=r*L.g,P=(i,j)=>{const a=(i*22.500-45)*Q,b=(j*22.500-90)*Q;return [c[0]+R*Math.cos(b)*Math.cos(a),c[1]+R*Math.cos(b)*Math.sin(a),c[2]+R*Math.sin(b)];},vis=p=>(p[0]-c[0])+(p[1]-c[1])+(p[2]-c[2])*.816>0;let s=ball(L,0,cv,r*1.2247);for(let i=0;i<16;i++)for(let j=0;j<8;j++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];if(q.filter(vis).length<4)continue;const k=set[(i*7+j*5)%23];s+=poly(q.map(p=>p3(...p)),k?k+' e':'no e');}return s;};
 /* a pen flat on the screen, turned by a degrees: for hands, tentacles and wires that reach out */
 const scr=(x,y,z,a=0,g=1)=>{const h=R2/1.22474,c=Math.cos(a*Q),s=Math.sin(a*Q);return wallPen({p:()=>[x,y,z],n:()=>[.57735,.57735,.57735],U:()=>[h*c,-h*c,s],V:()=>[-h*s,h*s,c]},0,0,g);};
 /* any outline pulled through the depth, with one line round everything. e: lines at sharp corners */
 const ext=(L,P,w0,w1,k='b',e=1,face)=>{const n=P.length,A=P.map(p=>L.s2(p[0],p[1],w0)),B=P.map(p=>L.s2(p[0],p[1],w1)),q=P.map((_,i)=>'M'+[A[i],A[(i+1)%n],B[(i+1)%n],B[i]].map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z').join(''),F='M'+B.map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z',G='M'+A.map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z';
  let s=raw(q+F+G,'un')+q.split('Z').filter(Boolean).concat([F.slice(0,-1),G.slice(0,-1)]).map(d=>raw(d+'Z','uf '+k)).join('');
  if(e)P.forEach((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],t=Math.abs(Math.atan2((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]),(p[0]-a[0])*(b[0]-p[0])+(p[1]-a[1])*(b[1]-p[1])));if(t>.6&&(b[1]-p[1])-(b[0]-p[0])+(p[1]-a[1])-(p[0]-a[0])>-9)s+=line([A[i],B[i]],'d');});
  return s+raw(F,(face||k)+' e');};
 /* the wound: uneven black hole, edge of the wall inside, bent flaps in front */
 const JG=[1,.72,1.08,.8,.95,.68,1.1,.78,.98,.74],jag=(u,v,a,b,n=0,N=10)=>Array.from({length:N},(_,i)=>{const t=i/N*2*Math.PI+.2,k=JG[(i+n)%10];return [u+a*k*Math.cos(t),v+b*k*Math.sin(t)];});
 const rip=(L,u,v,a,b,n=0,w=.1)=>{const H=jag(u,v,a,b,n),fl=[1,4,6].map(i=>{const p=H[i],q=H[(i+1)%10],m=[(p[0]+q[0])/2,(p[1]+q[1])/2];return poly([L.s2(p[0],p[1],w),L.s2(m[0]+(m[0]-u)*.42,m[1]+(m[1]-v)*.42,w+1.5),L.s2(q[0],q[1],w)],'b oo');}).join('');return fl+L.P(H,w,'m oo')+L.P(H.map(([x,y])=>[u+(x-u)*.84+.7,v+(y-v)*.84+.7]),w,'i nf');};
 const crack=(L,u,v,a=0,k=1,w=.1)=>{const R=([x,y])=>[u+k*(x*Math.cos(a)-y*Math.sin(a)),v+k*(x*Math.sin(a)+y*Math.cos(a))];return L.L([[-3,-3.500],[0,-.5],[2.500,-1],[5.500,2],[8,1.300],[12,5],[14,4.600]].map(R),w,'d2')+L.L([[2.500,-1],[4,-4]].map(R),w,'d')+[[1.500,-3.500,.2,2.500],[8.500,-1.200,7,5]].map(([a,b,c,d])=>L.L([[a,b],[c,d]].map(R),w+.2,'d2')).join('');};
 /* fingers with a nail, arm with a fist holding something, eyes, teeth, ear, bulb, tap */
 const fist=(L,item,len=20,r=5.4)=>{const o=len-20,m=([u,v,w])=>[u,v+o,w||0];return taper(L,[[0,0],[0,len*.5],[-.5,27+o]],r,5)+item+heap(L,[[-2,31+o,7],[-1,36+o,7.2],[0,41+o,6.5]])+[0,1,2,3].map(i=>hose(L,[[-1.5,43.5-i*4.6,5],[4,43.7-i*4.6,6],[7.5-(i===3?1.5:0),43-i*4.6,5]].map(m),2.3)).join('')+hose(L,[[-7.5,34,5],[-6.5,41,6.5],[-1,45.5,7],[3.5,45,7]].map(m),2.4);};
 const bulb=(L,u,v,r,w=0,k='y')=>ball(L,u,v,r,k,w)+soft(L,[[u-r*.45,v-r*.2],[u-r*.2,v+r*.35],[u,v-r*.1],[u+r*.2,v+r*.35],[u+r*.45,v-r*.2]],w,'d');
 /* a tentacle, suckers along one side */
 const tent=(L,P,r0,r1,sd=1)=>{const q=cr(P,0,12),n=q.length-1;let s=taper(L,P,r0,r1),next=.12;for(let i=1;i<n;i++){const t=i/n,r=r0+(r1-r0)*t;if(t<next)continue;next=t+.012*r+.045;const d=nrm([q[i+1][0]-q[i-1][0],q[i+1][1]-q[i-1][1],0]);s+=L.D(q[i][0]-d[1]*r*.5*sd,q[i][1]+d[0]*r*.5*sd,Math.max(.6,r*.27),q[i][2]||0,'wt e');}return s;};
 const plug=(L,u,v,k=1)=>L.X(box(u-4*k,v,u+4*k,v+8*k),-2,2)+L.S([u-2.2*k,v+8*k,0],[u-2.2*k,v+13*k,0],.7)+L.S([u+2.2*k,v+8*k,0],[u+2.2*k,v+13*k,0],.7);
 const stub=(L,u,v,a=0,l=8,r=1.1,lit=1)=>{const c=Math.cos(a),s=Math.sin(a);return L.S([u,v,0],[u+c*l,v+s*l,0],r,{c:'wt'})+L.S([u+c*(l-1.4),v+s*(l-1.4),0],[u+c*l,v+s*l,0],r,lit?{c:'y nl',t:'y'}:{c:'i',t:'i'})+(lit?smoke(L,u+c*l,v+s*l+2,0,.5,2.6):'');};
 const gauge=(L,u,v,r,w=0,a=-60)=>L.B(u,v,w,r,3)+L.D(u,v,r*.8,w+3,'wt e')+[210,165,120,75,30].map(q=>{const p=cs(q,r*.56),z=cs(q,r*.73);return L.L([[u+p[0],v+p[1]],[u+z[0],v+z[1]]],w+3.1,'dk');}).join('')+L.L([[u,v],[u+cs(a,r*.7)[0],v+cs(a,r*.7)[1]]],w+3.1,'dk2')+L.D(u,v,r*.14,w+3.2,'i2');
 /* the traces of a repair, three kinds */
 const fix=(L,u,v,k)=>k===0?crack(L,u-6,v,.2,.9):k===1?L.X(box(u-5,v-3.5,u+5,v+3.5),0,.8,'m')+[[-3.7,-2.2],[3.7,-2.2],[-3.7,2.2],[3.7,2.2]].map(([a,b])=>L.D(u+a,v+b,.6,.9,'i2 wtd')).join(''):L.D(u-5,v+2,1.2,.1,'i')+L.D(u-5,v-2,1.2,.1,'i')+hose(L,[[u-5,v+2,0],[u-2,v+4,3],[u+3,v+1,2]],.35,'m')+hose(L,[[u-5,v-2,0],[u-1,v-4,3],[u+3,v-1,2]],.35,'m')+L.B(u+4,v,0,2,2,{t:'m'});
 const feet=(x,y,r=2.4)=>[[-x,y],[x,-y],[x,y]].map(([a,b])=>turn([[r,0],[r,3.5]],{x:a,y:b,c:'m',t:'m'})).join('');
 /* front half of a round rim, drawn again over what comes out of it */
 /* ---------------------------------------------------------------- the devices. v: what breaks out. They return drawing, footprint, sockets left and right, place of the repair */
 /* ================= camera parts. L: pen in the middle of the hole, r: size of the hole ================= */
 const glass=(L,w,r,c='i')=>L.D(0,0,r,w,c+' oo')+L.L(cr([cs(155,r*.66),cs(125,r*.7),cs(95,r*.66)]),w+.1,'d2');
 const lensP=(L,r)=>L.B(0,0,0,r,3,{c:'m',t:'m'})+L.B(0,0,3,r*.9,5)+L.B(0,0,8,r*.98,3.5,{t:'m'})+L.D(0,0,r*.76,11.6,'b e')+glass(L,11.7,r*.6);
 const gun=(K,x=1,b=26)=>hose(K,[[x,b-4,2],[x,b+21,2]],2.900,'m',0)+K.L([[x-2.900,b+17],[x+2.900,b+17]],2.1,'d2')+K.X(box(x-3.400,b+19,x+3.400,b+24),0,3.500,'b')+dish(K,x,b+31,9.500,4);
 /* clips. ids come from the shape, so the same device always gives the same text */
 const cid=t=>{let h=7;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))>>>0;return 'k'+h.toString(36);},clipd=(d,rule,c)=>{const l=[].concat(d),id=cid(l.join('')+rule);return `<clipPath id="${id}">${l.map(d=>`<path clip-rule="${rule}" d="${d}"/>`).join('')}</clipPath><g clip-path="url(#${id})">${c}</g>`;},pth=l=>'M'+l.map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z';
 /* out of a hole in the floor: whatever would lie on the lid in front of the hole is hidden */
 const upOut=(H,c,far=26)=>{const x0=Math.min(...H.map(p=>p[0])),x1=Math.max(...H.map(p=>p[0])),l=H.find(p=>p[0]===x0),q=H.find(p=>p[0]===x1),low=x=>{let y=-1e9;H.forEach((a,i)=>{const b=H[(i+1)%H.length];if((a[0]-x)*(b[0]-x)<=0&&a[0]!==b[0])y=Math.max(y,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));});return y;};
  const e=Array.from({length:33},(_,i)=>{const x=x0+(x1-x0)*i/32;return [x,i===0?l[1]:i===32?q[1]:low(x)];});const g=far>30?0:3;return clipd('M-300-300H300V300H-300Z'+pth([[x0-g,l[1]],...e,[x1+g,q[1]],[x1+g,q[1]+far],[x0-g,l[1]+far]]),'evenodd',c)+line(e,'o no');};
 /* out of a hole in a wall: seen inside the hole, and free on the side towards us */
 const wallOut=(L,H,c)=>{const o=L.s2(0,0,0),a=L.s2(0,0,1),d=[a[0]-o[0],a[1]-o[1]],l=Math.hypot(...d),x=d[0]/l,y=d[1]/l,P=(m,n)=>[o[0]+x*m-y*n,o[1]+y*m+x*n];/* one path, both parts turning the same way: they join, and lines at the edge are not cut */
  const cw=q=>q.reduce((t,a,i)=>{const b=q[(i+1)%q.length];return t+a[0]*b[1]-b[0]*a[1];},0)>0?q:[...q].reverse(),h=H.map(p=>L.s2(p[0],p[1],0)),R=Math.max(...h.map(p=>Math.hypot(p[0]-o[0],p[1]-o[1]))),m=p=>(p[0]-o[0])*x+(p[1]-o[1])*y;
  return clipd(pth(cw(h))+pth(cw([P(R*.4,-300),P(300,-300),P(300,300),P(R*.4,300)])),'nonzero',c)+h.map((a,i)=>{const b=h[(i+1)%h.length];return m(a)+m(b)<R*.2?line([a,b],'o no'):'';}).join('');};
 const inner=r=>jag(0,0,r*1.05,r,1).map(([x,y])=>[x*.92+.3,y*.92+.3]);
 /* a piece at another size: the lines keep their width */
 const grp=(c,x,y,k=1,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"${k===1?'':` style="--l:calc(var(--l0)/${k});--d:calc(var(--d0)/${k})"`}>${c}</g>`;
 /* several tubes with one outline round all of them */
 const melt=t=>{const p=t.match(/<(path|circle)[^>]*\/>/g)||[],u=x=>/class="(tk|hk)"/.test(x);return p.filter(u).concat(p.filter(x=>!u(x))).join('');};
 const dish=(L,u,v,r,w)=>L.D(u,v,r,w,'b oo')+L.D(u,v,r*.8,w+.1,'m e')+L.D(u,v,r*.5,w+.1,'i')+ball(L,u,v,r*.3,'wt',w+1)+L.L(cr([[u-r*.14,v+r*.02],[u-r*.05,v+r*.14],[u+r*.07,v+r*.13]]),w+1.2,'d');
 /* a metal gooseneck: grey tube with ribs */
 const neck=(L,P,r)=>{const q=cr(P,0,9);let s=hose(L,P,r,'m');for(let i=2;i<q.length-1;i+=2){const a=L.s2(...q[i-1]),b=L.s2(...q[i+1]),c=L.s2(...q[i]),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/l*r*L.g,y=(b[0]-a[0])/l*r*L.g;s+=line([[c[0]+x,c[1]+y],[c[0]-x,c[1]-y]],'d2');}return s;};
 /* tentacle: thick root, thin curled tip, suckers on the inner side only */
 const tenta=(L,P,r0,r1,sd=1)=>{const q=cr(P,0,14),n=q.length-1,R=i=>r0+(r1-r0)*Math.pow(i/n,.85);let s=heap(L,q.map((p,i)=>[p[0],p[1],R(i),p[2]||0])),acc=0;for(let i=1;i<n;i++){acc+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);const r=R(i);if(acc<r*1.500+.5||r<1.250||i>n*.74)continue;acc=0;const d=nrm([q[i+1][0]-q[i-1][0],q[i+1][1]-q[i-1][1],0]);s+=L.D(q[i][0]-d[1]*r*.520*sd,q[i][1]+d[0]*r*.520*sd,r*.330,(q[i][2]||0)+.1,'m e');}return s;};
 /* a coil spring jumping out of a hole */
 const coil=(p,k,n=5,h=2.700)=>{let P=[];for(let i=0;i<=n*12;i++){const a=i/12*2*Math.PI;P.push([...p3(p[0]+2.900*k*Math.cos(a),p[1]+2.900*k*Math.sin(a),p[2]-6*k+i/12*h*k),0]);}return tb('M'+P.map(q=>f(q[0])+' '+f(q[1])).join('L'),.480*k+.2,'m');};
 const F1={
  lens:(L,r)=>lensP(L,r),
  bust:(L,r)=>L.B(0,0,0,r,3,{c:'m',t:'m'})+L.B(0,0,3,r*.92,6,{t:'m'})+L.D(0,0,r*.78,9.1,'i oo')+[[20,.75],[75,.75],[140,.75],[200,.75],[255,.75],[310,.75]].map(([a,k],i)=>L.L([[r*.1,-r*.05],cs(a+8,r*.38),cs(a,r*k)],9.2,i%2?'d':'d2')).join('')+L.P([[r*.1,-r*.05],cs(28,r*.38),cs(20,r*.77),cs(50,r*.77),cs(83,r*.38)],9.2,'wt oo')+L.P([[0,0],cs(208,r*.4),cs(200,r*.77),cs(226,r*.77)],9.2,'tp e'),
  shut:(L,r)=>L.B(0,0,0,r*1.05,4,{t:'m'})+L.D(0,0,r*.86,4.1,'b oo')+L.P([0,1,2,3,4,5].map(i=>cs(i*60+10,r*.3)),4.2,'y')+[0,1,2,3,4,5].map(i=>L.L([cs(i*60+10,r*.3),cs(i*60+66,r*.86)],4.2,'d2')).join('')+L.S([-r*.75,r*.8,2],[-r*1.1,r*1.25,2],.8,{c:'m'}),
  /* the lens is gone, the sensor lies open. one pixel is hot */
  chip:(L,r)=>{const a=r*.560,n=5,W=5.1;let s=L.B(0,0,0,r*1.060,2.500,{c:'m',t:'m'})+L.B(0,0,2.500,r,2.500,{t:'b'})+L.D(0,0,r*.900,W-.05,'m e')+L.P(box(-a,-a,a,a),W,'i oo');for(let i=1;i<n;i++){const t=-a+i*2*a/n;s+=L.L([[t,-a],[t,a]],W+.1,'wl')+L.L([[-a,t],[a,t]],W+.1,'wl');}const p=2*a/n;s+=L.P(box(-a+3*p,-a+2*p,-a+4*p,-a+3*p),W+.2,'yd');
   return s+L.P([cs(20,r*.980),cs(48,r*.980),cs(38,r*.640)],W+.3,'wt oo')+L.P([cs(196,r*.980),cs(232,r*.980),cs(222,r*.700)],W+.3,'wt oo');},
  eye:(L,r)=>L.B(0,0,0,r,3,{c:'m',t:'m'})+L.B(0,0,3,r*.92,5,{t:'i'})+two(eye(L,0,0,r*.72,-.5,8),eye(L,0,0,r*.72,.8,8)),
  disco:(L,r)=>L.B(0,0,0,r*1.02,3,{c:'m',t:'i'})+disc({g:L.g,pt:(u,v)=>L.pt(u,v,r*.55),s2:(u,v)=>L.s2(u,v,r*.55)},r*.86,0,{2:'y',5:'wt',9:'i',14:'wt',17:'i',20:'wt'}),
  gauge:(L,r)=>L.B(0,0,0,r,3,{c:'m',t:'m'})+L.B(0,0,3,r*.88,4)+gauge(L,0,0,r*.98,7,-65)+L.L(cr([cs(160,r*.62),cs(128,r*.68),cs(98,r*.62)]),10.3,'dk2'),
  arm:(L,r)=>{const K=scr(...L.pt(0,0,-11),112,.74);return rip(L,0,0,r*1.05,r,1)+wallOut(L,inner(r),fist(K,gun(K,1,29),19,5.6));},
  tent:(L,r)=>rip(L,0,0,r*1.05,r,1)+wallOut(L,inner(r),tenta(L,[[r*.1,r*.1,-15],[0,-r*.1,-3],[-r*.45,-r*.65,9],[-r*1.500,-r*.8,13],[-r*2.300,0,13],[-r*2.150,r*1.150,12],[-r*1.350,r*1.450,11],[-r*.900,r*.900,10],[-r*1.200,r*.450,10],[-r*1.600,r*.650,10]],r*.54,r*.06,-1)),
  /* only for things that are no camera */
  bell:(L,r)=>{let s='';for(let i=0;i<6;i++){const a=r*(1.12-i*.055);s+=L.X(box(-a,-a,a,a),i*2.4,i*2.4+1.2,'m')+L.X(box(-a*.86,-a*.86,a*.86,a*.86),i*2.4+1.2,i*2.4+2.4,'b');}const M={...L},a=r*.92;s+=L.X(box(-a,-a,a,a),14.4,16);const N=wallPen({p:()=>L.pt(0,0,16),n:()=>dir(L,2),U:()=>dir(L,0),V:()=>dir(L,1)},0,0,L.g);return s+N.B(0,0,0,r*.68,3,{t:'m'})+glass(N,3.1,r*.46);},
  worm:(L,r)=>{const P=[[r*.1,r*.1,-15],[0,-r*.1,-3],[-r*.2,-r*.9,9],[-r*1.3,-r*1.1,14],[-r*1.9,-r*.1,15],[-r*1.5,r*.8,16]];const N=wallPen({p:()=>L.pt(-r*1.5,r*.8,16),n:()=>dir(L,2),U:()=>dir(L,0),V:()=>dir(L,1)},0,0,L.g*.62);return rip(L,0,0,r*1.05,r,1)+wallOut(L,inner(r),neck(L,P,r*.27)+lensP(N,r*.8));},
  bowl:(L,r)=>L.B(0,0,0,r*.45,3,{c:'m'})+L.B(0,0,3,r*.4,6,{r1:r*1.12,t:'b'})+dish(L,0,0,r*1.12,9.05)};
 const dir=(L,k)=>{const o=L.pt(0,0,0),q=L.pt(...[0,1,2].map(i=>i===k?1:0));return nrm(q.map((x,i)=>x-o[i]));};
 /* what comes out of the top. p: place on the lid */
 /* a strip of film: even frames, a closed end, and nothing printed on the last bit */
 const film=(L,P,b,bare=0)=>{const c=cr(P,0,10),d=c.map((p,i)=>i?Math.hypot(...p.map((x,j)=>x-c[i-1][j])):0);let t=0;const at=d.map(x=>t+=x),n=Math.max(8,Math.round(t/(b*.36))),q=Array.from({length:n+1},(_,i)=>{const x=t*i/n;let j=1;while(j<at.length-1&&at[j]<x)j++;const m=(x-at[j-1])/((at[j]-at[j-1])||1);return c[j].map((v,h)=>c[j-1][h]+(v-c[j-1][h])*m);});
  const mx=(a,c,m)=>a.map((x,j)=>x*(1-m)+c[j]*m),e=q.map(([v,w,u=0])=>[L.s2(u-b,v,w),L.s2(u+b,v,w)]),l=e.map(x=>x[0]),r=e.map(x=>x[1]),h=[];
  for(let i=0;i<n;i++){const [a,o]=e[i],[c,z]=e[i+1];h.push(poly([a,o,z,c],'uf i'));if(i%2===1&&i<n*(1-bare)-1)h.push(line([mx(a,o,.19),mx(c,z,.19)],'wl2'),line([mx(a,o,.81),mx(c,z,.81)],'wl2'));if(i%5===2&&i<n*(1-bare)-1)h.push(line([mx(a,o,.3),mx(a,o,.7)],'wl'));}
  return poly([...l,...r.slice().reverse()],'rim')+h.join('')+line(l,'o no')+line(r,'o no')+line([l[n],r[n]],'o no');};
 const top1=(p,o,r,c,far)=>{const H=o.open||ring(r*(o.k||1),p[2]+.1,p[0],p[1]);return (o.open?'':poly(H,'i oo'))+upOut(H,c,far);};
 const G1={
  none:()=>'',
  stub:(p,o)=>top1(p,o,2.6*Math.max(1,.9/(o.k||1)),o.open&&!o.slot?stub(topPen(...p,1),-6.500,-22,1.25,32,1.5):stub(topPen(...p,1),-.6,-4,1.25,13,1.3)),
  wires:(p,o)=>{const T=topPen(...p,o.k||1),e=o.open&&!o.slot?-20:-5,w=.9*Math.max(1,.95/(o.k||1));if(o.m===1){const E=[[-16,2],[-19,-2]];return top1(p,o,5.200*Math.max(1,.62/(o.k||1)),[[[-23,-5],'m'],[[-19.500,-8],'y'],[[-15.500,-7],'m']].map(([q,k])=>hose(T,[[-15.500,4],[-17.500,-.5],q],w*.62,k)).join('')+hose(T,[[0,e-4],[.5,3],[-1,13],[-9,15],[-14.500,8],[-16,1.500]],2.300,'m')+hose(T,[[2,e-2],[3.500,4],[8,12],[15,13],[17,8]],w,'m')+T.S([17,8,0],[17.600,4.600,0],.45,{c:'wt'}),o.open?40:12);}return top1(p,o,5.200*Math.max(1,.62/(o.k||1)),hose(T,[[-3,e],[-3.200,0],[-9,11],[-3,20],[8,17],[17,6],[24,-3]],w,'m')+hose(T,[[0,e-1],[0,0],[1,13],[-8,22],[-18,14],[-22,1]],w,'y')+hose(T,[[3,e],[3.200,0],[9,10],[6,24],[14,28],[21,20]],w,'m')+T.S([21,20,0],[23.5,17,0],.45,{c:'wt'}),o.open?40:12);},
  tent:(p,o)=>top1(p,o,7,o.m===1?tenta(scr(...p,0,o.k||1),[[1,-14],[2,-3],[4,9],[0,18],[-8,19],[-13,12],[-10,5],[-5,6],[-6,10]],5.600,.500,1):tenta(scr(...p,0,o.k||1),[[0,-14],[-1,-3],[-4,9],[1,20],[11,21],[16,13],[12,6],[7,8],[9,12]],5.600,.500,-1)),
  flash:(p,o)=>{const k=o.k||1,F=front(-9,4.500,0);const b=prism(rect(-9,-4.500,9,4.500),0,11)+F.P(box(1.500,2,16.500,9),.1,'y')+[4.500,7.500,10.500,13.500].map(u=>F.L([[u,2],[u,9]],.2,'dk')).join('');const q=p3(p[0],p[1],p[2]+(k<.7?12:7.200)*k);return top1(p,o,5,coil(p,k,k<.7?7:5))+grp(b,f(q[0]),f(q[1]),Math.max(.8,k),-11);},
  film:(p,o)=>{const L=front(...p),k=o.k||1,j=Math.max(k,.8),e=o.e||12,d=o.d===undefined?6:o.d;const P=[[0,0],[11*j,-2.500*j],[18*j,2.500*j],[16*j,e*.55+2],[7*j,e*.8+1]].concat(e<14?[[1,e+.8]].concat(d?[[-d*.5,e+1],[-d,e+1.2]]:[]):[[1.200,13],[.500,17],[2.500,20],[5,20.500]]);return (o.open?'':poly(rect(p[0]-6.200*k,p[1]-2.200,p[0]+6.200*k,p[1]+2.200).map(q=>p3(q[0],q[1],p[2]+.1)),'i oo'))+film(L,P,5*k,e<14?0:.3);},
  /* only on a camera: they sit in the flash shoe */
  cube:(p,o)=>{const k=o.k||1,F=front(-6.500,6.500,0),S=side(6.500,6.500,0);const b=prism(rect(-6.500,-6.500,6.500,6.500),0,13)+[[F,'y'],[S,'i']].map(([L,c])=>L.P(box(1.4,1.4,11.6,11.6),.1,'no e')+L.D(6.5,6.5,4.2,.1,'b e')+L.D(6.5,6.5,2,.2,c+' e')).join('');const q=p3(p[0],p[1],p[2]+(k<.7?11:6.500)*k);return top1(p,o,5,coil(p,k,k<.7?7:5))+grp(b,f(q[0]),f(q[1]),Math.max(.8,k),12);},
  ball:(p,o)=>{const k=o.k||1;return top1(p,{...o},8.200,disc(topPen(p[0],p[1],p[2],1),7.900*k,3.500*k,{2:'y',5:'wt',9:'i',14:'wt',17:'i',20:'wt'}),30);},
  /* only out of things */
  arm:(p,o)=>{const K=scr(p[0],p[1],p[2]-12,-6,.72*(o.k||1));return top1(p,o,6.800,fist(K,gun(K,1,37),28,5.4));}};
 const BIG={arm:1,tent:1,worm:1,wires:1,film:1};
 /* ================= way one: bodies of real cameras ================= */
 const lea=(L,b)=>L.P(b,.1,'m e');
 const C1={
  box:()=>{const x=15,y=17,h=38,L=front(-x,y,0),S=side(x,y,0);const tj=[[15,-7],[11,-8],[12.500,-12],[7,-12.500],[3,-17]].map(p=>p3(p[0],p[1],h)),bj=[[7,34],[8,29],[12,28],[15,23]].map(p=>p3(p[0],-y,p[1])),sj=[[34,23],[29,25],[29.500,30],[25,32],[24,38]];
   let s=poly([...tj,...bj,...sj.map(p=>S.s2(p[0],p[1],0))],'i oo')+poly([p3(-x,-y,h),p3(-x,y,h),p3(x,y,h),...tj],'b oo')+L.P(box(0,0,30,h),0,'b oo')+S.P([[0,0],[34,0],...sj,[0,h]],0,'b oo')+poly([tj[0],tj[1],S.s2(25,32,3),S.s2(24,38,0)],'m oo')+L.P(box(2,2,28,27),.1,'m e')+[7,23].map(u=>L.X(box(u-3.4,30,u+3.4,35.5),0,1,'m')+L.P(box(u-2.3,31,u+2.3,34.6),1.1,'i')).join('')+S.L([[21,35],[3,35],[3,3],[31,3],[31,21]],.1,'d')+S.B(9.500,29,0,3.4,4,{t:'m'})+S.L([[7,29],[12,29]],4.1,'d2');
   return {s,hole:[front(0,y,14.5),9],top:[-2,-1,h],e:20,back:hose(front(0,-9,h),[[-12,0],[-11,5],[11,5],[12,0]],1.5,'m',1),foot:rect(-x,-y,x,y),i:[-x+3,y,4],o:[x,2,5],mk:.9,m:[S,19,15.500,.1]};},
  fold:()=>{const L=front(0,-6,19);let s=prism(rect(-19,-14,19,-6),0,38)+front(-19,-6,0).P(box(3,3,35,35),.1,'i oo')+prism(rect(-14,-6,14,17),0,2.5)+[-9,9].map(a=>prism(rect(a-1,-5,a+1,16),2.5,1,{c:'m',t:'m'})).join('');
   for(let i=0;i<6;i++){const a=14-i*.9;s+=L.X(box(-a,-a+1,a,a+1),i*2.6,i*2.6+1.3,'m')+L.X(box(-a+1.5,-a+2.5,a-1.5,a-.5),i*2.6+1.3,i*2.6+2.6,'b');}
   s+=prism(rect(-10,9.6,10,11.6),3.5,25); 
   return {s,lid:hose(front(-19,-10,38),[[13,0],[13,2.5],[25,2.5],[25,0]],1,'m',0),hole:[front(0,11.6,17.5),7.6],top:[0,-10,38],k:.5,e:4.500,d:0,foot:[...rect(-19,-14,19,-6),...rect(-14,-6,14,17)],i:[-11,17,1.700],pr:1.300,o:[19,-10,8],m:[side(19,-6,0),3.900,25,.1],mk:.48};},
  twin:()=>{const x=13,y=12,h=41,L=front(-x,y,0),S=side(x,y,0);let s=prism(rect(-x,-y,x,y),0,h)+lea(L,box(1.5,2,24.5,39))+S.P(box(2,3,22,38),.1,'m e')+L.B(13,31.5,0,6.6,3.5,{t:'m'})+L.D(13,31.5,4.6,3.6,'b e')+L.D(13,31.5,3.4,3.7,'i oo')+S.B(15,32,0,4,2.5,{t:'m'})+hose(S,[[15,32,3],[15,23,3]],1,'m',0)+S.B(15,23,3,1.4,4)+prism(rect(-x+2,-y+2,x-2,y-2),h,1,{t:'i'});
   s+=poly([p3(-11,-10,h),p3(11,-10,h),p3(11,-13,h+13),p3(-11,-13,h+13)],'b oo')+poly([p3(-11,-10,h),p3(-11,10,h),p3(-14,9,h+12),p3(-13,-12,h+12)],'m oo')+poly([p3(11,-10,h),p3(11,10,h),p3(13,9,h+10),p3(13,-12,h+10)],'b oo');
   return {s,hole:[front(0,y,14),8.4],top:[0,0,h+1],open:rect(-11,-10,11,10).map(q=>p3(q[0],q[1],h+1)),foot:rect(-x,-y,x,y),i:[-x+3,y,4],o:[x,-3,6],mk:.76,e:10.500,d:0,m:[S,11,15.500,.1]};},
  slr:()=>{const x=23,y=8,h=23,L=front(-x,y,0);let s=prism(rect(-x,-y,x,y),0,h)+lea(L,box(.8,2,45.200,17))+side(x,y,0).P(box(.8,2,15.2,17),.1,'m e');
   const pr=front(0,y-1,h);s+=ext(pr,[[-9,0],[-6,9],[6,9],[9,0]],-13,0)+turn([[5,h],[5,h+3.5]],{x:16,y:0,t:'m'})+turn([[2,h],[2,h+3]],{x:20,y:5,c:'m',t:'m'})+turn([[4.500,h],[4.500,h+3]],{x:-17,y:0,t:'m'})+hose(front(-17,0,h+3),[[-3.500,.8],[3.500,.8]],.9,'m',0)+pr.L([[-4,4],[4,4]],.1,'d2');
   return {s,hole:[front(0,y,11.5),10.5],top:[0,0,h+9],k:.78,e:6,d:0,foot:rect(-x,-y,x,y),i:[-x,y-3,18],o:[x,0,17],mk:.62,m:[side(x,y,0),8.500,7,.1]};},
  inst:()=>{const x=19,S=side(x,0,0);let s=ext(S,[[-19,0],[-19,11],[-8,15],[-8,37],[13,37],[13,0]],-2*x,0,'b',1);const L=front(-x,8,0),D=front(-x,19,0);
   s+=line([p3(-x,19,11),p3(x,19,11)],'d')+line([p3(-x,8,15),p3(x,8,15)],'d')+line([p3(-x,8,37),p3(x,8,37)],'d')+L.P(box(2,17,36,35),.1,'m e')+L.X(box(27,27,34,33),0,1)+L.P(box(28,28,33,32),1.1,'i')+L.D(5.500,30,2,.2,'y')+D.P(box(5,4,33,7.500),.1,'i oo');
   s+=poly([p3(-12,19,6),p3(12,19,6),p3(12,31,1.500),p3(-12,31,1.500)],'wt oo')+`<g>${poly([p3(-10,20,5.7),p3(10,20,5.7),p3(10,27.500,2.900),p3(-10,27.500,2.900)],'i')}</g>`;
   return {s,hole:[front(-3,8,26),7.8],top:[0,-3,37],k:.95,e:9.500,d:0,foot:[...rect(-x,-13,x,19)],i:[-x+2,19,3],o:[x,4,5],m:[S,2,24,.1]};},
  sup8:()=>{const x=8,z=17,h=23,S=side(x,17,z);let s=ext(side(4.500,3,0),[[-1,0],[0,17],[11,17],[9,0]],-9,0,'m')+prism(rect(-5,-10,5,5),0,2.500,{t:'m',c:'m'});s+=prism(rect(-x,-22,x,17),z,h)+S.P(box(3,2.500,36,20.500),.1,'m e')+[11,25].map(u=>S.D(u,14,5.400,.2,'b oo')+[0,120,240].map(a=>{const q=cs(a+30,3);return S.D(u+q[0],14+q[1],1.300,.3,'i');}).join('')+S.D(u,14,.8,.3,'i2 wtd')).join('')+S.L([[11,19.400],[25,19.400]],.2,'d');
   s+=bar([0,-27,z+h+3],[0,1,0],2.500,13,{t:'i'});
   return {s,hole:[front(0,17,z+11),7.6],top:[0,8,z+h],foot:rect(-8,-14,8,8),i:[-x,17,z+3],o:[x,-20,z+3],mk:.6,e:7.500,d:0,m:[S,18,5.200,.1]};},
  cctv:()=>{const x=9,z=25,h=17,S=side(x,18,z);let s=turn([[11,0],[11,3]],{c:'m',t:'m'})+[[-6,6],[6,6],[6,-6]].map(([a,b])=>poly(ring(1.1,3.1,a,b),'i')).join('')+turn([[2.6,3],[2.6,18]])+turn([[4.800,17],[4.800,25]],{c:'m'});s+=prism(rect(-x,-20,x,18),z,h)+prism(rect(-x-2,-21,x+2,24),z+h,2.500,{t:'b'})+S.L([[5,4],[33,4]],.1,'d')+[24,27,30,33].map(u=>S.L([[u,7],[u,13]],.1,'d2')).join('');
   return {s,hole:[front(0,18,z+8),7.2],top:[0,-4,z+h+2.5],e:20,foot:ngon(16,11),i:[-7,8,2],o:[9,-6,2],mk:.75,m:[S,12,8.500,.1]};},
  digi:()=>{const x=21,y=7,h=27,L=front(-x,y,0);let s=prism(rect(-x,-y,x,y),0,h)+L.L([[0,20.5],[42,20.5]],.1,'d')+L.X(box(29,21.7,38,25.500),0,.6,'m')+L.P(box(30,22.3,37,25),.7,'y')+L.P(box(18,22,24,25),.1,'i oo')+turn([[3.400,h],[3.400,h+2]],{x:-14,y:0,t:'m'})+L.P(box(1,2,6,19),.1,'m e')+L.D(37,5,1.100,.1,'i2 wtd');
   return {s,hole:[front(0,y,10.8),9],top:[5,0,h],k:.88,e:7,d:0,foot:rect(-x,-y,x,y),i:[-x,3,5],o:[x,0,7],mk:.76,m:[side(x,y,0),6.800,17,.1]};}};
 /* ================= way two: found things ================= */
 const C2={
  boot:()=>{const L=front(-27,0,0),sole=[[-1,0],[14,0],[15,2],[20,2],[21,0],[47,0],[48,4],[-1,4]],up=cr([[0,4],[-1,12],[1,24],[0,42],[8,43],[17,42],[18,30],[23,23],[33,21],[40,20],[45,17],[47,10],[46,4],[16,4]],1,5);let s=ext(L,sole,-9,9,'m')+ext(L,up,-8,8,'b',0)+L.P(cr([[2,42.5,-5],[2,42.5,5],[8,43,7],[15,42.5,5],[15,42.5,-5],[8,43,-7]],1),0,'i oo')+[25,30,35,40].map(q=>L.L([[17.5+(q<28?1:0),q,-4],[18+(q<28?1:0),q+1,8],[13,q+2,8]],0,'o no')).join('')+L.L([[0,13],[10,14],[16,8],[17,4]],8,'d')+L.L([[34,5],[32,13],[34,20]],8,'d2');
   return {s,hole:[side(19,0,11.5),7],top:[-18.500,0,42.700],k:.85,open:cr([[2,42.5,-5],[2,42.5,5],[8,43,7],[15,42.5,5],[15,42.5,-5],[8,43,-7]],1).map(q=>L.s2(...q)),foot:rect(-28,-9,22,9),i:[-23,8,7],o:[4,9,3],e:7,d:7,mk:.8,m:[L,7.500,21,8.1]};},
  toast:()=>{const x=20,y=11,z=3,h=25,L=front(-x,y,z);let s=feet(x-3,y-3)+prism(rect(-x,-y,x,y),z,h);const T=q=>poly([p3(-15,q-2.8,z+h),p3(15,q-2.8,z+h),p3(15,q+2.8,z+h),p3(-15,q+2.8,z+h)],'i oo');s+=T(-5)+T(4.600)+L.P(box(35,5,37,20),.1,'i')+L.X(box(33,14,39,17),0,3,'m');return {s,hole:[front(-4,y,z+12.5),9],top:[-2,4.600,z+h],k:.68,e:6.400,d:0,slot:1,open:rect(-15,1.800,15,7.400).map(q=>p3(q[0],q[1],z+h)),foot:rect(-x,-y,x,y),i:[-x+3,y,z+3],o:[x,0,z+6],m:[side(x,y,z),11,16,.1]};},
  jerry:()=>{const x=20,y=9,h=44,L=front(-x,y,0),O=[[3,0],[2*x-3,0],[2*x,3],[2*x,19],[2*x-5,22],[2*x-3.500,27],[2*x,31],[2*x,h-9],[2*x-9,h],[3,h],[0,h-3],[0,3]];let s=ext(L,O,-18,0)+L.L([[5,5],[35,5],[35,16],[31,22],[35,30],[35,33],[30,39],[5,39],[5,5]],.1,'d')+L.L([[5,39],[12,31]],.1)+L.L([[35,5],[28,13]],.1)+hose(front(-x,0,0),[[5,h],[5,h+6],[17,h+6],[17,h]],1.6,'m',0);return {s,hole:[front(0,y,21),10],top:[4,0,h],k:.88,e:7.500,d:0,foot:rect(-x,-9,x,9),i:[-x+3,y,5],o:[x,-5,6],mk:.62,m:[side(x,y,0),6,13.500,.1]};},
  batt:()=>{const x=22,y=13,h=27,T=(a,b,k)=>turn([[3,h+4],[2.6,h+10]],{x:a,y:b,c:k,t:k});const L=front(-x,y,0);const A=p3(x,-y,h),Z=p3(x,-y,0),B=p3(x,y,0),C=p3(x,y,h),cv=(a,b,dx,dy)=>cr([a,[a[0]+(b[0]-a[0])*.3+dx,a[1]+(b[1]-a[1])*.3+dy],[a[0]+(b[0]-a[0])*.7+dx,a[1]+(b[1]-a[1])*.7+dy],b]);let s=prism(rect(-x,-y,x,y),0,h)+poly([...cv(A,Z,4.500,0),...cv(Z,B,0,2.500),C],'b oo')+prism(rect(-x-1,-y-1,x+1,y+1),h,4,{t:'m',c:'m'})+T(-14,-6,'b')+T(14,-6,'y')+L.L([[5,23],[9,23]],.1,'d2')+L.L([[35,23],[39,23]],.1,'d2')+L.L([[37,21],[37,25]],.1,'d2');return {s,hole:[front(0,y,12.5),9.5],top:[1,2,h+4],e:10.500,d:0,foot:rect(-x,-y,x,y),i:[-x+3,y,4],o:[x,0,9],mk:.9,m:[side(x,y,0),12,19,.1]};},
  amp:()=>{const x=20,y=12,z=3,h=46,L=front(-x,y,z);let s=feet(x-3,y-3)+prism(rect(-x,-y,x,y),z,h)+L.P(box(2.5,2.5,37.5,35),.1,'m e')+L.D(20,18.5,15.5,.2,'b oo')+L.D(20,18.5,13,.3,'m e')+[8,14,20].map(u=>L.B(u,40.5,0,2,2.4,{t:'b'})).join('')+L.D(26.500,40.5,1.6,.2,'y');{const T=z+h;s+=poly([p3(12,y,T),p3(13.500,y,T-5),p3(17,y,T-6),p3(16.500,y,T-10),p3(x,y,T-13),p3(x,8,T-9),p3(x,6,T-10),p3(x,4,T-4),p3(x,1,T),p3(15,3,T),p3(15.500,7,T)],'i oo')+poly([p3(13.500,y,T-5),p3(17,y,T-6),p3(16.500,y,T-10),p3(15,y+3,T-15),p3(11.500,y+2,T-11)],'b oo')+line([p3(15.500,1,T-6),p3(15.500,9,T-9)],'wl');}return {s,hole:[front(0,y,z+18.5),10.5],top:[-2,-1,z+h],e:11,d:0,foot:rect(-x,-y,x,y),i:[-x+3,y,z+1],o:[x,0,z+9],m:[side(x,y,z),14,24,.1]};},
  moka:()=>{const ng=(r,z)=>ngon(8,r,Math.PI/8).map(p=>p3(p[0],p[1],z)),seg=(r0,z0,r1,z1,k='b')=>{const a=ng(r0,z0),b=ng(r1,z1);return poly(hull([...a,...b]),k+' oo')+a.map((p,i)=>Math.cos(Math.PI/8+i*Math.PI/4-Math.PI/4)>.1?line([p,b[i]],'d'):'').join('');};const s=hose(front(0,0,0),[[13,54],[27,54],[25,32]],2.4,'m',0)+seg(18,0,13,25)+turn([[14,25],[14,29]],{c:'m',t:'m'})+seg(12,29,17,56)+poly(ng(17,56),'m oo')+poly(ng(13.500,56),'i e');return {s,hole:[front(-1,14,42),8.500],top:[0,0,56],e:13,d:0,open:ng(13.500,56),lid:poly(hull([...ng(17,57),p3(0,0,64)]),'b oo')+turn([[2,63],[2.6,68]],{}),foot:ngon(8,18),i:[-10,13,5],o:[17,0,6],m:[front(4,14.500,14),0,0,.5]};},
  phone:()=>{const L=wallPen(SF.slope(0,17,9,-6,27),0,0,1),q=p3;let s=prism(rect(-21,-15,21,18),0,3,{c:'m',t:'m'})+poly(hull([...[-20,20].flatMap(a=>[q(a,17,3),q(a,17,9)]),...[-14,14].flatMap(a=>[q(a,-6,27),q(a,-14,27)]),...[-18,18].map(a=>q(a,-14,3))]),'b oo')+line([q(-20,17,9),q(20,17,9),q(14,-6,27)],'d')+line([q(20,17,9),q(20,17,3)],'d')+line([q(-14,-6,27),q(14,-6,27),q(14,-14,27)],'d')+L.D(0,15,13.5,.1,'m oo')+[...Array(10)].map((_,i)=>{const p=cs(-20+i*30,11);return L.D(p[0],15+p[1],1.7,.2,'i');}).join('');const H=front(0,-9,34);
   return {s,hole:[wallPen({p:()=>L.pt(0,15,0),n:()=>dir(L,2),U:()=>dir(L,0),V:()=>dir(L,1)},0,0,1),8.400],top:[0,-10,27],k:.55,e:4,d:0,mk:.8,lid:[-9,9].map(a=>prism(rect(a-2,-12,a+2,-7),27,5,{c:'m',t:'m'})).join('')+hose(H,[[-17,3],[-9,6.5],[9,9.5],[18,8]],3.4)+H.S([-18,4,0],[-19.5,-4,0],5,{c:'b',t:'b'})+H.S([18,9,0],[20,1,0],5,{c:'b',t:'b'}),foot:rect(-21,-15,21,18),i:[-17,17,5.5],o:[19,2,6],m:[side(18.300,8,3),8,9.500,.1]};},
  deck:()=>{const x=25,y=17,h=11,L=wallPen({p:()=>[-x,y,h],n:()=>[0,0,1],U:()=>[1,0,0],V:()=>[0,-1,0]},0,0,1);let s=prism(rect(-x,-y,x,y),0,h);for(let i=0;i<6;i++)s+=L.X(box(6+i*6,3,11+i*6,8),0,i===2?1:3,i===4?'m':'b');s+=L.P(box(3,11,34,31),.1,'m oo')+L.P(box(39,11,47,31),.1,'m e')+[15,18,21,24,27].map(q=>L.L([[40.500,q],[45.500,q]],.2)).join('');return {s,hole:[wallPen({p:()=>[-9,-4,h],n:()=>[0,0,1],U:()=>[1,0,0],V:()=>[0,-1,0]},0,0,1),8.6],top:[18,-11,h],k:.85,e:20,foot:rect(-x,-y,x,y),i:[-x+4,y,5],o:[x,4,5],m:[front(-x,y,0),32,5.5,.1]};},
  cone:()=>{const x=22,y=17,h=17,E=(r,z,k)=>poly(ring(r,z,-3,0),k);const s=prism(rect(-x,-y,x,y),0,h)+E(15.500,h,'m oo')+E(13.500,h,'b e')+E(12,h-.5,'i')+[[-19,-14],[18,14],[-19,14]].map(([a,b])=>poly(ring(1,h,a,b),'i')).join('');return {s,hole:[wallPen({p:()=>[-3,0,h-1],n:()=>[0,0,1],U:()=>[1,0,0],V:()=>[0,-1,0]},0,0,1),9.500],top:[16.500,-11.500,h],k:.74,e:20,foot:rect(-x,-y,x,y),i:[-x+4,y,5],o:[x,4,5],m:[front(-x,y,0),32,8,.1]};},
  ball:()=>{const R=26,n=nrm([.55,.75,.35]);const s=[[-9,9],[9,-9],[9,9]].map(([a,b])=>hose(front(0,0,0),[[a*1.5,0,b*1.5],[a*.6,12,b*.6]],1.5,'m',0)).join('')+disc(topPen(0,0,6,1),R,32,{2:'wt',5:'i',9:'wt',14:'i',17:'wt',20:'wt'});const L=wallPen({p:()=>[-2,R*.93,38],n:()=>[0,1,0],U:()=>[1,0,0],V:()=>[0,0,1]},0,0,1);return {s:s+L.B(0,0,-7,13,-.5,{c:'m',t:'m'}),hole:[L,10],top:[0,0,58],k:.95,sock:1,foot:ngon(16,17),i:p3(-9,16,19),o:p3(20,-7,24),m:null};}};
 /* ================= putting it together: way.body.front.top.repair ================= */
 const S1=['lens','bust','shut','chip'],T1=['stub','wires','tent','film','flash'];
 const W={a:{B:C1,F:[...S1,'eye','disco','gauge','arm','tent'],T:['none',...T1,'cube','ball']},b:{B:C2,F:[...S1,'bell','worm','bowl'],T:['none',...T1,'arm','ball']}};
 const ok=(w,b,f1,t)=>!(BIG[f1]&&BIG[t])&&(t!=='none'||!!BIG[f1])&&!(f1==='disco'&&t==='ball')&&!(f1==='bowl'&&['flash','arm'].includes(t))&&!(['deck','cone'].includes(b)&&['bell','worm','tent'].includes(f1))&&!(b==='ball'&&['ball','film','arm'].includes(t))&&!(['fold','phone'].includes(b)&&t==='ball')&&!(b==='boot'&&t==='ball')&&!(b==='toast'&&t==='ball')&&!(b==='sup8'&&t==='ball');
 const cab2=(k,b)=>{const d=`M${58.2*k} 0C${42*k} 2 ${f(b[0]+11*k)} ${f(b[1]+5)} ${f(b[0])} ${f(b[1])}`;return raw(d,'ch')+raw(d,'cw');};
 const plugIn=(p,d,k,R=2.2)=>p.length===2?`<circle class="m oo" cx="${f(p[0])}" cy="${f(p[1])}" r="2.5"/>`+cab2(k,p):bar(p,d,R,3,{c:'m'})+cab2(k,p3(...p.map((q,i)=>q+d[i]*3)));
 function make(c){const [w,b,fr,t,m]=c.split('.'),q=W[w].B[b]();const H0=q.hole[0];let s=shadow(b==='boot'&&fr==='bell'?rect(-28,-9,38,9):q.foot,9,-4)+(t==='none'&&q.back||'')+q.s;
  s+=t==='none'?(q.lid||''):G1[t](q.top,{k:q.k,open:q.open,slot:q.slot,e:q.e,d:q.d,m:+m});if(q.m)s+=fix(wallPen({p:()=>q.m[0].pt(q.m[1],q.m[2],q.m[3]),n:()=>dir(q.m[0],2),U:()=>dir(q.m[0],0),V:()=>dir(q.m[0],1)},0,0,q.mk||1),0,0,+m);
  s+=plugIn(q.i,[0,1,0],-1,q.pr)+plugIn(q.o,b==='boot'?[0,1,0]:[1,0,0],1);let H=q.hole[0];if(b==='boot'&&fr==='worm')H=wallPen({p:()=>H0.pt(0,0,0),n:()=>dir(H0,2),U:()=>dir(H0,0).map(v=>-v),V:()=>dir(H0,1)},0,0,1);return s+F1[fr](H,q.hole[1]);}
 /* the shadow: whole screen pixels only. every dot lies fully inside the shadow and touches nothing drawn over it. call it after the picture is in the page, and again when its size changes */
 const shade=svg=>{const G=svg.querySelector('.gs');if(!G)return 0;const d0=G.dataset.d||(G.dataset.d=G.getAttribute('d')),R=svg.getBoundingClientRect(),dpr=window.devicePixelRatio||1,M=svg.getCTM&&G.parentNode.getCTM()||svg.getCTM();if(!R.width)return 0;
  const vb=svg.viewBox.baseVal,s=Math.min(R.width/vb.width,R.height/vb.height),ox=Math.round(R.left*dpr)/dpr+(R.width-vb.width*s)/2-vb.x*s,oy=Math.round(R.top*dpr)/dpr+(R.height-vb.height*s)/2-vb.y*s;const W=Math.ceil(vb.width*s*dpr)+2,H=Math.ceil(vb.height*s*dpr)+2,x0=Math.floor((ox+vb.x*s)*dpr),y0=Math.floor((oy+vb.y*s)*dpr);
  const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c.getContext('2d',{willReadFrequently:true});},A=mk(),B=mk(),k=s*dpr,tx=ox*dpr-x0,ty=oy*dpr-y0;
  A.setTransform(k,0,0,k,tx,ty);A.fill(new Path2D(d0));
  const root=svg.getCTM().inverse();svg.querySelectorAll('path,circle').forEach(e=>{if(e===G||e.closest('defs,clipPath'))return;const c=(e.getCTM()||e.parentNode.getCTM()||svg.getCTM()),m=root.multiply(c);B.setTransform(k*m.a,k*m.b,k*m.c,k*m.d,k*m.e+tx,k*m.f+ty);const p=e.tagName==='circle'?new Path2D():new Path2D(e.getAttribute('d'));if(e.tagName==='circle')p.arc(+e.getAttribute('cx'),+e.getAttribute('cy'),+e.getAttribute('r'),0,7);const q=getComputedStyle(e);if(q.fill!=='none')B.fill(p);if(q.stroke!=='none'){B.lineWidth=parseFloat(q.strokeWidth)||0;B.lineCap=B.lineJoin='round';B.stroke(p);}});
  const a=A.getImageData(0,0,W,H).data,b=B.getImageData(0,0,W,H).data,z=Math.max(1,Math.round((s>=1.500?2:1)*dpr)),st=z*3/2,step=Math.round(st)===st?st:z*2;let out='',n=0;const K=new Map(),g=v=>+((v)/k).toFixed(4);
  for(let j=0,y=z;y+z<H;j++,y+=step)for(let x=z+(j%2)*step;x+z<W;x+=step*2){let ok=1;for(let v=-1;v<=z&&ok;v++)for(let u=-1;u<=z;u++){const i=((y+v)*W+x+u)*4+3;if(b[i]||(u>=0&&v>=0&&u<z&&v<z&&a[i]<255)){ok=0;break;}}if(ok)K.set(x+','+y,[x,y]);}
  const nb=([x,y],l=1)=>[[-step,-step],[step,-step],[-step,step],[step,step],[-2*step,0],[2*step,0]].filter(([a,b])=>K.has((x+a)+','+(y+b))).length;for(let i=0;i<4;i++)K.forEach((v,k)=>{if(nb(v)<2)K.delete(k);});
  /* small islands go too: a cable must not leave a second little shadow */
  const isl=[],D=new Set();K.forEach((v,k)=>{if(D.has(k))return;const q=[v],l=[];D.add(k);while(q.length){const [x,y]=q.pop();l.push(x+','+y);[[-step,-step],[step,-step],[-step,step],[step,step],[-2*step,0],[2*step,0]].forEach(([a,b])=>{const m=(x+a)+','+(y+b);if(K.has(m)&&!D.has(m)){D.add(m);q.push(K.get(m));}});}isl.push(l);});const most=Math.max(0,...isl.map(l=>l.length));isl.forEach(l=>{if(l.length<most*.5)l.forEach(k=>K.delete(k));});
  K.forEach(([x,y])=>{n++;out+=`M${g(x-tx+.15)} ${g(y-ty+.15)}h${g(z-.3)}v${g(z-.3)}h-${g(z-.3)}z`;});
  G.setAttribute('d',out||'M0 0');G.setAttribute('shape-rendering','crispEdges');svg.insertBefore(G,svg.firstChild);return n;};
 /* ================= wild cards: drawn as a whole, never mixed ================= */
 const bootS=(S,u,v,w0,w1,a=0,k=1)=>{const c=Math.cos(a),s=Math.sin(a),R=l=>l.map(([x,y])=>[u+(x*c-y*s)*k,v+(x*s+y*c)*k]);return ext(S,R([[-15,0],[5,0],[5,2.5],[-15,2.5]]),w0-.6,w1+.6,'m')+ext(S,R(cr([[5,2.5],[5,9],[4.500,17],[-4.500,17],[-5,10],[-10,8.500],[-15,6],[-15,2.5]],1,4)),w0,w1,'b',0)+[10,12.500,15].map(q=>S.L(R([[-4.600,q],[-.5,q+1]]),w1+.1,'d2')).join('');};
 const C3={
  hand:()=>{const L=topPen(0,0,0,1),H=ring(24,0),h=(l,r)=>hose(L,l,r,'',0);const arm=melt(h([[0,-40],[0,12]],6.200)+h([[-5,13],[-5.500,26]],5)+h([[0,12],[0,28]],5.200)+h([[5,13],[5.500,26]],5)+h([[-7.800,26],[-11,37],[-12,44]],2.500)+h([[-3,29],[-5,42],[-5.300,51]],2.800)+h([[2.600,30],[3,44],[3.200,54]],2.900)+h([[7.800,28],[10,41],[11,49]],2.800)+h([[6,14],[13.500,20],[17.500,30]],3.100));
   const c=(r,k)=>L.P(circ(0,20,r,36),7,k);return {s:poly(ring(26,0),'m oo')+poly(H,'i oo')+upOut(H,arm+c(7,'m oo')+c(5.400,'b e')+c(4.200,'i oo')+L.L(cr([[-2.800,21.500],[-1.500,23],[.5,23.200]]),7.1,'wl2')+L.L([[-6.300,-4],[6.300,-3]],7,'d2')+L.L([[-6.300,-7],[6.300,-6]],7,'d2'),60),foot:null,i:p3(-17,18,0),o:p3(20,-15,0),raw:1};},
  rest:()=>{const o=[-14,-16,0],F=front(o[0],o[1],31),r=25,w=6,H=topPen(17,9,0,1.1);let s=hose(F,[[0,-31,-w-1],[0,0,-w-1]],1.500,'m',0)+wheel(F,r,w,5)+F.P(circ(0,0,r,64),w,'o no')+F.P(circ(0,0,r-2,64),w,'e no')+F.B(0,0,-w,3,3);
   const q=C1.digi();s+=grp(q.s+F1.lens(...q.hole),6,14,.56);
   s+=`<g transform="translate(-1 -11)">`+melt(hose(H,[[-1,1,1],[-5,-4,1]],2.300,'')+hose(H,[[7,1,1],[9,-4,1]],2.300,''))+blob(H,[[-10,0],[-13,9],[-10,19],[-8,26],[-1,31],[8,30],[13,25],[12,20],[14,11],[12,2],[2,-2]])+H.L(cr([[-10.500,8],[-5,10],[-.5,6],[-1.500,0]]),.1,'d2')+H.L(cr([[5,0],[5.500,5],[9,7],[12.500,5]]),.1,'d2')+H.L(cr([[3,21],[5,19],[8,19.500]]),.1,'d')+H.D(-6,29,2.800,0,'b oo')+H.D(4,31,2.400,-.1,'b oo')+H.D(5.500,25.500,1.100,.2,'i2 wtd')+H.D(13,23.500,1.200,.2,'i2 wtd')+H.L(cr([[9,20.500],[11,19.500],[12.500,20.500]]),.2,'d')+melt(hose(H,[[-1,14,1],[6,12,1],[13,18,1]],2,''))+H.P(circ(-2,14.300,2.100,20),2,'b nf')+hose(H,[[12,19,2],[18.500,20.500,2]],.900,'wt',0)+H.S([18.500,20.500,2],[20,20.900,2],.9,{c:'y nl',t:'y'})+smoke(H,21,24,0,.6,4)+'</g>';
   /* the plug, pulled */
   const p=[38,-4,1.500];s+=prism(rect(35,-9,43,-2),0,5,{c:'m',t:'m'})+[-7.500,-3.500].map(y=>bar([35,y,2.500],[-1,0,0],.8,6)).join('');return {s,foot:rect(5,6,29,14.500),i:p3(-28,-8,12),o:p3(43,-5,2.500),raw:1};},
  ash:()=>{const L=flat(0,0,0);let s=L.B(0,0,0,25,7,{c:'m',t:'m'})+L.B(0,0,7,22,10)+[...Array(16)].map((_,i)=>{const a=(-40+i*11.300)*Q;return line([p3(22*Math.cos(a),22*Math.sin(a),9),p3(22*Math.cos(a),22*Math.sin(a),15)],'d');}).join('')+L.B(0,0,17,25,6,{t:'m'})+L.D(0,0,20,23.1,'b e')+L.D(0,0,17,23.2,'i oo');
   s+=[[20,40],[95,150],[200,230],[290,330]].map(([a,b])=>L.L([cs(a,2),cs(a+9,8),cs(a+3,16.500)],23.3,'wl')+L.L([cs(a+9,8),cs(b,14)],23.3,'wl')).join('');
   const T=(x,y)=>topPen(x,y,23.500,1);s+=stub(T(-8,-6),0,0,1.900,9,1.5,0)+stub(T(5,-9),0,0,1.100,8,1.5,0)+stub(T(-6,6),0,0,2.300,7,1.5,0)+stub(T(2,2),0,0,1.350,14,1.5)+stub(T(10,3),0,0,.700,8,1.5,0);
   return {s,foot:ngon(16,25),i:[-16,18,3.5],o:[23,-8,3.5]};},
  jar:()=>{const g=[...ring(20,1),...ring(20,46),...ring(16,50)];let s=poly(hull(g),'m oo')+poly(hull([...ring(19.300,1.800),...ring(19.300,15)]),'i nf')+poly(ring(19.300,15),'i e');const T=topPen(0,0,0,1);
   s+=tenta(T,[[-5,24],[-14,20],[-16,10],[-10,2],[-3,3],[-3,8],[-7,9]],4.600,.500)+tenta(T,[[6,24],[15,20],[16,9],[10,1],[4,2],[5,7]],4.600,.500,-1)+heap(T,[[0,26,11],[-3,35,9.500],[4,35,9]])
   +F1.eye(front(4,8,34),9);
   s+=line(ring(20,1).slice(0,25),'o no')+T.L(cr([[-17.300,26],[-17.300,34],[-17,41]]),0,'d2');
   s+=poly(ring(16,50),'m oo')+tenta(topPen(0,0,50,1),[[2,-3],[10,5],[20,6],[26,-2],[25,-13],[18,-17],[14,-12],[17,-9]],4.400,.500,-1);
   s+=grp(turn([[18,0],[18,8]],{t:'m'})+[...Array(12)].map((_,i)=>{const a=(-38+i*15)*Q;return line([p3(18*Math.cos(a),18*Math.sin(a),1.500),p3(18*Math.cos(a),18*Math.sin(a),6.500)],'d');}).join(''),-3,-56,1,-13);
   return {s,foot:ngon(16,20),i:[-13,15,5],o:[19,-6,5]};},
  rat:()=>{const T=topPen(0,0,0,1);let s=taper(T,[[-22,3],[-34,-3],[-44,1],[-49,11],[-43,20],[-35,17],[-36,10]],2.200,.600)+hose(T,[[-12,4],[-14,-3],[-8,-4]],1.900,'',0)+hose(T,[[8,5],[10,-3],[14,-4]],1.700,'',0);
   s+=blob(T,[[-27,2],[-29,12],[-23,24],[-9,29],[5,26],[14,24],[23,19],[31,12],[33,9],[30,7],[21,5],[10,2],[-4,-3],[-20,-3]])+T.L(cr([[-10,-1],[-3,5],[-5,14],[-13,17]]),.1,'d2')+blob(T,[[7,24],[5,31],[10,34],[15,30],[14,24]],.2)+T.L(cr([[9,26],[9,30],[12,30]]),.3,'d')+T.D(21.500,15.500,1.500,.3,'i2 wtd')+T.D(32.600,10,1.500,.3,'wtd')+[[24,5],[26,2],[23,0]].map(([a,b])=>T.L([[28,9.500],[a+12,b+13]],.3,'d')).join('');
   /* camera on its back, held by a belt */
   s+=blob(T,[[-22,25],[-21,12],[-20,1],[-10,3],[-1,1],[4,4],[4,15],[4,27],[-9,29]],.1,'m oo');s+=grp(C1.digi().s+F1.lens(...C1.digi().hole),-9,-23,.62)+T.L([[-20,1],[-20.500,-2.500]],.4,'d2')+T.L([[4,4],[3,-1.500]],.4,'d2');
   s+=[[31,-1,'y'],[27,-3,'m']].map(([a,b,k])=>hose(T,[[31,8,2],[30,4,3],[a,b,3]],.8,k)).join('')+melt(hose(T,[[13,9,2],[18,3,3],[25,2,3],[31,5,3]],2.100,''))+[[[35,14],[38,19]],[[38,12],[43,15]],[[31,15],[31,20]]].map(l=>T.L(l,3,'yl')).join('');
   return {s,foot:[[-18,18],[18,-18],[22,-10],[-12,22]],i:[-22,-31.500],o:T.s2(31,8),raw:1};},
  run:()=>{const q=C1.digi(),S=side(0,0,0);let s=melt(hose(S,[[3,46,11],[17,35,11],[27,22,11]],3.400,'m',0))+bootS(S,30,13,7,15,-.6,1)+melt(hose(S,[[-1,44,-9],[-13,30,-9],[-8,14,-9]],3.400,'m',0))+bootS(S,-8,0,-13,-5,0,1);
   s+=grp(q.s+F1.lens(...q.hole),0,-42,.92);return {s,foot:[...rect(-14,2,-4,26),...rect(5,-26,15,-14)],i:p3(-17,4,47),o:p3(19,-4,49),pre:1};},
  cloth:()=>{const T=topPen(5,-13,0,1),S=side(0,-16,0);let s=[[-17,14],[15,15],[14,-20]].map(([a,b])=>hose(front(0,0,0),[[0,46,0],[a,0,b]],1.500,'m',0)).join('')+bootS(side(2,-18,0),0,0,-13,-6)+bootS(side(2,-18,0),0,0,2,9);
   s+=tenta(T,[[10,14],[18,3],[28,0],[35,7],[35,18],[29,26]],4.200,1.200)+T.D(28,29,4,.3,'y');
   s+=blob(T,[[27,11],[21,8.500],[14,7.500],[7,8.500],[0,7.500],[-6,9],[-12,11],[-13,24],[26,24]],0,'m oo');s+=blob(T,[[-19,56],[-10,68],[4,70],[16,62],[21,44],[25,24],[27,10],[20,13],[14,8],[7,13],[0,8],[-6,14],[-12,12],[-16,34]],0,'i oo')+[[[-9,66],[-13,46],[-13,18]],[[-2,68],[-4,44],[-6,20]],[[4,69],[7,46],[7,18]],[[10,65],[16,42],[17,14]],[[15,60],[22,38],[24,16]],[[-8,56],[-9,44],[-9,34]],[[12,52],[12,40],[11,28]]].map(l=>T.L(cr(l),.1,'wl')).join('');
   const q=front(0,3,52);s+=prism(rect(-13,-6,13,3),38,28,{t:'m'})+F1.bell(q,12);return {s,foot:[[-17,14],[15,15],[14,-20],[-4,-26]],i:[-17,14,2],o:[14,-20,2]};},
  pigeon:()=>{const T=topPen(0,0,0,1);let s=[[9,1,1],[1,-3,0]].map(([a,b,k])=>hose(T,[[a,14],[a-.5,b]],1.100,'y',0)+[-5,0,3].map(d=>hose(T,[[a-.5,b],[a-.5+d,b-2.600]],.8,'y',0)).join('')+blob(T,[[a-4,17],[a-3,10],[a-1,7.500],[a+1,7.500],[a+4,12],[a+5,18]],0,k?'m oo':'b oo')).join('');
   s+=blob(T,[[-12,62],[-17,57],[-15,51],[-16,42],[-19,32],[-15,20],[-4,13],[10,14],[24,19],[43,18],[47,22],[34,28],[20,36],[6,42],[-1,50],[-3,58]])+T.P([[-16.500,58],[-25,54.500],[-16,52.500]],.1,'y')+T.L([[-16,55.200],[-23,54.700]],.2,'dk')+T.D(-11,57,2.300,.2,'y')+T.D(-11,57,1,.3,'i2');
   s+=blob(T,[[-4,39],[-8,30],[-2,21],[12,19],[36,20],[27,27],[14,35],[4,40]],.2,'m oo')+[[[2,24],[14,22],[28,22]],[[3,29],[13,27],[24,26]],[[2,34],[9,32],[15,30]]].map(l=>T.L(cr(l),.3,'d2')).join('')+T.L(cr([[-15,49],[-9,46],[-1,48]]),.1,'d')+T.L(cr([[-16,46],[-9,43],[1,45]]),.1,'d');
   s+=T.L(cr([[-17,38],[-6,43],[4,42]]),.4,'d2')+T.L(cr([[-15,21],[-8,17],[-2,14]]),.4,'d2');const B=C1.box();s+=grp(B.s+F1.lens(...B.hole),-19,-23,.44);
   return {s,foot:rect(-13,-10,14,10),i:T.s2(-15,24),o:T.s2(9,2),raw:1,pre:1};},
  fire:()=>{const q=C1.inst(),T=topPen(0,-3,37,1);const pk=l=>l.flatMap(([a,b,t])=>t?[[a,b],[a,b],[a,b]]:[[a,b]]),fl=(k,d)=>blob(T,pk([[-15,1],[-18,9],[-16,16],[-17+d,25,1],[-11,17],[-9,13],[-7,20],[-8,28],[-2-d,42,1],[2,31],[6,25],[8,18],[10,21],[13+d,31,1],[16,20],[18,10],[14,1],[0,-3]]),0,'y fl')+blob(T,pk([[-7,1],[-9,7],[-6,13],[-3,11],[0-d,21,1],[4,14],[8,8],[6,1],[0,-1]]),.2,'wt oo');
   const O=[p3(-14,-10,37.1),p3(14,-10,37.1),p3(14,5,37.1),p3(-14,5,37.1)];return {s:q.s+poly(O,'i oo')+upOut(O,grp(two(fl(1,0),fl(1,3)),0,-6,.74),30)+F1.bust(...q.hole)+crack(side(19,0,0),0,25,1.2,1.200),foot:q.foot,i:q.i,o:q.o};},
  hole:()=>{let s=poly(ring(26,0),'m oo')+poly(ring(22.500,0),'i oo');const lid=ring(23,3,-14,-30),l0=ring(23,0,-14,-30);s=poly(hull([...lid,...l0]),'m oo')+poly(lid,'b oo')+poly(ring(19,3,-14,-30),'m e')+[-12,-4,4,12].map(a=>[-12,-4,4,12].map(b=>Math.hypot(a,b)<17?poly([p3(-14+a-2,-30+b-2,3),p3(-14+a+2,-30+b-2,3),p3(-14+a+2,-30+b+2,3),p3(-14+a-2,-30+b+2,3)],'i'):'').join('')).join('')+s;
   s+=upOut(ring(22.500,0),turn([[7,-30],[7,40]],{x:-2,y:-2}),40)+turn([[8.500,16],[8.500,20]],{x:-2,y:-2,c:'m',t:'m'})+bar([-2,-12,44],[0,1,0],9.500,18,{t:'m'})+lensP(front(-2,6,44),9.500)+hose(front(-2,-2,30),[[6,0,4],[13,0,4],[13,-5,4]],1.500,'m',0);
return {s,foot:null,i:p3(-18,14,0),o:p3(24,-10,0),raw:1};},
  mince:()=>{const F=front(0,0,0),L=front(0,16,30);let s=hose(F,[[0,0],[0,16]],4.500,'m',0)+turn([[12,0],[12,3]],{c:'m',t:'m'})+bar([-13,0,30],[1,0,0],11,28,{r1:11});
   s+=side(15,0,0).B(0,30,0,3,2.500,{c:'m',t:'m'})+hose(F,[[17,30],[27,30],[27,14]],1.900,'m',0)+bar([27,-1,12],[0,1,0],2.500,8);
   s+=turn([[7,37],[8,42],[17,56],[17,58]],{t:'i'});const q=C1.slr();s+=poly(ring(15.500,58),'i')+upOut(ring(17,58),grp(q.s+F1.bust(...q.hole),1,-60,.66,24),40);
   s+=bar([0,8,30],[0,1,0],10,8,{t:'m'})+L.D(0,0,8.300,.1,'i oo');
   s+=[[-6.500,-1],[2,1]].map(([a,b],i)=>film(front(a,16,30+b),[[0,0],[-3,7],[-13,10],[-27+i*-1.500-b,12+i*3],[-29.500-b,20+i*4]],2.600)).join('');return {s,foot:rect(-14,-10,24,16),i:p3(-13,0,30),o:p3(10,-3,2),raw:1,pre:1};},
  spider:()=>{const T=topPen(0,0,0,1);const lg=(k,far)=>(far?[[k*8-3,29,k*25,54,k*35,16],[k*7-3,31,k*16,57,k*23,20]]:[[k*9-3,23,k*29,42,k*37,1],[k*8-3,20,k*20,37,k*27,-8]]).map(p=>hose(T,[[p[0],p[1]],[p[2],p[3]],[p[4],p[5]]],1.500,'m',0)+T.D(p[2],p[3],2.300,.1,'b oo')).join('');
   let s=ball(T,11,39,17)+T.L(cr([[3,50],[11,46],[20,50]]),.1,'d2')+T.L(cr([[4,43],[13,39],[23,43]]),.1,'d2')+lg(-1,1)+lg(1,1)+lg(-1,0)+lg(1,0)+ball(T,-3,25,13);
const L=(u,v,g)=>lensP(front(...T.pt(u,v,4),g),9);s+=L(-14,30,.32)+L(-8.500,35,.36)+L(1,35.500,.36)+L(8,31,.32)+L(-3,23,.86);return {s,foot:ngon(16,20),i:T.s2(-12,17),o:T.s2(22,28),raw:1,pre:1};}};
 const XN=Object.keys(C3),wildDraw=k=>{const q=C3[k]();return (q.foot?shadow(q.foot,9,-4):'')+(q.pre?cab2(-1,q.i)+cab2(1,q.o):'')+q.s+(q.pre?'':q.raw?cab2(-1,q.i)+cab2(1,q.o):plugIn(q.i,[0,1,0],-1)+plugIn(q.o,[1,0,0],1));};
 const all=w=>Object.keys(W[w].B).flatMap(b=>W[w].F.flatMap(x=>W[w].T.filter(t=>ok(w,b,x,t)).map(t=>[w,b,x,t].join('.'))));
 return {shade,XN,wildDraw,W,make,all};
})();

/* ---------- what the app needs. A look is a code: way.body.front.top.repair, such as "b.boot.lens.wires.1", or a wild card such as "w.hand".
   Never use a name or a number again for something else, and never change their order: devices out there would change. ---------- */
const Frank=(function(){
 const PORT=58.2,WILD=Kit.XN,ALL={a:Kit.all('a').map(c=>c.split('.')),b:Kit.all('b').map(c=>c.split('.'))},LOOKS=[...ALL.a,...ALL.b].map(c=>c.join('.')),KNOWN=new Set([...WILD.map(k=>'w.'+k),...LOOKS.flatMap(c=>[0,1,2].map(i=>c+'.'+i))]);
 const keep=(m,k,v,max=240)=>{m.set(k,v);if(m.size>max)m.delete(m.keys().next().value);return v;},rnd=n=>Math.random()*n|0,pick=l=>l[rnd(l.length)];
 const valid=c=>typeof c==='string'&&KNOWN.has(c),num=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return (h^h>>>15)>>>0;};
 /* looks from before 2027 were a seed and its clicks ("2s.obfa"), and before that an object. Each of them always becomes the same new one */
 const from=(l,name)=>{if(valid(l))return l;const h=num(typeof l==='string'&&/^[0-9a-z]{1,7}(\.[a-hj-lo]{0,300})?$/.test(l)?l:name+JSON.stringify(l||''));return LOOKS[h%LOOKS.length]+'.'+(h>>>20)%3;};
 /* the next one after the looks in L. No housing comes back within eight, and what breaks out is never the same twice in a row.
    One in ten is a wild card: never among the first three, never two close together, none twice before all others were seen */
 function roll(L=[]){const isW=c=>c[0]==='w',W=L.filter(isW);
  if(L.length>3&&!L.slice(-4).some(isW)&&Math.random()<.16){const seen=W.length%WILD.length?W.slice(-(W.length%WILD.length)):W.slice(-1);return 'w.'+pick(WILD.filter(k=>!seen.includes('w.'+k)));}
  const O=L.filter(c=>!isW(c)).slice(-7).map(c=>c.split('.')),last=O[O.length-1]||[],fits=c=>c[2]!==last[2]&&c[3]!==last[3],free=w=>Object.keys(Kit.W[w].B).filter(b=>!O.some(o=>o[1]===b)&&ALL[w].some(c=>c[1]===b&&fits(c)));
  let w=pick(['a','b']),bs=free(w);if(!bs.length){w=w==='a'?'b':'a';bs=free(w);}
  const b=pick(bs),C=ALL[w].filter(c=>c[1]===b&&fits(c)),x=pick([...new Set(C.map(c=>c[2]))]);return pick(C.filter(c=>c[2]===x)).join('.')+'.'+rnd(3);}
 /* a new device starts with a look that the last ones did not have */
 const lately=[],build=()=>{const c=roll(lately.slice(-3));lately.push(c);return c;};
 /* ---------- drawing. The names of the clips are new for every copy, so none of them hangs on another that may be hidden */
 const DR=new Map();let copy=0;
 const plain=c=>DR.get(c)||keep(DR,c,c[0]==='w'?Kit.wildDraw(c.slice(2)):Kit.make(c));
 const draw=c=>{const s=plain(c);if(!s.includes('<clipPath'))return s;const n='_'+(++copy);return s.replace(/(<clipPath id="|url\(#)(k\w+)/g,'$1$2'+n);};
 /* ---------- the shadow: whole screen pixels only, none of them touching a line. It is measured once for every size, in a picture nobody sees.
    Until then, and while you zoom, a plain pattern stands in for it */
 const V='-62 -102 124 136',SH=new Map(),MAX=5;let wait=0,Z=1;
 function dots(c,s,cls){const k=c+'|'+cls+'|'+s.toFixed(3);if(SH.has(k))return SH.get(k);const q=Math.min(s,MAX),h=document.createElement('div');h.style.cssText=`position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;--cz:${cls==='mid'?s/.52:s}`;
  h.innerHTML=`<svg class="dv ${cls}" viewBox="${V}" style="width:${124*q}px;height:${136*q}px">${plain(c)}</svg>`;document.body.append(h);Kit.shade(h.firstChild);const g=h.querySelector('.gs'),d=g?g.getAttribute('d'):'';h.remove();return keep(SH,k,d,600);}
 const put=(e,d)=>{const g=e.querySelector('.gs');if(!g)return;g.setAttribute('d',d);g.setAttribute('shape-rendering','crispEdges');};
 const scale=e=>{const m=e.getScreenCTM();return m?Math.hypot(m.a,m.b):0;},clsOf=e=>['far','mid','s'].find(k=>e.classList.contains(k))||'';
 /* a few at a time, so the bench stays quick with many devices */
 function settle(){wait=0;const t=performance.now(),w=$('world'),z=Z.toFixed(3);if(w&&w.style.getPropertyValue('--cz')!==z)w.style.setProperty('--cz',z);for(const e of document.querySelectorAll('.dv[data-look]')){const s=scale(e),k=s.toFixed(3);if(!s||e._s===k)continue;put(e,dots(e.dataset.look,s,clsOf(e)));e._s=k;if(performance.now()-t>12){wait=setTimeout(settle,20);return;}}}
 const later=z=>{if(z)Z=z;clearTimeout(wait);wait=setTimeout(settle,z?150:0);};
 const wrap=(c,cls)=>{const d=SH.get(c+'|'+cls+'|'+(cls==='mid'?.52*Z:Z).toFixed(3));later();return d!==undefined&&cls!=='s'?draw(c).replace(/(<path class="gs") d="[^"]*"/,`$1 shape-rendering="crispEdges" d="${d}"`):draw(c);};
 /* on the bench: 120 x 80 units, both cables end at the height of the wires */
 const small=c=>`<g class="dv far" data-look="${c}" transform="translate(60 40)">${wrap(c,'far')}</g>`,near=c=>`<g class="dv mid" data-look="${c}" transform="translate(300 296) scale(2.6)">${wrap(c,'mid')}</g>`;
 const svg=(c,cls='')=>`<svg class="art dv s ${cls}" data-look="${c}" viewBox="-66 -100 132 139" aria-hidden="true">${wrap(c,'s')}</svg>`;
 /* the save window: el is the one big button. L: every look so far, P: the one you see. Forward again after going back first shows what was there */
 function stage(el,first){const L=[first];let P=0;const show=k=>{el.className='stage';const c=L[P];el.innerHTML=`<svg class="dv" viewBox="${V}" aria-hidden="true"><g class="obj">${draw(c)}</g></svg>`;const s=scale(el.firstChild);if(s)put(el,dots(c,s,''));if(k){void el.offsetWidth;el.classList.add(k);}};
  const on=()=>{if(P===L.length-1)L.push(roll(L));P++;show('new');},back=()=>{if(P){P--;show('back');}else{el.className='stage';void el.offsetWidth;el.classList.add('end');}};
  el.onclick=e=>{if(!e.ctrlKey)on();};el.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();back();};el.onkeydown=e=>{if(/^(Backspace|Delete)$/.test(e.key)){e.preventDefault();back();}};show();return ()=>L[P];}
 const edge=()=>[60-PORT,60+PORT];
 return {valid,build,roll,from,draw,small,near,svg,stage,edge,later,LOOKS,WILD};
})();

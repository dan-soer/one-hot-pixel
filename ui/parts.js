/* Part catalogue and the drawings seen from afar.
   What was taken out of the app stays in here, so older projects open and look as they did: 'old' sockets and 'rare' dials
   only show while something uses them, 'gone' keys only while they are chosen, parts that left their drawer still work, and a part
   with damage on a field that is gone ('was') shows its old face, see oldFace. */
/* where the nine sliders of the filter stand after its switch was used */
const BANDS={low:[100,100,98,89,66,36,12,2,0],high:[0,2,12,36,66,89,98,100,100]};
const PARTS={
 in:{name:'Input',st:-1},
 out:{name:'Output',st:9},
 sensor:{name:'CCD sensor',st:0,sockets:['wireR','wireG','wireB','wireADDR'],old:['clock','readout','charge'],
  long:'Light is kept as charge, one well per pixel, and every column is emptied downwards. A cut well blocks what has to pass it, so a scratch draws faint streaks up its columns. A warm well leaks, and its charge runs down. Fewer pixels make the picture coarse, and the damage with it.'},
 clock:{name:'Clock generator',st:0,sockets:['frequency','phase'],was:['pulses','stability'],long:'Every pixel is read on a tick. If ticks come early, late or not at all, pixels land in the wrong place in the row.',
  zones:[['crystal','Crystal','Crack it: rows drift apart'],['sync','Sync line','Rows lose their common start'],['pulses','Pulse divider','Ticks go missing, pixels repeat'],['stability','Timing pin','Wobbles anew with every exposure',1]],
  dials:[['frequency','Frequency',50,200,100,'%'],['phase','Phase',0,360,0,'°']]},
 adc:{name:'A/D converter',st:1,sockets:['gain','black','bits'],old:['reference'],rare:['reference'],was:['gain','black','codes','noise'],long:'The converter compares each voltage with a reference and rounds it to a step. Damage the reference pin and everything is measured wrongly; remove steps and smooth tones break into bands.',
  zones:[['gain','Gain stage','Amplification jumps in blocks'],['black','Black level','Darkness drifts'],['codes','Step ladder','Some numbers can no longer be written'],['hold','Sample & hold','Values stick and repeat'],['reference','Reference pin','What counts as white wobbles',1],['noise','Ground pin','Noise on every sample',1]],
  dials:[['reference','Reference',20,200,100,'%'],['gain','Gain',20,400,100,'%'],['black','Black level',-100,100,0,''],['bits','Steps',1,8,8,' bit']]},
 bus:{name:'Data bus',st:1,view:'lines',sockets:['bit7','bit6','bit5','bit4','bit3','bit2','bit1','bit0'],old:['bit'],long:'A pixel value travels as eight bits side by side. The top line is worth 128, the bottom one just 1. Cut the top line and half the brightness is gone; cut the bottom one and nobody notices. Pull a line longer, and its bit lands on a pixel further to the right. A signal plugged into a straight line flips its bit, on a pulled line it swings the pull.',
  dials:Array.from({length:8},(_,i)=>['lag'+(7-i),'Line '+(7-i),0,120,0,' px'])},
 board:{name:'Mainboard',st:1,view:'lines',sockets:['lag7','lag6','lag5','lag4'],old:['lag3','lag2','lag1','lag0','bit','bit7','bit6','bit5','bit4','bit3','bit2','bit1','bit0'],long:'The eight bits of a value run side by side and have to arrive together. Pull a trace and it lies in folds: its bit now takes longer and lands on a pixel further to the right. The top trace is worth 128 and drags a hard ghost of the picture along, the bottom ones only add grain. A signal plugged into a trace swings the delay by up to 60 pixels.',
  dials:Array.from({length:8},(_,i)=>['lag'+(7-i),'Trace '+(7-i),0,120,0,' px'])},
 buffer:{name:'Image buffer',st:1,b:1,sockets:['write'],long:'The buffer is written block by block. If a write is lost, whatever was there before stays: old rows of this picture, or the next picture of the folder.',
  zones:[['residual','Old charge','Earlier blocks shine through'],['overflow','Address wrap','Memory runs out and starts over'],['write','Write pin','Loses different blocks each time',1]]},
 processor:{name:'Image processor',st:2,view:'isp',sockets:['color'],was:['demosaic','tone'],long:'The processor mixes the colours and divides the picture into 8×8 blocks for JPEG. The numbers in the table say how coarsely each kind of detail is rounded. A large first number destroys the big shapes.',
  zones:[['demosaic','Demosaic','Colours are guessed from the wrong neighbours'],['tone','Tone curve','Some brightness steps jump'],['chroma','Chroma','Colour resolution collapses']]},
 video:{name:'Video chip',st:2,b:1,view:'gop',sockets:['motion'],long:'A clip holds a complete picture only every few frames. In between it stores where blocks moved. Remove a full picture and the movement of the new scene pushes the old picture around: datamoshing. With two stills, A keeps the picture, B is the next picture of the folder, and the movement comes from A to B.',
  dials:[['pull','Motion',0,400,100,'%'],['residual','Residual',0,100,100,'%'],['passes','Passes',0,16,0,'×']]},
 flash:{name:'Flash memory',st:3,view:'cells',long:'The picture is now a compressed file. The first cells hold the header that explains how to read the rest. Damage there usually makes the file unreadable; damage further down shifts colours and blocks from that point on. With damaged address pins, blocks of the file come back from the wrong place.',
  zones:[['power','Write pin','Pages are left half written',1],['address','Address pins','Blocks are fetched from the wrong place']]},
 controller:{name:'Controller',st:3,long:'The controller keeps the map of the flash and corrects small errors. With a broken map, blocks come back in the wrong order.',
  zones:[['ecc','Error correction','Single bits flip unnoticed'],['address','Address pins','Blocks are fetched from the wrong place'],['sequence','Block order','Blocks repeat earlier ones'],['bad','Bad-block map','Worn blocks are used again'],['write','Write pin','Different bits fail each time',1]]},
 fat:{name:'File table',st:3,b:1,view:'chain',long:'A file is scattered across clusters. The table links them into a chain. Relink one cluster and the reader jumps to another part of the file, or into file B, the next picture of the folder. The large square is the end of the file: drag it along the chain.',
  dials:[['size','File size',5,100,100,'%']]},
 osc:{name:'Oscillator',g:'inst',long:'One run from left to right on its screen is one whole picture, top to bottom. Frequency is the number of swings in it, Amplitude how far they go. In a clip, Drift moves the wave on from frame to frame. Its own settings have sockets too, and a second oscillator in socket B is combined with this one: × multiplies the two, + takes their middle, AM lets B make A louder and quieter, Gate passes A only while B is up, XOR compares their bits.',
  dials:[['freq','Frequency',.2,60,5,'',.2],['phase','Phase',0,360,0,'°'],['level','Amplitude',0,100,60,'%'],['swing','Drift',0,4,.6,'/s',.1]],opts:['wave',['sine','triangle','saw','square','noise']]},
 amp:{name:'Amplifier',g:'inst',long:'Gain below 100 % weakens a signal before it reaches a socket, below zero turns it over. Offset lifts it. Limit cuts off its tips. With nothing plugged in, Offset alone is a steady value.',
  dials:[['gain','Gain',-400,400,150,'%'],['bias','Offset',-100,100,0,'%'],['clip','Limit',5,100,100,'%']]},
 modulator:{name:'Modulator',g:'inst',long:'Without cables it swings by itself: A is a sine, B a triangle, each with its own frequency. Plug a signal into A or B and it takes the place of the built-in one. × multiplies them, + adds them, AM lets B open and close A, gate passes A only while B is up, XOR compares their bits. Depth fades from plain A to the result. Send the result into an oscillator, or straight into a part.',
  dials:[['freq','Frequency A',.2,60,2,'',.2],['freqB','Frequency B',.2,60,7,'',.2],['depth','Depth',0,100,80,'%'],['swing','Drift',0,4,.6,'/s',.1]],opts:['mode',['×','+','AM','gate','XOR']]},
 delay:{name:'Delay',g:'fx',rare:['mix'],dials:[['ms','Time',1,200,40,' ms'],['feedback','Feedback',0,95,40,'%'],['wobble','Wobble',0,100,0,'%'],['mix','Mix',0,100,100,'%']]},
 filter:{name:'Filter',g:'fx',opts:['mode',['low','high','band']],gone:['band'],dials:[...['63','125','250','500','1k','2k','4k','8k','16k'].map((h,i)=>['b'+i,h+' Hz',0,100,BANDS.low[i],'%']),['cutoff','Cutoff',50,12000,1800,' Hz'],['mix','Mix',0,100,85,'%']]},
 reverb:{name:'Reverb',g:'fx',dials:[['decay','Decay',5,900,120,' ms'],['diffusion','Diffusion',0,100,60,'%'],['mix','Mix',0,100,55,'%']]},
 flanger:{name:'Flanger',g:'fx',dials:[['depth','Depth',0,100,60,'%'],['rateHz','Rate',0,8,.6,' Hz',.1],['feedback','Feedback',0,95,60,'%'],['mix','Mix',0,100,70,'%']]},
 compressor:{name:'Compressor',g:'fx',dials:[['threshold','Threshold',2,100,20,'%'],['ratio','Ratio',1,20,8,':1'],['mix','Mix',0,100,100,'%']]},
 bitcrusher:{name:'Bitcrusher',g:'fx',dials:[['bits','Bits',1,8,3,' bit'],['step','Hold',1,90,12,'×'],['mix','Mix',0,100,100,'%']]},
 distortion:{name:'Distortion',g:'fx',opts:['clip',['wrap','hard','soft']],gone:['soft'],dials:[['drive','Drive',100,1200,320,'%'],['mix','Mix',0,100,100,'%']]},
 format:{name:'Format',g:'tool',sel:['format',['u8','A-law','µ-law','16-bit swap']],gone:['u8']},
 waveform:{name:'Sampler',g:'tool',opts:['action',['reverse','invert','repeat','shift','crush']],gone:['shift','crush'],dials:[['start','From',0,1,.35,'',.01],['end','To',0,1,.7,'',.01],['shift','Shift',1,60,12,'%'],['repeat','Loop',1,50,9,'%'],['mix','Mix',0,100,100,'%']]},
 mixer:{name:'Mixer',g:'tool',b:1,sel:['mode',['blend','xor','weave','replace']],gone:['weave','replace'],dials:[['mix','Mix',0,100,50,'%'],['block','Weave rows',1,80,8,'']]},
 hex:{name:'Hex editor',g:'tool',view:'hex',long:'Every value is one byte of the picture on its way through. Change one, and only that one is wrong, unless the picture is still a packed file. Then everything after it can change too.'},
 feedback:{name:'Feedback',g:'tool',dials:[['passes','Passes',1,10,4,'×'],['mix','Feedback',0,90,45,'%'],['shift','Drift',0,20,3,'%']]},
 device:{name:'Device',g:'dev',st:undefined}
};
const SHELVES={camera:['Camera',['sensor','clock','adc','bus','processor','video']],mem:['Memory',['buffer','flash','fat']],synth:['Synth',['osc','delay','filter','distortion','bitcrusher','waveform','mixer']],dev:['Devices',[]]};
const PORT={frequency:'freq',phase:'phase',amplitude:'amp',in:'in',gain:'gain',a:'A',b:'B',depth:'depth',reference:'ref',charge:'charge',wireR:'R',wireG:'G',wireB:'B',wireADDR:'ADDR',color:'colour',bit:'all bits',...Object.fromEntries(Array.from({length:16},(_,i)=>[(i<8?'bit':'lag')+i%8,'b'+i%8]))};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const keyW=c=>Math.min(97,440/c);
/* ---------- where things sit on a part ----------
   One list for the near and the far drawing, for the cables and for the hand. Near units: 600 × 400, y from -18.
   A dial is [x, y, size]; 'v' shows only its value, where the field around it already has the name. */
const rackX=(i,k)=>5*((k===3?33:26)+i*(k===3?27:22.7));
const LAG0=Object.fromEntries(Array.from({length:8},(_,i)=>['lag'+i,0]));
const DIAL={clock:{frequency:[180,282,.82],phase:[420,282,.82]},adc:{gain:[181,88,.8,'v'],black:[336,88,.8,'v'],bits:[491,88,.8,'v'],reference:[336,262,.8,'v']},
 /* between two stills there is only one round dial, so it stands in the middle */
 video:{get pull(){return stills()?[300,277,1]:[230,288,.82];},residual:[370,288,.82],passes:0},fat:{size:0},board:LAG0,bus:LAG0,waveform:{start:0,end:0}};
/* the parts that hear the picture as sound can take its bytes in two orders */
const sorts=t=>PARTS[t].g==='fx'||t==='waveform';
/* the numbers of the rounding table that can be turned: the 16 for the coarse shapes, and one for all colour */
const KEPT=i=>i===64||i<64&&i%8<4&&i<32;
/* a part from an older project that uses a field, a dial or a number of its old face still shows all of it */
/* the old face of the part that is open, see openPart */
const kept=n=>typeof ui!=='undefined'&&!!n&&!!n.id&&ui.face===n.id&&ui.open===n.id;
const oldFace=(t,n)=>{const p=n&&n.p;if(!p)return false;if(kept(n))return true;const D=PARTS[t],d=p.d||{};return !!({
  sensor:()=>Object.values(p.live||{}).some(Boolean)||p.wires&&p.wires.routes.includes(3)||D.old.some(s=>inUse(n,s)),bus:()=>p.lines&&p.lines.short.length||inUse(n,'bit'),
  fat:()=>(p.links||[]).some(l=>/^(end|loop)$/.test(l.k)),filter:()=>p.d&&d.b0===undefined,delay:()=>(d.mix??100)!==100,distortion:()=>p.clip==='soft'||p.order,
  waveform:()=>/^(shift|crush)$/.test(p.action),mixer:()=>d.mode>1}[t]||(()=>false))()||(D.was||[]).some(k=>(p.z||{})[k]||(p.live||{})[k])||t==='adc'&&dialsOf(t,n)[0][0]==='reference'||t==='processor'&&(p.quant||[]).some((v,i)=>v!=null&&!KEPT(i));};
/* the parts with an approved drawing, see drawings.js. true if this one shows it */
const drawnAs=t=>t==='waveform'?'sampler':Object.prototype.hasOwnProperty.call(DRAWN,t)?t:null,fresh=n=>!!drawnAs(n.type)&&!oldFace(n.type,n);
const stills=()=>typeof curMedia==='function'&&!!S&&curMedia().frames<2;
const inUse=(n,s)=>!!(n&&S&&Sig.into(S,n.id,s)),socketsOf=n=>{const D=PARTS[n.type];return (D.sockets||[]).concat((D.old||[]).filter(s=>inUse(n,s)));};
/* dials that belong to one choice only, or only to clips, are gone while they can do nothing */
const sliders=n=>!n||!n.p.d||n.p.d.b0!==undefined,ONLY={filter:{cutoff:n=>!sliders(n),...Object.fromEntries(BANDS.low.map((_,i)=>['b'+i,sliders]))},waveform:{shift:n=>n&&n.p.action==='shift'},mixer:{block:n=>n&&n.p.d&&n.p.d.mode===2},osc:{swing:()=>!stills()},modulator:{swing:()=>!stills()}};
const dialsOf=(t,n)=>(PARTS[t].dials||[]).filter(k=>ONLY[t]&&ONLY[t][k[0]]?ONLY[t][k[0]](n):!(PARTS[t].rare||[]).includes(k[0])||n&&n.p.d&&(n.p.d[k[0]]??k[4])!==k[4]||kept(n)&&t==='delay'||inUse(n,k[0]));
/* the keys of a part and the one that is down: [what is saved, down] */
const keysOf=(t,n)=>{const D=PARTS[t],l=D.opts||D.sel;if(!l)return [];const cur=D.opts?Math.max(0,l[1].indexOf(n&&n.p[l[0]]||l[1][0])):n?n.p.d[l[0]]:1;return l[1].map((o,i)=>[D.opts?o:i,i===cur,o]).filter(k=>k[1]||!(D.gone||[]).includes(k[2]));};
/* which dials the chosen key does not listen to */
const IDLE={waveform:{repeat:n=>n.p.action!=='repeat'}},idleDial=(n,k)=>!!(IDLE[n.type]&&IDLE[n.type][k]&&IDLE[n.type][k](n));
/* the screen of an effect or a data tool: as tall as the keys below it allow. All but the waveform editor have a yellow sign beside it */
const scrH=t=>t==='format'?176:PARTS[t].opts||PARTS[t].sel?120:160,keyY=t=>t==='format'?226:168,signed=t=>t!=='waveform',scrW=t=>signed(t)?248:440,SIGN=t=>[336,36,184,scrH(t)];
/* what an option is called on its key; what is saved keeps its old name */
const optName=o=>({xor:'XOR',repeat:'Loop'})[o]||(/^[a-z][a-z]+$/.test(o)?o[0].toUpperCase()+o.slice(1):o);
function dialAt(t,key,n){const D=PARTS[t],own=DIAL[t]||{};if(t==='adc'&&!oldFace(t,n))return [{gain:165,black:300,bits:435}[key],100,1];if(own[key]!==undefined)return own[key];const l=dialsOf(t,n).filter(k=>own[k[0]]===undefined),i=l.findIndex(k=>k[0]===key),c=l.length;
 return D.g==='inst'?[rackX(i,c),267,1]:[300+(i-(c-1)/2)*(c<4?135:112),246,1];}
/* A socket: the spot where the signal acts, the way a cable takes over the part to get there, and the side it comes from.
   Next to a dial it takes the place of the hand on that dial. */
const SOCKDIAL={osc:{frequency:0,phase:1,amplitude:2},amp:{gain:0},modulator:{a:0,b:1,depth:2}};
const wireU=[.8,.62,.45,.28];
const SOCK={sensor:{clock:{at:[52,98],left:1,to:[74,98]},charge:{at:[384,37],lab:'r',to:[384,62]},readout:{at:[72,300],left:1,lab:'b',to:[96,300]}},clock:{frequency:{at:[134,282],left:1},phase:{at:[374,282],left:1,via:[[374,240]]}},
 adc:{gain:{at:[181,34]},black:{at:[336,34]},bits:{at:[491,34]},reference:{at:[336,208],via:[[222,182],[336,182]]}},buffer:{write:{at:[366,243],left:1,via:[[328,182],[328,243]],to:[407,243]}},
 processor:{color:{at:[38,204],left:1}},video:{get motion(){return stills()?{at:[246,284],left:1}:{at:[184,288],left:1};}},amp:{in:{at:[52,123],left:1}}};
function socket(n,p){if(fresh(n))return Drawn.socket(n,p);const t=n.type,j=SOCKDIAL[t]&&SOCKDIAL[t][p];
 if(j!==undefined){const x=rackX(j,dialsOf(t,n).length)-46;return j?{at:[x,267],left:1,via:[[x,216+j*6]]}:{at:[x,267],left:1};}
 if(t==='sensor'&&p.startsWith('wire')){const i=['wireR','wireG','wireB','wireADDR'].indexOf(p),W=n.p.wires||{routes:[0,1,2,4],cut:[0,0,0,0]};return {at:bwAt(srcY(W.routes[i]),dstY(i)-(W.cut[i]===2?15:0),wireU[i]),lab:'b'};}
 if(t==='bus'||t==='board'){if(p==='bit')return {at:[60,22]};const r=7-p.slice(3);return {at:[512-19*r,lineY(r)]};}
 if(t==='adc'&&!oldFace(t,n))return {at:[dialAt(t,p,n)[0],34]};
 return SOCK[t][p];}

/* a trace on the mainboard, folded back and forth as far as it was pulled. v: pixels its bit comes late */
function folded(y,v,y1=y){let d=y1===y?`M70 ${y}`:`M70 ${y1}H84L138 ${y}`;for(let n=v/120*9,i=0;i<n;i++){const h=(3+10*Math.min(1,n-i)).toFixed(1),x=144+i*25;d+=`H${x}V${y-h}h12.5V${y+ +h}h12.5`;}return d+`${v?'V'+y:''}H530`;}

/* ---------- the yellow sign of an effect or a data tool ----------
   It shows what the part does to the values, as its dials stand now: a filter its curve, a delay its echoes. */
const charPath=(t,n)=>{const [x,y,w,h]=SIGN(t),D=PARTS[t],m=11,d=k=>(n&&n.p.d||{})[k]??D.dials.find(q=>q[0]===k)[4],o=D.opts?n&&n.p[D.opts[0]]||D.opts[1][0]:D.sel?n?n.p.d[D.sel[0]]:(t==='format'?1:0):0,
 X=u=>(x+m+u*(w-2*m)).toFixed(1),Y=v=>(y+h-m-clamp(v,0,1)*(h-2*m)).toFixed(1),plot=(f,N=48)=>{let s='';for(let i=0;i<=N;i++)s+=(i?'L':'M')+X(i/N)+' '+Y(f(i/N));return s;},bars=l=>l.map(([u,v])=>`M${X(u)} ${Y(0)}V${Y(v)}`).join('')+`M${X(0)} ${Y(0)}H${X(1)}`;
 return ({delay:()=>{const g=.07+.3*Math.log(d('ms'))/Math.log(200),f=d('feedback')/100,l=[];for(let k=0;k*g<=1&&k<12;k++)l.push([k*g,Math.pow(f,k)]);return bars(l);},
  filter:()=>{const c=Math.log(d('cutoff')/50)/Math.log(240),g=u=>1/(1+Math.exp((u-c)*15));return plot(u=>.08+.84*(o==='low'?g(u):(1-g(u))*(o==='band'?.6:1)));},
  reverb:()=>{const len=.12+d('decay')/900*.8,q=.35+.65*d('diffusion')/100;return bars(Array.from({length:17},(_,i)=>[i/16,i?Math.exp(-i/16*1.6/len)*(.55+.45*Bytes.hash(i*77))*q:1]));},
  flanger:()=>{const k=2+d('depth')/100*4,f=.35+.6*d('feedback')/95;return plot(u=>1-f*(.5+.5*Math.cos(6.283*(u*k+.5*u*u*k*.3)))*.95,96);},
  compressor:()=>{const q=d('threshold')/100;return plot(u=>u<q?u:q+(u-q)/d('ratio'),50);},
  bitcrusher:()=>{const L=2**d('bits'),N=Math.max(4,Math.round(30-26*Math.log(d('step'))/Math.log(90)));let s='';for(let i=0;i<N;i++){const v=.08+.84*Math.round((.5+.5*Math.sin(6.283*(i+.5)/N))*L)/L;s+=(i?'V'+Y(v):`M${X(0)} ${Y(v)}`)+'H'+X((i+1)/N);}return s;},
  distortion:()=>plot(u=>{const v=(2*u-1)*d('drive')/100,q=o==='wrap'?((v+1)%2+2)%2-1:o==='soft'?Math.tanh(v):clamp(v,-1,1);return .5+q*.46;},160),
  format:()=>o===3?`M${X(.12)} ${Y(.25)}L${X(.88)} ${Y(.75)}M${X(.12)} ${Y(.75)}L${X(.88)} ${Y(.25)}m-14-4l14 4-7 12M${X(.88)} ${Y(.75)}l-14 4m14-4l-7-12`:plot(u=>{const v=2*u-1,k=o===1?12:40;return .5+.46*(o?Math.sign(v)*Math.log(1+k*Math.abs(v))/Math.log(1+k):v);},60),
  mixer:()=>{const a=x+w/2-34,b=y+h/2-28;return `M${a} ${b}h44v36h-44ZM${a+24} ${b+20}h44v36h-44Z`;},
  feedback:()=>{const cx=x+w/2,cy=y+h/2,q=30;return `M${cx+q*.87} ${cy-q*.5}A${q} ${q} 0 1 0 ${cx+q} ${cy+q*.2}M${cx+q*.87+3} ${cy-q*.5-17}v18h-18`;}}[t]||(()=>''))();};
const signSVG=(t,n)=>{const [x,y,w,h]=SIGN(t);return R(x,y,w,h,'a-y')+(t==='mixer'&&n&&n.p.b&&typeof media!=='undefined'?`<image x="${x+3}" y="${y+3}" width="${w-6}" height="${h-6}" preserveAspectRatio="xMidYMid slice" class="ith" data-s="b"/>`:`<g class="ink"><path class="a-line chr" d="${charPath(t,n)}"/></g>`);};

/* ---------- style C: one service-manual hand for every part ----------
   Far drawings are 120 × 80. The worked-out drawings in open.js use 600 × 400 of the same
   space (y shifted by 18), so a feature stays in the same place at every zoom level. */
const Art=(function(){
 const ink=s=>`<g class="ink">${s}</g>`;
 const r=(x,y,w,h,c='body',rx=0)=>`<rect class="a-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
 const pins=(n,x0,x1,y,h=3,w=2.6)=>Array.from({length:n},(_,i)=>r(x0+(x1-x0)*i/(n-1)-w/2,y,w,h,'metal')).join('');
 const vpins=(n,y0,y1,x,w=3.2,h=2.8)=>Array.from({length:n},(_,i)=>r(x,y0+(y1-y0)*i/(n-1)-h/2,w,h,'metal')).join('');
 const ln=(d,c='line')=>(c==='sig'?`<path class="a-sigc" d="${d}"/>`:'')+`<path class="a-${c}" d="${d}"/>`;
 const circ=(x,y,q,c='face')=>`<circle class="a-${c}" cx="${x}" cy="${y}" r="${q}"/>`;
 const screws=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x0,y1],[x1,y1]].map(([x,y])=>circ(x,y,1.7,'metal')).join('');
 const wave=(f,a,y)=>{const rackW=!!y;if(!y){y=22.8;a*=.78;}let d='';for(let i=0;i<=30;i++)d+=(i?'L':'M')+(20+i*(rackW?1.933:2.67)).toFixed(1)+' '+(y-f(i/30)*a).toFixed(1);return d;};
 /* dials and keys of a part as they stand now, in the place they have up close */
 const pt=(x,y,q,a)=>circ(x,y,q)+ln(`M${x} ${y}L${(x+Math.sin(a)*q*.85).toFixed(1)} ${(y-Math.cos(a)*q*.85).toFixed(1)}`);
 const knobs=(t,n)=>dialsOf(t,n).map(d=>{const g=dialAt(t,d[0],n);if(!g||t==='video'&&d[0]==='residual'&&stills())return '';return pt(g[0]/5,(g[1]+18)/5,5.4*g[2],(-135+270*(((n&&n.p.d||{})[d[0]]??d[4])-d[2])/(d[3]-d[2]))*Math.PI/180);}).join('');
 const keys=(t,n)=>{const l=keysOf(t,n),c=l.length,w=keyW(c)/5;return l.map((k,i)=>r(60+(i-c/2)*w+.6,(keyY(t)+18)/5,w-1.2,5.6,k[1]?'y':'face')).join('');};
 /* the far drawings below are made of the near ones, so nothing changes its place or its look on the way in */
 const near=s=>`<g class="nr" transform="translate(0 3.600) scale(.2)">${s}</g>`;
 const fields=(t,n)=>near(fieldsOf(t,n).map((z,i)=>z?R(...z,'a-face')+feature(PARTS[t].zones[i][0],...picBox(t,i,n)):'').join(''));
 const swing=(x,w,y,a,f)=>{let d='';for(let i=0;i<=40;i++)d+=(i?'L':'M')+(x+w*i/40).toFixed(1)+' '+(y-a*f(i/40)).toFixed(1);return `<path class="a-trace2" d="${d}"/>`;};
 const pedal=(t,n)=>{const h=scrH(t),sg=signed(t),w=scrW(t),busy=u=>Math.sin(u*31)*.55+Math.sin(u*73+1)*.35,d=k=>(n&&n.p.d||{})[k]??PARTS[t].dials.find(q=>q[0]===k)[4];
  return r(8,6,104,68,'body',PARTS[t].g==='fx'?5:0)+screws(12.5,10.5,107.5,69.5)+r(16,10.8,w/5,h/5,'screen')+near((sg?swing(84,w-8,36+h/2,h*.34,u=>Math.sin(u*19)):swing(84,w-8,36+h/2,h*.4,busy)+['start','end'].map(k=>`<path class="a-line" d="M${80+440*d(k)} 30V160"/>`).join(''))+(sg?signSVG(t,n):''))+keys(t,n)+knobs(t,n);};
 /* instruments: one rack-unit body, a screen with their real output, one yellow sign, their knobs */
 const glyph=(k,x,y,q,c='line')=>ln({sine:`M${x-q} ${y}q${q/2} ${-q*1.7} ${q} 0t${q} 0`,triangle:`M${x-q} ${y}l${q/2} ${-q*.8} ${q} ${q*1.6} ${q/2} ${-q*.8}`,saw:`M${x-q} ${y+q*.7}l${q} ${-q*1.4}v${q*1.4}l${q} ${-q*1.4}v${q*1.4}`,square:`M${x-q} ${y+q*.7}v${-q*1.4}h${q}v${q*1.4}h${q}v${-q*1.4}`,noise:`M${x-q} ${y}l${q*.3} ${-q*.7} ${q*.3} ${q*1.3} ${q*.3} ${-q*1.1} ${q*.3} ${q*.4} ${q*.3} ${-q*.8} ${q*.3} ${q*1.4} ${q*.2} ${-q*.5}`}[k],c);
 const modSign=(m,x,y,q)=>ln({'×':`M${x-q} ${y-q}l${2*q} ${2*q}M${x+q} ${y-q}l${-2*q} ${2*q}`,'+':`M${x-q*1.2} ${y}h${q*2.4}M${x} ${y-q*1.2}v${q*2.4}`,AM:`M${x-q*1.3} ${y}q${q*.3} ${-q*.7} ${q*.6} 0t${q*.7} ${-q*.3}t${q*.7} ${q*.3}t${q*.6} 0M${x-q*1.3} ${y-q*.5}q${q*1.3} ${-q*1.3} ${q*2.6} 0`,gate:`M${x-q*1.4} ${y+q*.6}h${q*.8}v${-q*1.4}h${q*1.2}v${q*1.4}h${q*.8}`,XOR:`M${x-q*.5} ${y-q*.8}a${q*.8} ${q*.8} 0 1 0 .01 0M${x+q*.5} ${y-q*.8}a${q*.8} ${q*.8} 0 1 0 .01 0`}[m]);
 const rack=(t,n,demo,sign,k)=>{const D=PARTS[t],K=n&&dialsOf(t,n),o=D.opts&&(n&&n.p[D.opts[0]]||D.opts[1][0]),tr=n&&typeof waveOf==='function'&&waveOf(n.id);return r(2,6,116,68,'body',2)+screws(6,10,114,70)+r(20,11.2,58,34,'screen')+`<path class="a-trace2"${tr?` data-wv="${n.id}"`:''} d="${tr?Sig.trace(tr,20,11.2,58,34,58):demo}"/>`+sign+(D.opts?D.opts[1].map((q,i)=>r(81+i*7,36.4,6.6,6.8,q===o?'y':'face')).join(''):'')+Array.from({length:k=dialsOf(t,n).length},(_,i)=>{const x=(k===3?33:26)+i*(k===3?27:22.7),d=K&&K[i],a=d?(-135+270*((n.p.d[d[0]]??d[4])-d[2])/(d[3]-d[2]))*Math.PI/180:(i-1)*.8;return circ(x,57,5.4)+ln(`M${x} 57L${(x+Math.sin(a)*4.6).toFixed(1)} ${(57-Math.cos(a)*4.6).toFixed(1)}`);}).join('');};
 const qfp=(x,y,w,h,nx,ny)=>pins(nx,x+6,x+w-6,y-2.8)+pins(nx,x+6,x+w-6,y+h-.2)+vpins(ny,y+6,y+h-6,x-3)+vpins(ny,y+6,y+h-6,x+w-.2)+r(x,y,w,h);
 const A={
  sensor:n=>{let g='';for(let i=1;i<6;i++)g+=`M${19.2+10*i} 20.4v40`;for(let i=1;i<4;i++)g+=`M19.2 ${20.4+10*i}h60`;const W=n&&n.p&&n.p.wires;return vpins(7,13.8,69,0)+vpins(7,13.8,69,116.8)+`<path class="a-body" d="M2.400 5.200H55a5 4 0 0 0 10 0H117.600V74.800H2.400Z"/>`+r(7.6,8.8,104.8,62.4,'face',1.5)+r(13.2,13.2,75.2,54,'face')+r(19.2,20.4,60,40,'y')+ln(g,'grid')+Array.from({length:4},(_,i)=>{const s=W?W.routes[i]:[0,1,2,4][i],c=W?W.cut[i]:0,y1=20.8+9.8*s,y2=23.6+11.2*i;return r(80,18.4+9.8*i+(i===3?9.8:0),2.8,4.4,'metal')+r(106.4,y2-2,3.6,4,'metal')+Dmg.farWire(y1,y2,c,s!==[0,1,2,4][i]);}).join('');},
  clock:n=>r(4.8,4.4,110.4,71.2,'body',2)+screws(8,72,112,72)+fields('clock',n)+knobs('clock',n),
  adc:n=>qfp(12,3.600,96,72.800,12,8)+fields('adc',n)+knobs('adc',n),
  bus:n=>{let far='',late='';for(let i=0;i<8;i++){const a=n&&n.p?7-feedOf(n.p)[7-i]:i,v=(n&&n.p.d||{})['lag'+(7-i)]||0;if(v)late+=ln(folded(lineY(i),v,lineY(a)));else far+=ln(a===i?`M14.400 ${12.4+i*7.8}H105.600`:`M14.400 ${12.4+a*7.8}H34L72 ${12.4+i*7.8}H105.600`);}
   return `<path class="a-body" d="M9 6H16V9H104V6H111V74H104V71H16V74H9Z"/>`+far+near(late)+r(9,6,6,68)+r(105,6,6,68);},
  board:n=>`<path class="a-body" d="M2 2.500H106L118 8V77.500H22L2 68Z"/>`+circ(5.200,5.200,2.200,'metal')+circ(114,73.500,2.200,'metal')+`<g transform="translate(0 3.600) scale(.2)">${Array.from({length:8},(_,i)=>ln(folded(lineY(i),(n&&n.p.d||{})['lag'+(7-i)]||0,n&&n.p?lineY(7-feedOf(n.p)[7-i]):lineY(i)))).join('')}</g>`+r(8,8.500,9,62)+r(103,8.500,8.2,62)+r(44,24,22,24,'face')+r(72,42,16,22,'face'),
  buffer:()=>pins(12,9,111,3,4)+pins(12,9,111,73,4)+`<path class="a-body" d="M2.800 6.800H117.200V73.200H2.800V46a6 6 0 0 0 0-12Z"/>`+fields('buffer'),
  processor:n=>{const m=n&&n.p.matrix||[];return Array.from({length:14},(_,i)=>circ(6+i*8.3,1.8,1.2,'metal')+circ(6+i*8.3,78.2,1.2,'metal')).join('')+r(1.6,4.8,116.8,70.4)+fields('processor',n)+near(Array.from({length:9},(_,i)=>R(60+(i%3)*76,222+Math.floor(i/3)*42,70,36,m[i]!=null?'a-inkfill':'a-face',3)).join('')+quantAt(n,0).map(([i,x,y,w,h])=>R(x,y,w,h,'a-face',2)).join(''));},
  video:n=>pins(12,10,110,2.400)+pins(12,10,110,74.800)+r(1.6,5,116.8,70)+(stills()?r(7.2,8,42.8,28.8,'y')+r(70,8,42.8,28.8,'face')+ln('M54.400 22.400h10.800l-2.400-2.400m2.400 2.400l-2.400 2.400')+r(5.600,41.600,108.800,8)+near(`<path class="a-line" d="${Array.from({length:8},(_,i)=>`M${54+i*66.4} 200l10 10-10 10`).join('')}"/>`):near([0,1,2,3].map(q=>{let d='';for(let c=1;c<12;c++)d+=`M${48+c*45.5} ${45+q*54}h16l-6-6m6 6l-6 6`;return R(28,22+q*54,46,46,'a-y',3)+`<path class="a-line" d="${d}"/>`;}).join('')))+knobs('video',n),
  flash:()=>{let g='';for(let i=1;i<14;i++)g+=`M${5.6+i*7.77} 10.800v57.200`;for(let i=1;i<7;i++)g+=`M5.600 ${10.8+i*8.17}h108.800`;return vpins(11,9,71,0,3)+vpins(11,9,71,117,3)+r(2.6,4.8,114.8,70.4)+r(5.6,10.8,108.8,57.2,'face')+r(5.6,10.8,7.77,8.17,'y')+ln(g,'grid');},
  controller:n=>qfp(19.2,3.6,81.600,72.8,10,8)+fields('controller',n),
  fat:n=>{let d='',b='';for(let i=0;i<CX*CY;i++){const [x,y]=cpos(i);d+=(i?'L':'M')+x+' '+y;b+=R(x-15,y-15,30,30,i?'a-face':'a-y',4);}return `<path class="a-body" d="M1.600 7.500V4.800H40l4-3.300H70l4 3.300H118.400V75.200H1.600Z"/>`+near(`<path class="a-line" d="${d}"/>${b}`)+(n&&n.p.b?near(Array.from({length:CX},(_,i)=>R(47+i*53,313,30,30,'a-metal',4)).join('')):'');},
  osc:n=>rack('osc',n,wave(t=>Math.sin(t*19),12,28.2),circ(98,22,9.2,'y')+ink(glyph(n&&n.p.wave||'sine',98,22,5.6)),4),
  amp:n=>rack('amp',n,wave(t=>Math.max(-.7,Math.min(.7,Math.sin(t*13)*1.6)),14,28.2),ln('M78 28.200H89M107 28.200H118')+`<path class="a-y" d="M89 19L107 28.200L89 37.400Z"/>`,3),
  modulator:n=>rack('modulator',n,wave(t=>Math.sin(t*38)*Math.sin(t*6.3),13,28.2),circ(98,22,9.2,'y')+ink(modSign(n&&n.p.mode||'×',98,22,5.2)),4),
  ...Object.fromEntries(['delay','filter','reverb','flanger','compressor','bitcrusher','distortion','format','waveform','mixer','feedback'].map(t=>[t,n=>pedal(t,n)])),
  hex:()=>r(1.6,4.8,116.8,70.4)+[0,1,2,3].map(q=>['FF','D8','3A','7C'].map((_,c)=>`<text class="a-txt" x="${9+c*27}" y="${22+q*15.500}">${['FF','D8','FF','E0','3A','7C','E1','09','00','4F','11','A2','C4','00','7F','38'][q*4+c]}</text>`).join('')).join(''),
  out:()=>r(10,3,100,64,'body',2)+r(16,9,88,46,'screen')+r(46,67,28,4)+r(34,71,52,5),
  in:()=>r(12,3,96,74,'body',3)+r(22,12,76,50,'screen')
 };
 function device(seed){const h=k=>Bytes.hash((seed|0)+k*101),lens=38+h(1)*44,Q=16+h(2)*7,top=h(3)*70+18;
  return r(top,8,20+h(6)*16,9)+r(6,16,108,58,'body',4+h(5)*6)+(h(4)>.5?r(6,46,108,8,'y'):r(6,24,108,5,'y'))+`<rect class="a-body a-rim" x="6" y="16" width="108" height="58" rx="${4+h(5)*6}"/>`+circ(lens,46,Q,'body')+circ(lens,46,Q*.74)+circ(lens,46,Q*.36,'inkfill')+circ(lens>60?20:100,34,3,'face')+(h(7)>.5?r(lens>60?14:88,58,18,9,'face'):'');}
 /* a drawn part shows by a chip at one corner that something in it is broken */
 const face=(t,n,hurt)=>t==='device'?Frank.small(n.dev.look):drawnAs(t)&&(!n||!n.p||fresh({...n,type:t}))?Drawn.small(t,n,hurt):(A[t]||A.format)(n);
 const draw=(t,n,hurt)=>`<svg class="art" viewBox="0 0 120 80" aria-hidden="true">${face(t,n,hurt)}${hurt&&n&&!(n.p&&fresh(n))&&typeof farDamage==='function'?`<g transform="translate(0 3.600) scale(.2)">${farDamage(n)}</g>`:''}</svg>`;draw.inner=(t,n)=>face(t,n,true);draw.glyph=glyph;draw.modSign=modSign;return draw;
})();
const ICON={dice:'<svg viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" rx="2.5"/><g class="fill"><circle cx="5.3" cy="5.3" r="1.2"/><circle cx="10.7" cy="10.7" r="1.2"/><circle cx="8" cy="8" r="1.2"/></g></svg>',
 undo:'<svg viewBox="0 0 16 16"><path d="M6 3L2.5 6.5 6 10M3 6.5h6.5a4 3.6 0 010 7H7"/></svg>',redo:'<svg viewBox="0 0 16 16"><path d="M10 3l3.5 3.5L10 10M13 6.5H6.500a4 3.6 0 000 7H9"/></svg>',
 x:'<svg viewBox="0 0 16 16"><path d="M3.500 3.500l9 9M12.500 3.500l-9 9"/></svg>',play:'<svg viewBox="0 0 16 16"><path class="fill" d="M4 2.500v11l9-5.500z"/></svg>',pause:'<svg viewBox="0 0 16 16"><path class="fill" d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>',
 
 bad:'<svg viewBox="0 0 16 16"><path d="M3 3h10v10H3zM3 3l10 10M13 3L3 13"/></svg>',
 full:'<svg viewBox="0 0 16 16"><path d="M2.500 6V2.500H6M10 2.500h3.500V6M13.500 10v3.500H10M6 13.500H2.500V10"/></svg>',hist:'<svg viewBox="0 0 16 16"><path d="M2 13.500h12M3.500 13V9M6.500 13V4M9.500 13V6.500M12.500 13v-3"/></svg>',
 loop:'<svg viewBox="0 0 16 16"><path d="M13 8a5 5 0 1 1-2-4M11.500 1.200V4.500H8.200"/></svg>',help:'<svg viewBox="0 0 16 16"><path d="M5.500 6a2.500 2.500 0 1 1 3.700 2.200Q8 8.900 8 10M8 12.500v.6"/></svg>',theme:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.500"/><path class="fill" d="M8 2.500a5.500 5.500 0 0 1 0 11z"/></svg>',
 home:'<svg viewBox="0 0 16 16"><path d="M2 3.500h12v9H2zM4.500 6.500h2v3h-2zM9.500 6.500h2v3h-2zM6.500 8h3"/></svg>',plus:'<svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg>',minus:'<svg viewBox="0 0 16 16"><path d="M3 8h10"/></svg>',burn:'<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>'};

/* Part catalogue and the drawings seen from afar. */
const PARTS={
 in:{name:'Input',st:-1,what:'The picture, series or clip you send through the camera.'},
 out:{name:'Output',st:9,what:'What comes out. The monitor on the right shows it.'},
 sensor:{name:'CCD sensor',st:0,sockets:['clock','readout','charge','wireR','wireG','wireB','wireADDR'],what:'Turns light into charge, one tiny well per pixel, then hands the charge down column by column.',
  long:'Each photosite collects light as electric charge. To read the picture, every row is shifted down one step at a time into the readout register at the bottom. A damaged site blocks everything that has to pass through it, which is why a small scratch drags a streak up the whole column. Take a tool from below the part. Needle: drag to scratch, tap for a dead pixel. Hot iron: tap for a stuck pixel, hold for bloom, drag to let charge leak. Peel the corner to shift the colour filter. Click a contact strip to loosen it, drag along it to break it. The wires on the right carry red, green and blue out: click one to loosen it, again to cut it, again to mend it. Pull from a source on the left to any output, as often as you like. A signal plugged into a wire turns only that colour up and down; on ADDR it fetches other rows.'},
 clock:{name:'Clock generator',st:0,sockets:['frequency','phase'],what:'Sets the beat at which pixels are read out.',long:'Every pixel is read on a tick. If ticks come early, late or not at all, pixels land in the wrong place in the row. Click a feature to damage it, click again for more.',
  zones:[['crystal','Crystal','Crack it: rows drift apart'],['sync','Sync line','Rows lose their common start'],['pulses','Pulse divider','Ticks go missing, pixels repeat'],['stability','Timing pin','Wobbles anew with every exposure',1]],
  dials:[['frequency','Frequency',50,200,100,'%'],['phase','Phase',0,360,0,'°']]},
 adc:{name:'A/D converter',st:1,sockets:['gain','reference','black','bits'],what:'Measures each charge and writes it down as a number.',long:'The converter compares each voltage with a reference and rounds it to a step. Shift the reference and everything is measured wrongly; remove steps and smooth tones break into bands. Click a feature to damage it, click again for more.',
  zones:[['gain','Gain stage','Amplification jumps in blocks'],['black','Black level','Darkness drifts'],['codes','Step ladder','Some numbers can no longer be written'],['hold','Sample & hold','Values stick and repeat'],['reference','Reference pin','The measuring stick wobbles',1],['noise','Ground pin','Noise on every sample',1]],
  dials:[['reference','Reference',20,200,100,'%'],['gain','Gain',20,400,100,'%'],['black','Black level',-100,100,0,''],['bits','Steps',1,8,8,' bit']]},
 bus:{name:'Data bus',st:1,view:'lines',sockets:['bit','bit7','bit6','bit5','bit4','bit3','bit2','bit1','bit0'],what:'Eight lines carry each number, one bit per line.',long:'A pixel value travels as eight bits in parallel. The top line is worth 128, the bottom one just 1. Cut the top line and half the brightness is gone; cut the bottom one and nobody notices. Click a line to loosen it, again to cut it, again to mend it. Drag from a pin to another line to short them, click the short to remove it. A signal plugged into a line flips that bit while it is above zero.'},
 board:{name:'Mainboard',st:1,view:'lines',sockets:['lag7','lag6','lag5','lag4','lag3','lag2','lag1','lag0'],old:['bit','bit7','bit6','bit5','bit4','bit3','bit2','bit1','bit0'],what:'Traces between the chips. A longer trace delivers its bit late, to a pixel further on.',long:'The eight bits of a value run side by side and have to arrive together. Pull a trace and it lies in folds: its bit now takes longer and lands on a pixel further to the right. The top trace is worth 128 and drags a hard ghost of the picture along, the bottom ones only add grain. A signal plugged into a trace swings the delay by up to 60 pixels.',
  dials:Array.from({length:8},(_,i)=>['lag'+(7-i),'Trace '+(7-i),0,120,0,' px'])},
 buffer:{name:'Image buffer',st:1,b:1,sockets:['write'],what:'Holds the picture briefly before it is processed.',long:'The buffer is written block by block. If a write is lost, whatever was there before stays: old rows of this picture, or picture B if you plug one in. Click a feature to damage it, click again for more.',
  zones:[['residual','Old charge','Earlier blocks shine through'],['overflow','Address wrap','Memory runs out and starts over'],['write','Write pin','Loses different blocks each time',1]]},
 processor:{name:'Image processor',st:2,view:'isp',sockets:['color'],what:'Builds colour from the raw values and compresses the picture.',long:'The processor guesses missing colours, applies a tone curve and divides the picture into 8×8 blocks for JPEG. The numbers in the table say how coarsely each kind of detail is rounded. Large numbers top left destroy the big shapes. Click a feature to damage it. Drag a number up or down to change it, double-click to reset it.',
  zones:[['demosaic','Demosaicing','Colours are guessed from the wrong neighbours'],['tone','Tone curve','Some brightness steps jump'],['chroma','Chroma','Colour resolution collapses']]},
 video:{name:'Video chip',st:2,b:1,view:'gop',sockets:['motion'],what:'Stores full pictures only now and then, and movement in between.',long:'A video file holds a complete picture only every few frames. In between it stores where blocks moved. Remove a full picture and the movement of the new scene pushes the old picture around: datamoshing. Click a picture to remove it, again to put it back. With two stills, drag along the arrows: A keeps the picture, the movement comes from A to B.',
  dials:[['pull','Motion',0,400,100,'%'],['residual','Correction',0,100,60,'%'],['passes','A→B passes',0,16,0,'×']]},
 flash:{name:'Flash memory',st:3,view:'cells',what:'Stores the finished file. Each cell is a stretch of file bytes.',long:'The picture is now a compressed file. The first cells hold the header that explains how to read the rest. Damage there usually makes the file unreadable; damage further down shifts colours and blocks from that point on. Take a tool from below the part and drag across cells; one cell is about 0.27 % of the file.'},
 controller:{name:'Controller',st:3,what:'Decides which block of the file is stored where.',long:'The controller keeps the map of the flash and corrects small errors. With a broken map, blocks come back in the wrong order. Click a feature to damage it, click again for more.',
  zones:[['ecc','Error correction','Single bits flip unnoticed'],['address','Address pins','Blocks are fetched from the wrong place'],['sequence','Block order','Blocks repeat earlier ones'],['bad','Bad-block map','Worn blocks are used again'],['write','Write pin','Different bits fail each time',1]]},
 fat:{name:'File table',st:3,b:1,view:'chain',what:'The FAT: a chain that says which cluster of the file comes next.',long:'A file is scattered across clusters. The table links them into a chain. Relink one cluster and the reader jumps to another part of the file, or into file B. Drag from one cluster to another to relink it, to cluster 1 for a loop. Click a cluster to end the file there, again to mend it. The flag shows where the file stops: drag it along the chain.',
  dials:[['size','File size',5,100,100,'%']]},
 osc:{name:'Oscillator',g:'inst',what:'Swings a value up and down.',long:'One run from left to right on its screen is one whole picture, top to bottom. Speed is the number of swings in it. In a video, Drift moves the wave on from frame to frame. Patch another signal into freq to squeeze and stretch the wave (up to two octaves), into phase to push it back and forth (up to half a swing), or into amp to swell it.',
  dials:[['freq','Speed',.2,60,5,'',.2],['phase','Phase',0,360,0,'°'],['level','Swing',0,100,60,'%'],['swing','Drift',0,4,.6,'/s',.1]],opts:['wave',['sine','triangle','saw','square','noise']]},
 amp:{name:'Amplifier',g:'inst',what:'Makes a signal bigger, smaller, upside down or clipped.',long:'Gain below 100 % weakens a signal before it reaches a socket, below zero turns it over. Offset lifts it. Limit cuts off its tips. With nothing plugged into in, Offset alone is a steady value you can hold a socket at.',
  dials:[['gain','Gain',-400,400,150,'%'],['bias','Offset',-100,100,0,'%'],['clip','Limit',5,100,100,'%']]},
 modulator:{name:'Modulator',g:'inst',what:'Combines two signals, A and B, into a new one.',long:'Without cables it swings by itself: A is a sine, B a triangle, each with its own speed. Plug a signal into A or B and it takes the place of the built-in one. × multiplies them, + adds them, AM lets B open and close A, gate passes A only while B is up, XOR compares their bits. Depth fades from plain A to the result. Send the result into an oscillator, or straight into a part.',
  dials:[['freq','Speed A',.2,60,2,'',.2],['freqB','Speed B',.2,60,7,'',.2],['depth','Depth',0,100,80,'%'],['swing','Drift',0,4,.6,'/s',.1]],opts:['mode',['×','+','AM','gate','XOR']]},
 delay:{name:'Delay',g:'fx',what:'Echoes the bytes a moment later.',dials:[['ms','Time',1,200,40,' ms'],['feedback','Feedback',0,95,55,'%'],['mix','Mix',0,100,70,'%']]},
 filter:{name:'Filter',g:'fx',what:'Lets only slow or only fast changes through.',opts:['mode',['low','high','band']],dials:[['cutoff','Cutoff',50,12000,1800,' Hz'],['mix','Mix',0,100,85,'%']]},
 reverb:{name:'Reverb',g:'fx',what:'Many short echoes on top of each other.',dials:[['decay','Decay',5,900,120,' ms'],['diffusion','Diffusion',0,100,60,'%'],['mix','Mix',0,100,55,'%']]},
 flanger:{name:'Flanger',g:'fx',what:'An echo whose delay keeps sliding.',dials:[['depth','Depth',0,100,60,'%'],['rateHz','Rate',0,8,.6,' Hz',.1],['feedback','Feedback',0,95,60,'%'],['mix','Mix',0,100,70,'%']]},
 compressor:{name:'Compressor',g:'fx',what:'Pushes loud, meaning bright, values down.',dials:[['threshold','Threshold',2,100,20,'%'],['ratio','Ratio',1,20,8,':1'],['mix','Mix',0,100,100,'%']]},
 bitcrusher:{name:'Bitcrusher',g:'fx',what:'Fewer steps, fewer samples.',dials:[['bits','Bits',1,8,3,' bit'],['step','Hold',1,90,12,'×'],['mix','Mix',0,100,100,'%']]},
 distortion:{name:'Distortion',g:'fx',what:'Overdrives the values until they fold.',opts:['clip',['wrap','hard','soft']],dials:[['drive','Drive',100,1200,320,'%'],['mix','Mix',0,100,100,'%']]},
 format:{name:'Format',g:'tool',what:'Rewrites the values in another number format.',sel:['format',['u8','A-law','µ-law','16-bit swap']]},
 waveform:{name:'Waveform editor',g:'tool',what:'Treats the picture as one long sound wave and edits it.',opts:['action',['reverse','invert','repeat','shift','crush']],dials:[['start','From',0,1,.35,'',.01],['end','To',0,1,.7,'',.01],['shift','Shift',1,60,12,'%'],['repeat','Loop',1,50,9,'%'],['mix','Mix',0,100,100,'%']]},
 mixer:{name:'Mixer',g:'tool',b:1,what:'Combines the picture with picture B, byte by byte.',sel:['mode',['blend','xor','weave','replace']],dials:[['mix','Mix',0,100,50,'%'],['block','Weave rows',1,80,8,'']]},
 hex:{name:'Hex editor',g:'tool',view:'hex',what:'Change single bytes by hand.',long:'Every value is one byte of the picture on its way through. Click to overwrite it, drag up or down to choose the value, double-click to restore it.'},
 feedback:{name:'Feedback',g:'tool',what:'Sends the result round again.',dials:[['passes','Rounds',1,10,4,'×'],['mix','Amount',0,90,45,'%'],['shift','Drift',0,20,3,'%']]},
 device:{name:'Device',g:'dev',st:undefined,what:'A complete camera someone built, folded into one part.'}
};
const SHELVES={camera:['Camera',['sensor','clock','adc','bus','board','buffer','processor','video','flash','controller','fat']],inst:['Signals',['osc','amp','modulator']],fx:['Audio',['delay','filter','reverb','flanger','compressor','bitcrusher','distortion']],tool:['Data',['format','waveform','mixer','hex','feedback']],dev:['Devices',[]]};
const PORT={frequency:'freq',phase:'phase',amplitude:'amp',in:'in',gain:'gain',a:'A',b:'B',depth:'depth',reference:'ref',charge:'charge',wireR:'R',wireG:'G',wireB:'B',wireADDR:'ADDR',bit:'all bits',...Object.fromEntries(Array.from({length:16},(_,i)=>[(i<8?'bit':'lag')+i%8,'b'+i%8]))};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const keyW=c=>Math.min(97,440/c);
/* ---------- where things sit on a part ----------
   One list for the near and the far drawing, for the cables and for the hand. Near units: 600 × 400, y from -18.
   A dial is [x, y, size]; 'v' shows only its value, where the field around it already has the name. */
const rackX=(i,k)=>5*((k===3?33:26)+i*(k===3?27:22.7));
const DIAL={clock:{frequency:[180,282,.82],phase:[420,282,.82]},adc:{gain:[172,86,.95,'v'],black:[327,86,.95,'v'],bits:[482,86,.95,'v'],reference:[327,262,.95,'v']},
 video:{pull:[230,288,.82],residual:[370,288,.82],passes:0},fat:{size:0},board:Object.fromEntries(Array.from({length:8},(_,i)=>['lag'+i,0])),waveform:{start:0,end:0}};
function dialAt(t,key){const D=PARTS[t],own=DIAL[t]||{};if(own[key]!==undefined)return own[key];const l=D.dials.filter(k=>own[k[0]]===undefined),i=l.findIndex(k=>k[0]===key),c=l.length;
 return D.g==='inst'?[rackX(i,c),267,1]:[300+(i-(c-1)/2)*(c<4?135:112),246,1];}
/* A socket: the spot where the signal acts, the way a cable takes over the part to get there, and the side it comes from.
   Next to a dial it takes the place of the hand on that dial. */
const SOCKDIAL={osc:{frequency:0,phase:1,amplitude:2},amp:{gain:0},modulator:{a:0,b:1,depth:2}};
const wireU=[.8,.62,.45,.28];
const SOCK={sensor:{clock:{at:[81,98]},charge:{at:[384,68]},readout:{at:[106,300],left:1}},clock:{frequency:{at:[134,282],left:1},phase:{at:[374,282],left:1,via:[[374,240]]}},
 adc:{gain:{at:[172,34]},black:{at:[327,34]},bits:{at:[482,34]},reference:{at:[327,210],via:[[222,182],[327,182]]}},buffer:{write:{at:[362,206],via:[[328,182],[362,182]]}},
 processor:{color:{at:[38,204],left:1}},video:{motion:{at:[184,288],left:1}},amp:{in:{at:[52,123],left:1}}};
function socket(n,p){const t=n.type,j=SOCKDIAL[t]&&SOCKDIAL[t][p];
 if(j!==undefined){const x=rackX(j,PARTS[t].dials.length)-46;return j?{at:[x,267],left:1,via:[[x,216+j*6]]}:{at:[x,267],left:1};}
 if(t==='sensor'&&p.startsWith('wire')){const i=['wireR','wireG','wireB','wireADDR'].indexOf(p),W=n.p.wires||{routes:[0,1,2,4],cut:[0,0,0,0]};return {at:bwAt(srcY(W.routes[i]),dstY(i)-(W.cut[i]===2?15:0),wireU[i])};}
 if(t==='bus'||t==='board'){if(p==='bit')return {at:[60,22]};const r=7-p.slice(3);return {at:[512-19*r,lineY(r)]};}
 return SOCK[t][p];}

/* a trace on the mainboard, folded back and forth as far as it was pulled. v: pixels its bit comes late */
function folded(y,v){let d=`M70 ${y}`;for(let n=v/120*9,i=0;i<n;i++){const h=(3+10*Math.min(1,n-i)).toFixed(1),x=144+i*25;d+=`H${x}V${y-h}h12.5V${y+ +h}h12.5`;}return d+`${v?'V'+y:''}H530`;}

/* ---------- style C: one service-manual hand for every part ----------
   Far drawings are 120 × 80. The worked-out drawings in open.js use 600 × 400 of the same
   space (y shifted by 18), so a feature stays in the same place at every zoom level. */
const Art=(function(){
 const r=(x,y,w,h,c='body',rx=0)=>`<rect class="a-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
 const pins=(n,x0,x1,y,h=3,w=2.6)=>Array.from({length:n},(_,i)=>r(x0+(x1-x0)*i/(n-1)-w/2,y,w,h,'metal')).join('');
 const vpins=(n,y0,y1,x,w=3.2,h=2.8)=>Array.from({length:n},(_,i)=>r(x,y0+(y1-y0)*i/(n-1)-h/2,w,h,'metal')).join('');
 const ln=(d,c='line')=>(c==='sig'?`<path class="a-sigc" d="${d}"/>`:'')+`<path class="a-${c}" d="${d}"/>`;
 const circ=(x,y,q,c='face')=>`<circle class="a-${c}" cx="${x}" cy="${y}" r="${q}"/>`;
 const screws=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x0,y1],[x1,y1]].map(([x,y])=>circ(x,y,1.7,'metal')).join('');
 const wave=(f,a,y)=>{if(!y){y=22.8;a*=.78;}let d='';for(let i=0;i<=30;i++)d+=(i?'L':'M')+(20+i*2.67).toFixed(1)+' '+(y-f(i/30)*a).toFixed(1);return d;};
 /* dials and keys of a part as they stand now, in the place they have up close */
 const pt=(x,y,q,a)=>circ(x,y,q)+ln(`M${x} ${y}L${(x+Math.sin(a)*q*.85).toFixed(1)} ${(y-Math.cos(a)*q*.85).toFixed(1)}`);
 const knobs=(t,n)=>(PARTS[t].dials||[]).map(d=>{const g=dialAt(t,d[0]);if(!g)return '';return pt(g[0]/5,(g[1]+18)/5,5.4*g[2],(-135+270*(((n&&n.p.d||{})[d[0]]??d[4])-d[2])/(d[3]-d[2]))*Math.PI/180);}).join('');
 const keys=(t,n)=>{const D=PARTS[t],l=D.opts||D.sel;if(!l)return '';const c=l[1].length,w=keyW(c)/5,cur=D.opts?Math.max(0,l[1].indexOf(n&&n.p[l[0]]||l[1][0])):n?n.p.d[l[0]]:1;return l[1].map((_,i)=>r(60+(i-c/2)*w+.6,37.2,w-1.2,5.6,i===cur?'y':'face')).join('');};
 const pedal=(t,n,g)=>r(8,6,104,68,'body',PARTS[t].g==='fx'?5:0)+screws(12.5,10.5,107.5,69.5)+r(16,10.8,88,24,'screen')+g+keys(t,n)+knobs(t,n);
 /* instruments: one rack-unit body, a screen with their real output, one yellow sign, their knobs */
 const glyph=(k,x,y,q,c='line')=>ln({sine:`M${x-q} ${y}q${q/2} ${-q*1.7} ${q} 0t${q} 0`,triangle:`M${x-q} ${y}l${q/2} ${-q*.8} ${q} ${q*1.6} ${q/2} ${-q*.8}`,saw:`M${x-q} ${y+q*.7}l${q} ${-q*1.4}v${q*1.4}l${q} ${-q*1.4}v${q*1.4}`,square:`M${x-q} ${y+q*.7}v${-q*1.4}h${q}v${q*1.4}h${q}v${-q*1.4}`,noise:`M${x-q} ${y}l${q*.3} ${-q*.7} ${q*.3} ${q*1.3} ${q*.3} ${-q*1.1} ${q*.3} ${q*.4} ${q*.3} ${-q*.8} ${q*.3} ${q*1.4} ${q*.2} ${-q*.5}`}[k],c);
 const rack=(n,demo,sign,k)=>{const D=n&&PARTS[n.type].dials,t=n&&typeof waveOf==='function'&&waveOf(n.id);return r(2,6,116,68,'body',2)+screws(6,10,114,70)+r(20,11.2,58,34,'screen')+`<path class="a-trace2"${t?` data-wv="${n.id}"`:''} d="${t?Sig.trace(t,20,11.2,58,34,58):demo}"/>`+sign+ln('M84.500 42h27','grid')+Array.from({length:k},(_,i)=>{const x=(k===3?33:26)+i*(k===3?27:22.7),d=D&&D[i],a=d?(-135+270*((n.p.d[d[0]]??d[4])-d[2])/(d[3]-d[2]))*Math.PI/180:(i-1)*.8;return circ(x,57,5.4)+ln(`M${x} 57L${(x+Math.sin(a)*4.6).toFixed(1)} ${(57-Math.cos(a)*4.6).toFixed(1)}`);}).join('');};
 const tool=(t,n,g)=>pedal(t,n,`<g transform="translate(33.6 5.200) scale(.44)">${g}</g>`);
 const qfp=(x,y,w,h,nx,ny)=>pins(nx,x+6,x+w-6,y-2.8)+pins(nx,x+6,x+w-6,y+h-.2)+vpins(ny,y+6,y+h-6,x-3)+vpins(ny,y+6,y+h-6,x+w-.2)+r(x,y,w,h)+circ(x+5,y+5,1.6,'metal');
 const A={
  sensor:n=>{let g='';for(let i=1;i<6;i++)g+=`M${19.2+10*i} 20.4v40`;for(let i=1;i<4;i++)g+=`M19.2 ${20.4+10*i}h60`;const W=n&&n.p&&n.p.wires;return vpins(7,13.8,69,0)+vpins(7,13.8,69,116.8)+`<path class="a-body" d="M2.400 5.200H55a5 4 0 0 0 10 0H117.600V74.800H2.400Z"/>`+r(7.6,8.8,104.8,62.4,'face',1.5)+r(13.2,13.2,70.4,54.8,'face')+r(19.2,20.4,60,40,'y')+ln(g,'grid')+Array.from({length:4},(_,i)=>{const s=W?W.routes[i]:[0,1,2,4][i],c=W?W.cut[i]:0,y1=20.8+9.8*s,y2=23.6+11.2*i;return r(80,18.4+9.8*i+(i===3?9.8:0),2.8,4.4,'metal')+r(106.4,y2-2,3.6,4,'metal')+Dmg.farWire(y1,y2,c,s!==[0,1,2,4][i]);}).join('');},
  clock:n=>r(4.8,4.4,110.4,71.2,'body',2)+screws(8,72,112,72)+r(12,10,43,16,'y',8)+r(16,13,35,10,'face',5)+ln('M29 18h3.500M42 18h-3.500M32.500 14.500v7M38.500 14.500v7')+ln('M64 23h6v-10h8v10h8v-10h8v10h12')+r(13,33.500,46,12)+pins(6,18,54,30.500,3)+pins(6,18,54,45.500,3)+circ(86,39.500,6.5)+circ(86,39.500,2.4,'metal')+knobs('clock',n),
  adc:n=>qfp(12,3.600,96,72.800,12,8)+ln('M44.500 6.500V73.500M75.500 6.500V73.500M14.500 40H105.500','grid')+`<path class="a-y" d="M18 20l8 5-8 5Z"/>`+ln('M78 31h3v-3h3v-3h3v-3h3v-3h2','sig')+knobs('adc',n),
  bus:()=>`<path class="a-body" d="M9 6H16V9H104V6H111V74H104V71H16V74H9Z"/>`+Array.from({length:8},(_,i)=>ln(`M14.400 ${12.4+i*7.8}H105.600`)).join('')+r(9,6,6,68)+r(105,6,6,68),
  board:n=>`<path class="a-body" d="M2 2.500H106L118 8V77.500H22L2 68Z"/>`+circ(6.500,7,2.200,'metal')+circ(113,72.500,2.200,'metal')+`<g transform="translate(0 3.600) scale(.2)">${Array.from({length:8},(_,i)=>ln(folded(lineY(i),(n&&n.p.d||{})['lag'+(7-i)]||0))).join('')}</g>`+r(8,8.500,9,62)+r(103,16,9,53)+r(44,24,22,24,'face')+r(72,42,16,22,'face'),
  buffer:()=>pins(12,9,111,3,4)+pins(12,9,111,73,4)+`<path class="a-body" d="M2.800 6.800H117.200V73.200H2.800V46a6 6 0 0 0 0-12Z"/>`+r(13,14,50,52,'face')+Array.from({length:30},(_,i)=>r(15+(i%6)*7.8,16.500+Math.floor(i/6)*9.8,6,7.600,i%7===2?'y':'metal')).join('')+ln('M96 20a9 8 0 1 0 3 9l3-4m-3 4l-5-1.500')+circ(90,56,7)+circ(90,56,2.6,'metal'),
  processor:()=>Array.from({length:11},(_,i)=>circ(10+i*10,1.600,1.500,'metal')+circ(10+i*10,78.400,1.500,'metal')).join('')+r(1.6,4.8,116.8,70.4)+r(6,9,50,28,'face')+ln('M14 23h34M25 9v28M40 9v28','grid')+r(62.4,13.2,53.4,59.2,'face')+Array.from({length:16},(_,i)=>r(63.4+(i%4)*13,14.4+Math.floor(i/4)*14.6,11.4,12.800,i<3||i===4?'y':'metal')).join('')+Array.from({length:9},(_,i)=>r(12+(i%3)*15,48+Math.floor(i/3)*8.4,13.6,7,i%4===0?'y':'metal')).join(''),
  video:n=>pins(12,10,110,2.400)+pins(12,10,110,74.800)+r(1.6,5,116.8,70)+r(6,8,108,40,'face')+Array.from({length:13},(_,i)=>r(9+i*8,10,3.4,4,'metal')+r(9+i*8,42,3.4,4,'metal')).join('')+r(10,17,22,22,'y')+ln('M42 21l9 7-9 7M61 21l9 7-9 7M80 21l9 7-9 7')+knobs('video',n),
  flash:()=>{let g='';for(let i=1;i<14;i++)g+=`M${5.6+i*7.77} 10.800v57.200`;for(let i=1;i<7;i++)g+=`M5.600 ${10.8+i*8.17}h108.800`;return vpins(11,9,71,0,3)+vpins(11,9,71,117,3)+r(2.6,4.8,114.8,70.4)+r(5.6,10.8,108.8,57.2,'face')+r(5.6,10.8,7.77,8.17,'y')+ln(g,'grid');},
  controller:()=>qfp(19.2,3.6,81.600,72.8,10,8)+r(27,12,20,20,'face')+ln('M31 22l5 5 8-10')+r(52,12,18,20,'face')+ln('M52 18.500h18M52 25.500h18M58 12v20M64 12v20','grid')+[0,1,2].map(i=>r(75+i*7,18,5.500,8,i===1?'y':'metal')).join('')+r(27,44,20,20,'face')+ln('M27 44l20 20')+circ(61,54,7)+circ(61,54,2.6,'metal'),
  fat:()=>{const p=i=>{const q=Math.floor(i/5),c=q%2?4-i%5:i%5;return [12.4+c*23.8,16.4+q*16];};let d='';for(let i=0;i<20;i++){const [x,y]=p(i);d+=(i?'L':'M')+x+' '+y;}return `<path class="a-body" d="M1.600 7.500V4.800H40l4-3.300H70l4 3.300H118.400V75.200H1.600Z"/>`+ln(d,'sig')+Array.from({length:20},(_,i)=>{const [x,y]=p(i);return r(x-4.500,y-4.500,9,9,i?'face':'y');}).join('');},
  osc:n=>rack(n,wave(t=>Math.sin(t*19),12,28),circ(98,21.2,8.8,'y')+glyph(n&&n.p.wave||'sine',98,21.2,5.5),4),
  amp:n=>rack(n,wave(t=>Math.max(-.7,Math.min(.7,Math.sin(t*13)*1.6)),14,28),`<path class="a-y" d="M89 11.5L107 21.200L89 31Z"/>`,3),
  modulator:n=>rack(n,wave(t=>Math.sin(t*38)*Math.sin(t*6.3),13,28),circ(98,21.2,8.8,'y')+ln('M93.500 16.700l9 9M102.500 16.700l-9 9'),4),
  delay:n=>pedal('delay',n,ln(wave(t=>Math.exp(-((t*4)%1)*5)*(1-t*.7)*2-1,12),'trace2')),filter:n=>pedal('filter',n,ln(wave(t=>t<.5?.7:.7-Math.pow((t-.5)*2,1.3)*1.6,13),'trace2')),reverb:n=>pedal('reverb',n,ln(wave(t=>Math.sin(t*60)*(1-t),13),'trace2')),flanger:n=>pedal('flanger',n,ln(wave(t=>Math.sin(t*t*40),11),'trace2')),
  compressor:n=>pedal('compressor',n,ln(wave(t=>t<.5?t*2.4-1:.2+(t-.5)*.5,12),'trace2')),bitcrusher:n=>pedal('bitcrusher',n,ln(wave(t=>Math.round(Math.sin(t*6.28)*2)/2,13),'trace2')),distortion:n=>pedal('distortion',n,ln(wave(t=>Math.max(-.8,Math.min(.8,Math.sin(t*14)*3)),13),'trace2')),
  format:n=>tool('format',n,r(18,18,30,44,'face')+ln('M23 28h20M23 36h20M23 44h20M23 52h12')+ln('M54 40h12l-5-5m5 5l-5 5')+r(72,18,30,44,'y')),
  waveform:n=>tool('waveform',n,r(16,14,88,52,'screen')+ln('M20 40l6-14 6 28 6-34 6 40 6-26 6 12 6-20 6 28 6-14 6 6 8-8 6 6','trace2')+ln('M46 14V66M74 14V66','cutl')),
  mixer:n=>tool('mixer',n,[28,49,70,91].map((x,i)=>ln(`M${x} 16V64`)+r(x-6.500,[26,44,32,50][i],13,7,i===1?'y':'face')).join('')),
  hex:()=>r(1.6,4.8,116.8,70.4)+[0,1,2,3].map(q=>['FF','D8','3A','7C'].map((_,c)=>`<text class="a-txt" x="${9+c*27}" y="${22+q*15.500}">${['FF','D8','FF','E0','3A','7C','E1','09','00','4F','11','A2','C4','00','7F','38'][q*4+c]}</text>`).join('')).join(''),
  feedback:n=>tool('feedback',n,ln('M84 42a24 20 0 1 1-10-17','sig')+ln('M66 21l10 4-3 10')),
  out:()=>r(10,3,100,64,'body',2)+r(16,9,88,50,'screen')+r(46,67,28,4)+r(34,71,52,5),
  in:()=>r(12,3,96,74,'body',3)+r(22,12,76,50,'screen')+circ(17,70,1.700,'metal')+circ(103,70,1.700,'metal')+ln('M54 69h12')
 };
 function device(seed){const h=k=>DataEngine.hash((seed|0)+k*101),lens=38+h(1)*44,Q=16+h(2)*7,top=h(3)*70+18;
  return r(top,8,20+h(6)*16,9)+r(6,16,108,58,'body',4+h(5)*6)+(h(4)>.5?r(6,46,108,8,'y'):r(6,24,108,5,'y'))+circ(lens,46,Q,'body')+circ(lens,46,Q*.74)+circ(lens,46,Q*.36,'inkfill')+circ(lens>60?20:100,34,3,'face')+(h(7)>.5?r(lens>60?14:88,58,18,9,'face'):'');}
 const draw=(t,n,hurt)=>`<svg class="art" viewBox="0 0 120 80" aria-hidden="true">${t==='device'?device(n&&n.dev?n.dev.pic:1):(A[t]||A.format)(n)}${hurt&&n&&typeof farDamage==='function'?`<g transform="translate(0 3.600) scale(.2)">${farDamage(n)}</g>`:''}</svg>`;draw.glyph=glyph;return draw;
})();
const ICON={dice:'<svg viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" rx="2.5"/><g class="fill"><circle cx="5.3" cy="5.3" r="1.2"/><circle cx="10.7" cy="10.7" r="1.2"/><circle cx="8" cy="8" r="1.2"/></g></svg>',
 undo:'<svg viewBox="0 0 16 16"><path d="M6 3L2.5 6.5 6 10M3 6.5h6.5a4 3.6 0 010 7H7"/></svg>',redo:'<svg viewBox="0 0 16 16"><path d="M10 3l3.5 3.5L10 10M13 6.5H6.500a4 3.6 0 000 7H9"/></svg>',
 x:'<svg viewBox="0 0 16 16"><path d="M3.500 3.500l9 9M12.500 3.500l-9 9"/></svg>',play:'<svg viewBox="0 0 16 16"><path class="fill" d="M4 2.500v11l9-5.500z"/></svg>',pause:'<svg viewBox="0 0 16 16"><path class="fill" d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>',
 
 bad:'<svg viewBox="0 0 16 16"><path d="M3 3h10v10H3zM3 3l10 10M13 3L3 13"/></svg>',
 full:'<svg viewBox="0 0 16 16"><path d="M2.500 6V2.500H6M10 2.500h3.500V6M13.500 10v3.500H10M6 13.500H2.500V10"/></svg>',hist:'<svg viewBox="0 0 16 16"><path d="M2 13.500h12M3.500 13V9M6.500 13V4M9.500 13V6.500M12.500 13v-3"/></svg>',
 loop:'<svg viewBox="0 0 16 16"><path d="M13 8a5 5 0 1 1-2-4M11.500 1.200V4.500H8.200"/></svg>',help:'<svg viewBox="0 0 16 16"><path d="M5.500 6a2.500 2.500 0 1 1 3.700 2.200Q8 8.900 8 10M8 12.500v.6"/></svg>',theme:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.500"/><path class="fill" d="M8 2.500a5.500 5.500 0 0 1 0 11z"/></svg>',
 home:'<svg viewBox="0 0 16 16"><path d="M2 3.500h12v9H2zM4.500 6.500h2v3h-2zM9.500 6.500h2v3h-2zM6.500 8h3"/></svg>',plus:'<svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg>',minus:'<svg viewBox="0 0 16 16"><path d="M3 8h10"/></svg>',burn:'<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>'};

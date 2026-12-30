/* Tooltips for the 16 parts of 2026-12-30, matching drawings.js.
   part: {name, tip, spots:[[ids, title, text, kind, boxes, names]]}
   ids: the data-h names in NAME-open.svg. boxes: [x,y,w,h] for spots that are not a group in the drawing yet.
   names: the title of each single spot in a group, shown when the pointer is on it.
   kind 'dmg': one of the endings in HURT follows, depending on how broken the spot is. */
const Tips=(function(){
const HURT=['Click to damage.','Click for more damage, right click to repair.','Right click to repair.'];
const WIRE='Drag an end to plug it in elsewhere. Click to cut, again to leave it loose: it then fails with some Shutters. Right click to repair.';
const MIX=[['mix'],'Mix','From the original to the full effect.'];
const ORDER=[['rgb'],'RGB switch','RGB RGB: colours lie side by side and can mix. RR GG BB: one colour after the other, so they stay apart.'];
const DRAG='Drag up or down. Right click to reset.';
const r=(n,f)=>Array.from({length:n},(_,i)=>f(i)),ids=(p,n,a=0)=>r(n,i=>p+(i+a));
const TIPS={
 sensor:{name:'CCD sensor',tip:'Turns light into charge, one well per pixel. Scratched or heated wells lose it.',spots:[
  [['area'],'Surface','Drag to scratch or heat it. Right click to repair a mark.'],
  [['tool:T'],'Stone','Drag to scratch, click for a nick.'],
  [['tool:H'],'Heat','Drag, and the charge runs down. Hold still, and the heat spreads.'],
  [['wireR','wireG','wireB'],'Red, green and blue wire','Carries its colour off the sensor. '+WIRE,'',null,['Red wire','Green wire','Blue wire']],
  [['wireADDR'],'Address wire','Says which pixel is read next. '+WIRE]]},
 clock:{name:'Clock generator',tip:'Sets the beat for reading pixels. When it stumbles, they land in the wrong place.',spots:[
  [['crystal'],'Crystal','Keeps the beat even. Broken, rows drift apart.','dmg',[[80,44,96,76]]],
  [['sync'],'Sync line','Starts every row. Broken, rows slide sideways, eight at a time.','dmg',[[74,130,452,136]]],
  [['frequency'],'Frequency','Squeezes or stretches the rows.','',[[265,48,145,68]]],
  [['phase'],'Phase','Starts every row further along.','',[[415,48,120,68]]]]},
 adc:{name:'A/D converter',tip:'Turns the charge of each pixel into a number from 0 to 255.',spots:[
  [['steps'],'Screen','The curve is the light, the steps are its numbers.','',[[108,48,250,186]]],
  [['hold'],'Sample & hold','Holds a value while it is measured. Broken, values stick and repeat.','dmg',[[374,48,120,86]]],
  [['reference'],'Reference pin','Says what counts as white. Loose, that differs from block to block and with every Shutter.','dmg',[[374,148,120,86]]],
  [['gain'],'Gain','Multiplies every value: brighter or darker.','',[[128,240,80,98]]],
  [['black'],'Black level','Added to every value. Below zero is darker.','',[[250,240,100,98]]],
  [['bits'],'Steps','How many values are left: 8 bit are 256, 1 bit is 2.','',[[392,240,80,98]]]]},
 bus:{name:'Data bus',tip:'Eight lines carry every value, one bit each. The top line counts most, the bottom one least.',spots:[
  [r(8,i=>'line'+(7-i)),'Lines 7 to 0, worth 128 to 1','Pull the middle, and the bit comes later. Drag an end to another pin. Click to cut, again to leave it loose. Right click to repair.','',null,r(8,i=>`Line ${7-i}, worth ${1<<(7-i)}`)]]},
 processor:{name:'Image processor',tip:'Mixes the colours and packs the picture into a JPEG.',spots:[
  [ids('q',16),'Rounding','How coarsely detail is stored: big shapes top left, fine detail bottom right. '+DRAG,'',r(16,i=>[94+i%4*58,72+(i>>2)*66,54,62])],
  [['chromaq'],'Colour rounding','The same, for all colour at once. '+DRAG],
  [ids('m',9),'Colour matrix','How much of one colour goes into another. Below zero takes it away. '+DRAG,'',r(9,i=>[368+i%3*46,72+(i/3|0)*38,42,34])],
  [['chroma'],'Chroma','Stores the colours. Broken, whole blocks share one colour.','dmg',[[352,200,154,132]]]]},
 video:{name:'Video chip',tip:'Stores only how blocks move between pictures. Misled, one picture smears into the next.',spots:[
  [['A','B'],'Pictures A and B','A is yours, B the next of the folder. The movement from A to B pushes A around.','',null,['Picture A','Picture B']],
  [['pull'],'Motion','How far blocks move. 100 % is the real movement. With stills, turn up Passes first.'],
  [['residual'],'Residual','How much of the new picture repairs the old one. Clips only.'],
  [[...ids('mv',8),'passes'],'Passes','How many times the movement is applied. Turn the dial or drag along the arrows.'],
  [['clip:full'],'Full picture (clips)','A clip has only a few. Click to remove one, and the old picture is pushed around instead. Click again to put it back.'],
  [['clip:move'],'Movement (clips)','A frame without a picture of its own. Click to go there.']]},
 buffer:{name:'Image buffer',tip:'Holds the picture for a moment. When it fails, blocks are missing or show something older.',spots:[
  [['chip0','chip1','chip2','chip4','chip5','chip6','chip7'],'Memory chips','Each holds a piece of the picture.','',null,r(7,()=>'Memory chip')],
  [['residual'],'Old charge','Should be empty by now. Broken, some blocks show an earlier one, or the next picture of the folder.','dmg'],
  [['overflow'],'Address wrap','Where the memory ends. Broken, the end of the picture lands on its beginning.','dmg'],
  [['write'],'Write pin','Lets new blocks in. Loose, some stay black or show the next picture of the folder, others with every Shutter.','dmg']]},
 flash:{name:'Flash memory',tip:'Stores the finished file. One damaged cell can change everything after it.',spots:[
  [['cell'],'Cells','Click or drag to damage cells with the chosen tool. Right click to repair.','',[[241,61,306,26],[185,89,362,194]],['Cell','Cell']],
  [['head'],'First two cells','Explain how to read the rest. Damaged, the file is usually unreadable.','',[[185,61,54,26]]],
  [['address'],'Address pins','Say which block is read. Broken, blocks come from elsewhere in the file.','dmg',[[56,56,120,206]]],
  [['power'],'Write pin','Powers the cells for writing. Loose, some pages lose their beginning, others with every Shutter. At times the file can’t be read.','dmg',[[8,280,130,62]]],
  [['tool:P'],'Pierce','Kills a cell: its bytes become 0 or 255.','',[[185,304,40,34]]],
  [['tool:W'],'Wear Down','Some bytes change a little. A second time, three times as many.','',[[237,304,40,34]]],
  [['tool:E'],'Erase','Empties a cell: all its bytes become 255.','',[[289,304,40,34]]]]},
 fat:{name:'File table',tip:'Knows which piece of the file comes next. Linked wrongly, the file is read in another order.',spots:[
  [ids('clu',40),'Clusters','The pieces of your file. Drag from one to the piece that should follow. Click to jump anywhere, click again to repair.','',null,r(40,i=>'Cluster '+(i+1))],
  [ids('b',8),'File B','The next picture of the folder. Drag a cluster here, and reading goes on in it.'],
  [['eof'],'End of file','Reading stops here. Drag it along the line to cut the file short.']]},
 osc:{name:'Oscillator',tip:'Makes a wave. Plugged into a socket, it moves that setting from the top of the picture to the bottom.',spots:[
  [['signal'],'Screen','The signal. Left is the top of the picture, right the bottom.'],
  [['wave0'],'Sine','Soft up and down.'],[['wave1'],'Triangle','Straight up and down.'],[['wave2'],'Saw','Rises slowly, drops at once.'],[['wave3'],'Square','Jumps between two values.'],[['wave4'],'Noise','Random jumps.'],
  [['freq'],'Frequency','How many waves fit into the picture.'],[['phase'],'Phase','Where the wave starts.'],[['level'],'Amplitude','How far it swings.'],[['swing'],'Drift','How far it moves on every second. Clips only.'],
  [['b'],'Socket B','Plug a second oscillator in here. It wakes the five keys, which combine the two waves.'],
  [['mode0'],'×','A times B.'],[['mode1'],'+','The middle of A and B.'],[['mode2'],'AM','B makes A louder and quieter.'],[['mode3'],'Gate','A passes only while B is above zero.'],[['mode4'],'XOR','Keeps the bits in which A and B differ.']]},
 delay:{name:'Delay',tip:'Adds echoes: the picture repeats further along the row.',spots:[
  [['echo0','time','echo2','echo3','echo4','echo5'],'Screen','The first bar is the original, the rest are its echoes. Drag the yellow bar sideways to set when they come.','',null,['Original','Time','Echo','Echo','Echo','Echo']],
  [['fb'],'Feedback','How strong each echo is compared to the last.'],[['wob'],'Wobble','Echoes slide back and forth.'],
  [['rgb','rgb1','rgb0'],ORDER[1],ORDER[2]]]},
 filter:{name:'Filter',tip:'Splits the picture into nine ranges, from slow changes to fast ones, and lets you turn each up or down.',spots:[
  [ids('band',9),'Nine sliders','Slow changes left, fast ones right. Up lets them through, down holds them back.','',null,['63','125','250','500','1 k','2 k','4 k','8 k','16 k'].map(q=>q+(/k/.test(q)?'':' ')+'Hz')],
  [['kind'],'Low / High','Sets all nine at once, then adjust single ones. Low: blurry rows. High: only edges.'],
  ORDER,MIX]},
 distortion:{name:'Distortion',tip:'Pushes values past the end of the scale.',spots:[
  [['drive'],'Drive','How hard the values are pushed. Turn the dial or drag the two lines: closer together is harder.'],
  [['kind'],'Wrap / Hard','What goes over the end comes back in from the other side, or is cut off.'],
  MIX]},
 bitcrusher:{name:'Bitcrusher',tip:'Leaves only a few steps of brightness and repeats each value.',spots:[
  [['in','out'],'Screen','The wave before and after.','',[[74,38,328,81],[74,119,328,81]],['In','Out']],
  [['bits'],'Bits','How many steps of brightness are left: 256 at 8 bit, only 3 at 1 bit.'],[['hold'],'Hold','How often each value repeats. With RGB RGB the picture turns grey at 3, 6, 9 and so on.'],
  ORDER,MIX]},
 sampler:{name:'Sampler',tip:'Treats the picture as one long sound and changes a stretch of it.',spots:[
  [['from','to'],'From and To','Drag to mark the stretch.','',null,['From','To']],
  [ids('pad',8),'Pads 1 to 8','Each marks an eighth of the picture, 1 is the top.','',null,r(8,i=>'Pad '+(i+1))],
  [['reverse'],'Reverse','Runs the stretch backwards.'],[['invert'],'Invert','Swaps light and dark.'],
  [['loop'],'Loop','Repeats the first piece of the stretch.'],[['length'],'Length','How long the looped piece is. Only with Loop.'],
  ORDER,MIX]},
 mixer:{name:'Mixer',tip:'Combines your picture with the next one of the folder.',spots:[
  [['yours'],'Yours','Your picture.'],[['next'],'Next','The next picture of the folder.'],
  [['blend'],'Blend','Lays one over the other.'],[['xor'],'XOR','Keeps the bits in which they differ. Where they are the same, it gets dark.'],
  [['mix'],'Mix','Up is only your picture. Down is the next one, or with XOR the strongest mix.']]}
};
/* one spot of a part: {t, w, dmg} */
const find=(part,id)=>{const P=TIPS[part];for(const [l,t,w,kind,,names] of P.spots){const i=l.indexOf(id);if(i>=0)return {t:names&&names[i]||t,w,dmg:kind==='dmg'};}return null;};
return {TIPS,HURT,find};
})();

/* What a tip says about a part. The 16 drawn parts have theirs in tips.js. */
const HOVER={
 in:'This is the picture you send through the camera. Open one, or drop one onto the window.',out:'This is where the picture leaves the camera. The view on the right shows it.',
 board:'Eight copper traces carry every number. Pull one longer, and its bit arrives on a later pixel.',
 controller:'It keeps track of which block of the file lies where. When it is confused, blocks come back in the wrong order.',
 amp:'It makes a signal bigger, smaller, upside down or clipped.',modulator:'It combines two waves into a new one.',
 reverb:'It lays many short echoes over each other, so the picture smears along its rows.',flanger:'It adds an echo whose distance keeps sliding, which leaves moving bands.',
 compressor:'It pulls very light and very dark values towards grey.',
 format:'It rewrites the bytes in another number format, while the picture still reads them the old way.',
 hex:'It shows single bytes. You can overwrite each of them by hand.',feedback:'It sends the result round again and mixes it in, a little further along each time.',
 device:'Several parts folded into one. Open it to repair the parts inside or to bring their sockets outside.'};
Object.keys(PARTS).forEach(t=>{if(drawnAs(t))HOVER[t]=Tips.TIPS[drawnAs(t)].tip;});

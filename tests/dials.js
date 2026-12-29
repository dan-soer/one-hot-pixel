// Turns every dial on every part, on a clip, where the video chip shows all of its own.
await idle();place('sensor');await idle();useMedia(testClip().id);await idle();
/* every dial on every part: in sight, on top, and turned by two fingers without a click */
setView('image');await idle();{const bad=[];let count=0;for(const [t,D] of Object.entries(PARTS)){if(!D.dials||!D.dials.length)continue;const nn=Sig.TYPES&&Sig.TYPES[t]?placeInst(t):place(t);await idle();const id=(nn&&nn.id)||S.nodes.filter(k=>k.type===t).pop().id;openPart(id);await idle();
 const hs=[...document.querySelectorAll('.work [data-h="dial"]')].map(h=>h.dataset.k),want=D.dials.map(k=>k[0]).filter(k=>k!=='passes'||t!=='video');for(const k of want){if(!hs.includes(k)){bad.push(t+'.'+k+' missing');continue;}count++;const h=()=>document.querySelector(`.work [data-h="dial"][data-k="${k}"]`),a=+h().getAttribute('aria-valuenow'),hi=+h().getAttribute('aria-valuemax'),m=mid(h().querySelector('.pad0,.a-well')),top=document.elementFromPoint(...m);
  if(!h().contains(top)){bad.push(t+'.'+k+' covered');continue;}await swipe2(...m,0,a>=hi*.7?-4:4,7);await wait(300);await idle();const b=+h().getAttribute('aria-valuenow');if(b===a)bad.push(t+'.'+k+' stuck at '+a);}
 closePart();await idle();while(node(id))undo();await idle();}ok(!bad.length&&count>40,'every dial on every part is in reach and turns by scrolling ('+count+')',bad.join(', '));}
await done();

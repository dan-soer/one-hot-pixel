/* Start-up, and what the menu bar can ask for. */
const inText=()=>/^(INPUT|TEXTAREA)$/.test(document.activeElement&&document.activeElement.tagName);
async function openPictures(list){const f=[];for(const k of list){if(/\.(dbdevice|json)$/i.test(k.name)){await openDevice([k]);continue;}f.push({name:k.name,get:()=>Mac.read(k)});}if(f.length)await loadFiles(f);}
async function openDevice(list){for(const k of list)try{const f=await Mac.read(k);if(f.size>5e6)throw 0;addDevice(JSON.parse(await f.text()));}catch(e){toast('This is not a device file, or it is damaged.');}}
const askPictures=async()=>openPictures(await Mac.open('media')),askDevice=async()=>openDevice(await Mac.open('device'));
window.fromMac=(c,a)=>{
 if(c==='opened'){openPictures(a.files);return;}
 if(!$('modal').hidden&&!inText())return;
 if(inText()){if(c==='undo'||c==='redo')document.execCommand(c);return;}
 const f={open:askPictures,openDevice:askDevice,saveDevice:saveDialog,export:exportPicture,undo,redo,home:()=>document.body.classList.contains('bigpic')?wholePic():closePart(),zoomIn:()=>zoomMid(1.5),zoomOut:()=>zoomMid(1/1.5),big:()=>bigPic(!document.body.classList.contains('bigpic')),light:()=>theme('light'),dark:()=>theme('dark'),auto:()=>theme('auto'),settings:settingsDialog,find:findAnything,remove:()=>removeSel(),image:()=>setView('image'),compare:()=>setView('compare'),damage:()=>setView('damage'),hex:()=>setView('hex'),help:()=>help($('helpBox').hidden)}[c];
 if(f)f();};
setSplit(window.startSplit||0);ui.creator=window.startCreator||'';theme(window.startTheme||'auto');media=[Scene.harbourPhoto()];S=emptyState(media[0].id);initTree();drawAll();refresh();report();
Mac.ready();

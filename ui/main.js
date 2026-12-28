/* Start-up, and what the menu bar can ask for. */
const inText=()=>/^(INPUT|TEXTAREA)$/.test(document.activeElement&&document.activeElement.tagName);
async function openPictures(list){const f=[],bad=[];for(const k of list){if(/\.(dbdevice|json)$/i.test(k.name)){await openDevice([k]);continue;}try{f.push(await Mac.read(k));}catch(e){bad.push(k.name);}}if(bad.length)toast('Could not read '+bad.join(', ')+'.');if(f.length)await loadFiles(f);}
async function openDevice(list){for(const k of list)try{const f=await Mac.read(k);if(f.size>5e6)throw 0;addDevice(JSON.parse(await f.text()));}catch(e){toast('This is not a device file, or it is damaged.');}}
const askPictures=async()=>openPictures(await Mac.open('media')),askDevice=async()=>openDevice(await Mac.open('device'));
window.fromMac=(c,a)=>{
 if(c==='opened'){openPictures(a.files);return;}
 if(!$('modal').hidden&&!inText())return;
 if(inText()){if(c==='undo'||c==='redo')document.execCommand(c);return;}
 const f={open:askPictures,openDevice:askDevice,saveDevice:saveDialog,export:exportPicture,undo,redo,home:()=>closePart(),zoomIn:()=>zoomMid(1.5),zoomOut:()=>zoomMid(1/1.5),big:()=>bigPic(!document.body.classList.contains('bigpic')),light:()=>theme('light'),dark:()=>theme('dark'),help:()=>legend($('legend').hidden)}[c];
 if(f)f();};
theme(window.startTheme||'dark');media=[Scene.harbourPhoto()];S=emptyState(media[0].id);initTree();drawAll();refresh();report();
Mac.ready();

/* The bridge to the Mac shell: dialogs and files. shell/main.swift is the other end. */
const Mac=(function(){
 const h=window.webkit.messageHandlers.databand,send=m=>h.postMessage(m);
 /* files the person picked, as File objects, one at a time so a large folder does not fill the memory */
 async function read(f){const r=await fetch('/file/'+f.id);if(!r.ok)throw Error((await r.text())||'“'+f.name+'” could not be opened. It may have been moved or deleted.');return new File([await r.arrayBuffer()],f.name);}
 /* a part of a project the person opened */
 async function slice(id,from,n){if(!n)return new ArrayBuffer(0);const r=await fetch(`/file/${id}/${from}/${n}`);if(!r.ok)throw Error(await r.text());return r.arrayBuffer();}
 const open=async kind=>{const r=await send({do:'open',kind}),l=r.files;l.empty=r.chosen&&!l.length;return l;};
 /* asks where to, then writes. Returns the file name, or null if the person cancelled */
 async function save(blob,name){const t=await send({do:'save',name});if(!t)return null;const r=await fetch('/write/'+t.id,{method:'POST',body:await blob.arrayBuffer()});if(!r.ok)throw Error(await r.text()||'The file could not be written.');return t.name;}
 /* one more file for a folder the person chose. Returns the name it got */
 async function into(id,name,blob){const r=await fetch(`/into/${id}/${encodeURIComponent(name)}`,{method:'POST',body:await blob.arrayBuffer()});if(!r.ok)throw Error(await r.text()||'The file could not be written.');return r.text();}
 let last='';const state=s=>{const k=JSON.stringify(s);if(k!==last){last=k;send({do:'state',...s});}};
 return {send,read,slice,into,open,save,state,ready:()=>send({do:'ready'})};
})();

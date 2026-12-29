// After that crash both clips are back, also the one nobody had looked at.
const said=async re=>{for(let i=0;i<150&&!re.test($('toast').textContent);i++)await wait(40);return re.test($('toast').textContent);};
ok(await said(/unsaved work is back\./),'the work comes back complete',$('toast').textContent);await idle();ok(Folder.list.length===2&&!!Project.doc,'with both clips and its place',Folder.list.length);
for(const e of Folder.list)ok(await DB.showPic(e)===true&&curMedia().frames>1,'a clip opens');
await done();

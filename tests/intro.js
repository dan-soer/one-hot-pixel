// The introduction: by itself on the first start, later from the menu.
await idle();const M0=$('modal'),title=()=>M0.querySelector('h2').textContent,loaded=async()=>{for(let i=0;i<100;i++){const l=[...M0.querySelectorAll('.ipic image')];if(l.length&&l.every(e=>e.getAttribute('href')))return true;await wait(50);}return false;};
ok(!M0.hidden&&!!el('.box.intro'),'it opens by itself the first time');const J0=DB.J,dots=()=>[...M0.querySelectorAll('.idots button')],seen=[];
ok(dots().length===5,'five pages',dots().length);ok($('inBack').style.visibility==='hidden','no way back on the first page');
for(let i=0;i<5;i++){seen.push(title());if(i<4)ok(await loaded(),'the pictures of page '+(i+1)+' are there');const l=[...M0.querySelectorAll('.ipic image')].map(e=>e.getAttribute('href'));if(l.length>1&&i)ok(l[0]!==l[1],'and the damage shows');ok(M0.querySelector('.box p').textContent.length<150,'few words');await shot('intro-'+(i+1));if(i<4)await tap('#inNext');}
{const l=[...M0.querySelectorAll('.ikeys dt')],b=el('.box.intro').getBoundingClientRect();ok(l.length===25&&[...M0.querySelectorAll('.ikeys dd')].every(e=>e.scrollWidth<=e.clientWidth+1),'the last page has all keys, none cut off',l.length);}
ok(new Set(seen).size===5,'every page is another one',seen.join());ok($('inNext').textContent==='Start','the last page starts');
await tap('#inNext');ok(M0.hidden,'and closes it');ok(DB.J===J0&&!Project.edited(),'the bench is as it was');
fromMac('intro',{});await wait(100);ok(!M0.hidden&&title()===seen[0],'the menu brings it back');await key('\u001b',{code:53});ok(M0.hidden,'Escape closes it');
await tap('#help');ok(!!el('.box.intro')&&!M0.hidden,'so does the ? button');await tap(dots()[4]);await tap('#inBack');ok(!!el('.box.man'),'the last page leads to the manual');await key('\u001b',{code:53});
DB.setShelf(null);await idle();await tap('#help');ok(!M0.hidden&&!!el('.box.intro'),'and the button on the bench');
await Mac.send({do:'size',w:960,h:600});await wait(300);{const r=el('.box.intro').getBoundingClientRect();ok(r.top>=0&&r.bottom<=innerHeight,'fits the smallest window',r.top+' '+r.bottom);dots()[4].click();await wait(60);const k=el('.box.intro').getBoundingClientRect();ok(k.top>=0&&k.bottom<=innerHeight,'the keys too',k.top+' '+k.bottom);await shot('intro-small-keys');dots()[0].click();}await loaded();await shot('intro-small');
DB.theme('light');for(let i=0;i<5;i++){dots()[i].click();if(i<4)await loaded();await shot('intro-light-'+(i+1));}
await done();

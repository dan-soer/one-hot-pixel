// Third start: everything was saved, so nothing comes back.
await idle();ok(!/unsaved/.test($('toast').textContent)&&n()===1&&!Project.edited(),'after a clean end the app starts fresh',$('toast').textContent);ok(DB.devs.length===4,'the shelf is still there',DB.devs.length);
at('clock').p.d.frequency=140;DB.done();await idle();await Mac.send({do:'answer',text:'cancel'});await Mac.send({do:'close'});await wait(500);ok(Project.edited()&&at('clock').p.d.frequency===140,'closing the window asks first, Cancel stays');
await done();await Mac.send({do:'answer',text:'save'});await Mac.send({do:'close'});await wait(20000);await say('FAIL the window did not close');

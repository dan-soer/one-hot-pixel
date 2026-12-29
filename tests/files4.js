// Another app start that ends in a crash, and one where bringing the work back is said to have crashed too.
await idle();ok(!Project.edited(),'a fresh start');at('clock').p.d.frequency=140;DB.done();await idle();for(let i=0;i<200&&!Project.safe;i++)await wait(40);await done();await Mac.send({do:'crash'});

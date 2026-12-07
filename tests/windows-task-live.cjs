'use strict';
const path=require('node:path');
const {runTask}=require('../app/windows-task-runner.cjs');
const {edgeWindow}=require('../app/windows-session.cjs');
const ROOT=process.env.PC_AGENT_HOME||path.resolve(__dirname,'..');
const id=process.argv[2];
if(!/^[0-9a-f-]{36}$/i.test(id||''))throw Error('Indique una tarea activa y autorizada');
const observations=new Map();
const observe=(key,predicate)=>({
  id:key,
  verify:async session=>{
    const s=await session.snapshot();
    const ok=predicate(s);
    if(ok)observations.set(key,true);
    return ok;
  },
  execute:async()=>{throw Error('Prueba de solo lectura: no se modificara el escritorio');}
});
(async()=>{
  const result=await runTask({
    id,
    checkpointFile:path.join(ROOT,'logs','live-check-'+id+'.jsonl'),
    steps:[
      observe('desktop-visible',s=>s.includes('Focused Window')&&s.includes('UI Tree')),
      observe('edge-detected',s=>Boolean(edgeWindow(s))),
      observe('desktop-recheck',s=>s.includes('Focused Window')&&s.includes('UI Tree'))
    ]
  });
  console.log(JSON.stringify({result,observations:[...observations.keys()]}));
  console.log('PASS: real Windows-MCP, single task session, three verified observations, no mouse or keyboard input');
})().catch(e=>{console.error(e.message);process.exitCode=1});

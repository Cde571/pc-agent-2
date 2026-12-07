'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {runTask}=require('../app/windows-task-runner.cjs');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pc-agent-task-'));
 const checkpointFile=path.join(dir,'checkpoint.jsonl'),progressFile=path.join(dir,'mcp.jsonl');
 let opens=0,closes=0,checks=0,actions=0,done=new Set();
 const options={id:'test',check:async()=>{checks++},open:async()=>{opens++;return {close:async()=>{closes++}}},checkpointFile,progressFile};
 const step=id=>({id,verify:async()=>done.has(id),execute:async()=>{actions++;done.add(id)}});
 try{
  const slow={...step('slow'),execute:async()=>{await new Promise(r=>setTimeout(r,3400));actions++;done.add('slow')}};
  const start=Date.now();const result=await runTask({...options,steps:[slow,step('next')]});
  assert(Date.now()-start>=3300);assert.equal(result.state,'verified');assert.equal(opens,1);assert.equal(closes,1);assert.equal(actions,2);
  await runTask({...options,steps:[slow,step('next')]});assert.equal(actions,2);
  const uncertain={id:'uncertain',verify:async()=>false,execute:async()=>{throw Error('interrupted')}};
  await assert.rejects(runTask({...options,steps:[uncertain]}),/interrupted/);
  await assert.rejects(runTask({...options,steps:[uncertain]}),/no confirmado/);
  let n=0;await assert.rejects(runTask({...options,check:async()=>{if(++n>1)throw Error('cancelled')},steps:[step('blocked')]}),/cancelled/);
  assert(!done.has('blocked'));assert.equal(opens,closes);
  assert(checks>5);
  console.log('PASS: >3-second task, one session, verified completion, resume without replay, uncertain step blocked, cancellation, cleanup');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});

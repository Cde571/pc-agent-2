'use strict';
const fs=require('node:fs'),path=require('node:path');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const exec=promisify(execFile);
const {WindowsSession}=require('./windows-session.cjs');
const ROOT=process.env.PC_AGENT_HOME||path.resolve(__dirname,'..');
async function assertRunning(id){
  if(!/^[0-9a-f-]{36}$/i.test(id))throw Error('UUID de tarea no valido');
  const {stdout}=await exec(process.execPath,[path.join(ROOT,'scripts','pc-agent.cjs'),'task',id],{windowsHide:true,timeout:15000,maxBuffer:1024*1024});
  const task=JSON.parse(stdout);
  if(task.remoteState!=='running')throw Error('Tarea no autorizada o cancelada: '+task.remoteState);
}
function checkpoint(file,step,state){
  fs.appendFileSync(file,JSON.stringify({step,state,at:new Date().toISOString()})+'\n');
}
function history(file){
  const map=new Map();
  if(fs.existsSync(file))for(const line of fs.readFileSync(file,'utf8').split('\n').filter(Boolean)){
    const x=JSON.parse(line);map.set(x.step,x.state);
  }
  return map;
}
// Finite, approved plan; no global deadline. Never replay an uncertain mutation.
async function runTask({id,steps,check=()=>assertRunning(id),open=opts=>WindowsSession.open(opts),checkpointFile=path.join(ROOT,'logs','task-'+id+'.jsonl'),progressFile=path.join(ROOT,'logs','mcp-'+id+'.jsonl')}){
  if(!Array.isArray(steps)||!steps.length||new Set(steps.map(s=>s.id)).size!==steps.length||steps.some(s=>typeof s.id!=='string'||!s.id||typeof s.verify!=='function'||typeof s.execute!=='function'))throw Error('Plan finito con IDs y verificadores unicos requerido');
  await check();
  const previous=history(checkpointFile);
  const session=await open({progressFile});
  try{
    for(const step of steps){
      await check();
      if(await step.verify(session)){checkpoint(checkpointFile,step.id,'verified');continue;}
      if(previous.has(step.id))throw Error('Paso previo no confirmado; revisar antes de repetir: '+step.id);
      await check();
      checkpoint(checkpointFile,step.id,'started');
      await step.execute(session);
      await check();
      if(!await step.verify(session))throw Error('Resultado no verificado: '+step.id);
      checkpoint(checkpointFile,step.id,'verified');
    }
    await check();
    return {state:'verified',steps:steps.length};
  }finally{await session.close();}
}
module.exports={runTask,assertRunning};

'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {WindowsSession,snapshotText,edgeWindow,tabLocation}=require('../app/windows-session.cjs');
const reply=text=>({content:[{type:'text',text}]});
(async()=>{
  const tree='Edge page - Microsoft Edge   20  Minimized   0 0 42\n[#1] (120,20) elemento de la pestaña "Praxis"';
  assert.equal(edgeWindow(tree),'Edge page - Microsoft Edge');
  assert.deepEqual(tabLocation(tree,'Praxis'),[120,20]);
  assert.throws(()=>tabLocation(tree+'\n'+tree,'Praxis'),/ambigua/);
  assert.equal(snapshotText(reply(JSON.stringify(['one','two']))),'one\ntwo');
  let calls=[],results=[reply(tree),reply('Switched'),reply(tree),reply('Clicked'),reply('documento "Praxis" [focused] [value:"https://example.test/form"]'),reply('{"code":"CONTROL_PREEMPTED"}')];
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pc-agent-session-'));
  const file=path.join(dir,'events.jsonl');
  const client={callTool:async req=>{calls.push(req.name);return results.shift()},close:async()=>{calls.push('close')}};
  try{
    const s=new WindowsSession(client,{progressFile:file});
    await s.focusEdgeTab('Praxis','https://example.test/form');
    assert.deepEqual(calls,['Snapshot','App','Snapshot','Click','Snapshot']);
    await assert.rejects(s.call('Click',{loc:[10,10]}),/interrumpido/);
    await assert.rejects(s.call('Type',{text:'test'}),/pausado/);
    assert.equal(calls.filter(x=>x==='Type').length,0);
    assert(fs.readFileSync(file,'utf8').includes('"status":"verified"'));
    await s.close();console.log('PASS: snapshot parsing, window discovery, ambiguous tabs, single client, progress journal, pause on preemption');
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});

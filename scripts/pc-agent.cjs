const fs=require('node:fs'),path=require('node:path');
const root=process.env.PC_AGENT_HOME||path.join(process.env.LOCALAPPDATA,'PC-Agent');
const settings=JSON.parse(fs.readFileSync(path.join(root,'config','local.json'),'utf8').replace(/^\uFEFF/,''));
const base='http://127.0.0.1:'+(process.env.PC_AGENT_PORT||47821);
const headers={Authorization:'Bearer '+settings.bridgeToken,'content-type':'application/json'};
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
async function api(route,body){const r=await fetch(base+route,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw new Error(data.error||JSON.stringify(data));return data;}
(async()=>{
  const command=process.argv[2]||'status',id=process.argv[3];
  if(command==='skills'){console.log(JSON.stringify(await api('/api/skills'),null,2));return;}
  if(command==='skill'){
    if(!/^[a-z0-9-]+$/.test(id||''))throw new Error('ID de skill no válido');
    let meta;try{meta=read(path.join(root,'config','skills','catalog.json')).skills.find(x=>x.id===id);}catch{}
    const file=fs.realpathSync(meta?.local||path.join(root,'config','skills',id,'SKILL.md'));
    const rel=path.relative(fs.realpathSync(path.join(root,'config','skills')),file);if(rel.startsWith('..')||path.isAbsolute(rel))throw new Error('La skill no está dentro de la biblioteca local.');
    console.log(fs.readFileSync(file,'utf8'));return;
  }
  if(command==='status'){const s=await api('/api/state');console.log(JSON.stringify({mode:s.mode,version:s.version,preferences:s.preferences,tasks:s.tasks.filter(t=>!t.hidden_at),drafts:s.drafts,status:s.status},null,2));return;}
  if(['result','events','brief','task'].includes(command)){
    if(!/^[a-f0-9-]+$/.test(id||''))throw new Error('Indica el UUID de tarea.');
    const routes={result:'/api/messages?task=',events:'/api/events?task=',brief:'/api/brief?task=',task:'/api/task?id='};console.log(JSON.stringify(await api(routes[command]+id),null,2));return;
  }
  if(['submit','send-file'].includes(command)){const b=read(id);console.log(JSON.stringify(await api('/api/inbox',{...b,source:'chatgpt'}),null,2));return;}
  if(['claim','complete','fail'].includes(command)){
    if(!/^[a-f0-9-]+$/.test(id||''))throw new Error('Indica el UUID de tarea.');const body={id,action:command};if(command!=='claim')body.result=read(process.argv[4]).result;console.log(JSON.stringify(await api('/api/remote-transition',body),null,2));return;
  }
  if(command==='event'){if(!/^[a-f0-9-]+$/.test(id||''))throw new Error('Indica el UUID de tarea.');console.log(JSON.stringify(await api('/api/events',{...read(process.argv[4]),task:id}),null,2));return;}
  throw new Error('Comandos: status | skills | skill ID | submit FILE.json | task UUID | brief UUID | claim UUID | event UUID FILE.json | complete UUID FILE.json | fail UUID FILE.json | result UUID | events UUID');
})().catch(e=>{console.error(e.message);process.exitCode=1;});

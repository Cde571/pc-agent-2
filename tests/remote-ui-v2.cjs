const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const installed=path.join(process.env.LOCALAPPDATA,'PC-Agent'),source=path.resolve(__dirname,'..');
const {chromium}=require(path.join(installed,'runtime','node_modules','playwright'));
const root=fs.mkdtempSync(path.join(os.tmpdir(),'pc-agent-v2-test-')),port=47831,base='http://127.0.0.1:'+port;
for(const d of ['config','data','logs','workspaces','evidence'])fs.mkdirSync(path.join(root,d),{recursive:true});
fs.cpSync(path.join(source,'app','public'),path.join(root,'app','public'),{recursive:true});
fs.symlinkSync(path.join(installed,'config','skills'),path.join(root,'config','skills'),'junction');
fs.symlinkSync(path.join(installed,'runtime'),path.join(root,'runtime'),'junction');
const settings={uiToken:crypto.randomBytes(32).toString('hex'),bridgeToken:crypto.randomBytes(32).toString('hex'),workspace:path.join(root,'workspaces')};
fs.writeFileSync(path.join(root,'config','local.json'),JSON.stringify(settings));fs.writeFileSync(path.join(root,'workspaces','keep.txt'),'PROJECT_MUST_REMAIN');
let browser;const errors=[];const worker=spawn(process.execPath,[path.join(source,'app','server.cjs')],{env:{...process.env,PC_AGENT_HOME:root,PC_AGENT_PORT:String(port)},windowsHide:true,stdio:['ignore','pipe','pipe']});worker.stderr.on('data',x=>errors.push(x.toString()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function request(route,body,bearer=false){const res=await fetch(base+route,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json','x-pc-agent':'1',...(bearer?{Authorization:'Bearer '+settings.bridgeToken}:{Cookie:'pcagent='+settings.uiToken})},body:body===undefined?undefined:JSON.stringify(body)});const data=await res.json();return {status:res.status,data};}
async function ok(route,body,bearer=false){const r=await request(route,body,bearer);assert(r.status<300,JSON.stringify(r));return r.data;}
(async()=>{
  for(let n=0;n<80;n++){try{if((await fetch(base+'/health')).ok)break;}catch{}await wait(100);}
  assert.equal((await fetch(base+'/api/state')).status,401);
  const created=await ok('/api/tasks',{text:'PC_AGENT_V2_TEST: combinar diseño y computer use',skills:['pc-design-review','pc-computer-use'],profile:'programar',directory:settings.workspace});
  assert.equal((await request('/api/history',{action:'trash',ids:[created.id]})).status,400,'Active task must not be erased');
  assert.equal((await request('/api/tasks',{text:'No auto approval',profile:'programar'},true)).status,403);
  const claims=await Promise.all([request('/api/remote-transition',{id:created.id,action:'claim'},true),request('/api/remote-transition',{id:created.id,action:'claim'},true)]);assert.equal(claims.filter(r=>r.status===200).length,1,'Claim must be atomic');assert.deepEqual(claims.find(r=>r.status===200).data.skills,['pc-design-review','pc-computer-use']);
  const badImage=await request('/api/events',{task:created.id,message:'must reject outside evidence',image:path.join(root,'workspaces','keep.txt')},true);assert.equal(badImage.status,400);
  await ok('/api/events',{task:created.id,phase:'verificación',message:'Dos skills adjuntas y tarea reclamada una sola vez.'},true);
  await ok('/api/remote-transition',{id:created.id,action:'complete',result:'PC_AGENT_V2_TEST_OK'},true);
  await ok('/api/history',{action:'trash',ids:[created.id]});assert((await ok('/api/state')).tasks.find(t=>t.id===created.id).hidden_at);
  await ok('/api/history',{action:'restore',ids:[created.id]});assert.equal((await ok('/api/state')).tasks.find(t=>t.id===created.id).hidden_at,null);
  assert.equal((await request('/api/preferences',{autoAcceptDrafts:true},true)).status,400,'Executor cannot change approval preference');
  await ok('/api/preferences',{autoAcceptDrafts:true});const automatic=await ok('/api/inbox',{text:'PC_AGENT_V2_AUTO_TEST',skills:['pc-computer-use'],directory:settings.workspace},true);assert.equal(automatic.state,'approved');assert(automatic.autoAccepted);
  await ok('/api/stop',{task:automatic.id});await ok('/api/preferences',{autoAcceptDrafts:false});
  browser=await chromium.launch({channel:'msedge',headless:true,chromiumSandbox:true});const context=await browser.newContext({viewport:{width:1500,height:1000}});await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:base});const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/chatgpt',r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await page.goto(base+'/connect/'+settings.uiToken);await page.getByText('Panel local conectado',{exact:true}).waitFor();
  await page.getByRole('button',{name:/^Skills/}).click();await page.getByPlaceholder('Buscar skill o propósito').fill('pc-');
  await page.getByRole('checkbox',{name:'pc-design-review',exact:true}).check();await page.getByRole('checkbox',{name:'pc-computer-use',exact:true}).check();await page.getByRole('button',{name:'Aplicar selección'}).click();
  await page.getByRole('textbox',{name:'Tu tarea'}).fill('PC_AGENT_V2_UI_TASK');await page.getByRole('button',{name:'Preparar y abrir ChatGPT ↑'}).click();await page.getByText('Encargo copiado y ChatGPT abierto. Pégalo en la conversación para enviarlo.').waitFor();
  const clipboard=await page.evaluate(()=>navigator.clipboard.readText());assert(clipboard.includes('pc-design-review')&&clipboard.includes('pc-computer-use'));
  const latest=(await ok('/api/state')).tasks.find(t=>t.title==='PC_AGENT_V2_UI_TASK');assert(latest);assert(latest.skills.includes('pc-design-review')&&latest.skills.includes('pc-computer-use'));
  await page.screenshot({path:path.join(installed,'logs','ui-v2-desktop.png'),fullPage:true});assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  await page.getByRole('button',{name:'Ver actividad',exact:true}).click();await page.getByRole('heading',{name:'Actividad visual'}).waitFor();await page.getByRole('button',{name:'Cerrar actividad visual'}).click();
  await page.getByRole('button',{name:'Solicitar cancelación',exact:true}).click();await page.getByRole('button',{name:'Eliminar',exact:true}).click();await page.getByRole('button',{name:/^Papelera/}).click();await page.getByRole('heading',{name:'Papelera de tareas'}).waitFor();await page.getByRole('button',{name:'Restaurar',exact:true}).click();await page.getByRole('button',{name:'Cerrar papelera'}).click();
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(installed,'logs','ui-v2-mobile.png'),fullPage:true});assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),'Mobile overflow');
  await ok('/api/history',{action:'trash',ids:[created.id]});await ok('/api/history',{action:'purge',ids:[created.id]});assert(!(await ok('/api/state')).tasks.some(t=>t.id===created.id));assert.equal(fs.readFileSync(path.join(root,'workspaces','keep.txt'),'utf8'),'PROJECT_MUST_REMAIN');
  assert.deepEqual(errors,[]);console.log('PASS: multi-skill persistence/claim, atomic claiming, active-task protection, trash/restore/purge, project preservation, optional auto-accept, cookie/bearer restrictions, screenshot path protection, UI handoff/clipboard, desktop/mobile, no JS errors.');console.log('Isolated test data: '+root);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();worker.kill();});

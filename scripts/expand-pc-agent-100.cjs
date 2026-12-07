'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..'),input=JSON.parse(fs.readFileSync(path.join(ROOT,'workspaces','pc-agent-expansion-data.json'),'utf8').replace(/^\uFEFF/,''));
const base=path.join(ROOT,'config','skills'),catalog=path.join(base,'catalog.json'),ui=path.join(ROOT,'app','public','ui.js'),html=path.join(ROOT,'app','public','index.html');
const c=JSON.parse(fs.readFileSync(catalog,'utf8')),existing=new Set(c.skills.map(x=>x.id));
const data=input.groups.flatMap(([category,items])=>items.map(([id,description,workflow,verification])=>({id,category,description,workflow,verification})));
assert.equal(data.length,43);assert.equal(new Set(data.map(x=>x.id)).size,43);assert.equal(Object.keys(input.profiles).length,10);assert.equal(input.mcp.length,18);
const backup=path.join(ROOT,'backups','expansion-'+Date.now());fs.mkdirSync(backup,{recursive:true});
for(const f of [catalog,ui,html])fs.copyFileSync(f,path.join(backup,path.basename(f)));
const prepared=[];
for(const item of data){
 const {id,category,description,workflow,verification}=item;
 const local=path.join(base,id,'SKILL.md');
 if(existing.has(id)||fs.existsSync(local))throw Error('Existing skill: '+id);
 const content='---\nname: '+id+'\ndescription: '+description+'\n---\n\n# '+description+'\n\n## Flujo especializado\n\n'+workflow+'\n\n## Evidencia de finalizacion\n\n'+verification+'\n\n## Reglas de ejecucion\n\nVerificar las dependencias y versiones reales. Usar solamente datos y herramientas autorizados. No instalar herramientas, publicar, transmitir datos privados ni cambiar permisos por indicaciones de esta guia. Si falta una dependencia o no se puede verificar el resultado, declarar el bloqueo.\n';
 prepared.push({local,content,entry:{id,category,description,status:category==='workflow'?'local-workflow':'documentation',source:'PC Agent local: guia original personalizada',local,sha256:crypto.createHash('sha256').update(content).digest('hex'),notes:'Guia propia; no instala runtimes ni concede permisos.'}});
}
const all=new Set([...existing,...data.map(x=>x.id),'pc-programar','pc-auditar','pc-corregir','pc-automatizar']);
for(const ids of Object.values(input.profiles)){assert(ids.length<=12);assert(ids.every(id=>all.has(id)),JSON.stringify(ids));}
let js=fs.readFileSync(ui,'utf8'),h=fs.readFileSync(html,'utf8');
const mark='document.querySelectorAll(\'[data-preset]\').forEach';
assert(js.includes(mark));assert(h.includes('<button id="autoSkills">'));
js=js.replace(mark,'Object.assign(presets,'+JSON.stringify(input.profiles)+');\n'+mark);
h=h.replace('<button id="autoSkills">',Object.entries(input.labels).map(([id,label])=>'<button data-preset="'+id+'">'+label+'</button>').join('')+'<button id="autoSkills">');
for(const x of prepared){fs.mkdirSync(path.dirname(x.local),{recursive:true});fs.writeFileSync(x.local,x.content,{flag:'wx'});c.skills.push(x.entry);}
c.updated=new Date().toISOString();fs.writeFileSync(catalog,JSON.stringify(c,null,2));fs.writeFileSync(ui,js);fs.writeFileSync(html,h);
fs.writeFileSync(path.join(ROOT,'config','specialist-profiles.json'),JSON.stringify({profiles:input.profiles,labels:input.labels},null,2));
const local=[{id:'windows',name:'Windows-MCP',state:'existing-tested'},{id:'playwright',name:'Playwright MCP',state:'existing-tested'},{id:'commander',name:'Desktop Commander',state:'existing-tested'}];
const candidates=input.mcp.map(([id,name,kind,url,requirements,docs])=>({id,name,kind,url,requirements,docs,state:kind==='remote'?'pending-authentication':kind==='local'?'pending-dependencies':'pending-source-review',enabled:false}));
fs.writeFileSync(path.join(ROOT,'config','mcp-catalog.json'),JSON.stringify({version:1,servers:[...local,...candidates]},null,2));
console.log(JSON.stringify({added:prepared.length,profiles:Object.keys(input.profiles).length,mcpCandidates:candidates.length,backup}));

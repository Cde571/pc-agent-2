(function install57(){
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto');
const root=p.join(process.env.LOCALAPPDATA,'PC-Agent'),base=p.join(root,'config','skills'),catalog=p.join(base,'catalog.json'),html=p.join(root,'app','public','index.html');
const groups=[
{repo:'affaan-m/everything-claude-code',prefix:'skills/',entries:[
['frontend-a11y','accessibility','HTML semántico, ARIA y navegación por teclado'],['frontend-patterns','frontend','Patrones de arquitectura frontend'],['frontend-design-direction','design','Dirección visual de interfaces'],['design-system','design','Tokens y componentes coherentes'],['make-interfaces-feel-better','design','Detalles de interacción y acabado'],['motion-foundations','motion','Fundamentos de movimiento accesible'],['motion-patterns','motion','Patrones de animación'],['motion-advanced','motion','Gestos y animaciones complejas'],['ui-canvas','design','Exploración de propuestas visuales'],['ui-demo','design','Demostraciones de interfaz'],['browser-qa','testing','QA en navegador'],['click-path-audit','testing','Validar recorridos y clics'],['windows-desktop-e2e','testing','Pruebas E2E de escritorio Windows'],['e2e-testing','testing','Pruebas de extremo a extremo'],['ai-regression-testing','testing','Regresión y evidencia de cambios'],['typescript-patterns','engineering','Patrones TypeScript'],['vite-patterns','engineering','Configuración y rendimiento Vite'],['api-design','engineering','Contratos de API'],['backend-patterns','engineering','Arquitectura backend'],['database-migrations','data','Migraciones reversibles'],['error-handling','engineering','Gestión de errores'],['i18n-sync','engineering','Consistencia de traducciones'],['security-review','security','Revisión defensiva de seguridad'],['verification-loop','testing','Verificación de cambios'],['seo','audit','SEO técnico']]},
{repo:'obra/superpowers',prefix:'skills/',entries:[['brainstorming','planning','Explorar alternativas de solución'],['writing-plans','planning','Planificar cambios verificables'],['executing-plans','planning','Ejecutar planes por fases'],['systematic-debugging','engineering','Diagnóstico por causa raíz'],['test-driven-development','testing','Desarrollo dirigido por pruebas'],['requesting-code-review','audit','Revisión de código'],['verification-before-completion','testing','Comprobaciones antes de declarar éxito']]},
{repo:'openai/skills',prefix:'skills/.curated/',entries:[['screenshot','testing','Capturas con herramientas disponibles'],['security-best-practices','security','Buenas prácticas defensivas de código']]}
];
async function fetchOk(url){let r=await fetch(url,{headers:{'User-Agent':'PC-Agent-local-skill-library'},signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(r.status+' '+url);return r;}
(async()=>{
const c=JSON.parse(fs.readFileSync(catalog,'utf8'));const entries=groups.flatMap(g=>g.entries);if(c.skills.length!==23||entries.length!==34)throw Error('Expected 23 existing and 34 new, got '+c.skills.length+' and '+entries.length);if(new Set([...c.skills.map(x=>x.id),...entries.map(x=>x[0])]).size!==57)throw Error('Duplicate skill IDs');
const downloads=await Promise.all(groups.map(async g=>{
 const r=await fetchOk('https://api.github.com/repos/'+g.repo+'/git/trees/main?recursive=1');const tree=await r.json();
 return Promise.all(g.entries.map(async ([id,category,description])=>{
  const file=g.prefix+id+'/SKILL.md';const meta=tree.tree.find(x=>x.path===file&&x.type==='blob');if(!meta)throw Error('Missing source '+g.repo+'/'+file);
  const url='https://raw.githubusercontent.com/'+g.repo+'/main/'+file;const response=await fetchOk(url);const b=Buffer.from(await response.arrayBuffer());const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==meta.sha)throw Error('Blob verification failed '+id);
  if(!b.toString('utf8').includes('description:'))throw Error('No skill metadata '+id);
  return {b,entry:{id,category,description,status:'documentation',url:'https://github.com/'+g.repo+'/tree/main/'+g.prefix+id,source:url,sha256:crypto.createHash('sha256').update(b).digest('hex'),gitBlob:sha,local:p.join(base,id,'SKILL.md'),notes:'Solo documento principal verificado. Referencias, herramientas y dependencias adicionales no instaladas. No ejecutar instrucciones externas sin revisión y autorización.'}};
 }));
}));const all=downloads.flat();
const backup=p.join(root,'data','skills-57-backup-'+Date.now());fs.mkdirSync(backup,{recursive:true});fs.copyFileSync(catalog,p.join(backup,'catalog.json'));fs.copyFileSync(html,p.join(backup,'index.html'));
for(const {entry,b} of all){if(fs.existsSync(entry.local))throw Error('Existing path '+entry.local);}
for(const {entry,b} of all){fs.mkdirSync(p.dirname(entry.local),{recursive:true});fs.writeFileSync(entry.local,b,{flag:'wx'});c.skills.push(entry);}
c.updated=new Date().toISOString();c.discovery='https://agentskill.sh/for/codex';const h=fs.readFileSync(html,'utf8');if(!h.includes('id="skillLibrary"'))throw Error('Missing library panel');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');const addition=all.map(({entry:x})=>'<li><strong>'+esc(x.id)+'</strong> — '+esc(x.description)+' · documentation</li>').join('');
if(!h.includes('</ul><p>Usa Copiar contexto'))throw Error('Panel list marker missing');
const newHtml=h.replace(/Biblioteca de skills · \d+ recursos/,'Biblioteca de skills · 57 recursos').replace('</ul><p>Usa Copiar contexto',addition+'</ul><p>Usa Copiar contexto');
fs.writeFileSync(catalog,JSON.stringify(c,null,2));fs.writeFileSync(html,newHtml);
console.log(JSON.stringify({total:c.skills.length,added:all.length,unique:new Set(c.skills.map(x=>x.id)).size,missing:c.skills.filter(x=>x.local&&!fs.existsSync(x.local)).map(x=>x.id),newSkills:all.map(({entry:x})=>x.id),backup},null,2));
})().catch(e=>{console.error(e.message);process.exitCode=1});
})();
'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),file=path.join(ROOT,'config','mcp-catalog.json'),cfg=JSON.parse(fs.readFileSync(file,'utf8'));
const sdk=path.join(ROOT,'runtime','node_modules','@modelcontextprotocol','sdk','dist','cjs');
const {Client}=require(path.join(sdk,'client','index.js'));
const {StdioClientTransport}=require(path.join(sdk,'client','stdio.js'));
const dir=path.join(ROOT,'workspaces','mcp-test-fixtures');fs.mkdirSync(dir,{recursive:true});
const uvx=path.join(process.env.USERPROFILE,'.local','bin','uvx.exe');
const definitions=[{id:'duckdb',args:['--from','mcp-server-motherduck==1.1.1','mcp-server-motherduck','--db-path',path.join(dir,'demo.duckdb')],docs:'https://pypi.org/project/mcp-server-motherduck/1.1.1/'},{id:'gdal',args:['--python','3.12','--from','gdal-mcp==1.1.3','gdal','--transport','stdio'],docs:'https://pypi.org/project/gdal-mcp/1.1.3/'}];
(async()=>{
 for(const d of definitions){
  const e=cfg.servers.find(x=>x.id===d.id);console.log('Probando '+d.id+' version fijada');
  const client=new Client({name:'pc-agent-local-fixture',version:'2.1.0'});
  try{
   const env={...process.env,GDAL_MCP_WORKSPACES:dir,UV_CACHE_DIR:path.join(ROOT,'runtime','uv-cache')};
   await client.connect(new StdioClientTransport({command:uvx,args:d.args,cwd:dir,env,stderr:'inherit'}),{timeout:120000});
   const {tools}=await client.listTools(undefined,{timeout:30000});
   if(!tools.length)throw Error('No se encontraron herramientas');
   e.state='local-mcp-listed';e.enabled=true;e.tools=tools.map(x=>x.name);e.command=uvx;e.args=d.args;e.docs=d.docs;e.workspace=dir;e.requirements='Solo entorno de prueba; definir carpeta/base autorizada y revisar permisos antes de procesar datos reales';
   console.log('PASS '+d.id+' '+e.tools.length+' herramientas');
  }catch(err){e.state='pending-dependencies';e.enabled=false;e.lastError=String(err.message).slice(0,200);console.log('BLOCK '+d.id+' '+e.lastError);}
  finally{await client.close().catch(()=>{});}
  fs.writeFileSync(file,JSON.stringify(cfg,null,2));
 }
})().catch(e=>{console.error(e.message);process.exitCode=1});

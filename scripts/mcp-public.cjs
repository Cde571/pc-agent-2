'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),file=path.join(ROOT,'config','mcp-catalog.json');
const config=JSON.parse(fs.readFileSync(file,'utf8'));
const sdk=path.join(ROOT,'runtime','node_modules','@modelcontextprotocol','sdk','dist','cjs');
const {Client}=require(path.join(sdk,'client','index.js'));
const {StreamableHTTPClientTransport}=require(path.join(sdk,'client','streamableHttp.js'));
const allowed={context7:{url:'https://mcp.context7.com/mcp',tools:['resolve-library-id','query-docs']},firecrawl:{url:'https://mcp.firecrawl.dev/v2/mcp',tools:['firecrawl_scrape','firecrawl_search','firecrawl_parse']}};
(async()=>{
 const [id,tool,input]=process.argv.slice(2);
 if(id==='catalog'){console.log(JSON.stringify(config.servers,null,2));return;}
 const service=allowed[id];if(!service)throw Error('Servicio publico no permitido');
 if(tool&&tool!=='list'&&!service.tools.includes(tool))throw Error('Herramienta no permitida');
 const client=new Client({name:'pc-agent-public-mcp',version:'2.1.0'});
 try{
   await client.connect(new StreamableHTTPClientTransport(new URL(service.url)),{timeout:15000});
   const {tools}=await client.listTools(undefined,{timeout:15000});
   if(!tool||tool==='list'){
     const available=tools.filter(t=>service.tools.includes(t.name));console.log(JSON.stringify(available,null,2));
     const entry=config.servers.find(s=>s.id===id);entry.kind='remote';entry.url=service.url;entry.state=available.length?'public-mcp-verified':'pending-authentication';entry.enabled=Boolean(available.length);entry.tools=available.map(t=>t.name);if(id==='firecrawl'){entry.docs='https://github.com/firecrawl/firecrawl-mcp-server';entry.requirements='Endpoint publico limitado; verificar cuotas y autenticacion para funciones avanzadas';}fs.writeFileSync(file,JSON.stringify(config,null,2));
   }else{
     if(!tools.some(t=>t.name===tool))throw Error('Herramienta no disponible');
     if(!input)throw Error('Indique un archivo JSON con argumentos publicos');
     const args=JSON.parse(fs.readFileSync(input,'utf8'));
     console.log(JSON.stringify(await client.callTool({name:tool,arguments:args},undefined,{timeout:120000}),null,2));
   }
 }finally{await client.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});

'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..'),file=path.join(ROOT,'config','mcp-catalog.json');
const config=JSON.parse(fs.readFileSync(file,'utf8'));
const sdk=path.join(ROOT,'runtime','node_modules','@modelcontextprotocol','sdk','dist','cjs');
const {Client}=require(path.join(sdk,'client','index.js'));
const {StreamableHTTPClientTransport}=require(path.join(sdk,'client','streamableHttp.js'));
(async()=>{
 const entry=config.servers.find(s=>s.id==='framer');entry.kind='remote';entry.url='https://mcp.framer.com/mcp';entry.requirements='OAuth y proyecto autorizado';entry.docs='https://www.framer.com/help/articles/getting-started-with-framer-mcp/';entry.state='pending-authentication';
 const context=config.servers.find(s=>s.id==='context7');
 const client=new Client({name:'pc-agent-context7',version:'2.1.0'});
 try{
   await client.connect(new StreamableHTTPClientTransport(new URL(context.url)),{timeout:15000});
   const {tools}=await client.listTools(undefined,{timeout:15000});
   assert(tools.length>0);
   context.state='public-mcp-verified';context.enabled=true;context.tools=tools.map(t=>t.name);console.log('Context7 tools: '+context.tools.join(', '));
 }catch(e){context.state='pending-authentication-or-network';context.enabled=false;console.log('Context7 not activated: '+String(e.message).slice(0,200));}
 finally{await client.close();}
 fs.writeFileSync(file,JSON.stringify(config,null,2));
 console.log(JSON.stringify(config.servers.map(({id,state,enabled})=>({id,state,enabled}))));
})().catch(e=>{console.error(e.message);process.exitCode=1;});

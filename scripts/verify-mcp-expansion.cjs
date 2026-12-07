'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..'),file=path.join(ROOT,'config','mcp-catalog.json'),cfg=JSON.parse(fs.readFileSync(file,'utf8'));
const sdk=path.join(ROOT,'runtime','node_modules','@modelcontextprotocol','sdk','dist','cjs');
const {Client}=require(path.join(sdk,'client','index.js'));
const {StdioClientTransport}=require(path.join(sdk,'client','stdio.js'));
const {StreamableHTTPClientTransport}=require(path.join(sdk,'client','streamableHttp.js'));
const fixtures=path.join(ROOT,'workspaces','mcp-test-fixtures');
const geo=path.join(fixtures,'demo.geojson');if(!fs.existsSync(geo))fs.writeFileSync(geo,JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{id:1},geometry:{type:'Point',coordinates:[-75,5]}}]}));
const env={...process.env,GDAL_MCP_WORKSPACES:fixtures,UV_CACHE_DIR:path.join(ROOT,'runtime','uv-cache')};
const tests={
 context7:{tool:'resolve-library-id',args:{libraryName:'Astro',query:'Astro public routing documentation'}},
 firecrawl:{tool:'firecrawl_scrape',args:{url:'https://example.com',objective:'Test public documentation retrieval',formats:['markdown']}},
 duckdb:{tool:'execute_query',args:{sql:'SELECT SUM(kilos) AS total FROM demo'}},
 gdal:{tool:'vector_info',args:null}
};
(async()=>{
 for(const [id,t] of Object.entries(tests).filter(([id])=>!process.argv[2]||id===process.argv[2])){
  const e=cfg.servers.find(x=>x.id===id),client=new Client({name:'pc-agent-expansion-verifier',version:'2.1.0'});
  try{
   const transport=e.kind==='remote'?new StreamableHTTPClientTransport(new URL(e.url)):new StdioClientTransport({command:e.command,args:e.args,cwd:fixtures,env,stderr:'ignore'});
   await client.connect(transport,{timeout:30000});
   const {tools}=await client.listTools(undefined,{timeout:20000});const tool=tools.find(x=>x.name===t.tool);assert(tool,'Missing tool '+t.tool);
   let args=t.args;
   if(id==='gdal'){
      const props=tool.inputSchema.properties||{},required=tool.inputSchema.required||[];
      const field=Object.keys(props).find(k=>['path','file_path','file','input_path','input_file','input','source','vector_path','uri'].includes(k));
      if(!field||required.some(k=>k!==field)){console.log('GDAL schema '+JSON.stringify(tool.inputSchema));e.operationTest='list-only';continue;}args={[field]:geo};
   }
   const r=await client.callTool({name:t.tool,arguments:args},undefined,{timeout:30000});
   const result=JSON.stringify(r);
   assert(!r.isError,'MCP error '+result.slice(0,300));
   const lower=result.toLowerCase();
   if(id==='context7')assert(lower.includes('astro'),'Astro not returned');
   if(id==='firecrawl')assert(lower.includes('example domain'),'Public example not returned');
   if(id==='duckdb')assert(/10/.test(result),'Expected fixture sum not returned');
   if(id==='gdal')assert(/point|geojson|feature/i.test(result),'Vector metadata not returned');
   e.operationTest='passed';console.log('PASS '+id+' '+t.tool+' '+result.slice(0,240));
  }catch(err){e.operationTest='not-verified';console.log('BLOCK '+id+' '+String(err.message).slice(0,300));}
  finally{await client.close().catch(()=>{});}
 }
 fs.writeFileSync(file,JSON.stringify(cfg,null,2));
 console.log(JSON.stringify(cfg.servers.map(x=>({id:x.id,state:x.state,operationTest:x.operationTest}))));
})().catch(e=>{console.error(e.message);process.exitCode=1;});

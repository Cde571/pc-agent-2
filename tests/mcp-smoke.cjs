const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.PC_AGENT_HOME||path.join(process.env.LOCALAPPDATA,'PC-Agent');
const sdk=path.join(root,'runtime','node_modules','@modelcontextprotocol','sdk','dist','cjs');
const {Client}=require(path.join(sdk,'client','index.js'));
const {StdioClientTransport}=require(path.join(sdk,'client','stdio.js'));
async function connect(kind){const client=new Client({name:'pc-agent-real-test',version:'1.0.0'});await client.connect(new StdioClientTransport({command:process.execPath,args:[path.join(root,'app','mcp-filter.cjs'),kind],env:{...process.env,PC_AGENT_HOME:root},stderr:'inherit'}),{timeout:120000});return client;}
function content(r){assert(!r.isError,JSON.stringify(r));return r.content.filter(x=>x.type==='text').map(x=>x.text).join('\n');}
(async()=>{
  for(const kind of process.argv.slice(2).length?process.argv.slice(2):['commander','playwright','windows']){
    const c=await connect(kind);try{const listed=await c.listTools();console.log(kind,listed.tools.map(t=>t.name));
      if(process.env.PC_AGENT_INSPECT==='1'){for(const t of listed.tools)console.log('SCHEMA',t.name,JSON.stringify(t.inputSchema));continue;}
      if(kind==='commander'){
        const f=path.join(root,'workspaces','pc-agent-smoke.txt');content(await c.callTool({name:'write_file',arguments:{path:f,content:'PC_AGENT_COMMANDER_OK',mode:'rewrite'}}));
        assert(content(await c.callTool({name:'read_file',arguments:{path:f}})).includes('PC_AGENT_COMMANDER_OK'));
        const proc=content(await c.callTool({name:'start_process',arguments:{command:'Write-Output PC_AGENT_PROCESS_OK',timeout_ms:1000}}));assert(proc.includes('PC_AGENT_PROCESS_OK'));
        console.log('PASS commander: real file write/read and PowerShell process');
      }
      if(kind==='playwright'){
        const http=require('node:http');const fixture=http.createServer((req,res)=>{res.setHeader('content-type','text/html');res.end('<title>PC Agent browser test</title><main><h1>Prueba local de navegador</h1><label>Texto de prueba<input id="test"></label><button onclick="document.querySelector(\'output\').textContent=document.querySelector(\'input\').value">Comprobar</button><output></output></main>');});await new Promise(resolve=>fixture.listen(47824,'127.0.0.1',resolve));
        try{
          content(await c.callTool({name:'browser_navigate',arguments:{url:'http://127.0.0.1:47824'}}));
          const snap=content(await c.callTool({name:'browser_snapshot',arguments:{}}));assert(snap.includes('Prueba local de navegador'));
          const input=snap.match(/textbox[^\n]*\[ref=([^\]]+)\]/);assert(input,snap);
          content(await c.callTool({name:'browser_type',arguments:{ref:input[1],target:input[1],text:'PC_AGENT_BROWSER_OK'}}));
          const snap2=content(await c.callTool({name:'browser_snapshot',arguments:{}}));const button=snap2.match(/button "Comprobar" \[ref=([^\]]+)\]/);assert(button,snap2);
          content(await c.callTool({name:'browser_click',arguments:{ref:button[1],target:button[1]}}));assert(content(await c.callTool({name:'browser_snapshot',arguments:{}})).includes('PC_AGENT_BROWSER_OK'));
          content(await c.callTool({name:'browser_close',arguments:{}}));console.log('PASS playwright: navigate, type, click and verify');
        }finally{fixture.close();}
      }
      if(kind==='windows'){
        for(const t of listed.tools.filter(t=>['Snapshot','App','Click','Type','Shortcut'].includes(t.name)))console.log('SCHEMA',t.name,JSON.stringify(t.inputSchema));
        const snap=content(await c.callTool({name:'Snapshot',arguments:{}}));assert(snap.length>10);console.log('PASS windows desktop snapshot',snap.slice(0,900));
      }
    }finally{await c.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

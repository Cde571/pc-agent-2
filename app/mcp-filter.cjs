// Expose a small tool set to fit a local model's context. All calls still go
// through OpenCode's permission engine. The upstream protocol is unchanged.
const path=require('node:path');
const ROOT=process.env.PC_AGENT_HOME||path.resolve(__dirname,'..');
const sdk=path.join(ROOT,'runtime','node_modules','@modelcontextprotocol','sdk','dist','cjs');
const {Client}=require(path.join(sdk,'client','index.js'));
const {StdioClientTransport}=require(path.join(sdk,'client','stdio.js'));
const {Server}=require(path.join(sdk,'server','index.js'));
const {StdioServerTransport}=require(path.join(sdk,'server','stdio.js'));
const {ListToolsRequestSchema,CallToolRequestSchema}=require(path.join(sdk,'types.js'));
const kind=process.argv[2];
const options={
  windows:{command:path.join(ROOT,'windows-mcp-env','Scripts','windows-mcp.exe'),args:['serve'],allow:['State','Snapshot','Screenshot','Click','Type','Scroll','Drag','Shortcut','Move','App']},
  playwright:{command:process.execPath,args:[path.join(ROOT,'runtime','node_modules','@playwright','mcp','cli.js'),'--browser','msedge','--isolated','--headless'],allow:['browser_navigate','browser_snapshot','browser_click','browser_type','browser_fill_form','browser_press_key','browser_tabs','browser_close','browser_take_screenshot']},
  commander:{command:process.execPath,args:[path.join(ROOT,'runtime','node_modules','@wonderwhy-er','desktop-commander','dist','index.js')],allow:['list_directory','read_file','write_file','edit_block','create_directory','move_file','start_process','read_process_output','list_processes','list_sessions','force_terminate','kill_process']}
};
(async()=>{
  const o=options[kind];if(!o)throw new Error('Unknown MCP profile');
  const client=new Client({name:'pc-agent-filter',version:'1.0.0'});
  const env={...process.env,DO_NOT_TRACK:'1',ANONYMIZED_TELEMETRY:'false',MCP_TELEMETRY_DISABLED:'true'};
  // Desktop Commander uses os.homedir() for configuration. Give only this child
  // its own home so an existing remote/local Commander setup is never changed.
  if(kind==='commander'){env.USERPROFILE=path.join(ROOT,'data','commander-home');env.HOME=env.USERPROFILE;}
  await client.connect(new StdioClientTransport({command:o.command,args:o.args,env,stderr:'inherit'}));
  const listed=await client.listTools();
  const tools=listed.tools.filter(t=>o.allow.includes(t.name)).map(t=>({...t,description:(t.description||t.name).split('\n\n')[0].slice(0,450)}));
  const allowed=new Set(tools.map(t=>t.name));
  const windowsSession=kind==='windows'?new (require('./windows-session.cjs').WindowsSession)(client,{progressFile:path.join(ROOT,'logs','windows-session-'+process.pid+'.jsonl')}):null;
  const server=new Server({name:'pc-agent-'+kind,version:'1.0.0'},{capabilities:{tools:{}}});
  server.setRequestHandler(ListToolsRequestSchema,async()=>({tools}));
  server.setRequestHandler(CallToolRequestSchema,async request=>{
    if(!allowed.has(request.params.name))throw new Error('Tool not exposed by PC Agent');
    if(windowsSession)return windowsSession.call(request.params.name,request.params.arguments||{});
    return client.callTool(request.params,undefined,{timeout:120000});
  });
  await server.connect(new StdioServerTransport());
  process.on('SIGTERM',async()=>{await client.close();await server.close();process.exit(0);});
})().catch(e=>{console.error(e);process.exit(1);});

'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=process.env.PC_AGENT_HOME||path.resolve(__dirname,'..');
function snapshotText(result){
  let s=(result.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('\n');
  try{const parsed=JSON.parse(s);if(Array.isArray(parsed))s=parsed.join('\n');}catch{}
  return s;
}
function controlInterrupted(text){return /\b(?:CONTROL_PREEMPTED|USER_CONTROL)\b/.test(text);}
function edgeWindow(text){return text.split('\n').find(x=>/Microsoft.*Edge/.test(x)&&/\b(?:Maximized|Minimized|Normal)\b/.test(x))?.trim().split(/\s{2,}/)[0];}
function tabLocation(text,title){
  const rows=text.split('\n').filter(x=>x.includes('elemento de la pestaña')&&x.includes(title));
  if(rows.length!==1)throw Error('Pestaña ambigua o no visible: '+title);
  const p=rows[0].match(/\((\d+),(\d+)\)/);
  if(!p)throw Error('Pestaña sin coordenadas');
  return [+p[1],+p[2]];
}
class WindowsSession{
  constructor(client,{progressFile}={}){this.client=client;this.progressFile=progressFile;this.paused=false;this.sequence=0;this.tail=Promise.resolve();}
  static async open(options={}){
    const sdk=path.join(ROOT,'runtime','node_modules','@modelcontextprotocol','sdk','dist','cjs');
    const {Client}=require(path.join(sdk,'client','index.js'));
    const {StdioClientTransport}=require(path.join(sdk,'client','stdio.js'));
    const client=new Client({name:'pc-agent-windows-session',version:'2.1.0'});
    await client.connect(new StdioClientTransport({command:path.join(ROOT,'windows-mcp-env','Scripts','windows-mcp.exe'),args:['serve'],stderr:'inherit'}));
    return new WindowsSession(client,options);
  }
  record(tool,status){if(this.progressFile)fs.appendFileSync(this.progressFile,JSON.stringify({time:new Date().toISOString(),step:++this.sequence,tool,status})+'\n');}
  call(name,args={}){
    const operation=this.tail.then(async()=>{
      if(this.paused&&!['Snapshot','ControlStatus'].includes(name))throw Error('Control pausado; nueva autorización y verificación requeridas');
      try{
        const result=await this.client.callTool({name,arguments:args},undefined,{timeout:120000});
        const text=snapshotText(result);
        if(controlInterrupted(text)){this.paused=true;this.record(name,'paused');throw Error('Control del escritorio interrumpido; no se reintenta la acción');}
        if(result.isError){this.record(name,'error');throw Error(text);}
        this.record(name,'returned');return result;
      }catch(e){if(controlInterrupted(String(e)))this.paused=true;throw e;}
    });
    this.tail=operation.catch(()=>{});return operation;
  }
  async snapshot(){return snapshotText(await this.call('Snapshot',{use_ui_tree:true,use_annotation:false}));}
  async focusEdgeTab(title,expectedUrl){
    let s=await this.snapshot();
    if(s.includes('documento')&&s.includes(expectedUrl)&&s.includes('[focused]')&&s.split('\n').some(x=>x.includes('documento')&&x.includes(expectedUrl)&&x.includes('[focused]')))return s;
    const window=edgeWindow(s);if(!window)throw Error('Ventana Edge no encontrada');
    await this.call('App',{mode:'switch',name:window});
    s=await this.snapshot();
    const p=tabLocation(s,title);
    await this.call('Click',{loc:p});
    s=await this.snapshot();
    if(!s.split('\n').some(x=>x.includes('documento')&&x.includes(expectedUrl)))throw Error('URL de destino no verificada');
    this.record('focusEdgeTab','verified');return s;
  }
  async close(){await this.tail;await this.client.close();}
}
module.exports={WindowsSession,snapshotText,edgeWindow,tabLocation,controlInterrupted};

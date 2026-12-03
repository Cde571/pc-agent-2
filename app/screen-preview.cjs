const path=require('node:path');
class ScreenPreview{
  constructor(root){this.root=root;this.enabled=false;this.frame=null;this.error=null;this.lastSeen=0;this.generation=0;this.client=null;this.timer=null;}
  status(){return {enabled:this.enabled,updated:this.frame?.updated||null,error:this.error,starting:this.enabled&&!this.frame&&!this.error};}
  touch(){this.lastSeen=Date.now();}image(){return this.enabled?this.frame:null;}
  start(){if(this.enabled){this.touch();return;}this.enabled=true;this.error=null;this.touch();const g=++this.generation;this.run(g).catch(e=>{if(this.generation===g){this.error=e.message;this.enabled=false;this.frame=null;this.closeClient();}});}
  async run(g){
    const sdk=path.join(this.root,'runtime','node_modules','@modelcontextprotocol','sdk','dist','cjs');const {Client}=require(path.join(sdk,'client','index.js')),{StdioClientTransport}=require(path.join(sdk,'client','stdio.js'));
    const c=new Client({name:'pc-agent-local-preview',version:'2.0.0'});this.client=c;
    await c.connect(new StdioClientTransport({command:path.join(this.root,'windows-mcp-env','Scripts','windows-mcp.exe'),args:['serve','--tools','Screenshot'],env:{...process.env,ANONYMIZED_TELEMETRY:'false'},stderr:'ignore'}),{timeout:60000});if(this.generation!==g){await c.close();return;}
    const capture=async()=>{if(!this.enabled||this.generation!==g)return;if(Date.now()-this.lastSeen>20000){await this.stop();return;}try{const r=await c.callTool({name:'Screenshot',arguments:{use_annotation:false}},undefined,{timeout:20000}),img=r.content?.find(x=>x.type==='image');if(!img)throw new Error('Windows-MCP no devolvió una imagen.');if(this.enabled&&this.generation===g){this.frame={bytes:Buffer.from(img.data,'base64'),mimeType:img.mimeType,updated:new Date().toISOString()};this.error=null;}}catch(e){if(this.generation===g)this.error=e.message;}if(this.enabled&&this.generation===g)this.timer=setTimeout(capture,3000);};await capture();
  }
  async closeClient(){const c=this.client;this.client=null;if(c)await c.close().catch(()=>{});}
  async stop(){this.enabled=false;this.generation++;clearTimeout(this.timer);this.frame=null;this.error=null;await this.closeClient();}
}
module.exports={ScreenPreview};

$ErrorActionPreference='Stop'
$pcRoot=Join-Path $env:LOCALAPPDATA 'PC-Agent'
$pcSource=Split-Path -Parent $PSScriptRoot
foreach($pcCommand in @('node.exe','npm.cmd','uv.exe','ollama.exe')) { if(-not (Get-Command $pcCommand -ErrorAction SilentlyContinue)) { throw ('Falta el requisito: '+$pcCommand) } }
New-Item -ItemType Directory -Path (Join-Path $pcRoot 'runtime') -Force | Out-Null
$env:PUPPETEER_SKIP_DOWNLOAD='true'
$env:ANONYMIZED_TELEMETRY='false'
npm.cmd install --prefix (Join-Path $pcRoot 'runtime') --save-exact --no-audit --no-fund opencode-ai@1.19.6 @playwright/mcp@0.0.86 @wonderwhy-er/desktop-commander@0.3.4 @modelcontextprotocol/sdk@1.32.2 playwright@1.65.1
if($LASTEXITCODE -ne 0){throw 'Falló la instalación de dependencias Node'}
if(-not(Test-Path -LiteralPath (Join-Path $pcRoot 'windows-mcp-env\Scripts\python.exe'))) { uv.exe venv --python 3.14 (Join-Path $pcRoot 'windows-mcp-env'); if($LASTEXITCODE -ne 0){throw 'Falló la creación del entorno Python'} }
uv.exe pip install --python (Join-Path $pcRoot 'windows-mcp-env\Scripts\python.exe') windows-mcp==0.9.0
if($LASTEXITCODE -ne 0){throw 'Falló la instalación de Windows-MCP'}
try{$null=Invoke-RestMethod 'http://127.0.0.1:11434/api/version' -TimeoutSec 3}catch{
    Start-Process -FilePath (Get-Command ollama.exe).Source -ArgumentList 'serve' -WindowStyle Hidden
    Start-Sleep -Seconds 5
}
$pcPullBody=@{model='qwen3.5:4b';stream=$false}|ConvertTo-Json
Invoke-RestMethod -Method Post 'http://127.0.0.1:11434/api/pull' -ContentType 'application/json' -Body $pcPullBody -TimeoutSec 7200 | Out-Null
$pcCreateBody=@{model='pc-agent:local';from='qwen3.5:4b';stream=$false;parameters=@{num_ctx=16384;temperature=0.2}}|ConvertTo-Json -Depth 4
Invoke-RestMethod -Method Post 'http://127.0.0.1:11434/api/create' -ContentType 'application/json' -Body $pcCreateBody -TimeoutSec 120 | Out-Null
& (Join-Path $pcSource 'scripts\deploy.ps1')
& (Join-Path $pcRoot 'scripts\launch.ps1')

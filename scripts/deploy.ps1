$ErrorActionPreference='Stop'
$pcSource=Split-Path -Parent $PSScriptRoot
$pcRoot=Join-Path $env:LOCALAPPDATA 'PC-Agent'
New-Item -ItemType Directory -Path $pcRoot -Force | Out-Null
foreach($pcDir in @('app','scripts','docs','tests')) { if(Test-Path -LiteralPath (Join-Path $pcSource $pcDir)) { Copy-Item -LiteralPath (Join-Path $pcSource $pcDir) -Destination $pcRoot -Recurse -Force } }
foreach($pcFile in @('LICENSE','package.json','README.md')) { if(Test-Path -LiteralPath (Join-Path $pcSource $pcFile)) { Copy-Item -LiteralPath (Join-Path $pcSource $pcFile) -Destination $pcRoot -Force } }
$pcSkills=Join-Path $pcRoot 'config\skills'
New-Item -ItemType Directory -Path $pcSkills -Force | Out-Null
Get-ChildItem -LiteralPath (Join-Path $pcSource 'skills') -Directory | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $pcSkills -Recurse -Force }
$env:PC_AGENT_HOME=$pcRoot
node (Join-Path $pcRoot 'scripts\configure.cjs')
if($LASTEXITCODE -ne 0) { throw 'No se pudo configurar PC Agent' }
$pcDesktop=[Environment]::GetFolderPath('Desktop')
$pcShortcutPath=Join-Path $pcDesktop 'PC Agent.lnk'
if(Test-Path -LiteralPath $pcShortcutPath) { Copy-Item -LiteralPath $pcShortcutPath -Destination ($pcShortcutPath+'.backup-'+(Get-Date -Format 'yyyyMMddHHmmss')) }
$pcShell=New-Object -ComObject WScript.Shell
$pcShortcut=$pcShell.CreateShortcut($pcShortcutPath)
$pcShortcut.TargetPath=Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
$pcShortcut.Arguments='-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "'+(Join-Path $pcRoot 'scripts\launch.ps1')+'"'
$pcShortcut.WorkingDirectory=$pcRoot
$pcShortcut.Description='PC Agent: ChatGPT dirige y OpenCode/Ollama ejecuta localmente'
$pcShortcut.WindowStyle=7
$pcShortcut.IconLocation=(Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe')+',0'
$pcShortcut.Save()
Write-Output ('Instalado en '+$pcRoot)
Write-Output ('Acceso directo: '+$pcShortcutPath)

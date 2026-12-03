$ErrorActionPreference = 'Stop'
$pcRoot = Split-Path -Parent $PSScriptRoot
$pcSettings = Get-Content -LiteralPath (Join-Path $pcRoot 'config\local.json') -Raw | ConvertFrom-Json
$pcNode = (Get-Command node.exe).Source
if($pcSettings.chatgptMode -eq 'remote-commander' -and (Test-Path -LiteralPath "$env:USERPROFILE\.desktop-commander-device\device.json")) {
    $pcRemotePath=Join-Path $pcRoot 'runtime\node_modules\@wonderwhy-er\desktop-commander\dist\index.js'
    $pcRemoteRunning=Get-CimInstance Win32_Process -Filter "name='node.exe'" | Where-Object { $_.CommandLine -like '*desktop-commander*remote*' }
    if(-not $pcRemoteRunning) { Start-Process -FilePath $pcNode -ArgumentList ('"'+$pcRemotePath+'" remote --disable-no-sleep') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $pcRoot 'logs\remote-commander.log') -RedirectStandardError (Join-Path $pcRoot 'logs\remote-commander-error.log') }
}
# Modo ChatGPT remoto: no iniciar Ollama, modelos ni OpenCode.
$pcRunning = $false
try { $pcRunning = (Invoke-RestMethod 'http://127.0.0.1:47821/health' -TimeoutSec 2).app -eq 'PC Agent' } catch {}
if (-not $pcRunning) {
    $env:PC_AGENT_HOME = $pcRoot
    Start-Process -FilePath $pcNode -ArgumentList ('"' + (Join-Path $pcRoot 'app\server.cjs') + '"') -WorkingDirectory $pcRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $pcRoot 'logs\server.log') -RedirectStandardError (Join-Path $pcRoot 'logs\server-error.log')
    for ($pcAttempt=0; $pcAttempt -lt 60; $pcAttempt++) {
        Start-Sleep -Milliseconds 500
        try { if ((Invoke-RestMethod 'http://127.0.0.1:47821/health' -TimeoutSec 1).ok) { $pcRunning=$true; break } } catch {}
    }
    if (-not $pcRunning) { throw 'PC Agent no arrancó. Revisa los registros de la instalación.' }
}
$pcUrl='http://127.0.0.1:47821/connect/'+$pcSettings.uiToken
$pcEdge=Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'
if(Test-Path -LiteralPath $pcEdge) { Start-Process -FilePath $pcEdge -ArgumentList ('--app="'+$pcUrl+'"') } else { Start-Process $pcUrl }

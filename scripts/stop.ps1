# Stop only the PC Agent app tree. The pre-existing Ollama service and the
# separately paired Remote Desktop Commander connection are left running.
$pcRoot=if($env:PC_AGENT_HOME){$env:PC_AGENT_HOME}else{Join-Path $env:LOCALAPPDATA 'PC-Agent'}
$pcProcesses=Get-CimInstance Win32_Process
$pcServers=$pcProcesses | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like ('*'+(Join-Path $pcRoot 'app\server.cjs')+'*') }
foreach($pcServer in $pcServers){
    $pcOwnedIds=[System.Collections.Generic.List[int]]::new()
    $pcOwnedIds.Add([int]$pcServer.ProcessId)
    for($pcIndex=0;$pcIndex -lt $pcOwnedIds.Count;$pcIndex++){
        foreach($pcChild in ($pcProcesses|Where-Object ParentProcessId -eq $pcOwnedIds[$pcIndex])){$pcOwnedIds.Add([int]$pcChild.ProcessId)}
    }
    for($pcIndex=$pcOwnedIds.Count-1;$pcIndex -ge 0;$pcIndex--){Stop-Process -Id $pcOwnedIds[$pcIndex] -ErrorAction SilentlyContinue}
}
Write-Output 'Servicios de PC Agent detenidos. El historial se conserva.'

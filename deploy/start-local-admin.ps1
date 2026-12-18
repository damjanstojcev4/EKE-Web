# Run from PowerShell as the local Windows user who provisioned this database.
[CmdletBinding()]
param([switch]$RevealOnce)
$ErrorActionPreference = 'Stop'
$backend = (Resolve-Path "$PSScriptRoot/../Backend/ece-website").Path
$frontend = (Resolve-Path "$PSScriptRoot/../Frontend/ece-website").Path
$credential = Join-Path $backend 'data/first-login.dpapi'
if ($RevealOnce) {
    if (!(Test-Path -LiteralPath $credential)) { throw 'No pending local credential.' }
    $secure = Get-Content -LiteralPath $credential -Raw | ForEach-Object { ConvertTo-SecureString ($_.Trim()) }
    $plain = [System.Net.NetworkCredential]::new('', $secure).Password
    [Console]::WriteLine($plain)
    Remove-Item -LiteralPath $credential
    return
}
$jar = Join-Path $backend 'target/ece-website-0.0.1-SNAPSHOT.jar'
if (!(Test-Path $jar) -or !(Test-Path "$frontend/out/login/index.html")) { throw 'Build both applications first.' }
function Start-LocalService($command, $arguments, $directory, $settings) {
    $info = [Diagnostics.ProcessStartInfo]::new($command)
    $info.WorkingDirectory = $directory
    $info.UseShellExecute = $false
    $info.CreateNoWindow = $true
    $info.Arguments = ($arguments | ForEach-Object { '"' + $_ + '"' }) -join ' '
    foreach ($item in $settings.GetEnumerator()) { $info.EnvironmentVariables[$item.Key] = $item.Value }
    return [Diagnostics.Process]::Start($info)
}
$api = $null
$web = $null
try {
    $key = [byte[]]::new(48)
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($key)
    $api = Start-LocalService 'java' @('-jar',$jar) $backend @{
        SERVER_ADDRESS='127.0.0.1'
        SERVER_PORT='18081'
        APP_JWT_SECRET=[Convert]::ToBase64String($key)
        APP_AUTH_COOKIE_SECURE='false'
        SPRING_DATASOURCE_URL='jdbc:h2:file:./data/mydb;IFEXISTS=TRUE'
        SPRING_DATASOURCE_USERNAME='sa'
        SPRING_DATASOURCE_PASSWORD=''
        SPRING_JPA_HIBERNATE_DDL_AUTO='validate'
    }
    for ($i=0; $i -lt 90; $i++) {
        if ($api.HasExited) { throw 'Local API failed to start. Check the database and port 18081.' }
        Start-Sleep -Seconds 1
        try {
            $null = Invoke-RestMethod 'http://127.0.0.1:18081/api/auth/csrf' -TimeoutSec 2
            break
        } catch { if ($i -eq 89) { throw } }
    }
    $web = Start-LocalService 'node' @('scripts/serve.mjs') $frontend @{
        PORT='3100'
        API_PROXY_TARGET='http://127.0.0.1:18081'
    }
    Start-Sleep -Seconds 1
    if ($api.HasExited -or $web.HasExited) { throw 'Check local ports 18081 and 3100.' }
    Write-Host 'Open http://127.0.0.1:3100/login/ and press Ctrl+C here when finished.'
    while (!$api.HasExited -and !$web.HasExited) { Start-Sleep -Seconds 1 }
} finally {
    foreach ($process in @($web,$api)) {
        if ($process -and !$process.HasExited) { $process.Kill(); $process.WaitForExit() }
    }
}

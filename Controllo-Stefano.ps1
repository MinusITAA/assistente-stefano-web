# Raccolta locale facoltativa. Nessun invio, nessuna modifica alle impostazioni.
$ErrorActionPreference = 'Stop'
if ((Read-Host 'Sei autorizzato a verificare Defender, firewall e registro di sistema di questo PC? Scrivi SI') -ne 'SI') { return }
$now = Get-Date
$data = [ordered]@{
    schema = 'stefano-pc-1'
    at = $now.ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
    realtime = $null
    signatureDays = $null
    firewall = $null
    critical = $null
    errors = $null
}
try {
    $status = Get-MpComputerStatus
    $data.realtime = $status.RealTimeProtectionEnabled
    $data.signatureDays = $status.AntivirusSignatureAge
} catch { Write-Warning 'Stato Defender non disponibile.' }
try {
    $profiles = @(Get-NetFirewallProfile -PolicyStore ActiveStore)
    if ($profiles.Count -eq 3) {
        $data.firewall = @($profiles | Where-Object { $_.Enabled -eq 'True' }).Count
    }
} catch { Write-Warning 'Profili firewall non disponibili.' }
try {
    $events = @(Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2; StartTime=$now.AddHours(-24); EndTime=$now} -MaxEvents 1001)
    if ($events.Count -le 1000) {
        $data.critical = @($events | Where-Object { $_.Level -eq 1 }).Count
        $data.errors = $events.Count - $data.critical
    } else { Write-Warning 'Oltre mille eventi, controlla il registro manualmente.' }
} catch {
    if ($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*') {
        $data.critical = 0
        $data.errors = 0
    } else { Write-Warning 'Registro di sistema non disponibile.' }
}
$path = Join-Path $PSScriptRoot ('stefano-' + $now.ToString('yyyyMMdd-HHmmss') + '.json')
$data | ConvertTo-Json | Out-File -LiteralPath $path -Encoding ascii -NoClobber
Write-Host "Apri Cybersecurity Agent, scegli Controllo PC e seleziona $path"
Read-Host 'Premi Invio per chiudere' | Out-Null

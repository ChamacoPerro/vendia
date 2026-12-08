Write-Host "====================================================================" -ForegroundColor Cyan
Write-Host "   INICIANDO VENDIA (SOA + NUBE + INTELIGENCIA ARTIFICIAL)" -ForegroundColor Yellow
Write-Host "====================================================================" -ForegroundColor Cyan
Set-Location $PSScriptRoot
$env:NODE_OPTIONS = "--dns-result-order=ipv4first"
npm start

# Quick verification that the app is serving the latest build
# Run: .\verify-changes.ps1

$base = "http://localhost"
Write-Host "Checking $base ..." -ForegroundColor Cyan

try {
    $html = (Invoke-WebRequest -Uri $base -UseBasicParsing -TimeoutSec 5).Content
    $jsUrl = if ($html -match 'src="(/assets/index-[^"]+\.js)"') { $Matches[1] } else { $null }
    if (-not $jsUrl) { Write-Host "Could not find JS bundle in HTML" -ForegroundColor Red; exit 1 }

    $js = (Invoke-WebRequest -Uri "$base$jsUrl" -UseBasicParsing -TimeoutSec 15).Content
    $hasDataBuild = $js.Contains('dotflow-tron-cache')
    $hasConsoleMsg = $js.Contains('latest build')
    $hasDotFlow = $js.Contains('DotFlow')

    Write-Host ""
    if ($hasDataBuild) { Write-Host "[OK] data-build=dotflow-tron-cache is in the bundle" -ForegroundColor Green }
    else { Write-Host "[--] data-build not found" -ForegroundColor Yellow }
    if ($hasConsoleMsg) { Write-Host "[OK] Console message 'latest build' is in the bundle" -ForegroundColor Green }
    else { Write-Host "[--] Console message not found" -ForegroundColor Yellow }
    if ($hasDotFlow) { Write-Host "[OK] DotFlow loader code is in the bundle" -ForegroundColor Green }
    else { Write-Host "[--] DotFlow not found" -ForegroundColor Yellow }

    Write-Host ""
    if ($hasDataBuild -and $hasConsoleMsg -and $hasDotFlow) {
        Write-Host "All changes are present. Open http://localhost and press Ctrl+Shift+R (hard refresh)." -ForegroundColor Green
        Write-Host "Then F12 -> Console to see the green 'latest build' message." -ForegroundColor Cyan
    } else {
        Write-Host "Some markers missing - try: docker-compose up -d --force-recreate frontend" -ForegroundColor Yellow
    }
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
    Write-Host "Is the app running? Start with: docker-compose up -d" -ForegroundColor Yellow
}

# Check backend APIs (run with backend up: docker-compose up -d, or backend on port 8000)
# Usage: .\scripts\check-apis.ps1
# If using Docker with Nginx: base = "http://localhost" (port 80, /api prefix)
# If backend only: base = "http://localhost:8000/api"

$base = if ($env:UGMS_API_BASE) { $env:UGMS_API_BASE } else { "http://localhost/api" }
$timeout = 8

function Test-Endpoint {
    param([string]$Name, [string]$Method, [string]$Path, [hashtable]$Headers = @{})
    $url = "$base$Path"
    try {
        $params = @{ Uri = $url; Method = $Method; TimeoutSec = $timeout; UseBasicParsing = $true }
        if ($Headers.Count -gt 0) { $params.Headers = $Headers }
        $r = Invoke-WebRequest @params
        Write-Host "[OK] $Name" -ForegroundColor Green
        return $true
    } catch {
        $code = $_.Exception.Response?.StatusCode?.value__
        Write-Host "[--] $Name ($code)" -ForegroundColor Yellow
        return $false
    }
}

Write-Host "`nChecking APIs at base: $base`n" -ForegroundColor Cyan

# Health (no auth)
Test-Endpoint -Name "Health" -Method Get -Path "/health"

# Data (backend internal)
Test-Endpoint -Name "Data status" -Method Get -Path "/data/status"
Test-Endpoint -Name "City list" -Method Get -Path "/city/list"

# These may 502 if backend is busy or DB not ready
Test-Endpoint -Name "Models overview" -Method Get -Path "/models/overview"
Test-Endpoint -Name "AI system-state" -Method Get -Path "/ai/system-state"

Write-Host "`nDone. 502/504 often means backend is starting or busy; retry in a minute.`n" -ForegroundColor Cyan

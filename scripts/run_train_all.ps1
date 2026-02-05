# Run all model training (TFT, GNN, Autoencoder, ARIMA). LSTM skipped by default.
# Requires: MongoDB running with data (see docs/TRAINING_REQUIREMENTS.md)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $projectRoot

# Use Python 3.12 if installed via winget
$py = $null
if (Test-Path "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe") {
    $py = "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
    $py = "python"
} else {
    Write-Host "Python not found. Install from https://www.python.org or: winget install Python.Python.3.12"
    exit 1
}

$env:TRAIN_SKIP_LSTM = "1"
Write-Host "Starting training (TFT -> GNN -> Autoencoder -> ARIMA). LSTM skipped."
& $py -m src.models.train_all
exit $LASTEXITCODE

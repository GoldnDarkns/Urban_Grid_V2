# Push to GitHub - Urban Grid V2
# Run this script after installing Git

Write-Host "=== Urban Grid Management System - Push to GitHub ===" -ForegroundColor Cyan
Write-Host ""

# Check if git is available
try {
    $gitVersion = git --version
    Write-Host "Git found: $gitVersion" -ForegroundColor Green
} catch {
    Write-Host "ERROR: Git is not installed or not in PATH!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install Git from: https://git-scm.com/download/win" -ForegroundColor Yellow
    Write-Host "After installation, restart PowerShell and run this script again." -ForegroundColor Yellow
    exit 1
}

# Initialize git if needed
if (-not (Test-Path ".git")) {
    Write-Host "Initializing Git repository..." -ForegroundColor Cyan
    git init
    git branch -M main
}

# Configure git if not already
$userName = git config user.name
$userEmail = git config user.email
if (-not $userName -or -not $userEmail) {
    Write-Host ""
    Write-Host "Git user not configured. Please enter your details:" -ForegroundColor Yellow
    $name = Read-Host "Your name"
    $email = Read-Host "Your email"
    git config user.name "$name"
    git config user.email "$email"
}

# Add remote
$remoteUrl = "https://github.com/GoldnDarkns/Urban_Grid_V2.git"
$existingRemote = git remote get-url origin 2>$null
if ($existingRemote) {
    Write-Host "Updating remote origin to: $remoteUrl" -ForegroundColor Cyan
    git remote set-url origin $remoteUrl
} else {
    Write-Host "Adding remote origin: $remoteUrl" -ForegroundColor Cyan
    git remote add origin $remoteUrl
}

# Stage all files
Write-Host ""
Write-Host "Staging all files..." -ForegroundColor Cyan
git add -A

# Show status
Write-Host ""
Write-Host "Files to be committed:" -ForegroundColor Yellow
git status --short | Select-Object -First 30
$totalFiles = (git status --short).Count
if ($totalFiles -gt 30) {
    Write-Host "... and $($totalFiles - 30) more files" -ForegroundColor Gray
}

# Commit
Write-Host ""
Write-Host "Creating commit..." -ForegroundColor Cyan
$commitMessage = @"
feat: Complete urban grid management system

- Authentication system with face recognition login
- Admin dashboard for user management  
- AI voice input for scenario console
- LLM integration with OpenRouter API
- Role-based access control
- Beautiful animated UI with glassmorphism effects
- Animated background paths
- Navbar dropdown overflow fix
- Three.js conflict resolution
"@

git commit -m $commitMessage

# Push
Write-Host ""
Write-Host "Pushing to GitHub..." -ForegroundColor Cyan
Write-Host "You may be prompted for GitHub credentials." -ForegroundColor Yellow
Write-Host ""

git push -u origin main --force

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "SUCCESS! Pushed to GitHub!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Repository: https://github.com/GoldnDarkns/Urban_Grid_V2" -ForegroundColor Cyan
} else {
    Write-Host ""
    Write-Host "Push failed. Try these steps:" -ForegroundColor Red
    Write-Host "1. Make sure you have access to the repository" -ForegroundColor Yellow
    Write-Host "2. Try: git push -u origin main --force" -ForegroundColor Yellow
    Write-Host "3. Or use GitHub Desktop to push" -ForegroundColor Yellow
}

<#
.SYNOPSIS
Publishes this project to a new GitHub repository and prepares GitHub Pages.

.DESCRIPTION
Fills in the YOUR_GITHUB_USERNAME placeholder in the docs and store files, creates the local
repository (if needed), makes the initial commit and pushes to
https://github.com/<GitHubUser>/<Repo>. If the GitHub CLI (gh) is installed and signed in, the
repository is created for you; otherwise create it first at https://github.com/new (public,
without a README, .gitignore or licence) and run the script again.

.EXAMPLE
.\tools\publish-github.ps1 -GitHubUser scott
#>
param(
    [Parameter(Mandatory = $true)][string]$GitHubUser,
    [string]$Repo = "justwatch-scenesource-seerr",
    [string]$Email = "",
    [switch]$SkipPush
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Find-Git {
    $cmd = Get-Command git -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    foreach ($candidate in @("C:\Program Files\Git\cmd\git.exe", "C:\Program Files (x86)\Git\cmd\git.exe", "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe")) {
        if (Test-Path $candidate) { return $candidate }
    }
    throw "Git was not found. Install it with:  winget install --id Git.Git -e  (then open a new terminal)"
}

$gitExe = Find-Git

function Invoke-Git {
    & $gitExe @args
    if ($LASTEXITCODE -ne 0) { throw "git $($args -join ' ') failed with exit code $LASTEXITCODE" }
}

function Test-GhLoggedIn {
    $gh = Get-Command gh -ErrorAction SilentlyContinue
    if (-not $gh) { return $null }
    & $gh.Source auth status *> $null
    if ($LASTEXITCODE -ne 0) { return $null }
    return $gh.Source
}

# 1. Fill in the placeholder links now that the user name is known.
$placeholderFiles = @(
    "README.md",
    "GITHUB.md",
    "docs/index.html",
    "store/PUBLISHING.md",
    "store/chrome/listing.md",
    "store/firefox/listing.md"
)
foreach ($file in $placeholderFiles) {
    if (-not (Test-Path $file)) { continue }
    $path = (Resolve-Path $file).Path
    $text = [System.IO.File]::ReadAllText($path)
    if ($text.Contains("YOUR_GITHUB_USERNAME")) {
        [System.IO.File]::WriteAllText($path, $text.Replace("YOUR_GITHUB_USERNAME", $GitHubUser), $utf8)
        Write-Host "Updated $file"
    }
}

# 2. Initialise the local repository if needed.
if (-not (Test-Path ".git")) {
    Invoke-Git init -b main
}

# 3. Make sure the repository has a commit identity (local to this repository only).
$name = & $gitExe config user.name 2>$null
$userEmail = & $gitExe config user.email 2>$null
if (-not $userEmail) {
    if (-not $name) { Invoke-Git config user.name $GitHubUser }
    if (-not $Email) { $Email = "$GitHubUser@users.noreply.github.com" }
    Invoke-Git config user.email $Email
}

# 4. Commit everything that changed.
Invoke-Git add -A
$pending = & $gitExe status --porcelain
if ($pending) {
    Invoke-Git commit -m "JustWatch & SceneSource Add to Seerr v0.3.0"
} else {
    Write-Host "No changes to commit."
}

if ($SkipPush) {
    Write-Host "Committed locally; skipping push (-SkipPush)."
    return
}

# 5. Point at GitHub and push. GitHub CLI creates the repository when available.
$remoteUrl = "https://github.com/$GitHubUser/$Repo.git"
$needPush = $true
$origin = & $gitExe remote get-url origin 2>$null
if (-not $origin) {
    $ghExe = Test-GhLoggedIn
    if ($ghExe) {
        & $ghExe repo view "$GitHubUser/$Repo" *> $null
        if ($LASTEXITCODE -ne 0) {
            Write-Host "Creating https://github.com/$GitHubUser/$Repo ..."
            & $ghExe repo create "$GitHubUser/$Repo" --public --source . --remote origin --push
            if ($LASTEXITCODE -eq 0) { $needPush = $false }
        }
    }
    if (-not (& $gitExe remote get-url origin 2>$null)) {
        Invoke-Git remote add origin $remoteUrl
    }
}

if ($needPush) {
    try {
        Invoke-Git push -u origin main
    } catch {
        Write-Host ""
        Write-Host "Could not push to $remoteUrl."
        Write-Host "Create the repository first at https://github.com/new (name: $Repo, Public, no README/.gitignore/licence), then run:"
        Write-Host "    git push -u origin main"
        exit 1
    }
}

Write-Host ""
Write-Host "Pushed to https://github.com/$GitHubUser/$Repo"
Write-Host "Turn on GitHub Pages:"
Write-Host "  1. Open https://github.com/$GitHubUser/$Repo/settings/pages"
Write-Host "  2. Source: 'Deploy from a branch' -> Branch: main, folder: /docs -> Save"
Write-Host "  3. After a minute the site is at https://$GitHubUser.github.io/$Repo/"
Write-Host "     Privacy policy URL for the stores: https://$GitHubUser.github.io/$Repo/privacy-policy.html"

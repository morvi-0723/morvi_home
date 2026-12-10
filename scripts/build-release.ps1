<#
.SYNOPSIS
    Builds the homepage downloads in downloads\ from one commit of the morvi app repository: morvi-setup-<version>.exe, morvi-windows.zip,
    release.js, the built-in skills (skills\<name>.zip, skills\index.json) and the skills guide
    (docs\skills-guide.html).

.DESCRIPTION
    AppPilot is the development codename of morvi; release.js keeps it as "codename".
    1. Packs the app files of a commit of the app repository (-AppRepo; default: master) into morvi-windows.zip
       with git archive: apppilot, requirements.txt, setup.ps1, run.bat, README.md, docs (the files
       tools\install_local.ps1 installs), CHANGELOG.md (from 0.2.0 on) and pyproject.toml, at the root
       of the ZIP.
       Uncommitted changes are not packed.
       Users extract the ZIP and start the app with run.bat; the first run creates .venv with setup.ps1.
    2. Runs build_skills.py (Python 3.11 or later) on that ZIP: every built-in skill of the commit as
       skills\<name>.zip, written by apppilot.skills.export_skill (the .zip that the app's skills page exports and
       imports) and checked with its import preview, skills\<name>\SKILL.md, the template, skills\index.json (the
       list the page reads, with the version and commit) and docs\skills-guide.html (the skills guide of the
       commit's docs folder, its links made to work on the site). Only built-in skills are published, never the
       PC's own ones.
    3. Builds the installer of the commit, morvi-setup-<version>.exe, with tools\build_installer.ps1 -FromCommit: the
       commit's app, its installer folder and its design folder, with a bundled Python (the user's PC needs no Python).
       A commit without an installer (installer\morvi.iss), or -NoInstaller, publishes the ZIP only.
    4. Writes release.js, which sets window.MORVI_RELEASE (version, commit, size and SHA-256 of the ZIP, and "setup":
       the file, size and SHA-256 of the installer) for index.html. The files are relative to index.html.
       The version is the commit's apppilot/VERSION (tools\release.py bumps it); commits before 0.2.0 have it in
       pyproject.toml.
    The ZIP, the skills and the installer are built into temporary files and folders first, so a failed run keeps
    the previous downloads.

.PARAMETER Commit
    The commit to pack. Default: master.

.PARAMETER OutDir
    The folder for the downloads; made if missing. Default: downloads\ of this repository.

.PARAMETER Python
    The Python for build_skills.py. Default: the app repository's .venv, else the py launcher (py -3), else python.

.PARAMETER NoInstaller
    Publish the ZIP only: no installer build, no "setup" in release.js (the page then offers the ZIP).

.PARAMETER InstallerScript
    The installer build script, called with -Commit <sha> -FromCommit -OutDir <folder>; it must make
    morvi-setup-<version>.exe there. Default: tools\build_installer.ps1 of the app repository.

.EXAMPLE
    powershell -NoProfile -ExecutionPolicy Bypass -File scripts\build-release.ps1 -AppRepo D:\dev\pc_app_control
#>
param(
    [string]$Commit = 'master',
    [string]$OutDir = (Join-Path $PSScriptRoot '..\downloads'),
    [string]$Python = '',
    [switch]$NoInstaller,
    [string]$InstallerScript = '',
    [string]$AppRepo = ''
)
$ErrorActionPreference = 'Stop'

$repo = if ($AppRepo) { $AppRepo } elseif ($env:MORVI_APP_REPO) { $env:MORVI_APP_REPO } else { Join-Path $PSScriptRoot '..\..\pc_app_control' }
$repo = git -C $repo rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0 -or -not $repo) { throw "No morvi app repository found. Pass -AppRepo <folder> or set MORVI_APP_REPO." }

$full = git -C $repo rev-parse --verify --quiet "$Commit^{commit}"
if ($LASTEXITCODE -ne 0 -or -not $full) { throw "Unknown commit: $Commit" }
$short = $full.Substring(0, 7)
$date = git -C $repo log -1 --format=%cs $full --
if ($LASTEXITCODE -ne 0 -or $date -notmatch '^\d{4}-\d{2}-\d{2}$') { throw "Could not read the date of commit $short." }

function Read-Blob([string]$Path) {
    # The file's text at the commit; $null if the commit has no such file (git ls-tree then prints nothing).
    if (-not (git -C $repo ls-tree --name-only $full -- $Path)) { return $null }
    $text = (git -C $repo show "${full}:$Path") -join "`n"
    if ($LASTEXITCODE -ne 0) { throw "Could not read $Path of commit $short." }
    return $text
}

function Find-Python {
    # build_skills.py needs Python 3.11 or later (standard library only): -Python, the repository's .venv, py, python.
    if ($Python) { return , @($Python) }
    $venv = Join-Path $repo '.venv\Scripts\python.exe'
    if (Test-Path -LiteralPath $venv) { return , @($venv) }
    if (Get-Command py -ErrorAction SilentlyContinue) { return , @('py', '-3') }
    if (Get-Command python -ErrorAction SilentlyContinue) { return , @('python') }
    throw 'No Python for the skill downloads: install Python 3.11 or later, or pass -Python <python.exe>.'
}

function Get-Sha256([string]$Path) {
    # .NET, not Get-FileHash: Windows PowerShell started with PowerShell 7's module path (from a pwsh session or a
    # program it started) has no Get-FileHash.
    $stream = [System.IO.File]::OpenRead($Path)
    try {
        $hash = [System.Security.Cryptography.SHA256]::Create().ComputeHash($stream)
        return ([System.BitConverter]::ToString($hash) -replace '-', '').ToLowerInvariant()
    } finally { $stream.Dispose() }
}

# The version: apppilot/VERSION (from 0.2.0 on), else the version in pyproject.toml (older commits).
$version = Read-Blob 'apppilot/VERSION'
if ($null -ne $version) {
    $version = $version.Trim()
} else {
    $toml = Read-Blob 'pyproject.toml'
    if ($null -eq $toml) { throw "Commit $short has neither apppilot/VERSION nor pyproject.toml." }
    $version = if ($toml -match '(?m)^version\s*=\s*"([^"]+)"') { $Matches[1] } else { '' }
}
if ($version -notmatch '^\d+\.\d+\.\d+') { throw "No version in commit $short (apppilot/VERSION or pyproject.toml)." }

$OutDir = [System.IO.Path]::GetFullPath($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutDir))
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$zip = Join-Path $OutDir 'morvi-windows.zip'
$tmp = Join-Path $OutDir "morvi-windows.zip.$PID.tmp"
$stage = Join-Path $OutDir "skills-build.$PID.tmp"
$setupStage = Join-Path $OutDir "setup-build.$PID.tmp"
$setupName = "morvi-setup-$version.exe"
$builtAt = [DateTimeOffset]::Now.ToString("yyyy-MM-dd'T'HH:mm:sszzz", [Globalization.CultureInfo]::InvariantCulture)
$paths = @('apppilot', 'requirements.txt', 'setup.ps1', 'run.bat', 'README.md', 'docs', 'pyproject.toml')
if (git -C $repo ls-tree --name-only $full -- CHANGELOG.md) { $paths += 'CHANGELOG.md' }  # from 0.2.0 on
# The installer: from the first commit with installer\morvi.iss on, unless -NoInstaller.
$withSetup = (-not $NoInstaller) -and [bool](git -C $repo ls-tree --name-only $full -- installer/morvi.iss)
if (-not $NoInstaller -and -not $withSetup) { Write-Warning "Commit $short has no installer (installer\morvi.iss): the ZIP only." }
if (-not $InstallerScript) { $InstallerScript = Join-Path $repo 'tools\build_installer.ps1' }
try {
    git -C $repo archive --format=zip -o $tmp $full @paths
    if ($LASTEXITCODE -ne 0) { throw 'git archive failed.' }

    # The skills and their guide from the ZIP itself: the same commit as the app.
    $py = Find-Python
    $pyArgs = @($py | Select-Object -Skip 1)
    & $py[0] @pyArgs (Join-Path $PSScriptRoot 'build_skills.py') --app-zip $tmp --out $stage --version $version `
        --commit $short --commit-full $full --commit-date $date --built-at $builtAt
    if ($LASTEXITCODE -ne 0) { throw "build_skills.py failed (exit code $LASTEXITCODE)." }

    # The installer of the same commit (its app, installer and design folders), into the temporary folder.
    if ($withSetup) {
        & $InstallerScript -Commit $full -FromCommit -OutDir $setupStage
        if ($LASTEXITCODE -ne 0) { throw "The installer build failed (exit code $LASTEXITCODE)." }
        if (-not (Test-Path -LiteralPath (Join-Path $setupStage $setupName))) { throw "The installer build made no $setupName." }
    }

    # Everything is built: replace the previous downloads.
    Move-Item -LiteralPath $tmp -Destination $zip -Force
    foreach ($sub in 'skills', 'docs') {
        $dst = Join-Path $OutDir $sub
        if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
        $built = Join-Path $stage $sub
        if (Test-Path -LiteralPath $built) { Move-Item -LiteralPath $built -Destination $dst }
    }
    Get-ChildItem -LiteralPath $OutDir -Filter 'morvi-setup-*.exe' -File | Remove-Item -Force
    if ($withSetup) { Move-Item -LiteralPath (Join-Path $setupStage $setupName) -Destination (Join-Path $OutDir $setupName) }
} finally {
    if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Force }
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
    if (Test-Path -LiteralPath $setupStage) { Remove-Item -LiteralPath $setupStage -Recurse -Force }
}
$bytes = (Get-Item -LiteralPath $zip).Length
$sha256 = Get-Sha256 $zip

$release = [ordered]@{
    name       = 'morvi'
    codename   = 'AppPilot'
    version    = $version
    commit     = $short
    commitFull = $full
    commitDate = $date
    builtAt    = $builtAt
    file       = 'downloads/morvi-windows.zip'
    bytes      = $bytes
    sha256     = $sha256
}
$setupNote = 'no installer'
if ($withSetup) {
    $exe = Join-Path $OutDir $setupName
    $release['setup'] = [ordered]@{
        file   = "downloads/$setupName"
        bytes  = (Get-Item -LiteralPath $exe).Length
        sha256 = Get-Sha256 $exe
    }
    $setupNote = "$exe ($($release.setup.bytes) bytes, sha256 $($release.setup.sha256))"
}
$fields = foreach ($key in $release.Keys) { '  "{0}": {1}' -f $key, (ConvertTo-Json -InputObject $release[$key] -Compress) }
$js = "// Generated by scripts/build-release.ps1. Do not edit.`nwindow.MORVI_RELEASE = {`n" + ($fields -join ",`n") + "`n};`n"
[System.IO.File]::WriteAllText((Join-Path $OutDir 'release.js'), $js, (New-Object System.Text.UTF8Encoding $false))

$skillCount = @(([System.IO.File]::ReadAllText((Join-Path $OutDir 'skills\index.json')) | ConvertFrom-Json).skills).Count
Write-Host "morvi $version ($short) -> $zip ($bytes bytes, sha256 $sha256); $skillCount skill(s) -> $(Join-Path $OutDir 'skills'); setup -> $setupNote"

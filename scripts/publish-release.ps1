<#
.SYNOPSIS
    Publishes the downloads of build-release.ps1 as the GitHub Release v<version> of morvi-0723/morvi_home. The release
    starts the Pages workflow (.github/workflows/pages.yml), which puts these files in the site's downloads/ folder.

.DESCRIPTION
    Uploads three assets to the release v<version> (the version of downloads\release.js):
      - morvi-setup-<version>.exe   the installer (when release.js names one)
      - morvi-windows.zip           the developer ZIP
      - site-downloads.zip          everything else of downloads\: release.js, skills\, docs\
    The release is made if missing; assets of the same name are replaced. The release points at the current commit
    of main on GitHub. Run build-release.ps1 first.
    The token: the environment variable GITHUB_TOKEN, else the GitHub sign-in that git keeps for morvi-0723.

.PARAMETER Downloads
    The downloads folder. Default: downloads\ of this repository.

.PARAMETER Repo
    The GitHub repository. Default: morvi-0723/morvi_home.

.PARAMETER Public
    Also upload the installer and the ZIP. Without -Public the release has only site-downloads.zip, and the
    installer and the ZIP of an earlier upload are removed. The site offers the program only with -Public and the
    repository variable MORVI_DOWNLOADS_OPEN=true.

.EXAMPLE
    powershell -NoProfile -ExecutionPolicy Bypass -File scripts\publish-release.ps1
#>
param(
    [string]$Downloads = (Join-Path $PSScriptRoot '..\downloads'),
    [string]$Repo = 'morvi-0723/morvi_home',
    [switch]$Public
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$Downloads = (Resolve-Path $Downloads).Path
$relJs = Join-Path $Downloads 'release.js'
if (-not (Test-Path $relJs)) { throw "No $relJs. Run scripts\build-release.ps1 first." }
$json = [regex]::Match((Get-Content $relJs -Raw), 'window\.MORVI_RELEASE = (\{.*\});', 'Singleline').Groups[1].Value
$rel = $json | ConvertFrom-Json
$tag = "v$($rel.version)"

$token = $env:GITHUB_TOKEN
if (-not $token) {
    $owner = $Repo.Split('/')[0]
    $fill = "protocol=https`nhost=github.com`nusername=$owner`n" | git credential fill 2>$null
    $token = ($fill | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
}
if (-not $token) { throw "No GitHub token. Set GITHUB_TOKEN or sign in to GitHub with git (git push)." }
$h = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' }
$api = "https://api.github.com/repos/$Repo"

function Invoke-Gh([string]$Method, [string]$Uri, $Body = $null) {
    for ($i = 1; ; $i++) {
        try {
            if ($null -ne $Body) { return Invoke-RestMethod -Method $Method -Uri $Uri -Headers $h -Body ($Body | ConvertTo-Json) -ContentType 'application/json' }
            return Invoke-RestMethod -Method $Method -Uri $Uri -Headers $h
        } catch {
            $code = $_.Exception.Response.StatusCode.value__
            if ($code -ge 500 -and $i -lt 5) { Start-Sleep -Seconds (3 * $i); continue }  # GitHub answers 503 at times
            throw
        }
    }
}

# The assets: the installer and the ZIP as they are, the rest in site-downloads.zip.
$assets = @()
$setup = if ($rel.PSObject.Properties.Name -contains 'setup') { $rel.setup.file } else { $null }
foreach ($f in @($rel.file, $setup) | Where-Object { $_ }) {
    $path = Join-Path $Downloads (Split-Path $f -Leaf)
    if (-not (Test-Path $path)) { throw "release.js names $f, but $path is missing." }
    $assets += $path
}
$bundle = Join-Path ([IO.Path]::GetTempPath()) 'site-downloads.zip'
Remove-Item $bundle -Force -ErrorAction SilentlyContinue
$skip = $assets | ForEach-Object { Split-Path $_ -Leaf }
# Entry names with '/': the workflow unpacks the bundle on Linux.
$zip = [IO.Compression.ZipFile]::Open($bundle, 'Create')
try {
    Get-ChildItem $Downloads -Force | Where-Object { $skip -notcontains $_.Name -and $_.Name -notlike '*.tmp*' } |
        ForEach-Object { if ($_.PSIsContainer) { Get-ChildItem $_.FullName -Recurse -File -Force } else { $_ } } |
        ForEach-Object {
            $entry = $_.FullName.Substring($Downloads.Length).TrimStart('\').Replace('\', '/')
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $entry) | Out-Null
        }
} finally { $zip.Dispose() }
if (-not $Public) { $assets = @() }
$assets += $bundle

$main = Invoke-Gh GET "$api/branches/main"
try { $release = Invoke-Gh GET "$api/releases/tags/$tag" }
catch {
    if ($_.Exception.Response.StatusCode.value__ -ne 404) { throw }
    $release = Invoke-Gh POST "$api/releases" @{
        tag_name = $tag; target_commitish = $main.commit.sha; name = "morvi $($rel.version)"
        body = "morvi $($rel.version) (app commit $($rel.commit), $($rel.commitDate)). Download it from the homepage."
        draft = $true
    }
}
foreach ($a in $release.assets) {
    $replace = $assets | Where-Object { (Split-Path $_ -Leaf) -eq $a.name }
    $hide = -not $Public -and ($a.name -like 'morvi-setup-*.exe' -or $a.name -eq 'morvi-windows.zip')
    if ($replace -or $hide) { Invoke-Gh DELETE "$api/releases/assets/$($a.id)" | Out-Null }
}
foreach ($path in $assets) {
    $name = Split-Path $path -Leaf
    $size = (Get-Item $path).Length
    Write-Host ("upload {0} ({1:N1} MB)" -f $name, ($size / 1MB))
    $uri = "https://uploads.github.com/repos/$Repo/releases/$($release.id)/assets?name=$([uri]::EscapeDataString($name))"
    Invoke-RestMethod -Method POST -Uri $uri -Headers $h -InFile $path -ContentType 'application/octet-stream' -TimeoutSec 1800 | Out-Null
}
Remove-Item $bundle -Force
# Publishing (not the draft) starts the Pages workflow. A release that was already published: run the workflow again.
if ($release.draft) {
    Invoke-Gh PATCH "$api/releases/$($release.id)" @{ draft = $false; make_latest = 'true' } | Out-Null
} else {
    Invoke-Gh POST "$api/actions/workflows/pages.yml/dispatches" @{ ref = 'main' } | Out-Null
}
Write-Host "Published $tag with $($assets.Count) asset(s). The Pages workflow deploys the site."

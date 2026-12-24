# Windows/PowerShell counterpart of verify-release.sh. Same read-only,
# offline checks; see scripts/verify-release.sh (or android/README.md) for the
# contract. No network calls; no secrets printed.
#
# Usage:
#   pwsh -File scripts/verify-release.ps1 [-Repo <dir>] [-Tag android-v<v>]
#        [-Version <v>] [-AllowUnsigned] [-AllowMissingChecksums] [-GpgVerify]
#
# Exit code 0 only if every check passes. Default repo:
# android/build/staging-deploy.
[CmdletBinding()]
param(
    [string]$Repo = "",
    [string]$Tag = "",
    [string]$Version = "",
    [switch]$AllowUnsigned,
    [switch]$AllowMissingChecksums,
    [switch]$GpgVerify,
    [string]$GpgBin = "gpg"
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$AndroidDir = Split-Path -Parent $ScriptDir
$GroupId = "io.github.jakeperalta7.uicomponents"

function Fail([string]$Message) {
    Write-Host "FAIL: $Message" -ForegroundColor Red
    exit 1
}
function Ok([string]$Message) {
    Write-Host "OK: $Message"
}

$propsPath = Join-Path $AndroidDir "gradle.properties"
if (-not (Test-Path $propsPath)) { Fail "missing $propsPath" }
$kitVersion = $null
foreach ($line in Get-Content $propsPath) {
    if ($line -match '^\s*kitVersion\s*=\s*(.*)$') {
        $kitVersion = $Matches[1].Trim()
        break
    }
}
if (-not $kitVersion) { Fail "kitVersion is not set in android/gradle.properties" }
if ($kitVersion -notmatch '^[0-9]+\.[0-9]+\.[0-9]+([.-][0-9A-Za-z.]+)?$') {
    Fail "kitVersion '$kitVersion' is not a release version"
}
Write-Host "Version (android/gradle.properties kitVersion): $kitVersion"
Ok "kitVersion is a release version"

if ($Version -and $Version -ne $kitVersion) {
    Fail "-Version '$Version' does not match android/gradle.properties kitVersion '$kitVersion'"
}
if ($Version) { Ok "-Version matches kitVersion" }

if ($Tag) {
    if ($Tag -notmatch '^android-v[0-9]+\.[0-9]+\.[0-9]+([.-][0-9A-Za-z.]+)?$') {
        Fail "tag '$Tag' must look like android-v<version> (web v* tags are a separate release stream)"
    }
    $tagVersion = $Tag.Substring("android-v".Length)
    if ($tagVersion -ne $kitVersion) {
        Fail "tag '$Tag' version '$tagVersion' does not match kitVersion '$kitVersion'"
    }
    Ok "tag $Tag matches kitVersion $kitVersion"
}

if (-not $Repo) { $Repo = Join-Path $AndroidDir "build\staging-deploy" }
if (-not (Test-Path $Repo -PathType Container)) {
    Fail "staging repository not found: $Repo (run the publishAllPublicationsToStagingDeployRepository tasks first)"
}
$Repo = (Resolve-Path $Repo).Path
Write-Host "Staging repository: $Repo"

$signedCount = 0
$unsignedMissing = 0
$checksumCount = 0
$checksumMissing = 0

function Check-Checksum([string]$File, [string]$Extension, [string]$Algorithm) {
    $sidecar = "$File.$Extension"
    if (-not (Test-Path $sidecar) -or ((Get-Item $sidecar).Length -eq 0)) {
        if ($AllowMissingChecksums) {
            $script:checksumMissing++
            return
        }
        Fail "missing checksum: $sidecar"
    }
    $expected = (Get-Content $sidecar -Raw).Trim().ToLowerInvariant()
    $actual = (Get-FileHash -Path $File -Algorithm $Algorithm).Hash.ToLowerInvariant()
    if ($expected -ne $actual) {
        Fail "checksum mismatch: $sidecar"
    }
    $script:checksumCount++
}

function Check-Artifact([string]$File, [string]$Label) {
    $asc = "$File.asc"
    if (-not (Test-Path $asc) -or ((Get-Item $asc).Length -eq 0)) {
        if ($AllowUnsigned) {
            $script:unsignedMissing++
            Write-Host "WARN: unsigned (allowed by -AllowUnsigned): $Label"
            return
        }
        Fail "missing signature: $asc"
    }
    $first = Get-Content $asc -TotalCount 1
    if ($first.Trim() -ne "-----BEGIN PGP SIGNATURE-----") {
        Fail "not an ASCII-armored PGP signature: $asc"
    }
    if ($GpgVerify) {
        $gpgCmd = Get-Command $GpgBin -ErrorAction SilentlyContinue
        if (-not $gpgCmd) { Fail "-GpgVerify requested but '$GpgBin' is not on PATH" }
        & $GpgBin --batch --verify $asc $File *> $null
        if ($LASTEXITCODE -ne 0) { Fail "gpg verification failed: $asc" }
    }
    $script:signedCount++
}

# Reject stale module/version directories from an earlier local publish.
$groupDir = Join-Path $Repo ($GroupId -replace '\.', '\')
if (-not (Test-Path $groupDir -PathType Container)) { Fail "missing group directory: $groupDir" }
foreach ($entry in @(Get-ChildItem -Path $groupDir -Force)) {
    if (-not $entry.PSIsContainer -or $entry.Name -notin @("tokens", "kit")) {
        Fail "unexpected entry in staging group directory: $($entry.FullName) (only tokens/kit are published)"
    }
}

foreach ($module in @("tokens", "kit")) {
    Write-Host "--- $module ---"
    $moduleDir = Join-Path $groupDir $module
    if (-not (Test-Path $moduleDir -PathType Container)) { Fail "missing module directory: $moduleDir" }
    $unexpectedVersion = @(Get-ChildItem -Path $moduleDir -Directory | Where-Object { $_.Name -ne $kitVersion })
    if ($unexpectedVersion.Count -gt 0) {
        Fail "$module staging has unexpected version directory: $($unexpectedVersion[0].FullName) (clean android/build/staging-deploy before changing kitVersion)"
    }
    $dir = Join-Path $moduleDir $kitVersion
    if (-not (Test-Path $dir -PathType Container)) { Fail "missing module directory: $dir" }

    $artifacts = @(
        "$module-$kitVersion.aar",
        "$module-$kitVersion.pom",
        "$module-$kitVersion.module",
        "$module-$kitVersion-sources.jar",
        "$module-$kitVersion-javadoc.jar"
    )
    foreach ($artifact in $artifacts) {
        $path = Join-Path $dir $artifact
        if (-not (Test-Path $path) -or ((Get-Item $path).Length -eq 0)) {
            Fail "missing or empty artifact: $path"
        }
        Check-Artifact $path $artifact
        Check-Checksum $path "md5" "MD5"
        Check-Checksum $path "sha1" "SHA1"
        Check-Checksum $path "sha256" "SHA256"
        Check-Checksum $path "sha512" "SHA512"
    }
    Ok "$module`: expected AAR, POM, .module, sources jar and javadoc jar present"
    if ($AllowUnsigned) {
        Ok "$module`: signatures checked where present (unsigned allowed)"
    } else {
        Ok "$module`: signed (.asc) for every artifact"
    }

    $pom = Get-Content (Join-Path $dir "$module-$kitVersion.pom") -Raw
    if ($pom -notmatch "<groupId>$([regex]::Escape($GroupId))</groupId>") { Fail "$module POM groupId is not $GroupId" }
    if ($pom -notmatch "<artifactId>$module</artifactId>") { Fail "$module POM artifactId is not $module" }
    if ($pom -notmatch "<version>$([regex]::Escape($kitVersion))</version>") { Fail "$module POM version is not $kitVersion" }
    if ($pom -notmatch "<packaging>aar</packaging>") { Fail "$module POM packaging is not aar" }
    $expectedName = if ($module -eq "tokens") { "ui-components Android tokens" } else { "ui-components Android kit" }
    if ($pom -notmatch "<name>$([regex]::Escape($expectedName))</name>") { Fail "$module POM name mismatch" }
    if ($pom -notmatch '(?s)<description>\s*[^<]+</description>') { Fail "$module POM description is missing" }
    if ($pom -notmatch '<url>https://github\.com/JakePeralta7/ui-components</url>') { Fail "$module POM project URL is missing" }
    if ($pom -notmatch '<name>MIT License</name>') { Fail "$module POM license is not MIT" }
    if ($pom -notmatch '<url>https://opensource\.org/license/mit</url>') { Fail "$module POM MIT license URL is missing" }
    if ($pom -notmatch '<id>JakePeralta7</id>') { Fail "$module POM developer id is missing" }
    if ($pom -notmatch '<name>Elad Levi</name>') { Fail "$module POM developer name is missing" }
    $scmMatch = [regex]::Match($pom, '(?s)<scm>(.*?)</scm>')
    if (-not $scmMatch.Success) { Fail "$module POM SCM block is missing" }
    $scm = $scmMatch.Groups[1].Value
    if ($scm -notmatch '<connection>scm:git:https://github\.com/JakePeralta7/ui-components\.git</connection>') { Fail "$module POM SCM connection is missing" }
    if ($scm -notmatch '<developerConnection>scm:git:ssh://git@github\.com/JakePeralta7/ui-components\.git</developerConnection>') { Fail "$module POM SCM developerConnection is missing" }
    if ($scm -notmatch '<url>https://github\.com/JakePeralta7/ui-components</url>') { Fail "$module POM SCM url is missing" }
    if ($scm -notmatch "<tag>android-v$([regex]::Escape($kitVersion))</tag>") { Fail "$module POM SCM tag is not android-v$kitVersion" }
    if ($pom -notmatch '<system>GitHub Issues</system>') { Fail "$module POM issueManagement is missing" }
    if ($pom -match 'compose-bom' -or $pom -match '<dependencyManagement>') { Fail "$module POM leaks the Compose BOM platform (compose-bom/dependencyManagement)" }
    $depsMatch = [regex]::Match($pom, '(?s)<dependencies>(.*?)</dependencies>')
    if (-not $depsMatch.Success) { Fail "$module POM has no dependencies" }
    $depCount = ([regex]::Matches($depsMatch.Groups[1].Value, '<dependency>')).Count
    $verCount = ([regex]::Matches($depsMatch.Groups[1].Value, '<version>')).Count
    if ($depCount -le 0) { Fail "$module POM has no dependencies" }
    if ($depCount -ne $verCount) { Fail "$module POM has a dependency without an explicit version" }
    if ($module -eq "kit") {
        $tokensPattern = '(?s)<groupId>io\.github\.jakeperalta7\.uicomponents</groupId>\s*<artifactId>tokens</artifactId>\s*<version>' + [regex]::Escape($kitVersion) + '</version>'
        if ($pom -notmatch $tokensPattern) {
            Fail "kit POM is missing the published tokens dependency ($GroupId`:tokens:$kitVersion)"
        }
        Ok "kit POM depends on ${GroupId}:tokens:$kitVersion"
    }
    Ok "$module POM metadata (coordinates, MIT license, SCM, developers, description)"

    $moduleJsonPath = Join-Path $dir "$module-$kitVersion.module"
    try {
        $moduleData = Get-Content $moduleJsonPath -Raw | ConvertFrom-Json
    } catch {
        Fail "$module .module is not valid JSON: $($_.Exception.Message)"
    }
    if (-not $moduleData.component) { Fail "$module .module has no component block" }
    if ($moduleData.component.group -ne $GroupId) { Fail "$module .module component group is wrong" }
    if ($moduleData.component.module -ne $module) { Fail "$module .module component module is wrong" }
    if ($moduleData.component.version -ne $kitVersion) { Fail "$module .module component version is wrong" }
    $variants = @($moduleData.variants)
    if ($variants.Count -eq 0) { Fail "$module .module has no variants" }
    foreach ($variant in $variants) {
        foreach ($depKey in @("dependencies", "dependencyConstraints")) {
            foreach ($dep in @($variant.$depKey)) {
                if ($null -eq $dep) { continue }
                if ($dep.module -eq "compose-bom") { Fail "$module .module leaks the Compose BOM dependency" }
                if ($dep.attributes) {
                    $category = $dep.attributes.PSObject.Properties['org.gradle.category']
                    if ($category -and $category.Value -eq "platform") {
                        Fail "$module .module leaks a platform dependency"
                    }
                }
            }
        }
    }
    Ok "$module Gradle Module Metadata (${GroupId}:$module`:$kitVersion)"
}

if ($AllowUnsigned) {
    Ok "unsigned artifacts allowed ($unsignedMissing artifact signature(s) absent)"
} else {
    Ok "all artifacts signed ($signedCount .asc signatures present)"
}
if ($AllowMissingChecksums) {
    Ok "checksum sidecars verified where present ($checksumCount verified; $checksumMissing sidecars absent, allowed)"
} else {
    Ok "checksum sidecars verified ($checksumCount checksum files match artifacts)"
}

$secretPattern = '-----BEGIN PGP PRIVATE KEY BLOCK-----|-----BEGIN PRIVATE KEY-----|ORG_GRADLE_PROJECT_|CENTRAL_PORTAL_TOKEN|CENTRAL_PORTAL_USERNAME|signingPassword\s*='
$secretFiles = Get-ChildItem -Path $Repo -Recurse -File | Where-Object {
    $_.Name -like '.env' -or $_.Name -like '.env.*' -or $_.Name -like '*.key' -or $_.Name -like '*.pem' -or
    ($_.Extension -notin @('.jar', '.aar', '.zip') -and
        (Select-String -Path $_.FullName -Pattern $secretPattern -Quiet -ErrorAction SilentlyContinue))
}
if ($secretFiles) {
    Fail "potential secret/private-key material found in $Repo`: $($secretFiles.FullName -join ' ')"
}
Ok "no private keys, credentials or .env files in staged repository"

if ($GpgVerify) {
    Write-Host "GPG verification (-GpgVerify): $signedCount signature(s) verified with $GpgBin"
}
Write-Host "PASS: release verification for ${GroupId}:{tokens,kit}:$kitVersion at $Repo"
exit 0

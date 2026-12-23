param(
    [switch]$Quiet
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Web

$root = Split-Path -Parent $PSScriptRoot
$errors = New-Object System.Collections.Generic.List[string]
$warnings = New-Object System.Collections.Generic.List[string]
$checks = 0

function Add-Check {
    param([bool]$Condition, [string]$Message)
    $script:checks++
    if (-not $Condition) { $script:errors.Add($Message) }
}

function Resolve-LocalPath {
    param([System.IO.FileInfo]$SourceFile, [string]$Link)
    $clean = $Link.Split('#')[0].Split('?')[0]
    $clean = [System.Web.HttpUtility]::UrlDecode($clean)
    if ($clean.StartsWith('/')) { return [System.IO.Path]::GetFullPath((Join-Path $root $clean.Substring(1))) }
    return [System.IO.Path]::GetFullPath((Join-Path $SourceFile.DirectoryName $clean))
}

# Global local-link, anchor, duplicate-ID, and target-blank checks.
# content/ holds article fragments that build-blog.mjs assembles into blog/, so their relative
# links resolve from blog/ and not from where the fragment sits. artifacts/, extra/ and
# internal/ are local working folders. None of them is deployed, so none is a page.
$notPages = '^\\(content|artifacts|extra|internal|node_modules|\.git)\\'
$htmlFiles = Get-ChildItem -Path $root -Filter "*.html" -Recurse | Where-Object { $_.FullName.Substring($root.Length) -notmatch $notPages }
foreach ($file in $htmlFiles) {
    $raw = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
    $content = [regex]::Replace($raw, '<!--.*?-->', '', [System.Text.RegularExpressions.RegexOptions]::Singleline)
    $relative = $file.FullName.Substring($root.Length).TrimStart('\')

    $ids = [regex]::Matches($content, '\sid="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }
    $duplicates = $ids | Group-Object | Where-Object { $_.Count -gt 1 }
    Add-Check ($duplicates.Count -eq 0) "$relative contains duplicate IDs: $($duplicates.Name -join ', ')"

    foreach ($match in [regex]::Matches($content, '(?:href|src)="([^"]+)"')) {
        $link = $match.Groups[1].Value
        # /_vercel/ is served by the host, not from this folder.
        if ($link -match '^(https?:|mailto:|tel:|data:|javascript:|/_vercel/)' -or [string]::IsNullOrWhiteSpace($link)) { continue }
        if ($link.StartsWith('#')) {
            $anchor = $link.Substring(1)
            if ($anchor) { Add-Check ($ids -contains $anchor) "$relative points to missing same-page anchor #$anchor" }
            continue
        }
        $resolved = Resolve-LocalPath -SourceFile $file -Link $link
        Add-Check (Test-Path -LiteralPath $resolved) "$relative points to missing local asset or route: $link"
    }

    foreach ($anchorTag in [regex]::Matches($content, '<a\b[^>]*target="_blank"[^>]*>', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)) {
        Add-Check ($anchorTag.Value -match 'rel="[^"]*noopener') "$relative has target=_blank without rel=noopener: $($anchorTag.Value)"
    }
}

# Validate the catalog used to generate the homepage and its interactive media.
$dataPath = Join-Path $root 'content\portfolio.json'
Add-Check (Test-Path -LiteralPath $dataPath) 'Portfolio catalog is missing.'
if (Test-Path -LiteralPath $dataPath) {
    $catalog = [System.IO.File]::ReadAllText($dataPath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    $projects = $catalog.projects
    Add-Check ($projects.Count -gt 0) 'Portfolio catalog has no projects.'
    Add-Check (($projects.id | Sort-Object -Unique).Count -eq $projects.Count) 'Portfolio project IDs are not unique.'
    Add-Check (($catalog.categories.id | Sort-Object -Unique).Count -eq $catalog.categories.Count) 'Portfolio category IDs are not unique.'
    Add-Check (@($projects | Where-Object { $_.curated }).Count -gt 0) 'No initial curated selection is configured.'
    foreach ($category in $catalog.categories) {
        if ($category.id -eq 'all') { continue }
        Add-Check (@($projects | Where-Object { $_.categories -contains $category.id }).Count -gt 0) "Category $($category.id) has no real work."
    }
    $sourceFile = Get-Item (Join-Path $root 'index.html')
    foreach ($project in @($projects) + @($catalog.films)) {
        $label = $project.title
        Add-Check (-not [string]::IsNullOrWhiteSpace($project.summary)) "$label has an empty summary."
        Add-Check (-not [string]::IsNullOrWhiteSpace($project.discipline)) "$label has no discipline."
        Add-Check (-not [string]::IsNullOrWhiteSpace($project.caseStudy)) "$label has no case-study route."
        if ($project.caseStudy) {
            $route = Resolve-LocalPath -SourceFile $sourceFile -Link $project.caseStudy
            if (Test-Path -LiteralPath $route -PathType Container) { $route = Join-Path $route 'index.html' }
            Add-Check (Test-Path -LiteralPath $route -PathType Leaf) "$label case study is missing: $($project.caseStudy)"
            $anchor = ($project.caseStudy -split '#', 2)[1]
            if ($anchor -and (Test-Path -LiteralPath $route -PathType Leaf)) {
                $caseContent = [System.IO.File]::ReadAllText($route, [System.Text.Encoding]::UTF8)
                Add-Check ($caseContent -match ('\bid="' + [regex]::Escape($anchor) + '"')) "$label points to a missing case-study anchor: $anchor"
            }
        }
        if ($project.live) {
            $uri = $null
            $validUri = [System.Uri]::TryCreate([string]$project.live, [System.UriKind]::Absolute, [ref]$uri) -and $uri.Scheme -eq 'https'
            Add-Check $validUri "$label has an invalid live URL."
        }
        foreach ($asset in @($project.image, $project.secondary) + @($project.gallery) | Where-Object { $_ }) {
            Add-Check (-not [string]::IsNullOrWhiteSpace($asset.alt)) "$label artwork is missing descriptive alt text."
            Add-Check ($asset.width -gt 0 -and $asset.height -gt 0) "$label artwork has no intrinsic dimensions."
            Add-Check (Test-Path -LiteralPath (Resolve-LocalPath -SourceFile $sourceFile -Link $asset.src) -PathType Leaf) "$label artwork is missing: $($asset.src)"
        }
        if ($project.video) {
            Add-Check ($project.video.width -gt 0 -and $project.video.height -gt 0) "$label film has no aspect ratio."
            Add-Check (Test-Path -LiteralPath (Resolve-LocalPath -SourceFile $sourceFile -Link $project.video.src) -PathType Leaf) "$label film is missing: $($project.video.src)"
        }
    }
    # Only projects are filtered by category. Films have their own homepage section, so a
    # film's categories are descriptive and are not held to the filter list.
    foreach ($project in $projects) {
        foreach ($category in $project.categories) {
            Add-Check ($catalog.categories.id -contains $category) "$($project.title) has an unknown category: $category"
        }
    }
}

# Homepage structural, accessibility, and media checks.
$homePath = Join-Path $root 'index.html'
$homeContent = [System.IO.File]::ReadAllText($homePath, [System.Text.Encoding]::UTF8)
Add-Check ($homeContent -match '<html lang="en">') 'Homepage is missing a valid language declaration.'
Add-Check ($homeContent -match '<main\b[^>]*\bid="main-content"[^>]*>') 'Homepage is missing its main landmark.'
Add-Check ([regex]::Matches($homeContent, '<h1\b').Count -eq 1) 'Homepage must contain exactly one H1.'
Add-Check ($homeContent -match 'class="skip-link"') 'Homepage is missing a skip link.'
Add-Check ($homeContent -notmatch '<canvas\b') 'Homepage must not depend on canvas/WebGL.'
foreach ($videoTag in [regex]::Matches($homeContent, '<video\b[^>]*>')) {
    Add-Check ($videoTag.Value -notmatch '\b(?:src|autoplay)\b' -and $videoTag.Value -match 'preload="none"') 'The film player must load the full film only after an explicit play action.'
    Add-Check ($videoTag.Value -match '\bcontrols\b' -and $videoTag.Value -match '\bplaysinline\b') 'The film player needs visible controls and inline mobile playback.'
}
# Silent previews are the one piece of video the homepage plays unprompted. They are added by
# script (so nothing loads without JavaScript, on Save-Data, or under reduced motion) and each
# has to stay small enough to be worth it.
$previewTotal = 0
$previewSeen = New-Object System.Collections.Generic.HashSet[string]
foreach ($preview in [regex]::Matches($homeContent, 'data-preview="([^"]+)"')) {
    if (-not $previewSeen.Add($preview.Groups[1].Value)) { continue } # A film can have a card and a ribbon tile.
    $previewPath = Join-Path $root ($preview.Groups[1].Value -replace '/', '\')
    if (Test-Path -LiteralPath $previewPath -PathType Leaf) {
        $previewSize = (Get-Item -LiteralPath $previewPath).Length
        $previewTotal += $previewSize
        Add-Check ($previewSize -le 400KB) "Film preview is over 400 KB: $($preview.Groups[1].Value)"
    } else {
        Add-Check $false "Film preview is missing: $($preview.Groups[1].Value)"
    }
}
Add-Check ($previewTotal -le 1MB) 'Film previews together are over 1 MB.'
# The pointer label follows the system cursor. It must never replace it.
foreach ($sheet in @('styles\portfolio.css', 'styles\motion.css')) {
    $sheetText = [System.IO.File]::ReadAllText((Join-Path $root $sheet), [System.Text.Encoding]::UTF8)
    Add-Check ($sheetText -notmatch 'cursor\s*:\s*none') "$sheet hides the system cursor."
}
Add-Check ($homeContent -match 'styles/motion\.css' -and $homeContent -match 'scripts/motion\.js') 'Homepage is missing the shared motion layer.'
# Every other page gets the layer from refresh-search-assets.mjs. AI-FILM is a separate design.
foreach ($file in $htmlFiles) {
    $route = $file.FullName.Substring($root.Length).TrimStart('\') -replace '\\', '/'
    if ($route -like 'AI-FILM/*') { continue }
    $pageText = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
    Add-Check ($pageText -match 'styles/motion\.css' -and $pageText -match 'scripts/motion\.js') "$route is missing the shared motion layer. Run scripts/refresh-search-assets.mjs."
}

foreach ($imageTag in [regex]::Matches($homeContent, '<img\b[^>]*>', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)) {
    if ($imageTag.Value -match '\bid="gallery-image"') { continue } # The dialog reserves its viewport; dimensions are set with the chosen artwork.
    Add-Check ($imageTag.Value -match '\balt="[^"]*"') "Homepage image is missing alt text: $($imageTag.Value)"
    Add-Check ($imageTag.Value -match '\bwidth="\d+"' -and $imageTag.Value -match '\bheight="\d+"') "Homepage image is missing intrinsic dimensions: $($imageTag.Value)"
}

$requiredFields = @('name', 'email', 'company', 'projectType', 'message')
foreach ($field in $requiredFields) {
    $labelPattern = '<label[^>]*for="' + [regex]::Escape($field) + '"'
    $idPattern = 'id="' + [regex]::Escape($field) + '"'
    Add-Check ($homeContent -match $labelPattern) "Contact field $field has no visible label."
    Add-Check ($homeContent -match $idPattern) "Contact field $field is missing."
}

$cssPath = Join-Path $root 'styles\portfolio.css'
$css = [System.IO.File]::ReadAllText($cssPath, [System.Text.Encoding]::UTF8)
Add-Check ($css -match '@media\s*\(prefers-reduced-motion:reduce\)') 'Reduced-motion CSS is missing.'
Add-Check ($css -match ':focus-visible') 'Visible focus styling is missing.'

# Transfer-size budgets for files directly referenced by the homepage.
$referenced = New-Object System.Collections.Generic.HashSet[string]
# Inside <picture> the browser downloads the first matching <source>, not the <img> fallback.
# Counting the fallback charged the page for PNGs that are never fetched.
$budgetContent = [regex]::Replace($homeContent, '<picture>\s*<source\b[^>]*\bsrcset="([^" ,]+)[^"]*"[^>]*>\s*<img\b[^>]*>\s*</picture>', '<img src="$1">')
foreach ($tag in [regex]::Matches($budgetContent, '<(?:img|script|link)\b[^>]*>')) {
    $match = [regex]::Match($tag.Value, '(?:href|src)="([^"]+)"')
    if (-not $match.Success) { continue }
    $link = $match.Groups[1].Value
    if ($link -match '^(https?:|mailto:|tel:|#)' -or $link -eq '') { continue }
    $resolved = Resolve-LocalPath -SourceFile (Get-Item $homePath) -Link $link
    if (Test-Path -LiteralPath $resolved -PathType Leaf) { [void]$referenced.Add($resolved) }
}
$homeBytes = (Get-Item $homePath).Length
$assetBytes = 0
foreach ($path in $referenced) { $assetBytes += (Get-Item $path).Length }
$totalBytes = $homeBytes + $assetBytes
Add-Check ($totalBytes -lt 3MB) "Homepage referenced local transfer exceeds 3 MB: $([math]::Round($totalBytes / 1MB, 2)) MB."

# Motion media the budget above cannot see: files a script adds (film previews, the portrait
# frames, the hero's tall capture) and the larger srcset candidates wide screens pick. None of
# it loads up front, but it is real transfer, so it gets its own ceiling.
$motionMedia = New-Object System.Collections.Generic.HashSet[string]
foreach ($found in [regex]::Matches($homeContent, 'data-(?:preview|stage-long|faces)="([^"]+)"')) {
    foreach ($link in $found.Groups[1].Value.Split(',')) { if ($link) { [void]$motionMedia.Add($link.Trim()) } }
}
foreach ($found in [regex]::Matches($homeContent, '<img\b[^>]*\bsrcset="([^"]+)"[^>]*>')) {
    $candidates = $found.Groups[1].Value.Split(',') | ForEach-Object { ($_.Trim() -split '\s+')[0] }
    $srcMatch = [regex]::Match($found.Value, '\bsrc="([^"]+)"')
    foreach ($candidate in $candidates) { if ($candidate -and $candidate -ne $srcMatch.Groups[1].Value) { [void]$motionMedia.Add($candidate) } }
}
$motionBytes = 0
foreach ($link in $motionMedia) {
    $motionPath = Resolve-LocalPath -SourceFile (Get-Item $homePath) -Link $link
    if (Test-Path -LiteralPath $motionPath -PathType Leaf) { $motionBytes += (Get-Item -LiteralPath $motionPath).Length }
    else { Add-Check $false "Homepage motion media is missing: $link" }
}
Add-Check ($motionBytes -lt 2MB) "Homepage on-demand motion media exceeds 2 MB: $([math]::Round($motionBytes / 1MB, 2)) MB."

if (-not $Quiet) {
    Write-Host "Portfolio validation"
    Write-Host "HTML routes: $($htmlFiles.Count)"
    Write-Host "Checks executed: $checks"
    Write-Host "Homepage HTML: $([math]::Round($homeBytes / 1KB, 1)) KB"
    Write-Host "Homepage referenced local files: $($referenced.Count)"
    Write-Host "Homepage referenced local transfer: $([math]::Round($totalBytes / 1MB, 2)) MB"
    Write-Host "Homepage on-demand motion media: $([math]::Round($motionBytes / 1MB, 2)) MB in $($motionMedia.Count) files"
}

if ($warnings.Count -gt 0 -and -not $Quiet) {
    Write-Host "Warnings: $($warnings.Count)"
    $warnings | ForEach-Object { Write-Host "WARN: $_" }
}

if ($errors.Count -gt 0) {
    Write-Host "FAIL: $($errors.Count) validation error(s)"
    $errors | ForEach-Object { Write-Host "ERROR: $_" }
    exit 1
}

Write-Host "PASS: all $checks checks passed"
exit 0

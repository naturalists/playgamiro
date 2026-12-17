# Usage (from the unzipped folder):  .\add-games.ps1 -Site "C:\path\to\playgamiro"
param([Parameter(Mandatory=$true)][string]$Site, [switch]$RemoveOld)
$ErrorActionPreference = "Stop"
$Site = (Resolve-Path -LiteralPath $Site).Path
$list = Join-Path $Site "games.json"
if (-not (Test-Path -LiteralPath $list)) { throw "games.json not found in $Site. Point -Site at your website folder." }
$utf8 = New-Object System.Text.UTF8Encoding($false)

Copy-Item -Path (Join-Path $PSScriptRoot "files\*") -Destination $Site -Recurse -Force

$old = [IO.File]::ReadAllText($list) | ConvertFrom-Json
$new = [IO.File]::ReadAllText((Join-Path $PSScriptRoot "new-games.json")) | ConvertFrom-Json
$all = @($old)
if ($RemoveOld) {
  $oldGames = [IO.File]::ReadAllText((Join-Path $PSScriptRoot "old-games.json")) | ConvertFrom-Json
  $gone = @($oldGames | ForEach-Object { $_.iframe })
  $all = @($all | Where-Object { $gone -notcontains $_.iframe })
  foreach ($g in $oldGames) {
    foreach ($rel in @((Split-Path $g.iframe -Parent), $g.cover)) {
      $p = Join-Path $Site $rel
      if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Recurse -Force }
    }
  }
  $lib = Join-Path $Site "games\_lib"
  if (Test-Path -LiteralPath $lib) { Remove-Item -LiteralPath $lib -Recurse -Force }
  $smap = Join-Path $Site "sitemap.xml"
  if (Test-Path -LiteralPath $smap) {
    $x = [IO.File]::ReadAllText($smap)
    foreach ($g in $oldGames) {
      $slug = ($g.name.ToLower() -replace "[^a-z0-9]+", "-").Trim("-")
      $x = $x.Replace("<url><loc>https://playgamiro.pages.dev/play.html?game=$slug</loc></url>", "")
    }
    [IO.File]::WriteAllText($smap, $x, $utf8)
  }
}
$names = @($all | ForEach-Object { $_.name })
foreach ($g in $new) { if ($names -notcontains $g.name) { $all += $g } }
[IO.File]::WriteAllText($list, (ConvertTo-Json -InputObject $all -Depth 5), $utf8)

$map = Join-Path $Site "sitemap.xml"
if (Test-Path -LiteralPath $map) {
  $xml = [IO.File]::ReadAllText($map)
  $add = ""
  foreach ($g in $new) {
    $slug = ($g.name.ToLower() -replace "[^a-z0-9]+", "-").Trim("-")
    $url = "https://playgamiro.pages.dev/play.html?game=$slug"
    if (-not $xml.Contains("$url<")) { $add += "<url><loc>$url</loc></url>" }
  }
  [IO.File]::WriteAllText($map, $xml.Replace("</urlset>", "$add</urlset>"), $utf8)
}

# new cache version so returning visitors see the new list
$sw = Join-Path $Site "sw.js"
if (Test-Path -LiteralPath $sw) {
  $js = [IO.File]::ReadAllText($sw)
  $m = [regex]::Match($js, 'pg-v(\d+)')
  if ($m.Success) { [IO.File]::WriteAllText($sw, $js.Replace($m.Value, "pg-v$([int]$m.Groups[1].Value + 1)"), $utf8) }
}
Write-Host "Done. The site now lists $($all.Count) games."
Write-Host "Publish with:  git add -A ; git commit -m 'Add 3D games' ; git push"

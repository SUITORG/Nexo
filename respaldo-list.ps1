param(
  [Parameter(Mandatory=$true)][string]$Source,
  [Parameter(Mandatory=$true)][string]$Since,
  [Parameter(Mandatory=$true)][string]$Out
)
$sinceDate = [datetime]::ParseExact($Since, "yyyyMMdd_HHmmss", $null)
$excludeDirs = @('node_modules','.git','__pycache__','.wwebjs_auth','.wwebjs_cache','.playwright-mcp','media','_LEGACY_BACKUPS','out','dist','jdk-21.0.2','neo4j-community-5.26.0')
$excludeExt = @('.zip','.rar','.7z','.pyc','.png','.jpg','.jpeg','.mp4','.pdf')
$sourceFull = (Resolve-Path $Source).Path

Get-ChildItem -LiteralPath $sourceFull -Recurse -File -Force -ErrorAction SilentlyContinue |
  Where-Object {
    $rel = $_.FullName.Substring($sourceFull.Length + 1)
    $parts = $rel -split '\\'
    $inExcludedDir = $false
    for ($i = 0; $i -lt $parts.Length - 1; $i++) {
      if ($excludeDirs -contains $parts[$i] -or $parts[$i] -like '.venv*') { $inExcludedDir = $true; break }
    }
    (-not $inExcludedDir) -and ($excludeExt -notcontains $_.Extension.ToLower()) -and ($_.LastWriteTime -gt $sinceDate)
  } |
  ForEach-Object { $_.FullName.Substring($sourceFull.Length + 1) } |
  Set-Content -Path $Out -Encoding ASCII

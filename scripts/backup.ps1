$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$root = Split-Path -Parent $PSScriptRoot
$backupDir = Join-Path $root 'backups'
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$zipPath = Join-Path $backupDir "wkf-website-backup-$stamp.zip"

$includeItems = @(
  'index.html', 'about', 'programs', 'gallery', 'resources', 'donate', 'contact',
  'assets', 'scripts', 'dev-server.js', 'package.json', 'robots.txt', 'sitemap.xml',
  'vercel.json', '_redirects', '_headers', '.htaccess', 'MAINTENANCE.md'
) | ForEach-Object { Join-Path $root $_ } | Where-Object { Test-Path $_ }

Compress-Archive -Path $includeItems -DestinationPath $zipPath -CompressionLevel Optimal -Force
Write-Output ("Backup created: {0} ({1:N1} MB)" -f $zipPath, ((Get-Item $zipPath).Length / 1MB))

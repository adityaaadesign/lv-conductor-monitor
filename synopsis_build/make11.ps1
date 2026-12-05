param([string]$Pages = "")
$ErrorActionPreference = "Stop"
$here = "D:\Code\FINAL YEAR PROJ\synopsis_build"
$env:TPL = "$env:TEMP\fmt"
$env:OUT = "$env:TEMP\synopsis_out"
if ($Pages) { $env:PAGES = $Pages } else { Remove-Item Env:PAGES -ErrorAction SilentlyContinue }
node "$here\build11.cjs"
if ($LASTEXITCODE -ne 0) { throw "build failed" }
$docx = "$here\Project_Synopsis_Group39_11pages.docx"
if (Test-Path $docx) { Remove-Item $docx -Force }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($docx, 'Create')
$root = (Resolve-Path $env:OUT).Path
# [Content_Types].xml first
$files = Get-ChildItem $root -Recurse -File | Sort-Object { if ($_.Name -eq '[Content_Types].xml') { 0 } else { 1 } }, FullName
foreach ($f in $files) {
  $rel = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
  [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $f.FullName, $rel, 'Optimal')
}
$zip.Dispose()
"created $docx"

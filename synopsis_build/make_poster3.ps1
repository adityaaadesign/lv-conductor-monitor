$ErrorActionPreference = "Stop"
$here = "D:\Code\FINAL YEAR PROJ\synopsis_build"
$env:TPL = "$env:TEMP\ptpl"; $env:OUT = "$env:TEMP\poster_out"
node "$here\build_poster3.cjs"
if ($LASTEXITCODE -ne 0) { throw "build failed" }
$f = "$here\Project_Poster_Group39_Landscape.pptx"
if (Test-Path $f) { Remove-Item $f -Force }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($f, 'Create')
$root = (Resolve-Path $env:OUT).Path
$files = Get-ChildItem $root -Recurse -File | Sort-Object { if ($_.Name -eq '[Content_Types].xml') { 0 } else { 1 } }, FullName
foreach ($x in $files) { [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $x.FullName, $x.FullName.Substring($root.Length + 1).Replace('\', '/'), 'Optimal') }
$zip.Dispose()
$app = New-Object -ComObject PowerPoint.Application
try {
  $p = $app.Presentations.Open($f, $false, $false, $false)
  $s = $p.Slides.Item(1)
  "Slide cm: {0:N1} x {1:N1}" -f ($p.PageSetup.SlideWidth/28.3465), ($p.PageSetup.SlideHeight/28.3465)
  foreach ($sh in $s.Shapes) {
    if ($sh.HasTextFrame -and $sh.TextFrame2.HasText) {
      $tf = $sh.TextFrame2
      $need = $tf.TextRange.BoundHeight + $tf.MarginTop + $tf.MarginBottom
      $cols = [Math]::Max(1, $tf.Column.Number)
      if ($sh.Name -like 'References box') { $need = $tf.TextRange.BoundHeight + $tf.MarginTop + $tf.MarginBottom }
      if ($need -gt $sh.Height + 0.5 -and $cols -eq 1) { "OVERFLOW  {0}: need {1:N1} cm, have {2:N1} cm" -f $sh.Name, ($need/28.3465), ($sh.Height/28.3465) }
    }
    if ($sh.HasTable) { "TABLE {0}: top {1:N2} height {2:N2} cm (bottom {3:N2})" -f $sh.Name, ($sh.Top/28.3465), ($sh.Height/28.3465), (($sh.Top+$sh.Height)/28.3465) }
  }
  $s.Export("$here\poster3.png", "PNG", 2400, 1697)
  $p.SaveAs("$here\Project_Poster_Group39_Landscape.pdf", 32)
  $p.Close()
} finally { $app.Quit() }
"done"

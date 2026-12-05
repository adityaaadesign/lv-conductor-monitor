$here = "D:\Code\FINAL YEAR PROJ\synopsis_build"
$out = "$here\pages11"; New-Item -ItemType Directory -Force $out | Out-Null
Remove-Item "$out\*" -Force -ErrorAction SilentlyContinue
Add-Type -AssemblyName System.Drawing
$word = New-Object -ComObject Word.Application
$word.Visible = $true
try {
  $doc = $word.Documents.Open("$here\Project_Synopsis_Group39_11pages.docx", $false, $true)
  $word.ActiveWindow.View.Type = 3
  $pages = $word.ActiveWindow.ActivePane.Pages
  $n = $pages.Count
  for ($i = 1; $i -le $n; $i++) {
    $bytes = $pages.Item($i).EnhMetaFileBits
    $ms = New-Object System.IO.MemoryStream(,$bytes)
    $img = [System.Drawing.Image]::FromStream($ms)
    $w = 900; $h = [int]($img.Height * $w / $img.Width)
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.Clear([System.Drawing.Color]::White)
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.DrawImage($img, 0, 0, $w, $h)
    $g.Dispose()
    $bmp.Save(("{0}\p{1:D2}.png" -f $out, $i), [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose(); $img.Dispose()
  }
  "rendered $n"
  $doc.Close($false)
} finally { $word.Quit() }
# contact sheets, 4 pages each (2x2)
$files = Get-ChildItem "$out\p*.png" | Sort-Object Name
for ($s = 0; $s -lt $files.Count; $s += 4) {
  $grp = $files[$s..([Math]::Min($s + 3, $files.Count - 1))]
  $imgs = $grp | % { [System.Drawing.Image]::FromFile($_.FullName) }
  $ph = $imgs[0].Height
  $sheet = [System.Drawing.Bitmap]::new(1800, [int](2 * $ph))
  $g = [System.Drawing.Graphics]::FromImage($sheet); $g.Clear([System.Drawing.Color]::Gray)
  for ($k = 0; $k -lt $imgs.Count; $k++) { $g.DrawImage($imgs[$k], ($k % 2) * 900, [Math]::Floor($k / 2) * $ph, 898, $ph - 2) }
  $g.Dispose()
  $sheet.Save(("{0}\sheet{1:D2}.png" -f $out, ($s / 4 + 1)), [System.Drawing.Imaging.ImageFormat]::Png)
  $sheet.Dispose(); $imgs | % { $_.Dispose() }
}
"sheets done"

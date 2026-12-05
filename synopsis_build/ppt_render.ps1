param([string]$In, [string]$OutPng, [string]$OutPdf = "")
$app = New-Object -ComObject PowerPoint.Application
try {
  $p = $app.Presentations.Open($In, $true, $false, $false)
  $s = $p.Slides.Item(1)
  Write-Output ("Slide size cm: {0:N1} x {1:N1}" -f ($p.PageSetup.SlideWidth/28.3465), ($p.PageSetup.SlideHeight/28.3465))
  $s.Export($OutPng, "PNG", 2000, [int](2000 * $p.PageSetup.SlideHeight / $p.PageSetup.SlideWidth))
  if ($OutPdf) { $p.SaveAs($OutPdf, 32) }
  $p.Close()
} finally { $app.Quit() }

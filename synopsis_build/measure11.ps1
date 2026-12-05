$here = "D:\Code\FINAL YEAR PROJ\synopsis_build"
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open("$here\Project_Synopsis_Group39_11pages.docx", $false, $true)
  $doc.Repaginate()
  $res = [ordered]@{}
  foreach ($i in 1..11) {
    $r = $doc.Bookmarks.Item("sec$i").Range
    $res["sec$i"] = [string]$r.Information(3)
    $y = $r.Information(6)
    Write-Output ("sec{0}: page {1}, top offset {2:N0} pt" -f $i, $res["sec$i"], $y)
  }
  Write-Output ("TOTAL PAGES: " + $doc.ComputeStatistics(2))
  # cover/index pages
  $firstIdx = $doc.Paragraphs | Where-Object { $_.Range.Text -like "Index*" } | Select-Object -First 1
  if ($firstIdx) { Write-Output ("Index page: " + $firstIdx.Range.Information(3)) }
  $res | ConvertTo-Json | Set-Content "$here\pages11.json" -Encoding UTF8
  $doc.ExportAsFixedFormat("$here\Project_Synopsis_Group39_11pages.pdf", 17)
  $doc.Close($false)
} finally { $word.Quit() }

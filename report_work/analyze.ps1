$xmlPath = "d:\diet-agent\report_work\extracted\word\document.xml"
[xml]$doc = Get-Content $xmlPath -Encoding UTF8
$ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
$ns.AddNamespace("w", "http://schemas.openxmlformats.org/wordprocessingml/2006/main")

$body = $doc.SelectSingleNode("//w:body", $ns)
$idx = 0
foreach ($p in $body.SelectNodes(".//w:p", $ns)) {
    $idx++
    $text = ""
    $hasYellow = $false
    foreach ($r in $p.SelectNodes(".//w:r", $ns)) {
        $hl = $r.SelectSingleNode("./w:rPr/w:highlight", $ns)
        if ($hl -and $hl.val -eq "yellow") { $hasYellow = $true }
        $t = $r.SelectSingleNode("./w:t", $ns)
        if ($t) { $text += $t.InnerText }
    }
    if ($text.Trim().Length -gt 0) {
        $mark = if ($hasYellow) { "[YELLOW]" } else { "        " }
        Write-Output ("{0} P{1:D3}: {2}" -f $mark, $idx, $text)
    }
}

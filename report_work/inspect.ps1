$xmlPath = "d:\diet-agent\report_work\extracted\word\document.xml"
[xml]$doc = Get-Content $xmlPath -Encoding UTF8
$ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
$ns.AddNamespace("w", "http://schemas.openxmlformats.org/wordprocessingml/2006/main")

$body = $doc.SelectSingleNode("//w:body", $ns)
$targets = @(19,20,21,24,25,26,30,35,36,37,41,42,44,45,46,52,54)
$idx = 0
foreach ($p in $body.SelectNodes(".//w:p", $ns)) {
    $idx++
    if ($targets -notcontains $idx) { continue }
    Write-Output "===== P$idx ====="
    $runs = $p.SelectNodes("./w:r", $ns)
    $ri = 0
    foreach ($r in $runs) {
        $ri++
        $hl = $r.SelectSingleNode("./w:rPr/w:highlight", $ns)
        $hlVal = if ($hl) { $hl.val } else { "-" }
        $t = $r.SelectSingleNode("./w:t", $ns)
        $txt = if ($t) { $t.InnerText } else { "" }
        if ($txt.Length -gt 40) { $txt = $txt.Substring(0,40) + "..." }
        Write-Output ("  run{0} hl={1} : {2}" -f $ri, $hlVal, $txt)
    }
}

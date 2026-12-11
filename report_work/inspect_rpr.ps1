$xmlPath = "d:\diet-agent\report_work\extracted\word\document.xml"
[xml]$doc = Get-Content $xmlPath -Encoding UTF8
$ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
$ns.AddNamespace("w", "http://schemas.openxmlformats.org/wordprocessingml/2006/main")

$body = $doc.SelectSingleNode("//w:body", $ns)
$targets = @(19,20,30,44,46)
$idx = 0
foreach ($p in $body.SelectNodes(".//w:p", $ns)) {
    $idx++
    if ($targets -notcontains $idx) { continue }
    Write-Output "===== P$idx ====="
    $ppr = $p.SelectSingleNode("./w:pPr", $ns)
    if ($ppr) { Write-Output ("pPr: " + $ppr.OuterXml.Substring(0, [Math]::Min(300, $ppr.OuterXml.Length))) }
    $runs = $p.SelectNodes("./w:r", $ns)
    $ri = 0
    foreach ($r in $runs) {
        $ri++
        if ($ri -gt 3) { break }
        $rpr = $r.SelectSingleNode("./w:rPr", $ns)
        $rprXml = if ($rpr) { $rpr.OuterXml } else { "(none)" }
        Write-Output ("run{0} rPr: {1}" -f $ri, $rprXml)
    }
    # check citation run rPr (e.g. [1])
    foreach ($r in $runs) {
        $t = $r.SelectSingleNode("./w:t", $ns)
        if ($t -and $t.InnerText -match '^\[\d+\]') {
            $rpr = $r.SelectSingleNode("./w:rPr", $ns)
            Write-Output ("cite run '" + $t.InnerText + "' rPr: " + $(if ($rpr) { $rpr.OuterXml } else { "(none)" }))
            break
        }
    }
}

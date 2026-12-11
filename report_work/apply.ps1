$ErrorActionPreference = "Stop"
$xmlPath = "d:\diet-agent\report_work\extracted\word\document.xml"
$tsvPath = "d:\diet-agent\report_work\data.tsv"
$w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"

[xml]$doc = Get-Content $xmlPath -Encoding UTF8
$ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
$ns.AddNamespace("w", $w)

$lines = Get-Content $tsvPath -Encoding UTF8 | Where-Object { $_.Trim().Length -gt 0 }
$map = @{}
foreach ($line in $lines) {
    $parts = $line -split "`t", 3
    $map[[int]($parts[0].Substring(1))] = @{ type = $parts[1]; text = $parts[2] }
}

$body = $doc.SelectSingleNode("//w:body", $ns)
$paras = $body.SelectNodes(".//w:p", $ns)

function New-Run($text, $rpr, $sup) {
    $r = $doc.CreateElement("w", "r", $w)
    if ($sup) {
        $rprEl = $doc.CreateElement("w", "rPr", $w)
        $va = $doc.CreateElement("w", "vertAlign", $w)
        $va.SetAttribute("val", $w, "superscript") | Out-Null
        $rprEl.AppendChild($va) | Out-Null
        $r.AppendChild($rprEl) | Out-Null
    } elseif ($rpr -ne $null) {
        $r.AppendChild($rpr) | Out-Null
    }
    $t = $doc.CreateElement("w", "t", $w)
    $spaceAttr = $doc.CreateAttribute("xml", "space", "http://www.w3.org/XML/1998/namespace")
    $spaceAttr.Value = "preserve"
    $t.Attributes.Append($spaceAttr) | Out-Null
    $t.InnerText = $text
    $r.AppendChild($t) | Out-Null
    return $r
}

$idx = 0
$done = 0
foreach ($p in $paras) {
    $idx++
    if (-not $map.ContainsKey($idx)) { continue }
    $entry = $map[$idx]

    # clone base rPr from the FIRST run only, strip highlight
    $baseRpr = $null
    $firstRpr = $p.SelectSingleNode("./w:r[1]/w:rPr", $ns)
    if ($firstRpr -ne $null) {
        $baseRpr = $firstRpr.CloneNode($true)
        $hl = $baseRpr.SelectSingleNode("./w:highlight", $ns)
        if ($hl -ne $null) { $baseRpr.RemoveChild($hl) | Out-Null }
    }

    # remove all children except pPr
    $children = @($p.ChildNodes)
    foreach ($c in $children) {
        if ($c.LocalName -ne "pPr") { $p.RemoveChild($c) | Out-Null }
    }

    if ($entry.type -eq "ref") {
        $rpr = if ($baseRpr -ne $null) { $baseRpr.CloneNode($true) } else { $null }
        $p.AppendChild((New-Run $entry.text $rpr $false)) | Out-Null
    } else {
        $segments = [regex]::Split($entry.text, '(\[\d+\](?:\[\d+\])*)')
        foreach ($seg in $segments) {
            if ($seg.Length -eq 0) { continue }
            if ($seg -match '^\[\d+\](\[\d+\])*$') {
                $p.AppendChild((New-Run $seg $null $true)) | Out-Null
            } else {
                $rpr = if ($baseRpr -ne $null) { $baseRpr.CloneNode($true) } else { $null }
                $p.AppendChild((New-Run $seg $rpr $false)) | Out-Null
            }
        }
    }
    $done++
}

Write-Output "Modified paragraphs: $done"
$doc.Save($xmlPath)
Write-Output "Saved."

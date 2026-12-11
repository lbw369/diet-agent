$xml = '<root xmlns="urn:a"><r/></root>'
[xml]$d = $xml
$e = $d.CreateElement("x", "urn:a")
$nullTest = $e.SetAttribute("val", "urn:a", "b")
Write-Output ("SetAttribute 3-arg output is null: " + ($nullTest -eq $null))
$c = $d.DocumentElement.AppendChild($e)
Write-Output ("AppendChild returns: " + $c.GetType().Name)
function New-Run($text, $rpr, $sup) {
    $w2 = "urn:a"
    $r = $d.CreateElement("w", "r", $w2)
    if ($sup) {
        $rprEl = $d.CreateElement("w", "rPr", $w2)
        $va = $d.CreateElement("w", "vertAlign", $w2)
        $va.SetAttribute("val", $w2, "superscript")
        $rprEl.AppendChild($va) | Out-Null
        $r.AppendChild($rprEl) | Out-Null
    } elseif ($rpr -ne $null) {
        $r.AppendChild($rpr) | Out-Null
    }
    $t = $d.CreateElement("w", "t", $w2)
    $t.SetAttribute("space", "http://www.w3.org/XML/1998/namespace", "preserve")
    $t.InnerText = $text
    $r.AppendChild($t) | Out-Null
    return $r
}
$out = New-Run "hello" $null $false
Write-Output ("New-Run return type: " + $out.GetType().Name)
$out2 = New-Run "world" $null $true
Write-Output ("New-Run sup return type: " + $out2.GetType().Name)

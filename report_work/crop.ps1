Add-Type -AssemblyName System.Drawing
$src = "C:\Users\芦苇\.cursor\projects\d-diet-agent\assets\81e4bc3545fec56b15702dc07cea9cc3-8f3a91a4-cd1c-42fa-abd9-233e01c23989.png"
$img = [System.Drawing.Image]::FromFile($src)
Write-Output ("original: " + $img.Width + "x" + $img.Height)

# split into top and bottom halves with overlap, upscale 4x
$regions = @(
    @{ name = "top";    y = 0;                          h = [int]($img.Height * 0.55) },
    @{ name = "bottom"; y = [int]($img.Height * 0.45);  h = $img.Height - [int]($img.Height * 0.45) }
)
foreach ($r in $regions) {
    $cropRect = New-Object System.Drawing.Rectangle(0, $r.y, $img.Width, $r.h)
    $crop = New-Object System.Drawing.Bitmap($img.Width, $r.h)
    $g = [System.Drawing.Graphics]::FromImage($crop)
    $g.DrawImage($img, (New-Object System.Drawing.Rectangle(0, 0, $img.Width, $r.h)), $cropRect, [System.Drawing.GraphicsUnit]::Pixel)
    $scale = 5
    $bw = [int]($img.Width * $scale)
    $bh = [int]($r.h * $scale)
    $big = New-Object System.Drawing.Bitmap($bw, $bh)
    $g2 = [System.Drawing.Graphics]::FromImage($big)
    $g2.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g2.DrawImage($crop, 0, 0, $bw, $bh)
    $out = "d:\diet-agent\report_work\crop_" + $r.name + ".png"
    $big.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $g2.Dispose(); $crop.Dispose(); $big.Dispose()
    Write-Output ("saved: " + $out)
}
$img.Dispose()

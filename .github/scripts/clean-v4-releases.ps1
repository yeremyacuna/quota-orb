$ErrorActionPreference = 'Stop'
$repository = 'yeremyacuna/quota-orb'
$api = "https://api.github.com/repos/$repository"
$headers = @{ Authorization = "Bearer $env:GH_TOKEN"; Accept = 'application/vnd.github+json' }
$runs = @{ 'v4.0.0' = 49036709490; 'v4.0.1' = 49052773422 }

foreach ($tag in @('v4.0.0', 'v4.0.1'))
{
  $release = Invoke-RestMethod "$api/releases/tags/$tag" -Headers $headers
  $body = Get-Content ".github/release-notes/$tag.md" -Raw -Encoding utf8
  $payload = @{ name = "Quota Orb $($tag.Substring(1))"; body = $body } | ConvertTo-Json
  Invoke-RestMethod "$api/releases/$($release.id)" -Headers $headers -Method Patch -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($payload)) | Out-Null

  foreach ($asset in $release.assets | Where-Object { $_.name.StartsWith('QuotaOrb-SRC-v4-') })
  {
    Invoke-RestMethod "$api/releases/assets/$($asset.id)" -Headers $headers -Method Delete | Out-Null
    Write-Host "Removed personal learning attachment: $($asset.name)"
  }

  # Reuse the Linux packages that passed the existing native packaging workflow.
  $artifacts = Invoke-RestMethod "$api/actions/runs/$($runs[$tag])/artifacts" -Headers $headers
  $linux = @($artifacts.artifacts | Where-Object { $_.name -eq 'QuotaOrb-Linux-X64-experimental' -and !$_.expired })
  if ($linux.Count -ne 1) { throw "Expected one verified Linux artifact for $tag" }
  $directory = Join-Path $env:RUNNER_TEMP "quota-orb-$tag"
  New-Item -ItemType Directory -Force $directory | Out-Null
  $archive = Join-Path $directory 'linux.zip'
  Invoke-WebRequest "$api/actions/artifacts/$($linux[0].id)/zip" -Headers $headers -OutFile $archive
  Expand-Archive -LiteralPath $archive -DestinationPath $directory -Force
  $packages = @(Get-ChildItem -LiteralPath $directory -Recurse -File | Where-Object { $_.Extension -in @('.AppImage', '.deb') })
  if ($packages.Count -ne 2) { throw "Expected Linux AppImage and deb for $tag" }
  $upload = $release.upload_url.Split('{')[0]
  $windows = $release.assets | Where-Object { $_.name -eq "QuotaOrb-Setup-$($tag.Substring(1))-x64.exe" }
  if ($windows.digest -notmatch '^sha256:[a-f0-9]{64}$') { throw 'Expected trusted Windows digest' }
  $checksums = @("$($windows.digest.Substring(7))  $($windows.name)")

  foreach ($file in $packages)
  {
    if (!$file.Name.Contains($tag.Substring(1))) { throw 'Package version mismatch' }
    $digest = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    $existing = $release.assets | Where-Object name -eq $file.Name
    if ($existing -and $existing.digest -ne "sha256:$digest") { throw 'Existing Linux package differs' }
    if (!$existing)
    {
      Invoke-RestMethod "$upload`?name=$([Uri]::EscapeDataString($file.Name))" -Headers $headers -Method Post -ContentType 'application/octet-stream' -InFile $file.FullName | Out-Null
    }
    $checksums += "$digest  $($file.Name)"
  }

  $manifest = Join-Path $directory 'SHA256SUMS.txt'
  $checksums | Set-Content -LiteralPath $manifest -Encoding ascii
  $oldManifest = $release.assets | Where-Object name -eq 'SHA256SUMS.txt'
  if ($oldManifest) { Invoke-RestMethod "$api/releases/assets/$($oldManifest.id)" -Headers $headers -Method Delete | Out-Null }
  Invoke-RestMethod "$upload`?name=SHA256SUMS.txt" -Headers $headers -Method Post -ContentType 'application/octet-stream' -InFile $manifest | Out-Null
  Write-Host "Cleaned ${tag}: Windows, Linux and SHA256SUMS only."
}

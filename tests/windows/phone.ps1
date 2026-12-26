# Entpackt das ZIP, startet Handy.cmd wie mit einem Doppelklick und ruft Beetzeit unter der angezeigten Adresse ab.
param([Parameter(Mandatory)][string]$Zip)

$ErrorActionPreference = 'Stop'
$folder = Join-Path ([System.IO.Path]::GetTempPath()) "Mein Garten $(Get-Random)"
$output = "$folder.txt"
Expand-Archive -LiteralPath $Zip -DestinationPath $folder

function Get-Status([string]$Url) {
  try {
    return [int](Invoke-WebRequest $Url -UseBasicParsing).StatusCode
  } catch [System.Net.WebException] {
    return [int]$_.Exception.Response.StatusCode
  }
}

$window = Start-Process (Join-Path $folder 'Beetzeit\Handy.cmd') -RedirectStandardOutput $output -PassThru
try {
  $address = $null
  foreach ($attempt in 1..60) {
    Start-Sleep -Milliseconds 500
    if ((Get-Content $output -Raw) -match 'http://[\d.]+:\d+') {
      $address = $Matches[0]
      break
    }
  }
  if (-not $address) { throw "Keine Adresse angezeigt:`n$(Get-Content $output -Raw)" }

  $received = "$folder.html"
  Invoke-WebRequest $address -UseBasicParsing -OutFile $received
  $original = Get-FileHash (Join-Path $folder 'Beetzeit\Beetzeit.html')
  if ((Get-FileHash $received).Hash -ne $original.Hash) { throw 'Die Seite kam verändert an.' }
  if ((Get-Status "$address/Anleitung.txt") -ne 404) { throw 'Es ist mehr zu sehen als Beetzeit.' }
  Write-Host "Beetzeit war unter $address zu erreichen."
} finally {
  taskkill /PID $window.Id /T /F | Out-Null
}

# Zeigt Beetzeit im eigenen WLAN, damit es sich auf dem Handy öffnen lässt. Freiwillig: Am Computer reicht ein
# Doppelklick auf Beetzeit.html. Ausgeliefert wird nur diese eine Datei, nie der eigene Garten.
# Muss mit Windows PowerShell 5.1 laufen, denn das bringt jedes Windows mit.
param(
  [string]$Page = (Join-Path (Split-Path $PSScriptRoot) 'Beetzeit.html'),
  [int]$FirstPort = 8080
)

$ErrorActionPreference = 'Stop'
$PortsToTry = 10
# Browser öffnen gern Verbindungen auf Vorrat und schicken dann nichts.
$PatienceMs = 2000

# Die Adresse dieses Computers im WLAN. Ein UDP-Socket verrät sie, ohne etwas zu senden.
function Get-HomeAddress {
  $socket = New-Object System.Net.Sockets.UdpClient
  try {
    $socket.Connect('192.0.2.1', 9)
    return $socket.Client.LocalEndPoint.Address.ToString()
  } catch {
    return $null
  } finally {
    $socket.Close()
  }
}

# In öffentlichen Netzen lässt die Firewall das Handy meist nicht durch. Windows ordnet auch manches Heimnetz so ein.
function Test-PublicNetwork([string]$Address) {
  try {
    $card = Get-NetIPAddress -IPAddress $Address
    return (Get-NetConnectionProfile -InterfaceIndex $card.InterfaceIndex).NetworkCategory -eq 'Public'
  } catch {
    return $false
  }
}

# Nimmt den ersten freien Anschluss.
function Start-Listener([int]$First) {
  foreach ($port in $First..($First + $PortsToTry - 1)) {
    $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $port)
    try {
      $listener.Start()
      return $listener
    } catch [System.Net.Sockets.SocketException] {
      continue
    }
  }
  return $null
}

function Read-RequestLine($Stream) {
  $reader = New-Object System.IO.StreamReader($Stream, [System.Text.Encoding]::ASCII)
  $first = $reader.ReadLine()
  # Den Rest der Anfrage abholen, sonst bricht die Verbindung beim Schließen ab.
  do { $line = $reader.ReadLine() } while ($line)
  return $first
}

function Send-Response($Stream, [string]$Status, [string]$Type, [byte[]]$Body) {
  $head = "HTTP/1.1 $Status`r`nContent-Type: $Type; charset=utf-8`r`nContent-Length: $($Body.Length)`r`n" +
    "Cache-Control: no-cache`r`nConnection: close`r`n`r`n"
  $bytes = [System.Text.Encoding]::ASCII.GetBytes($head)
  $Stream.Write($bytes, 0, $bytes.Length)
  $Stream.Write($Body, 0, $Body.Length)
  $Stream.Flush()
}

function Send-Answer($Client, [byte[]]$PageBytes) {
  $Client.ReceiveTimeout = $PatienceMs
  $stream = $Client.GetStream()
  if ((Read-RequestLine $stream) -match '^GET /(\?\S*)? ') {
    Send-Response $stream '200 OK' 'text/html' $PageBytes
  } else {
    Send-Response $stream '404 Not Found' 'text/plain' ([byte[]]@())
  }
}

if (-not (Test-Path -LiteralPath $Page)) {
  Write-Host 'Beetzeit.html fehlt. Entpacke das ZIP noch einmal vollständig.'
  exit 1
}
$address = Get-HomeAddress
if (-not $address) {
  Write-Host 'Dieser Computer ist mit keinem Netzwerk verbunden. Verbinde ihn mit deinem WLAN und starte noch einmal.'
  exit 1
}
$listener = Start-Listener $FirstPort
if (-not $listener) {
  Write-Host 'Es hat nicht geklappt. Starte den Computer neu und versuch es noch einmal.'
  exit 1
}

Write-Host ''
Write-Host 'Öffne auf dem Handy den Browser und tippe oben diese Adresse ein:'
Write-Host ''
Write-Host "    http://${address}:$($listener.LocalEndpoint.Port)" -ForegroundColor Green
Write-Host ''
Write-Host 'Das Handy muss im selben WLAN sein. Fragt Windows nach dem Netzwerk, erlaube private Netzwerke.'
Write-Host 'Kommt auf dem Handy nichts an, hilft Anleitung.txt ganz unten weiter.'
if (Test-PublicNetwork $address) {
  Write-Host 'Windows hält dieses WLAN für öffentlich. Dann kommt das Handy oft nicht durch.' -ForegroundColor Yellow
}
Write-Host 'Lass dieses Fenster offen. Schließt du es, ist Beetzeit auf dem Handy nicht mehr erreichbar.'

$pageBytes = [System.IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $Page).ProviderPath)
try {
  while ($true) {
    # Ohne Pause dazwischen ließe sich das Warten nicht mit Strg+C abbrechen.
    while (-not $listener.Pending()) { Start-Sleep -Milliseconds 50 }
    $client = $listener.AcceptTcpClient()
    try {
      Send-Answer $client $pageBytes
    } catch {
      # Das Handy hat aufgelegt. Die nächste Anfrage kommt von selbst.
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}

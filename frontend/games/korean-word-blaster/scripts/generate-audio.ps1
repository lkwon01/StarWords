param([switch]$Overwrite)
$ErrorActionPreference = 'Stop'
$gameDirectory = Split-Path -Parent $PSScriptRoot
$contentPath = Join-Path $gameDirectory 'content.js'
$entries = & node --input-type=module -e "import {pathToFileURL} from 'node:url'; const {audioEntries}=await import(pathToFileURL(process.argv[1])); process.stdout.write(JSON.stringify(audioEntries));" $contentPath | ConvertFrom-Json
if ($LASTEXITCODE -ne 0) { throw 'Could not read the audio manifest.' }
Add-Type -AssemblyName System.Speech
$speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  foreach ($language in @('ko', 'en')) {
    $voice = if ($language -eq 'ko') { 'Microsoft Heami Desktop' } else { 'Microsoft Zira Desktop' }
    $speaker.SelectVoice($voice)
    $speaker.Rate = -2
    $audioDirectory = Join-Path $gameDirectory ('assets/audio/' + $language)
    New-Item -ItemType Directory -Force -Path $audioDirectory | Out-Null
    foreach ($entry in $entries | Where-Object { $_.language -eq $language }) {
      $clipPath = Join-Path $audioDirectory ($entry.id + '.wav')
      if ((Test-Path -LiteralPath $clipPath) -and -not $Overwrite) { continue }
      $speaker.SetOutputToWaveFile($clipPath)
      $speaker.Speak($entry.text)
    }
  }
} finally {
  $speaker.Dispose()
}
Write-Output ('Audio manifest processed; existing clips preserved unless -Overwrite was supplied.')

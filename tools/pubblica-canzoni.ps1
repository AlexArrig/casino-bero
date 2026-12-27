# Pubblica le canzoni messe in canzoni-nuove\ nella Radio del Berò, senza bisogno di Claude.
# Uso (dalla cartella del progetto):  npm.cmd run canzoni
# Solo in locale, senza commit né deploy:  npm.cmd run canzoni -- -SoloLocale

param([switch]$SoloLocale)

Set-Location (Split-Path $PSScriptRoot -Parent)

function Stop-Con($msg) {
  Write-Host "❌ $msg" -ForegroundColor Red
  exit 1
}

Write-Host "🎵 1/5 Aggiungo le canzoni..." -ForegroundColor Cyan
node tools/add-songs.mjs
if ($LASTEXITCODE -eq 2) { exit 0 }
if ($LASTEXITCODE -ne 0) { Stop-Con "Aggiunta canzoni fallita: niente è stato pubblicato." }

$version = (Get-Content package.json -Raw | ConvertFrom-Json).version

Write-Host "🔨 2/5 Build..." -ForegroundColor Cyan
npm.cmd run build
if ($LASTEXITCODE -ne 0) { Stop-Con "Build fallita: controlla l'errore qui sopra." }

if ($SoloLocale) {
  Write-Host "✅ Pronto in locale (v$version). Niente commit né deploy." -ForegroundColor Green
  exit 0
}

Write-Host "📝 3/5 Commit e push su GitHub..." -ForegroundColor Cyan
git add public/audio src/game/data/soundtrack.json package.json src/game/ChangelogData.js CLAUDE.md GEMINI.md
git commit -q -m "feat(radio): add new soundtrack songs (v$version)"
if ($LASTEXITCODE -ne 0) { Stop-Con "Commit fallito." }
git push -q origin main
if ($LASTEXITCODE -ne 0) { Stop-Con "Push fallito (il commit è fatto in locale: rilancia 'git push origin main')." }

Write-Host "🚀 4/5 Deploy su Cloudflare..." -ForegroundColor Cyan
.\node_modules\.bin\cf.cmd deploy --prebuilt
if ($LASTEXITCODE -ne 0) { Stop-Con "Deploy fallito. Riprova con: .\node_modules\.bin\cf.cmd deploy --prebuilt" }

Write-Host "🔎 5/5 Verifico il sito (45 secondi)..." -ForegroundColor Cyan
Start-Sleep -Seconds 45
try {
  $live = (Invoke-RestMethod -Uri 'https://casino-bero.alexarrig.workers.dev/api/version').version
} catch {
  $live = 'non raggiungibile'
}
if ($live -eq $version) {
  Write-Host "✅ Fatto! Il gioco online è alla v$version con le nuove canzoni." -ForegroundColor Green
} else {
  Write-Host "⚠️ Il sito risponde '$live' invece di '$version'. Riprova tra un minuto: può essere la cache." -ForegroundColor Yellow
}

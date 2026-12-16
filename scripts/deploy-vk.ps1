param(
  [string]$AppId = '',
  [string]$TokenFile = ''
)

# Деплой на хостинг VK Mini Apps.
# Токен НЕ сохраняется в проекте и не попадает в историю команд:
#   - по умолчанию запрашивается скрытым вводом (Read-Host -AsSecureString);
#   - либо читается из файла -TokenFile и удаляется после деплоя.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$configPath = Join-Path $root 'vk-hosting-config.json'
if (-not (Test-Path $configPath)) {
  Copy-Item (Join-Path $root 'vk-hosting-config.json.example') $configPath
}
$cfg = Get-Content $configPath -Raw -Encoding UTF8 | ConvertFrom-Json
if ($AppId) {
  $cfg.app_id = "$AppId".Trim()
  $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($configPath, ($cfg | ConvertTo-Json -Depth 5), $utf8NoBom)
}
if (-not $cfg.app_id -or "$($cfg.app_id)" -match 'ВАШ|YOUR') {
  throw "Укажите App ID: .\scripts\deploy-vk.ps1 -AppId 12345678 (или впишите app_id в vk-hosting-config.json)"
}

if ($TokenFile) {
  if (-not (Test-Path $TokenFile)) { throw "Файл с токеном не найден: $TokenFile" }
  $token = (Get-Content $TokenFile -Raw).Trim()
} else {
  $secure = Read-Host 'Вставьте сервисный ключ доступа VK (ввод скрыт)' -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { $token = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
  $token = $token.Trim()
}
if (-not $token) { throw 'Пустой токен' }

$env:MINI_APPS_ACCESS_TOKEN = $token
$token = $null
try {
  npx --yes @vkontakte/vk-miniapps-deploy
  $code = $LASTEXITCODE
} finally {
  Remove-Item Env:MINI_APPS_ACCESS_TOKEN -ErrorAction SilentlyContinue
  if ($TokenFile -and (Test-Path $TokenFile)) { Remove-Item -Force $TokenFile -ErrorAction SilentlyContinue }
}
exit $code

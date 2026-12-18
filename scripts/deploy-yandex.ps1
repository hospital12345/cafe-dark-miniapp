#requires -Version 5.1
<#
  Деплой API кофейни в Yandex Cloud:
    - приватный бакет Object Storage (данные: state.json и загруженные картинки)
    - сервисный аккаунт с ролью storage.editor и статическим ключом доступа
    - функция Cloud Functions (Node.js 22), публичный HTTPS-вызов
  Требуется установленный и инициализированный Yandex Cloud CLI (yc init).
  Секреты можно передать через переменные окружения CAFE_ADMIN_PIN, CAFE_CASHIER_PIN,
  CAFE_SESSION_SECRET — иначе скрипт запросит их интерактивно.
  Состояние деплоя (id функции, ключи) хранится в server/yandex/.deploy-state.json и не коммитится.
#>
param(
  [string]$FunctionName = 'cafe-orders-api',
  [string]$BucketName = '',
  [string]$YcPath = '',
  [string]$AdminPin = '',
  [string]$CashierPin = '',
  [string]$SessionSecret = '',
  [switch]$ForceNewKey
)

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
$stateFile = Join-Path $root 'server\yandex\.deploy-state.json'

function Read-SecretPlain([string]$prompt) {
  $sec = Read-Host $prompt -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

if (-not $YcPath) {
  $cmd = Get-Command yc -ErrorAction SilentlyContinue
  if ($cmd) { $YcPath = $cmd.Source }
  elseif ($env:YC_PATH -and (Test-Path $env:YC_PATH)) { $YcPath = $env:YC_PATH }
  elseif (Test-Path (Join-Path $HOME 'yandex-cloud\bin\yc.exe')) { $YcPath = Join-Path $HOME 'yandex-cloud\bin\yc.exe' }
}
if (-not $YcPath -or -not (Test-Path $YcPath)) {
  throw 'yc CLI не найден. Установите Yandex Cloud CLI и выполните yc init (или передайте -YcPath).'
}

function Invoke-Yc {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Args2)
  $out = & $YcPath @Args2 2>&1 | Out-String
  if ($LASTEXITCODE -ne 0) {
    $cmdName = ($Args2 | Select-Object -First 3) -join ' '
    $safeOut = $out
    if ($env:CAFE_SESSION_SECRET) { $safeOut = $safeOut.Replace($env:CAFE_SESSION_SECRET, '***') }
    $safeOut = $safeOut -replace 'YC_SECRET_ACCESS_KEY=[^,\s]+', 'YC_SECRET_ACCESS_KEY=***'
    $safeOut = $safeOut -replace 'SESSION_SECRET=[^,\s]+', 'SESSION_SECRET=***'
    $safeOut = $safeOut -replace 'VK_NOTIFY_TOKEN=[^,\s]+', 'VK_NOTIFY_TOKEN=***'
    throw "yc $cmdName завершился с ошибкой:`n$safeOut"
  }
  return $out
}

$folderId = (& $YcPath config get folder-id 2>$null | Out-String).Trim()
if (-not $folderId) {
  throw 'CLI не авторизован или не выбран каталог. Выполните: yc init'
}

$state = $null
if (Test-Path $stateFile) {
  try { $state = Get-Content $stateFile -Raw -Encoding UTF8 | ConvertFrom-Json } catch { $state = $null }
}
function StateVal([string]$name) {
  if ($state -and $state.PSObject.Properties[$name]) { return [string]$state.$name }
  return ''
}

if (-not $AdminPin) { $AdminPin = $env:CAFE_ADMIN_PIN }
if (-not $AdminPin) { $AdminPin = Read-SecretPlain 'Код владельца (ADMIN_PIN)' }
if (-not $CashierPin) { $CashierPin = $env:CAFE_CASHIER_PIN }
if (-not $CashierPin) { $CashierPin = Read-SecretPlain 'Код кассира (CASHIER_PIN)' }
if ($AdminPin.Length -lt 6 -or $CashierPin.Length -lt 6) {
  throw 'ADMIN_PIN и CASHIER_PIN должны быть не короче 6 символов.'
}
if (-not $SessionSecret) { $SessionSecret = $env:CAFE_SESSION_SECRET }
if (-not $SessionSecret) { $SessionSecret = StateVal 'sessionSecret' }
if (-not $SessionSecret) {
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $bytes = New-Object byte[] 32
  $rng.GetBytes($bytes)
  $SessionSecret = -join ($bytes | ForEach-Object { $_.ToString('x2') })
}
$vkToken = $env:CAFE_VK_NOTIFY_TOKEN
if (-not $vkToken) { $vkToken = StateVal 'vkNotifyToken' }
$vkIds = $env:CAFE_VK_NOTIFY_IDS
if (-not $vkIds) { $vkIds = StateVal 'vkNotifyIds' }
$vkGroup = $env:CAFE_VK_GROUP_ID
if (-not $vkGroup) { $vkGroup = StateVal 'vkGroupId' }

# --- Бакет ---
if (-not $BucketName) { $BucketName = StateVal 'bucket' }
if (-not $BucketName) { $BucketName = 'cafe-orders-data-' + (Get-Random -Minimum 100000 -Maximum 999999) }
& $YcPath storage bucket get $BucketName --format json *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Создаём бакет $BucketName ..."
  Invoke-Yc storage bucket create --name $BucketName | Out-Null
} else {
  Write-Host "Бакет $BucketName уже существует."
}

# --- Сервисный аккаунт и права ---
$saName = 'cafe-orders-sa'
$saId = ''
$saOut = & $YcPath iam service-account get --name $saName --format json 2>$null | Out-String
if ($LASTEXITCODE -ne 0 -or -not $saOut.Trim()) {
  Write-Host "Создаём сервисный аккаунт $saName ..."
  Invoke-Yc iam service-account create --name $saName | Out-Null
  $saOut = Invoke-Yc iam service-account get --name $saName --format json
}
$saObj = $saOut | ConvertFrom-Json
$saId = $saObj.id
Write-Host "Сервисный аккаунт: $saId"
& $YcPath resource-manager folder add-access-binding --id $folderId --role storage.editor --service-account-id $saId *> $null
if ($LASTEXITCODE -ne 0) { Write-Host 'Привязка storage.editor уже существует или не требуется.' }

# --- Статический ключ доступа ---
$accessKeyId = StateVal 'accessKeyId'
$secretAccessKey = StateVal 'secretAccessKey'
if ($ForceNewKey -or -not $accessKeyId -or -not $secretAccessKey) {
  Write-Host 'Создаём статический ключ доступа для Object Storage ...'
  $akOut = Invoke-Yc iam access-key create --service-account-name $saName --format json
  $ak = $akOut | ConvertFrom-Json
  $accessKeyId = $ak.access_key.key_id
  $secretAccessKey = $ak.secret
}

# --- Функция ---
$fnOut = & $YcPath serverless function get --name $FunctionName --format json 2>$null | Out-String
if ($LASTEXITCODE -ne 0 -or -not $fnOut.Trim()) {
  Write-Host "Создаём функцию $FunctionName ..."
  Invoke-Yc serverless function create --name $FunctionName | Out-Null
  $fnOut = Invoke-Yc serverless function get --name $FunctionName --format json
}
$fnObj = $fnOut | ConvertFrom-Json
$fnId = $fnObj.id
$publicUrl = "https://functions.yandexcloud.net/$fnId"
Write-Host "Функция: $fnId ($publicUrl)"

# --- Сборка архива ---
$buildDir = Join-Path $root 'server\yandex\.build'
$zipPath = Join-Path $root 'server\yandex\.build-function.zip'
if (Test-Path $buildDir) { Remove-Item -Recurse -Force $buildDir }
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }
New-Item -ItemType Directory -Force -Path (Join-Path $buildDir 'lib') | Out-Null
Copy-Item (Join-Path $root 'server\yandex\index.js') (Join-Path $buildDir 'index.js') -Force
Copy-Item (Join-Path $root 'server\yandex\lib\s3-kv.js') (Join-Path $buildDir 'lib\s3-kv.js') -Force
Copy-Item (Join-Path $root 'server\orders-worker.js') (Join-Path $buildDir 'lib\orders-worker.mjs') -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($zipPath, 'Create')
try {
  foreach ($f in Get-ChildItem $buildDir -Recurse -File) {
    $rel = $f.FullName.Substring($buildDir.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $f.FullName, $rel) | Out-Null
  }
} finally { $zip.Dispose() }

# --- Версия функции ---
$envList = @(
  "ADMIN_PIN=$AdminPin",
  "CASHIER_PIN=$CashierPin",
  "SESSION_SECRET=$SessionSecret",
  "YC_BUCKET=$BucketName",
  "YC_ACCESS_KEY_ID=$accessKeyId",
  "YC_SECRET_ACCESS_KEY=$secretAccessKey",
  "YC_S3_REGION=ru-central1",
  "CAFE_PUBLIC_URL=$publicUrl"
)
if ($vkToken) { $envList += "VK_NOTIFY_TOKEN=$vkToken" }
if ($vkIds) { $envList += "VK_NOTIFY_IDS=$vkIds" }
if ($vkGroup) { $envList += "VK_GROUP_ID=$vkGroup" }
$envString = $envList -join ','
Write-Host 'Загружаем новую версию функции ...'
Invoke-Yc serverless function version create `
  --function-name $FunctionName `
  --runtime nodejs22 `
  --entrypoint index.handler `
  --memory 256MB `
  --execution-timeout 10s `
  --source-path $zipPath `
  --environment $envString | Out-Null

& $YcPath serverless function allow-unauthenticated-invoke --name $FunctionName *> $null

$stateObj = [ordered]@{
  folderId = $folderId
  functionName = $FunctionName
  functionId = $fnId
  publicUrl = $publicUrl
  bucket = $BucketName
  saName = $saName
  saId = $saId
  accessKeyId = $accessKeyId
  secretAccessKey = $secretAccessKey
  region = 'ru-central1'
  sessionSecret = $SessionSecret
  vkNotifyToken = $vkToken
  vkNotifyIds = $vkIds
  vkGroupId = $vkGroup
  updatedAt = (Get-Date).ToString('s')
}
$stateObj | ConvertTo-Json | Set-Content -Path $stateFile -Encoding UTF8

Write-Host ''
Write-Host 'Готово! Адрес API:'
Write-Host "  $publicUrl"
Write-Host 'Не коммитьте server/yandex/.deploy-state.json (в нём ключи доступа).'

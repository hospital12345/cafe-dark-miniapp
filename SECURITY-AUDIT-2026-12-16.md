# Security Audit Report — «Кофе и десерты» VK Mini App

**Target:** `cafe-dark-miniapp` (статический SPA: `index.html`, `assets/js/app.js`, `assets/js/config.js`, `assets/css/style.css`; backend-пример: `server/orders-worker.js`; деплой: `scripts/deploy-vk.ps1`, `scripts/build-dist.mjs`, `vk-hosting-config.json`)  
**Date:** 2026-12-16  
**Auditor:** Automated Security Skill (`unified-security`)  
**Статус:** аудит выполнен, исправления внесены, повторная проверка пройдена.  
**Обновление после аудита:** по требованию заказчика внутренние отзывы удалены — экран «Отзывы» теперь показывает только виджет и ссылку на отзывы Яндекс Карт; API-действие `review`, публичный `GET` отзывов, `reviewsWebhookUrl` и `seedReviews` удалены (это дополнительно сократило поверхность атаки).

## Executive Summary

Исходная версия имела критическую проблему: готовый Cloudflare Worker был публичным API без аутентификации, а «секретный путь» и PIN кассира находились в клиентском бандле. Дополнительно VK-хостинг публиковал `.git`, `server/` и конфиги, а в панели кассира был stored XSS через неэкранированное `qty`.

Все критические и высокие риски в коде устранены:

- Worker переписан: `/api`, серверная проверка цен и статусов, HMAC-токен кассира, rate limit по хэшу IP, лимит размера тела, CORS allowlist, fail-closed без `ADMIN_PIN`/`SESSION_SECRET`.
- Панель кассира: серверная авторизация при подключённом API; в локальном режиме — только SHA-256 хэш кода и закрытый вход при пустом значении.
- XSS: `esc(it.qty)` + нормализация всех заказов/отзывов/анкет на клиенте и сервере; добавлены CSP и sandbox для внешних iframe.
- Деплой на VK идёт только из чистого `dist/` (index.html + assets); проверено — `.git`, `server/`, `vk-hosting-config.json`, README, скрипты отдают 403.
- Зависимость деплоя зафиксирована (`@vkontakte/vk-miniapps-deploy@1.0.4`, `package-lock.json`).

**Требуют действий владельца (вне кода):**
1. Перевыпустить сервисный ключ VK, который ранее был отправлен в переписке (в репозитории и истории git его нет).
2. Развернуть `server/orders-worker.js` в Cloudflare, задать `ADMIN_PIN` (6+ символов, не `2468`) и `SESSION_SECRET`, прописать `ordersApiUrl` в `config.js`.
3. Старые версии приложения на прежних URL VK-хостинга всё ещё отдают старые файлы (включая `.git`); секретов в них нет, но стоит очистить старые версии в панели VK, если это доступно.

---

## Findings и статус исправлений

### Critical

#### C1. Публичный API без аутентификации + секретный путь в клиенте — ИСПРАВЛЕНО
- **Location (было):** `server/orders-worker.js:20, 25-31, 51-104`; `assets/js/config.js:25-28`; `README.md:55`
- **Причина:** единственной защитой был `SECRET_PATH`, передаваемый в публичный `config.js`; дефолт `cafe-orders-change-me-9f3a7c2e1b`; `GET` отдавал все заказы/отзывы/анкеты, `POST` без авторизации менял статусы; `Access-Control-Allow-Origin: *`.
- **Fix:**
  - Убран `SECRET_PATH`; API доступен по `/api`.
  - Публично: `create` (только ids/opts/qty + имя/телефон/самовывоз), `survey`, `statuses` (только статус по `id+code`). Отзывы — только на Яндекс Картах (виджет в iframe с sandbox), внутренних отзывов и их API нет.
  - `admin-login` → HMAC-SHA256 токен на 12 часов (`SESSION_SECRET`), `admin-state` и `status` — только с `Authorization: Bearer`.
  - `ADMIN_PIN` и `SESSION_SECRET` — только в переменных Cloudflare Worker; без них админ-вход возвращает 503 (fail closed).
  - `ADMIN_PIN` короче 6 символов отклоняется.

### High

#### H1. Клиентская авторизация панели кассира (PIN в JS, forgeable sessionStorage, fail-open) — ИСПРАВЛЕНО
- **Location (было):** `assets/js/config.js:31`, `assets/js/app.js:56, 1691-1710`, `assets/js/app.js:1441`
- **Причина:** `adminPin: '2468'` в открытом конфиге; флаг `sessionStorage['cafe_admin_ok']='1'` ставил сам клиент; `if (!CFG.adminPin || val === CFG.adminPin)` пускал при пустом PIN; нет ограничения попыток.
- **Fix:**
  - При подключённом API вход проверяет Worker (`POST {action:'admin-login'}`), клиент получает только подписанный токен; все админ-действия — с Bearer-токеном; при 401 сессия сбрасывается.
  - В локальном режиме в конфиге только `adminPinHash` (SHA-256, по умолчанию хэш `2468`); пустой хэш закрывает вход; сравнение через WebCrypto.
  - Лимит попыток входа: 5 за 5 минут на IP (Worker).
  - Локальный режим явно задокументирован как барьер, а не серверная защита (данные и так в этом браузере).

#### H2. Stored XSS через `it.qty` — ИСПРАВЛЕНО
- **Location (было):** `assets/js/app.js:1183` (`adminMsgHTML`), `assets/js/app.js:1463` (`ordersHTML`)
- **Причина:** `it.qty` вставлялся в `innerHTML` без `esc()`; заказ с другого устройства мог содержать HTML/JS.
- **Fix:** `esc(it.qty)` в обоих местах; `sanitizeOrder()`/`sanitizeSurvey()`/`sanitizeReview()` нормализуют типы, числа, даты, длины и статусы на входе (localStorage/API); Worker также валидирует и обрезает поля. Проверено payload'ом `<img src=x onerror=...>` — рендерится как текст, `window.__xss` = 0.

#### H3. Клиент управлял ценой, составом, номером и статусом заказа — ИСПРАВЛЕНО
- **Location (было):** `server/orders-worker.js:75-87`, `assets/js/app.js:1879-1904`
- **Fix:** Worker принимает только `items: [{id, qty, opts}]`, имя, телефон, способ/время самовывоза. Цены, сумма, название, подпись опций, `id`, `num`, `code`, `status: 'new'` и `history` считаются/генерируются на сервере по встроенному меню (`MENU` в воркере). `status` меняется только через авторизованный endpoint и только из белого списка. Клиент при подключённом API использует заказ, возвращённый сервером (и не сохраняет заказ при ошибке сети/валидации).
- **Проверка:** POST с `status:'done', total:0, code:'X-999'` вернул `status:'new'`, `total:1040`, серверный код `C-001`.

#### H4. Нет rate limiting / cooldown по IP и ограничений размера — ИСПРАВЛЕНО
- **Location (было):** `server/orders-worker.js:51-104, 68`; `assets/js/app.js:1713-1907`
- **Fix:** В Worker добавлены лимиты по хэшу `CF-Connecting-IP` (сырой IP не хранится): `create` 5/2 мин, `review` 2/10 мин, `survey` 2/15 мин, `statuses` 30/60 сек, `admin-login` 5/5 мин, `admin-state` 60/60 сек, `status` 120/60 сек; ответ `429` + `Retry-After`; лимит тела 16 КБ (`413`), обязательный `Content-Type: application/json` (`415`), ограничения длины всех полей. На клиенте — защита от двойной отправки и понятное сообщение «Слишком часто. Попробуйте снова через N мин.».
- **Проверка:** 6-й заказ/3-й отзыв/6-я попытка входа с одного IP → `429`; UI показывает сообщение и не добавляет отзыв локально.

#### H5. VK-хостинг публиковал `.git`, `server/`, `vk-hosting-config.json`, скрипты — ИСПРАВЛЕНО для новых деплоев
- **Location (было):** `vk-hosting-config.json:2` (`static_path: "."`), `scripts/deploy-vk.ps1:43`
- **Fix:** добавлен `scripts/build-dist.mjs` (копирует только `index.html` + `assets/`, исключает `assets/img/incoming`); `static_path: "dist"` в конфиге и примере; `deploy-vk.ps1` собирает `dist` перед деплоем. `build.zip` и `dist/` в `.gitignore`, `build.zip` удалён из индекса git.
- **Проверка нового прода:** `/ .git/HEAD`, `/.git/config`, `/server/orders-worker.js`, `/vk-hosting-config.json`, `/README.md`, `/scripts/deploy-vk.ps1` → 403; `build.zip` содержит только `assets/` и `index.html`.
- **Остаточный риск:** старые версии на прежних URL (`…ab68fee43104…`, `…0cb3f04bd7c0…`, `…63b3c86d3c96…`) всё ещё отдают старые файлы, включая `.git/HEAD`. Секретов в них нет (проверено историю и архивы), но старые версии стоит очистить в панели VK при возможности. В репозитории старый `build.zip` остаётся в истории git (секретов нет); при необходимости историю можно переписать (`git filter-repo --path build.zip --invert-paths`).

#### H6. Скомпрометированный сервисный токен VK — ТРЕБУЕТСЯ ДЕЙСТВИЕ ВЛАДЕЛЬЦА
- **Location:** вне репозитория (переписка), `README.md`, `scripts/deploy-vk.ps1:40-47`
- **Проверка:** в рабочем дереве, истории git и старых `build.zip` литерал токена не найден.
- **Fix:** перевыпустить сервисный ключ в настройках VK, старый отозвать; больше не присылать в чат; скрипт деплоя читает токен скрытым вводом/из файла и удаляет файл.

### Medium

#### M1. Нет CSP/security-заголовков, iframe без sandbox — ИСПРАВЛЕНО (частично на стороне приложения)
- **Location:** `index.html:1-16`, `assets/js/app.js` (iframe карты), `assets/js/app.js` (iframe отзывов Яндекса)
- **Fix:** добавлены `<meta http-equiv="Content-Security-Policy">` (`default-src 'self'; script-src 'self'; connect-src 'self' https://*.workers.dev; frame-src https://yandex.ru https://*.yandex.ru; object-src 'none'; base-uri 'none'; form-action 'self'`) и `<meta name="referrer" content="strict-origin-when-cross-origin">`. Оба iframe (карта и отзывы Яндекса) получили `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"` и `referrerpolicy="no-referrer"`. Внешние ссылки — `rel="noopener noreferrer"`.
- **Остаточно:** HSTS/X-Content-Type-Options/Referrer-Policy как HTTP-заголовки и `frame-ancestors` нельзя задать meta-тегом и они не настраиваются в VK-хостинге из репозитория (у GitHub Pages есть HSTS). При подключении API на своём домене добавьте его в `connect-src`. Проверено: CSP не блокирует приложение/карту/виджет отзывов.

#### M2. Нет валидации схемы данных из API/localStorage — ИСПРАВЛЕНО
- **Location (было):** `assets/js/app.js:170-212, 236-248, 1178-1215, 1446-1483`; `server/orders-worker.js:75-97`
- **Fix:** `sanitizeOrder`, `sanitizeReview`, `sanitizeSurvey` на клиенте (типы, массивы, даты, числовые лимиты); безопасные `formatOrderDate`/`formatTime`/`formatDay` с fallback `—`; серверная валидация/нормализация всех входящих полей. Проверено заказом с `items` не-массивом, битой датой, `status:'<img…>'` — экраны не падают, статус → «Новый», дата → fallback.

#### M3. Приватность и хранение ПДн — ЧАСТИЧНО ИСПРАВЛЕНО, НУЖНЫ ОРГАНИЗАЦИОННЫЕ МЕРЫ
- **Location:** `assets/js/config.js:17-28`, `assets/js/app.js:14-21`, `server/orders-worker.js:60-62`
- **Fix в коде:** имя и телефон обязательны и валидируются (имя 2–60, телефон 10–15 цифр); все заказы/анкеты с ПДн отдаются только по авторизованному токену; публичный `statuses` возвращает только `status/updatedAt/history` по паре `id+code`; клиент больше не смешивает чужие заказы со своими (админ-данные в `adminOrders`, клиентские — в `state.orders`); сырой IP не хранится (хэш).
- **Остаточно:** KV/localStorage хранят ПДн в открытом виде; нет автоматического TTL/удаления старых записей и политики конфиденциальности/согласия. Рекомендуется: настроить ретеншн (очистка старых заказов/анкет), опубликовать политику конфиденциальности и согласие, ограничить состав данных в вебхуках. Воркер ограничивает количество записей (300 заказов / 500 отзывов / 500 анкет).

#### M4. CORS `*` и отсутствие проверки Origin — ИСПРАВЛЕНО
- **Location (было):** `server/orders-worker.js:25-31, 53`
- **Fix:** CORS только для разрешённых Origin: прод/стейдж-хосты приложения VK по шаблону, `https://hospital12345.github.io`, `localhost`/`127.0.0.1` для разработки, плюс список `ALLOWED_ORIGINS`. Для чужих Origin — `403` без CORS-заголовков; `Vary: Origin`. `Access-Control-Allow-Origin` никогда не `*`. Проверено тестами.

#### M5. Supply chain: unpinned deploy-инструмент, нет lockfile — ИСПРАВЛЕНО (частично)
- **Location (было):** `package.json:8`, `scripts/deploy-vk.ps1:43`
- **Fix:** `@vkontakte/vk-miniapps-deploy` зафиксирован на `1.0.4` в `devDependencies`, создан `package-lock.json` (109 пакетов с integrity), `deploy-vk.ps1` ставит зависимости через `npm ci` и запускает локальный бинарник из `node_modules`, без `npx --yes` из сети. `vk-bridge.min.js` остаётся локальным вендорным файлом (версия в файле не указана).
- **Остаточно:** `npm audit` показывает 6 moderate-уязвимостей в dev-зависимостях самого деплой-инструмента (`zip-a-folder` → `archiver` → `glob`, исправлений в версии 1.0.4 нет). Они не попадают в клиентский бандл и выполняются только при локальном деплое; при возможности обновляйте инструмент/запускайте в изолированном окружении.

#### M6. KV: отсутствие атомарности и единый документ состояния — ЧАСТИЧНО ИСПРАВЛЕНО
- **Location:** `server/orders-worker.js:47-49` (было 37-49), `75-103`
- **Fix:** серверные лимиты длины полей, `history` обрезается до 30 записей, лимиты количества записей, размер тела 16 КБ, rate limit. Один ключ `state` сохранён для простоты настройки (KV бесплатный, без Durable Objects).
- **Остаточно:** read-modify-write единого JSON в KV не атомарен: при одновременных заказах возможна потеря обновлений (lost update); лимиты KV-счётчиков приблизительные. Для высокой нагрузки рекомендуется Durable Object / D1 с транзакциями (описано в шапке воркера).

### Low

#### L1. Нет журналирования событий безопасности — НЕ ИСПРАВЛЕНО (рекомендация)
- **Location:** `server/orders-worker.js`; `assets/js/app.js` (ошибки API показываются пользователю, но не логируются)
- **Fix:** добавить структурные логи Worker (action, результат, хэш IP, без ПДн) через Cloudflare Logpush/внешний логгер и алерты на `rate_limited`/`invalid_pin`/`origin_not_allowed`.

#### L2. Агрессивное кэширование `index.html` на VK-хостинге — ВНЕ КОДА
- **Наблюдение:** VK-хостинг отдаёт `index.html` с `Cache-Control: max-age=2592000`; каждый деплой меняет URL, но старые версии могут быть доступны. Рекомендация — по возможности управлять кэшем на стороне хостинга.

---

## OWASP Top 10 (2025): итог после исправлений

| Категория | Статус | Комментарий |
|---|---|---|
| A01 Broken Access Control | ✅ исправлено | Серверный токен кассира, публичный API только с нужными данными, статусы по id+code |
| A02 Security Misconfiguration | ✅/⚠️ | CSP + чистый dist; HTTP-заголовки VK-хостинга вне контроля; старые версии на VK — очистить |
| A03 Supply Chain | ⚠️ частично | Версия зафиксирована, lockfile; 6 moderate в dev-зависимостях деплой-тула без фикса |
| A04 Cryptographic Failures | ✅ | HMAC-SHA256 токен, SHA-256 хэш локального PIN, TLS; секретов в клиенте нет |
| A05 Injection | ✅ | XSS закрыт (`esc`, нормализация, CSP); SQL/command injection отсутствуют |
| A06 Insecure Design | ✅/⚠️ | Серверные цены/статусы, лимиты; KV не атомарен — рекомендация DO/D1 |
| A07 Authentication Failures | ✅/⚠️ | Серверный PIN (6+), HMAC-токен, rate limit; токен VK перевыпустить |
| A08 Software/Data Integrity | ✅ | Схемы валидации, lockfile, pinned deploy, чистый dist |
| A09 Logging & Monitoring | ⚠️ | Не добавлено логирование событий — рекомендация |
| A10 Mishandling of Exceptional Conditions | ✅ | Fail-closed вход, безопасные fallback-даты/поля, ошибки API обрабатываются |

## Проверки (Clean Checks)

- **SQL Injection / Command Injection / Path Traversal:** не применимо/не обнаружено — нет SQL, нет пользовательских путей и вызовов ОС.
- **CSRF:** cookie-сессий нет; чужие Origin блокируются Worker'ом; при добавлении cookie-сессий потребуются SameSite/CSRF-токен.
- **Open Redirect:** только hash-маршруты и ссылки из конфига.
- **Скрытый код / обфускация:** детерминированный скан `.js/.html/.css/.json/.md/.ps1` — скрытых Unicode-символов, `eval`, `new Function`, `atob/btoa`, `document.write` нет; `postMessage` только в вендорном `vk-bridge.min.js`.
- **Секреты:** литералов токенов/паролей в репозитории, истории git и старых `build.zip` нет; `vk-hosting-config.json`, `node_modules`, `dist`, `build.zip` в `.gitignore`.
- **Внешние ссылки:** `target="_blank"` с `noopener noreferrer`; `tel:` в админке фильтруется до цифр/`+`.

## Выполненные проверки после исправлений

- `node --check assets/js/app.js assets/js/config.js` — OK.
- `npm run test:worker` — 11/11 тестов: CORS allowlist, обязательные имя/телефон, серверные цены/статусы, `statuses` без ПДн, удаление review API, опросы, fail-closed админ-вход, лимит попыток, Bearer-токен, смена статуса, rate limit 429, лимит тела 413, Content-Type 415, битый JSON/неизвестное действие 400.
- Playwright (локально и на тестовом same-origin сервере с реальным Worker):
  - заказ с опциями: итог клиента 1040 ₽ = итог сервера 1040 ₽, код `C-001`, статус `new`;
  - 3-я анкета подряд → 429 и сообщение о слишком частой отправке, локально не добавлена;
  - вход кассира: локальный `2468` в API-режиме отклонён, серверный `654321` принят; смена статуса → «Готовится»; у гостя в «Моих заказах» статус обновился на «Готовится»;
  - статистика: 3 ответа, 67% / 67%, диаграммы и топ имён, без анкет и имён гостей;
  - XSS-payload в `qty/name/phone/opts/status/pickup` — 0 срабатываний, 0 внедрённых узлов;
  - первый вопрос опроса на 320/360/390 px: `scrollWidth == clientWidth`, переносится в две строки;
  - CSP не блокирует приложение, карту и виджет отзывов Яндекса.
- Прод VK (новый URL `https://prod-app54970587-129a5f3ea573.pages-ac.vk-apps.ru/index.html`): открывается, CSP и новые функции на месте; `.git`, `server/`, конфиги, README, скрипты → 403; `build.zip` содержит только `assets/` и `index.html`.
- `npm audit`: 0 critical/high; 6 moderate в dev-зависимостях `@vkontakte/vk-miniapps-deploy` (не входят в прод-бандл, фикса в 1.0.4 нет).

## Приоритетный план дальнейших действий

1. Перевыпустить сервисный ключ VK (владелец).
2. Развернуть `server/orders-worker.js` в Cloudflare с `CAFE_DATA`, `ADMIN_PIN` (6+ символов), `SESSION_SECRET`; прописать `ordersApiUrl` в `config.js`; при необходимости добавить домен API в `connect-src` CSP.
3. Настроить ретеншн ПДн, политику конфиденциальности и согласие; по возможности очистить старые версии приложения в VK.
4. Добавить логирование/алерты Worker и при росте нагрузки перейти на Durable Objects/D1.
5. Следить за обновлениями `@vkontakte/vk-miniapps-deploy` и `vk-bridge.min.js`.

## Attribution and License

This skill is a curated, adapted work derived from:
- https://github.com/raroque/vibe-security-skill (MIT)
- https://github.com/BehiSecc/VibeSec-Skill (Apache-2.0)
- https://github.com/agamm/claude-code-owasp (MIT)
- https://github.com/trailofbits/skills (CC-BY-SA-4.0)

This unified skill is licensed under CC-BY-SA-4.0 to satisfy ShareAlike requirements.

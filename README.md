# Esco / Telegram Mini App

React + TypeScript + Vite + Cloudflare Workers. Чёрно-фиолетовый интерфейс с закреплёнными шапкой и вкладками. Единственная область прокрутки — содержимое экрана, только когда оно не помещается. Иконки — Lucide SVG, без emoji и иконочных шрифтов.

Экраны: главная, каталог, магазин, помощник, профиль. По последнему запросу владельца каталог содержит восемь референсных товаров Apple/Beats/Amazon с локальными фото; наличие в Esco не утверждается. Поиск, категории, карточки и подробности; данные в `src/catalog.ts`. Tactile Glass — только на навигации и кошельке, статическая замена при reduced motion / отсутствии WebGL2. Кошелёк — явно обозначенный пример, без денежной стоимости и реальных начислений.

## Локально
`npm ci`, затем `npm run dev`. Локальный тестовый профиль включён только в development на localhost. Production проверяет initData на Worker. Секреты — только Cloudflare Secrets / gitignored `.dev.vars`.

## Проверки и публикация
`npm run typecheck`, `npm run test:auth`, `npm run build`.

Для мобильных проверок запустить dev-сервер, затем `npx playwright test`. Нужны браузеры `npx playwright install chromium webkit`. Покрываются 360/390/430 px, короткий экран, отсутствие document-scroll, закреплённые панели, поиск пустого каталога, SVG-иконки, клавиатура и шторки. Telegram API в тестах имитируется; проверка настоящего телефона отдельно.

`npx cf deploy --prebuilt` публикует только готовую сборку в Worker `esco-miniapp`, аккаунт закреплён в `cloudflare.config.ts`. Ветка `feat/esco-miniapp`.

## Бот
`bot/` — отдельный Worker информационного бота, не включается в сборку Mini App. Для активации: сборка в bot через `npx vite build --ssr`, затем `scripts/activate-info-bot.mjs` через private secret runner с BOT_TOKEN и GEMINI_API_KEY. Скрипт проверяет доступность модели и генерацию до деплоя, затем настраивает webhook и команды. Введённый ключ Gemini отклонён Google (HTTP 400); Gemini и webhook пока не активированы. Встроенные FAQ работают локально.

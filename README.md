# Esco / Telegram Mini App

React + TypeScript + Vite + Cloudflare Workers. Чёрно-фиолетовый интерфейс с закреплёнными шапкой и вкладками. Единственная область прокрутки — содержимое экрана, только когда оно не помещается. Иконки — Lucide SVG, без emoji и иконочных шрифтов.

Экраны: главная, каталог, магазин, помощник, профиль. Чёрные поверхности, небольшой фиолетовый акцент и плавающая стеклянная навигация без сплошной подложки. Поиск, категории, карточки и подробности. Стартовая подборка Apple/Beats/Amazon дополнена API и хранением товаров в D1. Два подтверждённых Telegram-администратора могут добавлять, редактировать и удалять технику с фотографиями: **Профиль → Управление каталогом**. Подробности — `docs/catalog-admin.md`. Tactile Glass на навигации, панели магазина и кошельке; статическая замена при reduced motion / отсутствии WebGL2. Кошелёк — пример без денежной стоимости.

## Локально
`npm ci`, затем `npm run dev`. Локальный тестовый профиль включён только в development на localhost. Production проверяет initData на Worker. Секреты — только Cloudflare Secrets / gitignored `.dev.vars`.

## Проверки и публикация
`npm run typecheck`, `npm run test:auth`, `npm run build`.

Для мобильных проверок запустить dev-сервер, затем `npx playwright test`. Нужны браузеры `npx playwright install chromium webkit`. Покрываются 360/390/430 px, короткий экран, отсутствие document-scroll, закреплённые панели, поиск пустого каталога, SVG-иконки, клавиатура и шторки. Telegram API в тестах имитируется; проверка настоящего телефона отдельно.

`npx cf deploy --prebuilt` публикует только готовую сборку в Worker `esco-miniapp`, аккаунт закреплён в `cloudflare.config.ts`. Ветка `feat/esco-miniapp`.

## Бот
`bot/` — отдельный Worker информационного бота, не включается в сборку Mini App. Webhook, приветствие /start, адрес и общая кнопка приложения работают для всех пользователей. Gemini активирован на gemini-2.5-flash-lite: тот же ключ успешно проверен запросом генерации из Cloudflare (HTTP 200); локальный HTTP 400 не означал неверный ключ. Облачная проверка/активация: сборка в bot через `npx vite build --ssr`, затем `scripts/check-gemini-cloud.mjs` через private secret runner с GEMINI_API_KEY. Базовая активация без Gemini: `scripts/activate-basic-bot.mjs` через private secret runner. Временный диагностический доступ отключается после проверки.

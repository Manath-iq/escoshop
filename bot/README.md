# Esco / Telegram information bot

Separate Worker `esco-info-bot`. Does not build or deploy the Mini App frontend.

- `/start`: greeting, application button, assistant and address buttons.
- `/assistant`: starts informational question mode; `/menu` exits.
- `/store`: confirmed address and external map.
- `/help`: commands and notice that questions are sent to Google Gemini.
- Text-only, private chats; no unsolicited messages.
- Assistant covers shop facts, neutral label meanings and nicotine risks. It does not recommend products, nicotine strength, purchases, recipes or device settings.

Secrets: BOT_TOKEN, GEMINI_API_KEY, GEMINI_MODEL, WEBHOOK_SECRET. Private runner validates credentials, picks an available Flash Lite model, deploys and configures commands/webhook. No secrets in command arguments, code, git or logs.

D1 keeps update IDs for seven days, usage counters for two days, and assistant-mode state. It does not keep question or answer text. Maximum 20 AI questions per user/day, at least five seconds between them. Input capped at 1,200 characters; model timeout 20 seconds. Provider billing limits must be set in the Google project; this is not a global spending cap.

Build from this directory: `npx vite build --ssr`. Types: `npx tsc --noEmit`. Tests: `npx tsx --test policy.test.ts`. Apply migrations to the dedicated D1 before setting the webhook. Webhook requests must carry the Telegram secret header. Health: `/health`.

The system instruction constrains generated answers; the keyword prefilter is an additional shortcut, not a complete safety or topic classifier. No conversation history is sent to Gemini.

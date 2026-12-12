# Фиксированный масштаб Mini App

Пользователь явно попросил убрать приближение страницы внутри приложения.

Причина: viewport содержал только initial-scale, а touch-action:manipulation разрешает pinch-zoom. Фиксированный размер app-shell сам по себе не запрещает масштабирование WebView.

Изменения:
- viewport: initial/minimum/maximum-scale=1, user-scalable=no;
- html и dialog: touch-action:pan-x pan-y, без pinch-zoom и double-tap zoom;
- WebKit gesturestart/change/end, multitouch start/move и ctrl-wheel trackpad pinch отменяются непассивными обработчиками; одиночное касание и обычное колесо не блокируются;
- ввод не меньше 16px, text-size-adjust:100%; никакого blur на фокусе и запрета ввода;
- очистка обработчиков при размонтировании.

Физический наклон/волна карты остаются локальным эффектом элемента, не масштабированием документа. Браузерные тесты проверяют отмену событий, двойной touch tap и scale=1, фокус поля, открытие dialog, отсутствие горизонтального переполнения. Это не подтверждение поведения на настоящем iPhone в Telegram: системные настройки доступности/жесты вне WebView могут иметь приоритет.

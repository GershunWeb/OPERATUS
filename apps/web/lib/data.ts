export const metrics = [
  { label: "Выручка под контролем", value: "2,4 млн ₽", delta: "+18,6%" },
  { label: "Диалоги обработаны ИИ", value: "1 284", delta: "92% авто" },
  { label: "Открытые счета", value: "17", delta: "6 просрочено" },
  { label: "Сэкономлено времени", value: "146 ч", delta: "за месяц" }
];

export const integrations = [
  { name: "Telegram", type: "Сообщения", status: "Подключено", health: "good" },
  { name: "WhatsApp Business", type: "Сообщения", status: "Нужен токен", health: "warn" },
  { name: "Stripe", type: "Платежи", status: "Подключено", health: "good" },
  { name: "Google Sheets", type: "Документы", status: "Подключено", health: "good" },
  { name: "AmoCRM", type: "CRM", status: "Готово", health: "neutral" },
  { name: "Касса", type: "Онлайн-касса", status: "Готово", health: "neutral" }
];

export const tasks = [
  { title: "Согласовать закупку премиальной упаковки", status: "Ожидает", priority: "Высокий" },
  { title: "Отправить напоминание об оплате Ивану Соколову", status: "Готово", priority: "Высокий" },
  { title: "Сверить выплату Stripe с банковской выпиской", status: "В работе", priority: "Средний" }
];

export const conversations = [
  { name: "Мира Петрова", channel: "Telegram", text: "ИИ подготовил предложение на продление со ссылкой на счёт." },
  { name: "Иван Соколов", channel: "WhatsApp", text: "Напоминание об оплате запланировано на 10:00." },
  { name: "Елена Морозова", channel: "Почта", text: "Запрошенные документы приложены из Google Drive." }
];

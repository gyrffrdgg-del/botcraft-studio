/*
  Единая конфигурация сайта.
  Заполните phone и email — они автоматически появятся в шапке, футере, формах и на страницах услуг.
  Пока поля пустые, соответствующие ссылки скрыты, сайт работает без них.
*/
window.BC_CONFIG = {
  phone: "+7 989 651-91-28",       // например: "+7 999 123-45-67"
  email: "gyrffrdgg@icloud.com",   // например: "hello@botcraftstudio.ru"
  telegram: "https://t.me/Bot_Craft_StudioBot",
  telegramLabel: "@Bot_Craft_StudioBot",
  hiringTelegram: "https://t.me/BotCraftStudioOfferBot",
  max: "",                         // ссылка на MAX-бота, если есть

  // Вариант 1: свой приёмник (Cloudflare Worker или другой сервис).
  // URL должен принимать POST JSON и отвечать {ok:true}.
  leadEndpoint: "",
  careerEndpoint: "",

  // Вариант 2: Web3Forms — заявки приходят на e-mail, сервер не нужен.
  // Получите ключ на web3forms.com и вставьте сюда.
  web3formsKey: "",

  // Вариант 3: прямая отправка в Telegram без сервера.
  // Заявки уходят в личный чат владельца через Bot API.
  telegramBotToken: "8910800113:AAEnBwszYk4YSngwejqDATaTS_mvlEYnKQw",
  telegramChatId: "5551929342",
  hiringTelegramBotToken: "8765159997:AAHTUGQ0N1p0S4PuvFQYgW2YlJOyvUNTANs",
  hiringTelegramChatId: "5551929342",

  metrikaId: 111198502
};

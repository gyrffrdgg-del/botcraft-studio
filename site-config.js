/*
  Единая конфигурация сайта.
  Заполните phone и email — они автоматически появятся в шапке, футере, формах и на страницах услуг.
  Пока поля пустые, соответствующие ссылки скрыты, сайт работает без них.
*/
window.BC_CONFIG = {
  phone: "",                       // не публикуем: связь только в Telegram
  email: "",                       // не публикуем: связь только в Telegram
  telegram: "https://t.me/Bot_Craft_StudioBot",
  telegramLabel: "@Bot_Craft_StudioBot",
  hiringTelegram: "https://t.me/BotCraftStudioOfferBot",
  max: "",                         // ссылка на MAX-бота, если есть

  // Вариант 1: свой приёмник (Cloudflare Worker).
  // URL принимает POST JSON и отвечает {ok:true}.
  leadEndpoint: "https://botcraft-leads.gyrffrdgg.workers.dev/",
  careerEndpoint: "https://botcraft-leads.gyrffrdgg.workers.dev/",

  // Вариант 2: Web3Forms — заявки приходят на e-mail, сервер не нужен.
  // Получите ключ на web3forms.com и вставьте сюда.
  web3formsKey: "",

  // Вариант 3: прямая отправка в Telegram без сервера (резерв).
  // Токены намеренно убраны из клиентского кода: заявки идут через Worker.
  telegramBotToken: "",
  telegramChatId: "",
  hiringTelegramBotToken: "",
  hiringTelegramChatId: "",

  metrikaId: 111198502
};

/*
  Единая конфигурация сайта.
  Публичные контакты: e-mail и Telegram-менеджер (рабочий аккаунт для связи с клиентами).
  Публичный Telegram-бот не используется; бот принимает только заявки с сайта.
*/
window.BC_CONFIG = {
  phone: "",                       // не публикуем: нет проверенного номера
  email: "gyrffrdgg@icloud.com",   // живой контакт, отвечаем лично
  telegram: "https://t.me/Bot_Craft_Studio", // Telegram-менеджер (рабочий аккаунт для связи с клиентами)
  telegramLabel: "@Bot_Craft_Studio",
  hiringTelegram: "",              // вакансии тоже через e-mail
  max: "",                         // ссылка на MAX-бот, если есть

  // Свой приёмник: Cloudflare Worker. Принимает POST JSON и отвечает {ok:true}.
  leadEndpoint: "https://botcraft-leads.gyrffrdgg.workers.dev/",
  careerEndpoint: "https://botcraft-leads.gyrffrdgg.workers.dev/",

  // Резервный вариант: Web3Forms — заявки приходят на e-mail.
  web3formsKey: "",

  // Токены не храним в клиентском коде: заявки идут через Worker.
  telegramBotToken: "",
  telegramChatId: "",
  hiringTelegramBotToken: "",
  hiringTelegramChatId: "",

  metrikaId: 111198502
};

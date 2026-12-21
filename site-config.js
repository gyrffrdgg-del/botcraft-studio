/*
  Единая конфигурация сайта.
  Публичный контакт — живой e-mail: gyrffrdgg@icloud.com.
  Публичного Telegram-бота больше нет: бот гонит только заявки с сайта, диалог не ведёт.
*/
window.BC_CONFIG = {
  phone: "",                       // не публикуем: нет проверенного номера
  email: "gyrffrdgg@icloud.com",   // живой контакт, отвечаем лично
  telegram: "",                    // публичный контакт убран
  telegramLabel: "",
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

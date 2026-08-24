/**
 * All user-facing strings in three languages: Uzbek (uz), Russian (ru), English (en).
 */
import { Card, Color, Kind } from '../game/models';

export type Lang = 'uz' | 'ru' | 'en';
export const DEFAULT_LANG: Lang = 'uz';
export const LANGS: Lang[] = ['uz', 'ru', 'en'];

export const LANG_NAMES: Record<Lang, string> = {
  uz: "🇺🇿 O'zbekcha",
  ru: '🇷🇺 Русский',
  en: '🇬🇧 English',
};

export const COLOR_NAMES: Record<Lang, Record<Color, string>> = {
  uz: { red: '🔴 Qizil', yellow: '🟡 Sariq', green: '🟢 Yashil', blue: "🔵 Ko'k", wild: '⬛ Rangsiz' },
  ru: { red: '🔴 Красный', yellow: '🟡 Жёлтый', green: '🟢 Зелёный', blue: '🔵 Синий', wild: '⬛ Без цвета' },
  en: { red: '🔴 Red', yellow: '🟡 Yellow', green: '🟢 Green', blue: '🔵 Blue', wild: '⬛ Colorless' },
};

export const KIND_NAMES: Record<Lang, Partial<Record<Kind, string>>> = {
  uz: { skip: "O'tkazib yuborish", reverse: 'Teskari', draw2: '+2', wild: 'Rang tanlash', wild4: '+4 Rang tanlash' },
  ru: { skip: 'Пропуск', reverse: 'Реверс', draw2: '+2', wild: 'Выбор цвета', wild4: '+4 Выбор цвета' },
  en: { skip: 'Skip', reverse: 'Reverse', draw2: '+2', wild: 'Wild', wild4: 'Wild +4' },
};

type TextKey = keyof typeof T;

export const T = {
  choose_language: {
    uz: 'Tilni tanlang / Выберите язык / Choose language:',
    ru: 'Tilni tanlang / Выберите язык / Choose language:',
    en: 'Tilni tanlang / Выберите язык / Choose language:',
  },
  lang_set: {
    uz: "Til o'zbekcha qilib o'rnatildi ✅",
    ru: 'Язык установлен: русский ✅',
    en: 'Language set to English ✅',
  },
  welcome_private: {
    uz: "Salom! Men UNO botiman 🎴\n\nMen bilan guruhda o'ynash uchun:\n1. Meni guruhga qo'shing\n2. Guruhda /newgame buyrug'ini yuboring\n3. Kartalaringiz shu yerda, shaxsiy chatda ko'rinadi\n\nBuyruqlar: /newgame, /help, /lang",
    ru: 'Привет! Я UNO бот 🎴\n\nЧтобы играть в группе:\n1. Добавьте меня в группу\n2. Отправьте /newgame в группе\n3. Ваши карты будут показаны здесь, в личном чате\n\nКоманды: /newgame, /help, /lang',
    en: "Hi! I'm the UNO bot 🎴\n\nTo play in a group:\n1. Add me to a group\n2. Send /newgame in the group\n3. Your cards will be shown here, in this private chat\n\nCommands: /newgame, /help, /lang",
  },
  welcome_group: {
    uz: 'UNO bot guruhga qoshildi! Oyin boshlash uchun /newgame yuboring.',
    ru: 'UNO бот добавлен в группу! Отправьте /newgame чтобы начать игру.',
    en: 'UNO bot added to the group! Send /newgame to start a game.',
  },
  need_private_start: {
    uz: '⚠️ {name}, avval botga shaxsiy xabar yuboring (bot bilan /start bosing), aks holda kartalaringizni sizga yubora olmayman!',
    ru: '⚠️ {name}, сначала напишите боту в личку (нажмите /start), иначе я не смогу отправить вам карты!',
    en: "⚠️ {name}, please start a private chat with the bot first (press /start), otherwise I can't send you your cards!",
  },
  join_button: { uz: "➕ Qo'shilish", ru: '➕ Присоединиться', en: '➕ Join' },
  start_button: { uz: '▶️ Boshlash', ru: '▶️ Начать', en: '▶️ Start' },
  cancel_button: { uz: '❌ Bekor qilish', ru: '❌ Отмена', en: '❌ Cancel' },
  leave_button: { uz: '🚪 Chiqish', ru: '🚪 Выйти', en: '🚪 Leave' },
  already_joined: { uz: 'Siz allaqachon qoshilgansiz.', ru: 'Вы уже присоединились.', en: "You've already joined." },
  lobby_full: {
    uz: 'Lobbi tolgan (maksimal 10 oyinchi).',
    ru: 'Лобби заполнено (максимум 10 игроков).',
    en: 'Lobby is full (max 10 players).',
  },
  not_enough_players: {
    uz: 'Oyinni boshlash uchun kamida 2 oyinchi kerak.',
    ru: 'Для начала игры нужно минимум 2 игрока.',
    en: 'Need at least 2 players to start.',
  },
  only_host_can_start: {
    uz: 'Faqat oyinni boshlagan kishi uni start qila oladi.',
    ru: 'Только создатель игры может её начать.',
    en: 'Only the host can start the game.',
  },
  only_host_can_cancel: {
    uz: 'Faqat oyinni boshlagan kishi uni bekor qila oladi.',
    ru: 'Только создатель может отменить игру.',
    en: 'Only the host can cancel the game.',
  },
  no_active_lobby: {
    uz: "Faol lobbi topilmadi. /newgame bilan yangi oyin boshlang.",
    ru: 'Активное лобби не найдено. Начните новую игру: /newgame',
    en: 'No active lobby found. Start a new game with /newgame.',
  },
  game_already_running: {
    uz: 'Bu guruhda oyin allaqachon boshlangan.',
    ru: 'В этой группе игра уже идёт.',
    en: 'A game is already running in this group.',
  },
  cannot_dm_some_players: {
    uz: "❌ Oyin boshlanmadi: quyidagi oyinchilar botga shaxsiy /start bosmagan:\n{names}\nUlar buni qilishi va qayta urinib korishingiz kerak.",
    ru: '❌ Игра не началась: эти игроки не нажали /start боту в личке:\n{names}\nПопросите их сделать это и попробуйте снова.',
    en: "❌ Game didn't start: these players haven't pressed /start with the bot privately:\n{names}\nAsk them to do that and try again.",
  },
  game_started_group: {
    uz: "🎮 Oyin boshlandi! {count} oyinchi.\n\nBoshlangich karta: {card}\nNavbat: {player}\n\nKartalaringiz shaxsiy chatga yuborildi 📩",
    ru: '🎮 Игра началась! {count} игроков.\n\nПервая карта: {card}\nХод: {player}\n\nВаши карты отправлены в личку 📩',
    en: '🎮 Game started! {count} players.\n\nStarting card: {card}\nTurn: {player}\n\nYour cards were sent to your private chat 📩',
  },
  your_hand_header: {
    uz: 'Sizning kartalaringiz ({count} ta):',
    ru: 'Ваши карты ({count} шт.):',
    en: 'Your cards ({count}):',
  },
  your_turn_header: {
    uz: 'Sizning navbatingiz!\nUstidagi karta: {card}\nJoriy rang: {color}',
    ru: 'Ваш ход!\nВерхняя карта: {card}\nТекущий цвет: {color}',
    en: 'Your turn!\nTop card: {card}\nCurrent color: {color}',
  },
  waiting_turn: {
    uz: '⏳ Hozir {player} navbati.',
    ru: '⏳ Сейчас ход игрока {player}.',
    en: "⏳ It's {player}'s turn now.",
  },
  draw_button: { uz: '🎴 Karta olish', ru: '🎴 Взять карту', en: '🎴 Draw card' },
  uno_button: { uz: '🔥 UNO!', ru: '🔥 UNO!', en: '🔥 UNO!' },
  not_your_turn: { uz: 'Hozir sizning navbatingiz emas.', ru: 'Сейчас не ваш ход.', en: "It's not your turn." },
  not_playable: {
    uz: 'Bu kartani hozir tashlab bolmaydi.',
    ru: 'Эту карту сейчас нельзя положить.',
    en: "You can't play that card right now.",
  },
  choose_color: { uz: 'Rang tanlang:', ru: 'Выберите цвет:', en: 'Choose a color:' },
  drew_card_msg: { uz: 'Siz karta oldingiz: {card}', ru: 'Вы взяли карту: {card}', en: 'You drew: {card}' },
  deck_empty: {
    uz: 'Kolodada karta qolmadi!',
    ru: 'В колоде не осталось карт!',
    en: 'No cards left in the deck!',
  },
  play_this_drawn_card: {
    uz: 'Bu kartani darhol tashlaysizmi?',
    ru: 'Сыграть эту карту сразу?',
    en: 'Play this card right away?',
  },
  yes_button: { uz: '✅ Ha', ru: '✅ Да', en: '✅ Yes' },
  no_button: { uz: "➡️ Yoq, otkazaman", ru: '➡️ Нет, пропущу', en: '➡️ No, pass' },
  player_played: { uz: '🎴 {player}: {card}', ru: '🎴 {player}: {card}', en: '🎴 {player}: {card}' },
  player_drew_n: {
    uz: '{player} {n} ta karta oldi.',
    ru: '{player} взял {n} карт(ы).',
    en: '{player} drew {n} card(s).',
  },
  player_passed: { uz: '{player} navbatni otkazdi.', ru: '{player} пропустил ход.', en: '{player} passed.' },
  effect_skip: {
    uz: '⏭ {victim} navbati otkazib yuborildi!',
    ru: '⏭ Ход игрока {victim} пропущен!',
    en: "⏭ {victim}'s turn was skipped!",
  },
  effect_reverse: { uz: "🔄 Yonalish ozgardi!", ru: '🔄 Направление изменилось!', en: '🔄 Direction reversed!' },
  effect_draw2: {
    uz: '➕2 {victim} 2 ta karta oldi va navbati otkazildi!',
    ru: '➕2 {victim} взял 2 карты, и его ход пропущен!',
    en: '➕2 {victim} drew 2 cards and was skipped!',
  },
  effect_wild4: {
    uz: '➕4 {victim} 4 ta karta oldi va navbati otkazildi! Yangi rang: {color}',
    ru: '➕4 {victim} взял 4 карты, и его ход пропущен! Новый цвет: {color}',
    en: '➕4 {victim} drew 4 cards and was skipped! New color: {color}',
  },
  new_color_announcement: {
    uz: '🎨 Yangi rang: {color}',
    ru: '🎨 Новый цвет: {color}',
    en: '🎨 New color: {color}',
  },
  uno_declared: { uz: '🔥 {player} UNO deb baqirdi!', ru: '🔥 {player} закричал UNO!', en: '🔥 {player} shouted UNO!' },
  uno_nothing_to_declare: {
    uz: 'Hozir UNO deyishga hojat yoq.',
    ru: 'Сейчас не нужно кричать UNO.',
    en: "There's nothing to declare right now.",
  },
  catch_uno_button: {
    uz: '🚨 {name} UNO demadi! Ushlash',
    ru: '🚨 {name} не сказал UNO! Поймать',
    en: "🚨 {name} didn't say UNO! Catch",
  },
  uno_caught: {
    uz: '🚨 {accuser} {target}ni ushladi! {target} 2 ta jarima karta oldi.',
    ru: '🚨 {accuser} поймал {target}! {target} получил 2 штрафные карты.',
    en: '🚨 {accuser} caught {target}! {target} draws 2 penalty cards.',
  },
  uno_catch_failed: {
    uz: 'Bunday jarima yoq — u allaqachon xavfsiz.',
    ru: 'Штраф не применим — он уже в безопасности.',
    en: "No penalty applies — they're already safe.",
  },
  winner_announcement: {
    uz: 'G\'olib: {player}! Tabriklaymiz! 🎉',
    ru: 'Победитель: {player}! Поздравляем! 🎉',
    en: 'Winner: {player}! Congratulations! 🎉',
  },
  final_scoreboard: {
    uz: '📊 Yakuniy natija (qolgan kartalar boyicha):\n{rows}',
    ru: '📊 Итоговый результат (по оставшимся картам):\n{rows}',
    en: '📊 Final standings (by cards remaining):\n{rows}',
  },
  game_cancelled: { uz: 'Oyin bekor qilindi.', ru: 'Игра отменена.', en: 'Game cancelled.' },
  help_text: {
    uz: "🎴 UNO bot buyruqlari\n\n/newgame (yoki /game) — guruhda yangi oyin ochish\n/rating — golblar reytingi\n/lang — tilni ozgartirish\n/cancel — joriy oyinni bekor qilish (faqat host)\n/help — shu yordam\n\nOynash: kartalaringiz shaxsiy chatga yuboriladi, u yerdan tugmalar orqali oynaysiz. Oyin boshlangandan keyin ham '➕ Qoshilish' tugmasi orqali qoshilish mumkin.",
    ru: "🎴 Команды UNO бота\n\n/newgame (или /game) — открыть новую игру в группе\n/rating — рейтинг победителей\n/lang — сменить язык\n/cancel — отменить текущую игру (только хост)\n/help — эта справка\n\nИгра: ваши карты придут в личку, играйте через кнопки. Присоединиться можно и после начала игры кнопкой '➕ Присоединиться'.",
    en: "🎴 UNO bot commands\n\n/newgame (or /game) — open a new game in the group\n/rating — win leaderboard\n/lang — change language\n/cancel — cancel the current game (host only)\n/help — this help\n\nHow to play: your cards arrive in your private chat, play them with buttons. You can still join with the '➕ Join' button after the game has started.",
  },
  group_only: {
    uz: 'Bu buyruq faqat guruhlarda ishlaydi.',
    ru: 'Эта команда работает только в группах.',
    en: 'This command only works in groups.',
  },
  error_generic: {
    uz: 'Xatolik yuz berdi, qayta urinib koring.',
    ru: 'Произошла ошибка, попробуйте снова.',
    en: 'Something went wrong, please try again.',
  },
  ads_required_title: {
    uz: '📢 Oyinni boshlash uchun avval kanalimizga obuna boling!',
    ru: '📢 Чтобы начать игру, сначала подпишитесь на наш канал!',
    en: '📢 To start the game, please subscribe to our channel first!',
  },
  ads_subscribe_button: {
    uz: '📢 Kanalga obuna bolish',
    ru: '📢 Подписаться на канал',
    en: '📢 Subscribe to channel',
  },
  ads_check_button: { uz: '✅ Tekshirish', ru: '✅ Проверить', en: '✅ Check' },
  ads_not_subscribed_alert: {
    uz: 'Siz hali obuna bolmadingiz. Obuna bolib, "Tekshirish" tugmasini bosing.',
    ru: 'Вы ещё не подписались. Подпишитесь и нажмите "Проверить".',
    en: 'You haven\'t subscribed yet. Subscribe, then press "Check".',
  },
  ads_promo_group: {
    uz: "📢 Bizning kanalimizga obuna boling: {url}",
    ru: '📢 Подпишитесь на наш канал: {url}',
    en: '📢 Subscribe to our channel: {url}',
  },
  ads_check_success: {
    uz: "✅ Obuna tasdiqlandi! Endi botdan foydalanishingiz mumkin — avvalgi buyruq yoki tugmani qayta bosing.",
    ru: '✅ Подписка подтверждена! Теперь вы можете пользоваться ботом — повторите предыдущую команду или кнопку.',
    en: '✅ Subscription confirmed! You can now use the bot — please retry your previous command or button.',
  },
  no_permission: {
    uz: 'Sizda bu buyruqqa ruxsat yoq.',
    ru: 'У вас нет прав для этой команды.',
    en: "You don't have permission for this command.",
  },
  stats_title: {
    uz: '📊 Bot statistikasi',
    ru: '📊 Статистика бота',
    en: '📊 Bot statistics',
  },
  stats_total_users: {
    uz: '👥 Jami foydalanuvchilar: {count}',
    ru: '👥 Всего пользователей: {count}',
    en: '👥 Total users: {count}',
  },
  stats_subscribed: {
    uz: '📢 Obuna bolganlar (tekshirilgan): {count}',
    ru: '📢 Подписаны (проверено): {count}',
    en: '📢 Subscribed (verified): {count}',
  },
  stats_ads_disabled: {
    uz: '📢 Majburiy obuna ochilmagan.',
    ru: '📢 Обязательная подписка не включена.',
    en: '📢 Force-subscribe is not enabled.',
  },
  stats_active_games: {
    uz: '🎮 Faol oyinlar: {count}',
    ru: '🎮 Активные игры: {count}',
    en: '🎮 Active games: {count}',
  },
  late_join_hint: {
    uz: "\n\n➕ Oyin davomida ham '{join}' tugmasini bosib qoshilish mumkin (oldin botga shaxsiy /start bosgan bolishingiz kerak).",
    ru: "\n\n➕ Присоединиться можно и по ходу игры кнопкой '{join}' (нужно заранее нажать /start боту в личке).",
    en: "\n\n➕ You can still join mid-game with the '{join}' button (you must have pressed /start with the bot privately first).",
  },
  joined_ingame_group: {
    uz: '➕ {player} oyinga qoshildi ({count} oyinchi)!',
    ru: '➕ {player} присоединился к игре ({count} игроков)!',
    en: '➕ {player} joined the game ({count} players)!',
  },
  joined_ingame_hand_note: {
    uz: "Siz oyinga qoshildingiz! Sizga {count} ta karta berildi.",
    ru: 'Вы присоединились к игре! Вам роздано {count} карт.',
    en: "You've joined the game! You were dealt {count} cards.",
  },
  cannot_dm_join_ingame: {
    uz: 'Avval botga shaxsiy xabar yozing (@{username} — /start bosing), keyin qayta qoshiling.',
    ru: 'Сначала напишите боту в личку (@{username} — нажмите /start), затем присоединитесь снова.',
    en: 'First message the bot privately (@{username} — press /start), then join again.',
  },
  start_bot_button: { uz: '🤖 Botni ishga tushirish', ru: '🤖 Открыть бота', en: '🤖 Start the bot' },
  rating_title: { uz: "🏆 Reyting (goliblar soni boyicha)", ru: '🏆 Рейтинг (по числу побед)', en: '🏆 Rating (by wins)' },
  rating_row: {
    uz: "{rank}. {name} — {wins} g'olib / {games} oyin",
    ru: '{rank}. {name} — {wins} побед / {games} игр',
    en: '{rank}. {name} — {wins} wins / {games} games',
  },
  rating_empty: {
    uz: "Hali hech kim g'olib bolmagan. Birinchi bolib oyinni yakunlang!",
    ru: 'Пока никто не побеждал. Сыграйте первую игру до конца!',
    en: "Nobody has won a game yet. Finish a game to be the first!",
  },
} as const;

export function tr(key: TextKey, lang: Lang, vars?: Record<string, string | number>): string {
  const entry = T[key] as Record<Lang, string>;
  const template = entry?.[lang] ?? entry?.[DEFAULT_LANG] ?? String(key);
  if (!vars) return template;
  return Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), template);
}

export function colorName(color: Color, lang: Lang): string {
  return (COLOR_NAMES[lang] ?? COLOR_NAMES[DEFAULT_LANG])[color] ?? color;
}

export function cardLabel(card: Card, lang: Lang): string {
  const kindNames = KIND_NAMES[lang] ?? KIND_NAMES[DEFAULT_LANG];
  if (card.color === 'wild') return `⬛ ${kindNames[card.kind]}`;
  const c = colorName(card.color, lang);
  if (card.kind === 'number') return `${c} ${card.value}`;
  return `${c} ${kindNames[card.kind]}`;
}

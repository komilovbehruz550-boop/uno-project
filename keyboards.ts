import { Markup } from 'telegraf';
import { InlineKeyboardMarkup } from 'telegraf/typings/core/types/typegram';
import { UnoGame } from '../game/uno-game';
import { COLORS } from '../game/models';
import { Lang, tr, cardLabel, colorName, LANGS, LANG_NAMES } from '../i18n/locales';

export function languageKeyboard(): InlineKeyboardMarkup {
  return Markup.inlineKeyboard(
    LANGS.map((code) => [Markup.button.callback(LANG_NAMES[code], `lang:${code}`)]),
  ).reply_markup;
}

export function lobbyKeyboard(lang: Lang, isHost: boolean): InlineKeyboardMarkup {
  const rows = [
    [
      Markup.button.callback(tr('join_button', lang), 'lobby:join'),
      Markup.button.callback(tr('leave_button', lang), 'lobby:leave'),
    ],
  ];
  if (isHost) {
    rows.push([
      Markup.button.callback(tr('start_button', lang), 'lobby:start'),
      Markup.button.callback(tr('cancel_button', lang), 'lobby:cancel'),
    ]);
  }
  return Markup.inlineKeyboard(rows).reply_markup;
}

/** Shown on the lobby message once the game has started — only "Join" remains, so late-comers can still hop in. */
export function inGameJoinKeyboard(lang: Lang): InlineKeyboardMarkup {
  return Markup.inlineKeyboard([[Markup.button.callback(tr('join_button', lang), 'lobby:join')]]).reply_markup;
}

export function handKeyboard(game: UnoGame, uid: number, lang: Lang): InlineKeyboardMarkup {
  const playable = new Set(game.playableIndices(uid));
  const hand = game.hands.get(uid) ?? [];
  const rows = hand.map((card, i) => {
    const mark = playable.has(i) ? '✅ ' : '▫️ ';
    return [Markup.button.callback(`${mark}${cardLabel(card, lang)}`, `play:${i}`)];
  });
  rows.push([Markup.button.callback(tr('draw_button', lang), 'draw')]);
  if (game.unoPending.has(uid)) {
    rows.push([Markup.button.callback(tr('uno_button', lang), 'declare_uno')]);
  }
  return Markup.inlineKeyboard(rows).reply_markup;
}

export function colorChoiceKeyboard(lang: Lang): InlineKeyboardMarkup {
  const buttons = COLORS.map((c) => Markup.button.callback(colorName(c, lang), `color:${c}`));
  const rows = [[buttons[0], buttons[1]], [buttons[2], buttons[3]]];
  return Markup.inlineKeyboard(rows).reply_markup;
}

export function playDrawnCardKeyboard(lang: Lang): InlineKeyboardMarkup {
  return Markup.inlineKeyboard([
    [Markup.button.callback(tr('yes_button', lang), 'playdrawn:yes'), Markup.button.callback(tr('no_button', lang), 'playdrawn:no')],
  ]).reply_markup;
}

export function catchUnoKeyboard(lang: Lang, pendingUids: number[], names: Map<number, string>): InlineKeyboardMarkup {
  const rows = pendingUids.map((uid) => {
    const name = names.get(uid) ?? String(uid);
    return [Markup.button.callback(tr('catch_uno_button', lang, { name }), `catch:${uid}`)];
  });
  return Markup.inlineKeyboard(rows).reply_markup;
}

export function adsGateKeyboard(lang: Lang, channelUrl: string): InlineKeyboardMarkup {
  return Markup.inlineKeyboard([
    [Markup.button.url(tr('ads_subscribe_button', lang), channelUrl)],
    [Markup.button.callback(tr('ads_check_button', lang), 'ads:check')],
  ]).reply_markup;
}

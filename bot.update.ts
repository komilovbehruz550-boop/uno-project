import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Update, Ctx, Start, Help, Command, Action, InjectBot } from 'nestjs-telegraf';
import { ConfigService } from '@nestjs/config';
import { Telegraf, Context } from 'telegraf';
import { CallbackQuery } from 'telegraf/typings/core/types/typegram';

import { GameManagerService } from '../game/game-manager.service';
import { StorageService } from '../storage/storage.service';
import { AdsService } from '../ads/ads.service';
import { GameError, PlayResult, STATUS_FINISHED, STATUS_PLAYING, STATUS_WAITING, UnoGame } from '../game/uno-game';
import { Color, Card } from '../game/models';
import { Lang, cardLabel, colorName, tr } from '../i18n/locales';
import * as kb from './keyboards';

function isPrivate(ctx: Context): boolean {
  return ctx.chat?.type === 'private';
}

function nameOf(ctx: Context): string {
  const u = ctx.from;
  if (!u) return 'unknown';
  const full = [u.first_name, u.last_name].filter(Boolean).join(' ');
  return full || u.username || String(u.id);
}

/** Extracts callback_data safely from a callback query update. */
function dataOf(ctx: Context): string {
  const cb = ctx.callbackQuery as CallbackQuery.DataQuery | undefined;
  return cb?.data ?? '';
}

@Update()
@Injectable()
export class BotUpdate implements OnModuleInit {
  private readonly logger = new Logger(BotUpdate.name);
  /** Transient per-user state: index of a wild card awaiting color choice. */
  private pendingWild = new Map<number, number>();

  constructor(
    @InjectBot() private readonly bot: Telegraf<Context>,
    private readonly manager: GameManagerService,
    private readonly storage: StorageService,
    private readonly ads: AdsService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    // Passively remember every user who has ever messaged the bot (private
    // or group), so /stats has real numbers and we know we can DM them.
    // This middleware NEVER blocks - it always calls next() - so its
    // ordering relative to command/action handlers cannot cause bugs.
    this.bot.use((ctx, next) => {
      if (ctx.from) {
        this.storage.trackUser(ctx.from.id);
        if (ctx.chat?.type === 'private') this.storage.markKnownPrivate(ctx.from.id);
      }
      return next();
    });
  }

  private lang(userId: number): Lang {
    return this.storage.getLang(userId);
  }

  private isAdmin(userId: number): boolean {
    const raw = this.config.get<string>('ADMIN_IDS') ?? '';
    const ids = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number);
    return ids.includes(userId);
  }

  /**
   * Force-subscribe gate. Call this explicitly at the top of every handler
   * that represents "using the bot" (starting/joining/playing a game).
   * Returns true if the user may proceed; if false, it has already sent the
   * "please subscribe" prompt and the caller must return immediately.
   *
   * Deliberately NOT implemented as global middleware: Telegraf/Nest's
   * exact handler-registration order isn't something we want to depend on,
   * so every gated handler calls this explicitly instead - a bit more
   * typing, but impossible to accidentally bypass or double-run.
   */
  private async requireSubscription(ctx: Context): Promise<boolean> {
    if (!this.ads.isConfigured) return true;
    const uid = ctx.from!.id;
    const ok = await this.ads.checkAndTrack(uid);
    if (ok) return true;

    const lang = this.lang(uid);
    const text = tr('ads_required_title', lang);
    const markup = kb.adsGateKeyboard(lang, this.ads.channelUrl);
    if (ctx.callbackQuery) {
      await ctx.answerCbQuery(tr('ads_not_subscribed_alert', lang), { show_alert: true });
      try {
        await ctx.editMessageText(text, { reply_markup: markup });
      } catch {
        await ctx.reply(text, { reply_markup: markup });
      }
    } else {
      await ctx.reply(text, { reply_markup: markup });
    }
    return false;
  }

  private async safeSend(chatId: number, text: string, extra?: any): Promise<boolean> {
    try {
      await this.bot.telegram.sendMessage(chatId, text, extra);
      return true;
    } catch (e) {
      this.logger.warn(`Could not DM ${chatId}: ${e}`);
      return false;
    }
  }

  private async announceGroup(chatId: number, text: string, extra?: any): Promise<void> {
    await this.bot.telegram.sendMessage(chatId, text, extra);
  }

  // -------------------------------------------------------------------
  // /start, language selection, /help
  // -------------------------------------------------------------------

  @Start()
  async onStart(@Ctx() ctx: Context) {
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    if (isPrivate(ctx)) {
      this.storage.markKnownPrivate(uid);
      if (!(await this.requireSubscription(ctx))) return;
      await ctx.reply(tr('welcome_private', lang));
      await ctx.reply(tr('choose_language', lang), { reply_markup: kb.languageKeyboard() });
    } else {
      await ctx.reply(tr('welcome_group', lang));
    }
  }

  @Command('lang')
  async onLang(@Ctx() ctx: Context) {
    const lang = this.lang(ctx.from!.id);
    await ctx.reply(tr('choose_language', lang), { reply_markup: kb.languageKeyboard() });
  }

  @Action(/^lang:(uz|ru|en)$/)
  async onLangChoice(@Ctx() ctx: Context) {
    const code = dataOf(ctx).split(':')[1] as Lang;
    this.storage.setLang(ctx.from!.id, code);
    if (isPrivate(ctx)) this.storage.markKnownPrivate(ctx.from!.id);
    await ctx.editMessageText(tr('lang_set', code));
    await ctx.answerCbQuery();
  }

  @Help()
  async onHelp(@Ctx() ctx: Context) {
    await ctx.reply(tr('help_text', this.lang(ctx.from!.id)));
  }

  // -------------------------------------------------------------------
  // Lobby: /newgame, join/leave/start/cancel
  // -------------------------------------------------------------------

  private lobbyText(game: UnoGame, lang: Lang): string {
    const headerMap: Record<Lang, string> = { uz: 'Yangi UNO oyini!', ru: 'Новая игра UNO!', en: 'New UNO game!' };
    const startedByMap: Record<Lang, string> = { uz: 'Boshlagan', ru: 'Создатель', en: 'Started by' };
    const joinHintMap: Record<Lang, string> = {
      uz: "Qoshilish uchun tugmani bosing (2-10 oyinchi).",
      ru: 'Нажмите кнопку, чтобы присоединиться (2-10 игроков).',
      en: 'Tap the button to join (2-10 players).',
    };
    const playersLabelMap: Record<Lang, string> = { uz: 'Oyinchilar', ru: 'Игроки', en: 'Players' };

    const hostName = game.names.get(game.hostId) ?? '';
    const names = game.players.map((u) => game.names.get(u)).join(', ');
    return (
      `🎴 ${headerMap[lang]}\n${startedByMap[lang]}: ${hostName}\n\n${joinHintMap[lang]}\n\n` +
      `${playersLabelMap[lang]} (${game.players.length}): ${names}`
    );
  }

  /** Text shown on the (still-editable) lobby message once the game is running, so late-comers see the live count. */
  private gameInProgressText(game: UnoGame, lang: Lang): string {
    const headerMap: Record<Lang, string> = { uz: '🎮 Oyin ketmoqda', ru: '🎮 Игра идёт', en: '🎮 Game in progress' };
    const playersLabelMap: Record<Lang, string> = { uz: 'Oyinchilar', ru: 'Игроки', en: 'Players' };
    const names = game.players.map((u) => game.names.get(u)).join(', ');
    return (
      `${headerMap[lang]}\n\n${playersLabelMap[lang]} (${game.players.length}): ${names}` +
      tr('late_join_hint', lang, { join: tr('join_button', lang) })
    );
  }

  @Command('newgame')
  async onNewGame(@Ctx() ctx: Context) {
    return this.startLobby(ctx);
  }

  /** Same as /newgame — a shorter alias some users prefer. */
  @Command('game')
  async onGame(@Ctx() ctx: Context) {
    return this.startLobby(ctx);
  }

  private async startLobby(ctx: Context): Promise<void> {
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    if (isPrivate(ctx)) {
      return void (await ctx.reply(tr('group_only', lang)));
    }
    if (!(await this.requireSubscription(ctx))) return;
    const chatId = ctx.chat!.id;
    const existing = this.manager.get(chatId);
    if (existing && existing.status !== STATUS_FINISHED) {
      return void (await ctx.reply(tr('game_already_running', lang)));
    }
    const game = this.manager.create(chatId, uid);
    game.addPlayer(uid, nameOf(ctx));
    await ctx.reply(this.lobbyText(game, lang), { reply_markup: kb.lobbyKeyboard(lang, true) });
  }

  @Command('cancel')
  async onCancel(@Ctx() ctx: Context) {
    const lang = this.lang(ctx.from!.id);
    if (isPrivate(ctx)) return;
    const game = this.manager.get(ctx.chat!.id);
    if (!game) return ctx.reply(tr('no_active_lobby', lang));
    if (ctx.from!.id !== game.hostId) return ctx.reply(tr('only_host_can_cancel', lang));
    this.manager.remove(ctx.chat!.id);
    await ctx.reply(tr('game_cancelled', lang));
  }

  @Action('lobby:join')
  async onLobbyJoin(@Ctx() ctx: Context) {
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    if (!(await this.requireSubscription(ctx))) return;
    const game = this.manager.get(ctx.chat!.id);
    if (!game || game.status === STATUS_FINISHED) {
      return ctx.answerCbQuery(tr('no_active_lobby', lang), { show_alert: true });
    }
    if (game.players.includes(uid)) {
      return ctx.answerCbQuery(tr('already_joined', lang), { show_alert: true });
    }

    if (game.status === STATUS_PLAYING) {
      return this.onJoinMidGame(ctx, game, uid, lang);
    }

    if (!game.addPlayer(uid, nameOf(ctx))) {
      return ctx.answerCbQuery(tr('lobby_full', lang), { show_alert: true });
    }
    // NOTE: this message is shared by the whole group, so the keyboard must
    // always include the host's Start/Cancel row (keyed off game.hostId,
    // not the uid who just clicked Join) — otherwise the Start button
    // disappears for the host as soon as anyone else joins.
    await ctx.editMessageText(this.lobbyText(game, lang), {
      reply_markup: kb.lobbyKeyboard(lang, true),
    });
    await ctx.answerCbQuery();
  }

  /** Handles someone pressing "➕ Qo'shilish" while a game is already running (late join). */
  private async onJoinMidGame(ctx: Context, game: UnoGame, uid: number, lang: Lang): Promise<void> {
    if (!this.storage.canDm(uid)) {
      const username = ctx.botInfo?.username ?? this.bot.botInfo?.username ?? '';
      await ctx.answerCbQuery(tr('cannot_dm_join_ingame', lang, { username }), { show_alert: true });
      if (username) {
        await ctx.reply(tr('cannot_dm_join_ingame', lang, { username }), {
          reply_markup: {
            inline_keyboard: [[{ text: tr('start_bot_button', lang), url: `https://t.me/${username}?start=join` }]],
          },
        });
      }
      return;
    }
    if (!game.joinMidGame(uid, nameOf(ctx))) {
      await ctx.answerCbQuery(tr('lobby_full', lang), { show_alert: true });
      return;
    }
    await ctx.answerCbQuery();
    try {
      await ctx.editMessageText(this.gameInProgressText(game, lang), { reply_markup: kb.inGameJoinKeyboard(lang) });
    } catch {
      /* message unchanged / not editable — non-fatal */
    }
    const lg = this.lang(game.hostId);
    await this.announceGroup(
      game.chatId,
      tr('joined_ingame_group', lg, { player: game.names.get(uid)!, count: game.players.length }),
    );
    await this.sendHand(game, uid, tr('joined_ingame_hand_note', this.lang(uid), { count: game.handSize(uid) }));
  }

  @Action('lobby:leave')
  async onLobbyLeave(@Ctx() ctx: Context) {
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    const game = this.manager.get(ctx.chat!.id);
    if (!game || game.status !== STATUS_WAITING) {
      return ctx.answerCbQuery(tr('no_active_lobby', lang), { show_alert: true });
    }
    if (uid === game.hostId) {
      this.manager.remove(ctx.chat!.id);
      await ctx.editMessageText(tr('game_cancelled', lang));
      return ctx.answerCbQuery();
    }
    game.removePlayer(uid);
    // Same reasoning as onLobbyJoin: the host is still in the lobby (they
    // only ever leave via cancel, handled above), so the Start/Cancel row
    // must stay visible.
    await ctx.editMessageText(this.lobbyText(game, lang), { reply_markup: kb.lobbyKeyboard(lang, true) });
    await ctx.answerCbQuery();
  }

  @Action('lobby:cancel')
  async onLobbyCancel(@Ctx() ctx: Context) {
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    const game = this.manager.get(ctx.chat!.id);
    if (!game) return ctx.answerCbQuery();
    if (uid !== game.hostId) return ctx.answerCbQuery(tr('only_host_can_cancel', lang), { show_alert: true });
    this.manager.remove(ctx.chat!.id);
    await ctx.editMessageText(tr('game_cancelled', lang));
    await ctx.answerCbQuery();
  }

  @Action('lobby:start')
  async onLobbyStart(@Ctx() ctx: Context) {
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    if (!(await this.requireSubscription(ctx))) return;
    const game = this.manager.get(ctx.chat!.id);
    if (!game || game.status !== STATUS_WAITING) {
      return ctx.answerCbQuery(tr('no_active_lobby', lang), { show_alert: true });
    }
    if (uid !== game.hostId) return ctx.answerCbQuery(tr('only_host_can_start', lang), { show_alert: true });
    if (!game.canStart()) return ctx.answerCbQuery(tr('not_enough_players', lang), { show_alert: true });

    const missing = game.players.filter((u) => !this.storage.canDm(u)).map((u) => game.names.get(u)!);
    if (missing.length) {
      return ctx.answerCbQuery(tr('cannot_dm_some_players', lang, { names: missing.join(', ') }), {
        show_alert: true,
      });
    }

    await ctx.answerCbQuery();
    await this.actuallyStartGame(ctx, game, lang);
  }

  /** "✅ Tekshirish" button on the subscription-gate screen. */
  @Action('ads:check')
  async onAdsCheck(@Ctx() ctx: Context) {
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    const ok = await this.ads.checkAndTrack(uid);
    if (!ok) {
      return ctx.answerCbQuery(tr('ads_not_subscribed_alert', lang), { show_alert: true });
    }
    await ctx.answerCbQuery();
    await ctx.editMessageText(tr('ads_check_success', lang));
  }

  private async actuallyStartGame(ctx: Context, game: UnoGame, lang: Lang): Promise<void> {
    game.start();
    const top = game.topCard();
    const startedText =
      tr('game_started_group', lang, {
        count: game.players.length,
        card: cardLabel(top, lang),
        player: game.names.get(game.currentPlayer())!,
      }) + tr('late_join_hint', lang, { join: tr('join_button', lang) });
    // Keep the lobby message alive with just the Join button, so people who
    // weren't ready in time can still hop into the running game.
    await ctx.editMessageText(startedText, { reply_markup: kb.inGameJoinKeyboard(lang) });
    if (this.ads.isConfigured) {
      await this.announceGroup(game.chatId, tr('ads_promo_group', lang, { url: this.ads.channelUrl }));
    }
    for (const u of game.players) {
      await this.sendHand(game, u);
    }
  }

  // -------------------------------------------------------------------
  // Gameplay
  // -------------------------------------------------------------------

  private async sendHand(game: UnoGame, uid: number, note?: string): Promise<void> {
    const lang = this.lang(uid);
    const isTurn = game.currentPlayer() === uid;
    let text = tr('your_hand_header', lang, { count: game.handSize(uid) });
    if (note) text = `${note}\n\n${text}`;
    if (isTurn) {
      const turnText = tr('your_turn_header', lang, {
        card: cardLabel(game.topCard(), lang),
        color: colorName(game.currentColor!, lang),
      });
      text = `${turnText}\n\n${text}`;
    } else {
      text = `${tr('waiting_turn', lang, { player: game.names.get(game.currentPlayer())! })}\n\n${text}`;
    }
    await this.safeSend(uid, text, { reply_markup: kb.handKeyboard(game, uid, lang) });
  }

  private async finishGame(game: UnoGame): Promise<void> {
    const lang = this.lang(game.hostId);
    const winnerName = game.names.get(game.winner!)!;
    this.storage.recordGameResult(
      game.players.map((uid) => ({ uid, name: game.names.get(uid)! })),
      game.winner!,
    );
    await this.announceGroup(game.chatId, tr('winner_announcement', lang, { player: winnerName }));
    const rows = game
      .scoreboard()
      .map(([uid, n], i) => `${i + 1}. ${game.names.get(uid)} — ${n}`)
      .join('\n');
    await this.announceGroup(game.chatId, tr('final_scoreboard', lang, { rows }));
    if (this.ads.isConfigured) {
      await this.announceGroup(game.chatId, tr('ads_promo_group', lang, { url: this.ads.channelUrl }));
    }
    this.manager.remove(game.chatId);
  }

  private async advanceAndPrompt(game: UnoGame): Promise<void> {
    if ((game.status as string) === STATUS_FINISHED) {
      return this.finishGame(game);
    }
    const lang = this.lang(game.hostId);
    if (game.unoPending.size > 0) {
      const pending = [...game.unoPending];
      const markup = kb.catchUnoKeyboard(lang, pending, game.names);
      const names = pending.map((u) => game.names.get(u)).join(', ');
      await this.announceGroup(game.chatId, `🔥 ${names} — UNO!`, { reply_markup: markup });
    }
    await this.announceGroup(game.chatId, tr('waiting_turn', lang, { player: game.names.get(game.currentPlayer())! }));
    await this.sendHand(game, game.currentPlayer());
  }

  private async announcePlayResult(game: UnoGame, playerUid: number, result: PlayResult): Promise<void> {
    const lang = this.lang(game.hostId);
    await this.announceGroup(
      game.chatId,
      tr('player_played', lang, { player: game.names.get(playerUid)!, card: cardLabel(result.card, lang) }),
    );

    if (result.card.color === 'wild') {
      await this.announceGroup(game.chatId, tr('new_color_announcement', lang, { color: colorName(game.currentColor!, lang) }));
    }
    if (result.reversedDirection) {
      await this.announceGroup(game.chatId, tr('effect_reverse', lang));
    }
    if (result.skippedNext && result.skippedUid !== null) {
      await this.announceGroup(game.chatId, tr('effect_skip', lang, { victim: game.names.get(result.skippedUid)! }));
    }
    if (result.drawnUid !== null) {
      const key = result.card.kind === 'wild4' ? 'effect_wild4' : 'effect_draw2';
      const vars: Record<string, string> = { victim: game.names.get(result.drawnUid)! };
      if (key === 'effect_wild4') vars.color = colorName(game.currentColor!, lang);
      await this.announceGroup(game.chatId, tr(key as any, lang, vars));
    }
  }

  @Action(/^play:(\d+)$/)
  async onPlayCard(@Ctx() ctx: Context) {
    if (!isPrivate(ctx)) return;
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    if (!(await this.requireSubscription(ctx))) return;
    const game = this.manager.findGameForPlayer(uid);
    if (!game) return ctx.answerCbQuery(tr('error_generic', lang), { show_alert: true });
    if (game.currentPlayer() !== uid) return ctx.answerCbQuery(tr('not_your_turn', lang), { show_alert: true });

    const index = Number(dataOf(ctx).split(':')[1]);
    const hand = game.hands.get(uid)!;
    if (index < 0 || index >= hand.length) return ctx.answerCbQuery(tr('error_generic', lang), { show_alert: true });
    const card = hand[index];
    if (!game.isPlayable(card)) return ctx.answerCbQuery(tr('not_playable', lang), { show_alert: true });

    await ctx.answerCbQuery();
    if (card.color === 'wild') {
      this.pendingWild.set(uid, index);
      await ctx.editMessageText(tr('choose_color', lang), { reply_markup: kb.colorChoiceKeyboard(lang) });
      return;
    }

    let result: PlayResult;
    try {
      result = game.playCard(uid, index);
    } catch (e) {
      if (e instanceof GameError) return ctx.editMessageText(tr('error_generic', lang));
      throw e;
    }

    await ctx.editMessageText(tr('your_hand_header', lang, { count: game.handSize(uid) }));
    await this.announcePlayResult(game, uid, result);
    await this.advanceAndPrompt(game);
  }

  @Action(/^color:(red|yellow|green|blue)$/)
  async onColorChoice(@Ctx() ctx: Context) {
    if (!isPrivate(ctx)) return;
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    if (!(await this.requireSubscription(ctx))) return;
    const color = dataOf(ctx).split(':')[1] as Color;
    const game = this.manager.findGameForPlayer(uid);
    if (!game || !this.pendingWild.has(uid)) {
      return ctx.answerCbQuery(tr('error_generic', lang), { show_alert: true });
    }
    if (game.currentPlayer() !== uid) {
      this.pendingWild.delete(uid);
      return ctx.answerCbQuery(tr('not_your_turn', lang), { show_alert: true });
    }

    const index = this.pendingWild.get(uid)!;
    this.pendingWild.delete(uid);
    let result: PlayResult;
    try {
      result = game.playCard(uid, index, color);
    } catch (e) {
      return ctx.answerCbQuery(tr('error_generic', lang), { show_alert: true });
    }

    await ctx.answerCbQuery();
    await ctx.editMessageText(tr('your_hand_header', lang, { count: game.handSize(uid) }));
    await this.announcePlayResult(game, uid, result);
    await this.advanceAndPrompt(game);
  }

  @Action('draw')
  async onDraw(@Ctx() ctx: Context) {
    if (!isPrivate(ctx)) return;
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    if (!(await this.requireSubscription(ctx))) return;
    const game = this.manager.findGameForPlayer(uid);
    if (!game) return ctx.answerCbQuery(tr('error_generic', lang), { show_alert: true });
    if (game.currentPlayer() !== uid) return ctx.answerCbQuery(tr('not_your_turn', lang), { show_alert: true });

    const card = game.drawCard(uid);
    await ctx.answerCbQuery();
    const lg = this.lang(game.hostId);

    if (card === null) {
      await ctx.editMessageText(tr('deck_empty', lang));
      game.passTurn(uid);
      await this.announceGroup(game.chatId, tr('player_passed', lg, { player: game.names.get(uid)! }));
      return this.advanceAndPrompt(game);
    }

    const text = tr('drew_card_msg', lang, { card: cardLabel(card, lang) });
    if (game.isPlayable(card)) {
      await ctx.editMessageText(`${text}\n\n${tr('play_this_drawn_card', lang)}`, {
        reply_markup: kb.playDrawnCardKeyboard(lang),
      });
    } else {
      await ctx.editMessageText(text);
      game.passTurn(uid);
      await this.announceGroup(game.chatId, tr('player_drew_n', lg, { player: game.names.get(uid)!, n: 1 }));
      await this.advanceAndPrompt(game);
    }
  }

  @Action(/^playdrawn:(yes|no)$/)
  async onPlayDrawn(@Ctx() ctx: Context) {
    if (!isPrivate(ctx)) return;
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    if (!(await this.requireSubscription(ctx))) return;
    const game = this.manager.findGameForPlayer(uid);
    if (!game) return ctx.answerCbQuery(tr('error_generic', lang), { show_alert: true });
    if (game.currentPlayer() !== uid) return ctx.answerCbQuery(tr('not_your_turn', lang), { show_alert: true });

    const choice = dataOf(ctx).split(':')[1];
    await ctx.answerCbQuery();
    const lg = this.lang(game.hostId);

    if (choice === 'no') {
      game.passTurn(uid);
      await ctx.editMessageText(tr('your_hand_header', lang, { count: game.handSize(uid) }));
      await this.announceGroup(game.chatId, tr('player_drew_n', lg, { player: game.names.get(uid)!, n: 1 }));
      return this.advanceAndPrompt(game);
    }

    const hand = game.hands.get(uid)!;
    const index = hand.length - 1;
    const card = hand[index];
    if (card.color === 'wild') {
      this.pendingWild.set(uid, index);
      await ctx.editMessageText(tr('choose_color', lang), { reply_markup: kb.colorChoiceKeyboard(lang) });
      return;
    }

    let result: PlayResult;
    try {
      result = game.playCard(uid, index);
    } catch (e) {
      return ctx.editMessageText(tr('error_generic', lang));
    }

    await ctx.editMessageText(tr('your_hand_header', lang, { count: game.handSize(uid) }));
    await this.announcePlayResult(game, uid, result);
    await this.advanceAndPrompt(game);
  }

  @Action('declare_uno')
  async onDeclareUno(@Ctx() ctx: Context) {
    if (!isPrivate(ctx)) return;
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    const game = this.manager.findGameForPlayer(uid);
    if (!game) return ctx.answerCbQuery(tr('error_generic', lang), { show_alert: true });

    const ok = game.declareUno(uid);
    await ctx.answerCbQuery();
    if (ok) {
      const lg = this.lang(game.hostId);
      await this.announceGroup(game.chatId, tr('uno_declared', lg, { player: game.names.get(uid)! }));
      await this.sendHand(game, uid);
    } else {
      await ctx.reply(tr('uno_nothing_to_declare', lang));
    }
  }

  @Action(/^catch:(\d+)$/)
  async onCatchUno(@Ctx() ctx: Context) {
    const lang = this.lang(ctx.from!.id);
    const game = this.manager.get(ctx.chat!.id);
    if (!game || (game.status as string) !== STATUS_PLAYING) {
      return ctx.answerCbQuery(tr('error_generic', lang), { show_alert: true });
    }
    const target = Number(dataOf(ctx).split(':')[1]);
    const ok = game.catchUno(ctx.from!.id, target);
    if (ok) {
      const lg = this.lang(game.hostId);
      await ctx.editMessageText(tr('uno_caught', lg, { accuser: nameOf(ctx), target: game.names.get(target)! }));
      await ctx.answerCbQuery();
      await this.sendHand(
        game,
        target,
        tr('uno_caught', this.lang(target), { accuser: nameOf(ctx), target: game.names.get(target)! }),
      );
    } else {
      await ctx.answerCbQuery(tr('uno_catch_failed', lang), { show_alert: true });
    }
  }

  // -------------------------------------------------------------------
  // Rating / leaderboard
  // -------------------------------------------------------------------

  @Command('rating')
  async onRating(@Ctx() ctx: Context) {
    const lang = this.lang(ctx.from!.id);
    const top = this.storage.getTopWinners(10);
    if (top.length === 0) {
      return ctx.reply(tr('rating_empty', lang));
    }
    const rows = top
      .map((r, i) => tr('rating_row', lang, { rank: i + 1, name: r.name, wins: r.wins, games: r.games }))
      .join('\n');
    await ctx.reply(`${tr('rating_title', lang)}\n\n${rows}`);
  }

  // -------------------------------------------------------------------
  // Admin: /stats
  // -------------------------------------------------------------------

  @Command('stats')
  async onStats(@Ctx() ctx: Context) {
    const uid = ctx.from!.id;
    const lang = this.lang(uid);
    if (!this.isAdmin(uid)) {
      return ctx.reply(tr('no_permission', lang));
    }
    const lines = [
      tr('stats_title', lang),
      '',
      tr('stats_total_users', lang, { count: this.storage.getTotalUsers() }),
      this.ads.isConfigured
        ? tr('stats_subscribed', lang, { count: this.ads.getConfirmedCount() })
        : tr('stats_ads_disabled', lang),
      tr('stats_active_games', lang, { count: this.manager.games.size }),
    ];
    await ctx.reply(lines.join('\n'));
  }
}

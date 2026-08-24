import { Card, Color, COLORS, shuffledDeck } from './models';

export const STATUS_WAITING = 'waiting';
export const STATUS_PLAYING = 'playing';
export const STATUS_FINISHED = 'finished';
export type GameStatus = typeof STATUS_WAITING | typeof STATUS_PLAYING | typeof STATUS_FINISHED;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const HAND_SIZE = 7;

export class GameError extends Error {
  constructor(public code: string) {
    super(code);
    this.name = 'GameError';
  }
}

export interface PlayResult {
  card: Card;
  skippedNext: boolean;
  skippedUid: number | null;
  reversedDirection: boolean;
  drawnUid: number | null;
  drawnCount: number;
  winner: number | null;
}

export class UnoGame {
  readonly chatId: number;
  readonly hostId: number;

  players: number[] = []; // join order
  names = new Map<number, string>();
  hands = new Map<number, Card[]>();
  deck: Card[] = [];
  discard: Card[] = [];
  turnIndex = 0;
  direction: 1 | -1 = 1;
  currentColor: Color | null = null;
  status: GameStatus = STATUS_WAITING;
  unoPending = new Set<number>();
  winner: number | null = null;
  readonly createdAt = Date.now();

  constructor(chatId: number, hostId: number) {
    this.chatId = chatId;
    this.hostId = hostId;
  }

  // ---------------- lobby ----------------

  addPlayer(userId: number, name: string): boolean {
    if (this.status !== STATUS_WAITING) return false;
    if (this.players.includes(userId)) return false;
    if (this.players.length >= MAX_PLAYERS) return false;
    this.players.push(userId);
    this.names.set(userId, name);
    return true;
  }

  removePlayer(userId: number): boolean {
    if (this.status !== STATUS_WAITING) return false;
    const idx = this.players.indexOf(userId);
    if (idx === -1) return false;
    this.players.splice(idx, 1);
    return true;
  }

  canStart(): boolean {
    return this.status === STATUS_WAITING && this.players.length >= MIN_PLAYERS;
  }

  /**
   * Late join: adds a player to a game that has already started. They're
   * appended to the end of the turn order and dealt a fresh hand. Safe to
   * call at any point during STATUS_PLAYING; does nothing outside of it.
   */
  joinMidGame(userId: number, name: string): boolean {
    if (this.status !== STATUS_PLAYING) return false;
    if (this.players.includes(userId)) return false;
    if (this.players.length >= MAX_PLAYERS) return false;

    this.players.push(userId);
    this.names.set(userId, name);
    const hand: Card[] = [];
    for (let i = 0; i < HAND_SIZE; i++) {
      if (this.deck.length === 0) this.reshuffleFromDiscard();
      if (this.deck.length === 0) break;
      hand.push(this.deck.pop()!);
    }
    this.hands.set(userId, hand);
    return true;
  }

  // ---------------- setup ----------------

  start(): void {
    if (!this.canStart()) throw new GameError('cannot_start');
    this.deck = shuffledDeck();
    this.hands = new Map(this.players.map((uid) => [uid, [] as Card[]]));

    for (let i = 0; i < HAND_SIZE; i++) {
      for (const uid of this.players) {
        this.hands.get(uid)!.push(this.deck.pop()!);
      }
    }

    let first = this.deck.pop()!;
    while (first.kind === 'wild4') {
      this.deck.unshift(first);
      this.shuffleDeckInPlace();
      first = this.deck.pop()!;
    }
    this.discard = [first];
    this.currentColor = first.color !== 'wild' ? first.color : this.randomColor();
    this.turnIndex = 0;
    this.direction = 1;
    this.status = STATUS_PLAYING;

    let extraSkip = 0;
    if (first.kind === 'skip') {
      extraSkip = 1;
    } else if (first.kind === 'reverse') {
      this.direction = (this.direction * -1) as 1 | -1;
      if (this.players.length === 2) extraSkip = 1;
    } else if (first.kind === 'draw2') {
      const victim = this.currentPlayer();
      this.drawInternal(victim, 2);
      extraSkip = 1;
    }
    this.advance(extraSkip);
  }

  private randomColor(): Color {
    return COLORS[Math.floor(Math.random() * COLORS.length)];
  }

  private shuffleDeckInPlace(): void {
    for (let i = this.deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
    }
  }

  // ---------------- state helpers ----------------

  currentPlayer(): number {
    return this.players[((this.turnIndex % this.players.length) + this.players.length) % this.players.length];
  }

  topCard(): Card {
    return this.discard[this.discard.length - 1];
  }

  private advance(extraSkip = 0): void {
    const n = this.players.length;
    this.turnIndex = (((this.turnIndex + this.direction * (1 + extraSkip)) % n) + n) % n;
  }

  private drawInternal(uid: number, n: number): number {
    let drawn = 0;
    for (let i = 0; i < n; i++) {
      if (this.deck.length === 0) this.reshuffleFromDiscard();
      if (this.deck.length === 0) break;
      this.hands.get(uid)!.push(this.deck.pop()!);
      drawn++;
    }
    this.unoPending.delete(uid);
    return drawn;
  }

  private reshuffleFromDiscard(): void {
    if (this.discard.length <= 1) return;
    const top = this.discard.pop()!;
    this.deck = this.discard;
    this.shuffleDeckInPlace();
    this.discard = [top];
  }

  // ---------------- rules ----------------

  isPlayable(card: Card): boolean {
    const top = this.topCard();
    if (card.color === 'wild') return true;
    if (card.color === this.currentColor) return true;
    if (card.kind !== 'number' && card.kind === top.kind) return true;
    if (card.kind === 'number' && top.kind === 'number' && card.value === top.value) return true;
    return false;
  }

  playableIndices(uid: number): number[] {
    const hand = this.hands.get(uid) ?? [];
    const result: number[] = [];
    hand.forEach((c, i) => {
      if (this.isPlayable(c)) result.push(i);
    });
    return result;
  }

  // ---------------- actions ----------------

  playCard(uid: number, index: number, chosenColor?: Color): PlayResult {
    if (this.status !== STATUS_PLAYING) throw new GameError('not_playing');
    if (uid !== this.currentPlayer()) throw new GameError('not_your_turn');
    const hand = this.hands.get(uid)!;
    if (index < 0 || index >= hand.length) throw new GameError('bad_index');
    const card = hand[index];
    if (!this.isPlayable(card)) throw new GameError('not_playable');
    if (card.color === 'wild' && (!chosenColor || !COLORS.includes(chosenColor))) {
      throw new GameError('color_required');
    }

    hand.splice(index, 1);
    this.discard.push(card);
    this.currentColor = card.color === 'wild' ? chosenColor! : card.color;

    const result: PlayResult = {
      card,
      skippedNext: false,
      skippedUid: null,
      reversedDirection: false,
      drawnUid: null,
      drawnCount: 0,
      winner: null,
    };

    let extraSkip = 0;
    const n = this.players.length;
    if (card.kind === 'skip') {
      extraSkip = 1;
      result.skippedNext = true;
      result.skippedUid = this.players[(((this.turnIndex + this.direction) % n) + n) % n];
    } else if (card.kind === 'reverse') {
      this.direction = (this.direction * -1) as 1 | -1;
      result.reversedDirection = true;
      if (n === 2) {
        extraSkip = 1;
        result.skippedNext = true;
        result.skippedUid = this.players[(((this.turnIndex + this.direction) % n) + n) % n];
      }
    } else if (card.kind === 'draw2') {
      const victim = this.players[(((this.turnIndex + this.direction) % n) + n) % n];
      const drawn = this.drawInternal(victim, 2);
      result.drawnUid = victim;
      result.drawnCount = drawn;
      extraSkip = 1;
    } else if (card.kind === 'wild4') {
      const victim = this.players[(((this.turnIndex + this.direction) % n) + n) % n];
      const drawn = this.drawInternal(victim, 4);
      result.drawnUid = victim;
      result.drawnCount = drawn;
      extraSkip = 1;
    }

    if (hand.length === 1) this.unoPending.add(uid);
    else this.unoPending.delete(uid);

    if (hand.length === 0) {
      this.status = STATUS_FINISHED;
      this.winner = uid;
      result.winner = uid;
      return result;
    }

    this.advance(extraSkip);
    return result;
  }

  /** Current player draws one card. Does not advance the turn - caller decides. */
  drawCard(uid: number): Card | null {
    if (this.status !== STATUS_PLAYING) throw new GameError('not_playing');
    if (uid !== this.currentPlayer()) throw new GameError('not_your_turn');
    if (this.deck.length === 0) this.reshuffleFromDiscard();
    if (this.deck.length === 0) return null;
    const card = this.deck.pop()!;
    this.hands.get(uid)!.push(card);
    return card;
  }

  passTurn(uid: number): void {
    if (this.status !== STATUS_PLAYING) throw new GameError('not_playing');
    if (uid !== this.currentPlayer()) throw new GameError('not_your_turn');
    this.advance(0);
  }

  /** Player self-declares UNO. Returns true if it had effect. */
  declareUno(uid: number): boolean {
    if (this.unoPending.has(uid)) {
      this.unoPending.delete(uid);
      return true;
    }
    return false;
  }

  /** Another player catches `target` for not declaring UNO. */
  catchUno(accuser: number, target: number): boolean {
    if (target === accuser) return false;
    if (this.unoPending.has(target)) {
      this.drawInternal(target, 2);
      this.unoPending.delete(target);
      return true;
    }
    return false;
  }

  handSize(uid: number): number {
    return this.hands.get(uid)?.length ?? 0;
  }

  scoreboard(): Array<[number, number]> {
    return [...this.hands.entries()].map(([uid, h]) => [uid, h.length] as [number, number]).sort((a, b) => a[1] - b[1]);
  }
}

export class GameManager {
  games = new Map<number, UnoGame>();

  get(chatId: number): UnoGame | undefined {
    return this.games.get(chatId);
  }

  create(chatId: number, hostId: number): UnoGame {
    const game = new UnoGame(chatId, hostId);
    this.games.set(chatId, game);
    return game;
  }

  remove(chatId: number): void {
    this.games.delete(chatId);
  }

  findGameForPlayer(uid: number): UnoGame | undefined {
    for (const g of this.games.values()) {
      if (g.status === STATUS_PLAYING && g.players.includes(uid)) return g;
    }
    return undefined;
  }
}

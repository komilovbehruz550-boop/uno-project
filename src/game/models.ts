/**
 * UNO card model and deck builder. Pure data + functions, no framework
 * dependencies, so it is trivial to unit test in isolation.
 */

export type Color = 'red' | 'yellow' | 'green' | 'blue' | 'wild';
export type Kind = 'number' | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';

export const COLORS: Color[] = ['red', 'yellow', 'green', 'blue'];
export const ACTION_KINDS: Kind[] = ['skip', 'reverse', 'draw2'];
export const WILD_KINDS: Kind[] = ['wild', 'wild4'];

export interface Card {
  color: Color;
  kind: Kind;
  value?: number; // 0-9 for number cards, undefined otherwise
}

export function cardKey(card: Card): string {
  return card.kind === 'number' ? `${card.color}_${card.value}` : `${card.color}_${card.kind}`;
}

export function buildDeck(): Card[] {
  const deck: Card[] = [];
  for (const color of COLORS) {
    deck.push({ color, kind: 'number', value: 0 });
    for (let v = 1; v <= 9; v++) {
      deck.push({ color, kind: 'number', value: v });
      deck.push({ color, kind: 'number', value: v });
    }
    for (const kind of ACTION_KINDS) {
      deck.push({ color, kind });
      deck.push({ color, kind });
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ color: 'wild', kind: 'wild' });
    deck.push({ color: 'wild', kind: 'wild4' });
  }
  if (deck.length !== 108) {
    throw new Error(`deck build invariant broken: expected 108 cards, got ${deck.length}`);
  }
  return deck;
}

/** Fisher-Yates shuffle, in place, also returns the array for convenience. */
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function shuffledDeck(): Card[] {
  return shuffle(buildDeck());
}

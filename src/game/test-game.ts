/**
 * Stress-tests the UNO engine with random legal moves across many games.
 * Run with: npm run test:game
 */
import { UnoGame, STATUS_FINISHED } from './uno-game';
import { Color, COLORS } from './models';

const MAX_TURNS = 5000;

function randChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

interface SimResult {
  turns: number;
  status: string;
  winner: number | null;
  numPlayers: number;
}

function simulateOneGame(numPlayers: number): SimResult {
  const game = new UnoGame(1, 100);
  for (let i = 0; i < numPlayers; i++) {
    if (!game.addPlayer(100 + i, `Player${i}`)) throw new Error('addPlayer failed unexpectedly');
  }
  game.start();

  let turns = 0;
  while ((game.status as string) !== STATUS_FINISHED && turns < MAX_TURNS) {
    turns++;
    const uid = game.currentPlayer();
    const handBefore = game.handSize(uid);
    if (handBefore < 1) throw new Error('player has 0 cards but game not finished');

    const playable = game.playableIndices(uid);
    if (playable.length > 0) {
      const idx = randChoice(playable);
      const card = game.hands.get(uid)![idx];
      const color: Color | undefined = card.color === 'wild' ? randChoice(COLORS) : undefined;
      const result = game.playCard(uid, idx, color);
      if (result.winner !== null) {
        if ((game.status as string) !== STATUS_FINISHED) throw new Error('winner set but status not finished');
        break;
      }
    } else {
      const drawn = game.drawCard(uid);
      if (drawn !== null && game.isPlayable(drawn) && Math.random() < 0.7) {
        const idx = game.hands.get(uid)!.indexOf(drawn);
        const color: Color | undefined = drawn.color === 'wild' ? randChoice(COLORS) : undefined;
        const result = game.playCard(uid, idx, color);
        if (result.winner !== null) break;
        continue;
      }
      game.passTurn(uid);
    }

    const total =
      [...game.hands.values()].reduce((s, h) => s + h.length, 0) + game.deck.length + game.discard.length;
    if (total !== 108) throw new Error(`card conservation broken: ${total}`);
  }

  return { turns, status: game.status, winner: game.winner, numPlayers };
}

function main() {
  const results: SimResult[] = [];
  const failures: Array<[number, string]> = [];

  for (let numPlayers = 2; numPlayers <= 10; numPlayers++) {
    for (let seed = 0; seed < 30; seed++) {
      try {
        const res = simulateOneGame(numPlayers);
        results.push(res);
        if ((res.status as string) !== STATUS_FINISHED) {
          failures.push([numPlayers, 'did not finish within turn cap']);
        }
      } catch (e: any) {
        failures.push([numPlayers, e?.message ?? String(e)]);
      }
    }
  }

  console.log(`Ran ${results.length} games successfully out of ${results.length + failures.length}.`);
  if (results.length) {
    const avg = results.reduce((s, r) => s + r.turns, 0) / results.length;
    console.log(`Average turns to finish: ${avg.toFixed(1)}`);
  }
  if (failures.length) {
    console.log(`\n${failures.length} FAILURES:`);
    failures.slice(0, 20).forEach((f) => console.log('  ', f));
    process.exitCode = 1;
  } else {
    console.log('No failures. Engine looks solid.');
  }
}

main();

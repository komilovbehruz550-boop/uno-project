import { Injectable } from '@nestjs/common';
import { DEFAULT_LANG, Lang } from '../i18n/locales';

/**
 * Simple in-memory storage. Good enough for a single-process bot; swap the
 * internals for Redis/a database later if you need persistence across
 * restarts or multiple workers - the public methods would stay the same.
 */
@Injectable()
export class StorageService {
  private userLang = new Map<number, Lang>();
  private knownPrivateUsers = new Set<number>();
  private allUsers = new Set<number>();

  // ---- rating (wins / games played), in-memory ----
  private wins = new Map<number, number>();
  private gamesPlayed = new Map<number, number>();
  private displayNames = new Map<number, string>();

  getLang(userId: number): Lang {
    return this.userLang.get(userId) ?? DEFAULT_LANG;
  }

  setLang(userId: number, lang: Lang): void {
    this.userLang.set(userId, lang);
  }

  markKnownPrivate(userId: number): void {
    this.knownPrivateUsers.add(userId);
  }

  canDm(userId: number): boolean {
    return this.knownPrivateUsers.has(userId);
  }

  /** Records that a user has interacted with the bot at least once (any chat). */
  trackUser(userId: number): void {
    this.allUsers.add(userId);
  }

  getTotalUsers(): number {
    return this.allUsers.size;
  }

  /** Records the result of a finished game: +1 game for every participant, +1 win for the winner. */
  recordGameResult(participants: Array<{ uid: number; name: string }>, winnerUid: number): void {
    for (const p of participants) {
      this.displayNames.set(p.uid, p.name);
      this.gamesPlayed.set(p.uid, (this.gamesPlayed.get(p.uid) ?? 0) + 1);
    }
    this.wins.set(winnerUid, (this.wins.get(winnerUid) ?? 0) + 1);
  }

  getWins(userId: number): number {
    return this.wins.get(userId) ?? 0;
  }

  getGamesPlayed(userId: number): number {
    return this.gamesPlayed.get(userId) ?? 0;
  }

  /** Top winners, ranked by wins (ties broken by games played, fewer = better win rate). */
  getTopWinners(limit = 10): Array<{ uid: number; name: string; wins: number; games: number }> {
    return [...this.wins.entries()]
      .sort((a, b) => b[1] - a[1] || (this.gamesPlayed.get(a[0]) ?? 0) - (this.gamesPlayed.get(b[0]) ?? 0))
      .slice(0, limit)
      .map(([uid, wins]) => ({
        uid,
        name: this.displayNames.get(uid) ?? String(uid),
        wins,
        games: this.gamesPlayed.get(uid) ?? wins,
      }));
  }
}

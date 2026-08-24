import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectBot } from 'nestjs-telegraf';
import { Telegraf, Context } from 'telegraf';

const SUBSCRIBED_STATUSES = new Set(['member', 'administrator', 'creator']);

/**
 * Handles the "subscribe to our channel" flow:
 *  - checks whether a user is a member of the configured channel
 *  - exposes the channel URL for buttons / promo messages
 *
 * Configure via env vars:
 *   ADS_ENABLED=true
 *   ADS_CHANNEL_USERNAME=@your_channel   (bot must be an admin of this channel)
 *   ADS_CHANNEL_URL=https://t.me/your_channel   (optional, derived from username if omitted)
 */
@Injectable()
export class AdsService {
  private readonly logger = new Logger(AdsService.name);
  private confirmedSubscribers = new Set<number>();

  constructor(
    private readonly config: ConfigService,
    @InjectBot() private readonly bot: Telegraf<Context>,
  ) {}

  get enabled(): boolean {
    return (this.config.get<string>('ADS_ENABLED') ?? 'false').toLowerCase() === 'true';
  }

  get channelUsername(): string {
    return this.config.get<string>('ADS_CHANNEL_USERNAME') ?? '';
  }

  get channelUrl(): string {
    const explicit = this.config.get<string>('ADS_CHANNEL_URL');
    if (explicit) return explicit;
    const uname = this.channelUsername.replace(/^@/, '');
    return uname ? `https://t.me/${uname}` : '';
  }

  /** True when ads/force-subscribe is fully configured and turned on. */
  get isConfigured(): boolean {
    return this.enabled && !!this.channelUsername;
  }

  async isSubscribed(userId: number): Promise<boolean> {
    if (!this.isConfigured) return true;
    try {
      const member = await this.bot.telegram.getChatMember(this.channelUsername, userId);
      return SUBSCRIBED_STATUSES.has(member.status);
    } catch (e) {
      // Fail-open: a misconfigured channel (bot not admin, wrong username,
      // etc.) should never lock the whole bot out for everyone.
      this.logger.warn(`Subscription check failed, allowing by default: ${e}`);
      return true;
    }
  }

  /**
   * Same check as isSubscribed(), but also updates the "confirmed
   * subscribers" set used for /stats. Use this at gate checkpoints;
   * use the plain isSubscribed() for read-only checks.
   */
  async checkAndTrack(userId: number): Promise<boolean> {
    const ok = await this.isSubscribed(userId);
    if (ok) this.confirmedSubscribers.add(userId);
    else this.confirmedSubscribers.delete(userId);
    return ok;
  }

  getConfirmedCount(): number {
    return this.confirmedSubscribers.size;
  }
}

import { Module } from '@nestjs/common';
import { TelegrafModule } from 'nestjs-telegraf';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { BotUpdate } from './bot.update';
import { GameModule } from '../game/game.module';
import { StorageModule } from '../storage/storage.module';
import { AdsModule } from '../ads/ads.module';

@Module({
  imports: [
    TelegrafModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        token: config.getOrThrow<string>('BOT_TOKEN'),
      }),
    }),
    GameModule,
    StorageModule,
    AdsModule,
  ],
  providers: [BotUpdate],
})
export class BotModule {}

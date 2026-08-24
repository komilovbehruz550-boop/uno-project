import { Module } from '@nestjs/common';
import { AdsService } from './ads.service';

@Module({
  providers: [AdsService],
  exports: [AdsService],
})
export class AdsModule {}

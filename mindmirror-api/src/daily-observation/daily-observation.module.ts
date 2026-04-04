import { Module } from '@nestjs/common';
import { DailyObservationController } from './daily-observation.controller.js';
import { DailyObservationService } from './daily-observation.service.js';

@Module({
  controllers: [DailyObservationController],
  providers: [DailyObservationService],
})
export class DailyObservationModule {}

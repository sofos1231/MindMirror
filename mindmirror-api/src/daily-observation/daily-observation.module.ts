import { Module } from '@nestjs/common';
import { DailyObservationController } from './daily-observation.controller.js';
import { DailyObservationService } from './daily-observation.service.js';
import { ObservationSchedulerService } from './observation-scheduler.service.js';

@Module({
  controllers: [DailyObservationController],
  providers: [DailyObservationService, ObservationSchedulerService],
})
export class DailyObservationModule {}

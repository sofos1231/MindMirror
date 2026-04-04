import { Module } from '@nestjs/common';
import { ProactiveController } from './proactive.controller.js';
import { ProactiveService } from './proactive.service.js';

@Module({
  controllers: [ProactiveController],
  providers: [ProactiveService],
})
export class ProactiveModule {}

import { Module } from '@nestjs/common';
import { ShadowController } from './shadow.controller.js';
import { ShadowService } from './shadow.service.js';

@Module({
  controllers: [ShadowController],
  providers: [ShadowService],
})
export class ShadowModule {}

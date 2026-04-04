import { Module } from '@nestjs/common';
import { ChaptersController, AuditController } from './chapters.controller.js';
import { ChaptersService } from './chapters.service.js';

@Module({
  controllers: [ChaptersController, AuditController],
  providers: [ChaptersService],
})
export class ChaptersModule {}

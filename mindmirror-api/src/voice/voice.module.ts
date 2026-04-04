import { Module } from '@nestjs/common';
import { VoiceController } from './voice.controller.js';
import { VoiceService } from './voice.service.js';
import { JournalModule } from '../journal/journal.module.js';

@Module({
  imports: [JournalModule],
  controllers: [VoiceController],
  providers: [VoiceService],
})
export class VoiceModule {}

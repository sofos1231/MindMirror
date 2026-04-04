import { Module } from '@nestjs/common';
import { HardQuestionController } from './hard-question.controller.js';
import { HardQuestionService } from './hard-question.service.js';

@Module({
  controllers: [HardQuestionController],
  providers: [HardQuestionService],
})
export class HardQuestionModule {}

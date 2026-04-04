import { Controller, Get, UseGuards } from '@nestjs/common';
import { HardQuestionService } from './hard-question.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('hard-question')
@UseGuards(JwtAuthGuard)
export class HardQuestionController {
  constructor(private hardQuestionService: HardQuestionService) {}

  @Get('today')
  getToday(@CurrentUser('userId') userId: string) {
    return this.hardQuestionService.getToday(userId);
  }
}

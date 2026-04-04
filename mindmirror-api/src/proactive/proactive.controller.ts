import { Controller, Get, UseGuards } from '@nestjs/common';
import { ProactiveService } from './proactive.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('proactive')
@UseGuards(JwtAuthGuard)
export class ProactiveController {
  constructor(private proactiveService: ProactiveService) {}

  @Get('smart-question')
  async getSmartQuestion(@CurrentUser('userId') userId: string) {
    return this.proactiveService.getSmartQuestion(userId);
  }
}

import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { DailyObservationService } from './daily-observation.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('observation')
@UseGuards(JwtAuthGuard)
export class DailyObservationController {
  constructor(private service: DailyObservationService) {}

  @Get('today')
  getToday(@CurrentUser('userId') userId: string) {
    return this.service.getToday(userId);
  }

  @Get('latest')
  getLatest(@CurrentUser('userId') userId: string) {
    return this.service.getLatest(userId);
  }

  @Post('generate')
  generate(@CurrentUser('userId') userId: string) {
    return this.service.generate(userId);
  }
}

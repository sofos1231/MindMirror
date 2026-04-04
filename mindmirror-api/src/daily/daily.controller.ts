import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { DailyService } from './daily.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('daily')
@UseGuards(JwtAuthGuard)
export class DailyController {
  constructor(private dailyService: DailyService) {}

  @Post('generate')
  async generate(
    @CurrentUser('userId') userId: string,
    @Body() body: { date?: string; style?: 'plain' | 'poetic' | 'cinematic' },
  ) {
    return this.dailyService.generate(userId, body.date, body.style);
  }

  @Get()
  async getForDate(
    @CurrentUser('userId') userId: string,
    @Query('date') date: string,
  ) {
    const d = date ?? new Date().toISOString().split('T')[0]!;
    return this.dailyService.getForDate(userId, d);
  }
}

import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { InsightsService } from './insights.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('insights')
@UseGuards(JwtAuthGuard)
export class InsightsController {
  constructor(private insightsService: InsightsService) {}

  @Post('generate')
  async generate(@CurrentUser('userId') userId: string) {
    return this.insightsService.generate(userId);
  }

  @Get()
  async getAll(@CurrentUser('userId') userId: string) {
    return this.insightsService.getAll(userId);
  }
}

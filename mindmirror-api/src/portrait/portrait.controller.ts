import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { PortraitService } from './portrait.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('portrait')
@UseGuards(JwtAuthGuard)
export class PortraitController {
  constructor(private service: PortraitService) {}

  @Get('history')
  getAll(@CurrentUser('userId') userId: string) {
    return this.service.getAll(userId);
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

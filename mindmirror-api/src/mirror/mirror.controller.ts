import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { MirrorService } from './mirror.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('mirror')
@UseGuards(JwtAuthGuard)
export class MirrorController {
  constructor(private mirrorService: MirrorService) {}

  @Post('generate')
  async generate(@CurrentUser('userId') userId: string) {
    return this.mirrorService.generate(userId);
  }

  @Get()
  async getLetters(@CurrentUser('userId') userId: string) {
    return this.mirrorService.getLetters(userId);
  }
}

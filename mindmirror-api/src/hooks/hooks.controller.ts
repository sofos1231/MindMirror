import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { HooksService } from './hooks.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('hooks')
@UseGuards(JwtAuthGuard)
export class HooksController {
  constructor(private hooksService: HooksService) {}

  @Post('generate')
  async generate(@CurrentUser('userId') userId: string) {
    return this.hooksService.generate(userId);
  }

  @Get('latest')
  async getLatest(@CurrentUser('userId') userId: string) {
    return this.hooksService.getLatest(userId);
  }

  @Delete(':id')
  async dismiss(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.hooksService.dismiss(userId, id);
  }
}

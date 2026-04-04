import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { PrivacyService } from './privacy.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('privacy')
@UseGuards(JwtAuthGuard)
export class PrivacyController {
  constructor(private privacyService: PrivacyService) {}

  @Post('forget-range')
  async forgetRange(
    @CurrentUser('userId') userId: string,
    @Body() body: { days: number },
  ) {
    return this.privacyService.forgetRange(userId, body.days ?? 7);
  }

  @Get('export')
  async exportData(@CurrentUser('userId') userId: string) {
    return this.privacyService.exportData(userId);
  }

  @Delete('delete-all')
  async deleteAll(@CurrentUser('userId') userId: string) {
    return this.privacyService.deleteAll(userId);
  }
}

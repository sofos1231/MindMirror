import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { ProfileService } from './profile.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private profileService: ProfileService) {}

  @Get()
  async getProfile(@CurrentUser('userId') userId: string) {
    return this.profileService.getProfile(userId);
  }

  @Patch('preferences')
  async updatePreferences(
    @CurrentUser('userId') userId: string,
    @Body() body: { tone?: string; preferences?: Record<string, any>; language?: string },
  ) {
    return this.profileService.updatePreferences(userId, body);
  }

  @Post('seed')
  async seedProfile(
    @CurrentUser('userId') userId: string,
    @Body() body: { name: string; seed_1: string; seed_2: string; seed_3: string },
  ) {
    return this.profileService.seedProfile(userId, body);
  }
}

import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CapsuleService } from './capsule.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('capsule')
@UseGuards(JwtAuthGuard)
export class CapsuleController {
  constructor(private capsuleService: CapsuleService) {}

  @Post('generate')
  generate(
    @CurrentUser('userId') userId: string,
    @Body() body: { deliveryDate: string; dnaSections?: Record<string, string> },
  ) {
    return this.capsuleService.generate(userId, body.deliveryDate, body.dnaSections);
  }

  @Get()
  getAll(@CurrentUser('userId') userId: string) {
    return this.capsuleService.getAll(userId);
  }
}

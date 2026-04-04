import { Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { ShadowService } from './shadow.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('shadow')
@UseGuards(JwtAuthGuard)
export class ShadowController {
  constructor(private shadowService: ShadowService) {}

  @Get()
  getAll(@CurrentUser('userId') userId: string) {
    return this.shadowService.getAll(userId);
  }

  @Get(':id')
  getOne(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.shadowService.getOne(userId, id);
  }

  @Patch(':id/resolve')
  resolve(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.shadowService.resolve(userId, id);
  }
}

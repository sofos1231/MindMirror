import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ChaptersService } from './chapters.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('chapters')
@UseGuards(JwtAuthGuard)
export class ChaptersController {
  constructor(private service: ChaptersService) {}

  @Get()
  getAll(@CurrentUser('userId') userId: string) {
    return this.service.getAll(userId);
  }

  @Post('generate')
  generate(@CurrentUser('userId') userId: string) {
    return this.service.generate(userId);
  }
}

@Controller('audit')
@UseGuards(JwtAuthGuard)
export class AuditController {
  constructor(private service: ChaptersService) {}

  @Get()
  getHistory(@CurrentUser('userId') userId: string) {
    return this.service.getAudit(userId);
  }
}

import { Controller, Post, UseGuards } from '@nestjs/common';
import { DnaService } from './dna.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('dna')
@UseGuards(JwtAuthGuard)
export class DnaController {
  constructor(private dnaService: DnaService) {}

  @Post('generate')
  generate(@CurrentUser('userId') userId: string) {
    return this.dnaService.generate(userId);
  }
}

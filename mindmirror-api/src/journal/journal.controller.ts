import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JournalService } from './journal.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';
import { GenerateJournalDto } from './dto/generate-journal.dto.js';

@Controller('journal')
@UseGuards(JwtAuthGuard)
export class JournalController {
  constructor(private journalService: JournalService) {}

  @Get()
  async getEntries(
    @CurrentUser('userId') userId: string,
    @Query('month') month?: string,
  ) {
    return this.journalService.getEntries(userId, month);
  }

  @Get(':date')
  async getEntry(
    @CurrentUser('userId') userId: string,
    @Param('date') date: string,
  ) {
    return this.journalService.getEntry(userId, date);
  }

  @Post('generate')
  async generateEntry(
    @CurrentUser('userId') userId: string,
    @Body() dto: GenerateJournalDto,
  ) {
    return this.journalService.generateEntry(userId, dto.date, dto.language);
  }
}

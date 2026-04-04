import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';
import { PeopleService } from './people.service.js';
import { UpdatePersonDto } from './dto/people.dto.js';

@Controller('people')
@UseGuards(JwtAuthGuard)
export class PeopleController {
  constructor(private peopleService: PeopleService) {}

  @Get()
  getPeople(@CurrentUser('userId') userId: string) {
    return this.peopleService.getPeople(userId);
  }

  @Get('insights')
  getInsights(@CurrentUser('userId') userId: string) {
    return this.peopleService.getInsights(userId);
  }

  @Get(':id/insights')
  getPersonInsights(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.peopleService.getPersonInsights(userId, id);
  }

  @Patch(':id')
  updateNotes(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdatePersonDto,
  ) {
    return this.peopleService.updateNotes(userId, id, dto.user_notes ?? '');
  }

  @Delete(':id')
  deletePerson(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.peopleService.deletePerson(userId, id);
  }
}

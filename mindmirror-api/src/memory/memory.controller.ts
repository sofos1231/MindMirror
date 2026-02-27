import { Controller, Delete, Get, Param, UseGuards } from '@nestjs/common';
import { MemoryService } from './memory.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('memories')
@UseGuards(JwtAuthGuard)
export class MemoryController {
  constructor(private memoryService: MemoryService) {}

  @Get()
  async getMemories(@CurrentUser('userId') userId: string) {
    return this.memoryService.getMemories(userId);
  }

  @Delete(':id')
  async deleteMemory(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.memoryService.deleteMemory(userId, id);
  }
}

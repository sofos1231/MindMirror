import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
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

  @Post('save')
  async saveFromMessage(
    @CurrentUser('userId') userId: string,
    @Body() body: {
      messageId?: string;
      content: string;
      type?: 'permanent' | 'seasonal' | 'ephemeral';
      excerpt?: string;
    },
  ) {
    return this.memoryService.saveFromMessage(userId, body.messageId, body.content, body.type, body.excerpt);
  }

  @Get(':id/evidence')
  async getEvidence(@Param('id') id: string) {
    return this.memoryService.getEvidence(id);
  }

  @Patch(':id')
  async patchMemory(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() body: Partial<{ content: string; type: string; tags: string[] }>,
  ) {
    return this.memoryService.patchMemory(userId, id, body);
  }

  @Delete(':id')
  async deleteMemory(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.memoryService.deleteMemory(userId, id);
  }
}

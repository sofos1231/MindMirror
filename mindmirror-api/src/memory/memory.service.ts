import { Injectable, Logger } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class MemoryService {
  private readonly logger = new Logger(MemoryService.name);

  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async getMemories(userId: string) {
    return this.supabaseService.getMemories(userId);
  }

  async deleteMemory(userId: string, id: string) {
    return this.supabaseService.deleteMemory(userId, id);
  }

  async saveFromMessage(
    userId: string,
    messageId: string | undefined,
    content: string,
    type: 'permanent' | 'seasonal' | 'ephemeral' = 'permanent',
    excerpt?: string,
  ) {
    const memory = await this.supabaseService.createMemoryWithType(userId, content, type);
    // Only update status and create evidence for real DB message IDs (not temp client IDs)
    const isRealId = messageId && !messageId.startsWith('temp-');
    if (isRealId) {
      await this.supabaseService.updateMessageSaveStatus(messageId!, type === 'ephemeral' ? 'none' : type);
    }
    if (excerpt && isRealId) {
      await this.supabaseService.createMemoryEvidence(memory.id, messageId!, excerpt);
    }
    return memory;
  }

  async getEvidence(memoryId: string) {
    return this.supabaseService.getMemoryEvidence(memoryId);
  }

  async patchMemory(userId: string, id: string, patch: Partial<{ content: string; type: string; tags: string[] }>) {
    return this.supabaseService.patchMemory(userId, id, patch);
  }

  async extractAndSaveMemories(
    userId: string,
    recentMessagesText: string,
    existingMemoriesText: string,
  ) {
    try {
      const result = await this.claudeService.extractMemories(
        recentMessagesText,
        existingMemoriesText,
      );

      // Save new memories
      for (const memory of result.new_memories) {
        await this.supabaseService.createMemory(userId, memory);
      }

      // Update existing memories
      for (const update of result.updated_memories) {
        await this.supabaseService.updateMemory(
          update.id,
          update.updated_content,
        );
      }

      this.logger.log(
        `Extracted ${result.new_memories.length} new memories, updated ${result.updated_memories.length} for user ${userId}`,
      );
    } catch (error) {
      this.logger.error('Failed to extract memories', error);
    }
  }
}

import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

function generateCode(): string {
  // 6-char alphanumeric, uppercase, no ambiguous chars (0/O, 1/I/L)
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

@Injectable()
export class SharedService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async createInvite(userId: string) {
    const code = generateCode();
    const conn = await this.supabaseService.createInvite(userId, code);
    return { code, connectionId: conn?.id ?? null };
  }

  async joinByCode(userId: string, code: string) {
    const conn = await this.supabaseService.joinByCode(userId, code);
    if (!conn) throw new NotFoundException('Invite code not found or already used');
    return conn;
  }

  async getConnection(userId: string) {
    return this.supabaseService.getActiveConnection(userId);
  }

  async disconnect(userId: string) {
    await this.supabaseService.disconnectConnection(userId);
    return { success: true };
  }

  async setMemoryVisibility(userId: string, memoryId: string, visibility: 'private' | 'shared') {
    if (!['private', 'shared'].includes(visibility)) {
      throw new BadRequestException('visibility must be "private" or "shared"');
    }
    return this.supabaseService.setMemoryVisibility(userId, memoryId, visibility);
  }

  async setInsightVisibility(userId: string, insightId: string, visibility: 'private' | 'shared') {
    if (!['private', 'shared'].includes(visibility)) {
      throw new BadRequestException('visibility must be "private" or "shared"');
    }
    return this.supabaseService.setInsightVisibility(userId, insightId, visibility);
  }

  /**
   * Stub — returns empty array until v2 UI phase wires up the full flow.
   * When implemented: verifies active connection, fetches both partners' shared data,
   * calls claudeService.generateSharedObservations(), caches result.
   */
  async getObservations(_userId: string): Promise<Array<{ observation: string; theme: string }>> {
    return [];
  }
}

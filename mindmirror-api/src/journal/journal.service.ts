import { Injectable, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class JournalService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async getEntries(userId: string, month?: string) {
    return this.supabaseService.getJournalEntries(userId, month);
  }

  async getEntry(userId: string, date: string) {
    return this.supabaseService.getJournalEntry(userId, date);
  }

  async generateEntry(userId: string, date?: string, language?: string) {
    const targetDate =
      date ?? new Date().toISOString().split('T')[0]!;

    // Fetch all messages from that date
    const messages = await this.supabaseService.getMessagesByDate(
      userId,
      targetDate,
    );

    if (messages.length === 0) {
      throw new BadRequestException(
        'No messages found for this date. Have a conversation first.',
      );
    }

    // Fetch user's memories
    const memories = await this.supabaseService.getMemories(userId);

    const messagesText = messages
      .map((m: any) => `${m.role}: ${m.content}`)
      .join('\n');

    const memoriesText =
      memories.length > 0
        ? memories.map((m: any) => `- ${m.content}`).join('\n')
        : 'No memories yet.';

    // Call Claude to generate summary
    const journal = await this.claudeService.generateJournalEntry(
      messagesText,
      memoriesText,
      language,
    );

    // Upsert into journal_entries table
    return this.supabaseService.upsertJournalEntry(
      userId,
      targetDate,
      journal.summary,
      journal.mood,
      journal.key_topics,
    );
  }
}

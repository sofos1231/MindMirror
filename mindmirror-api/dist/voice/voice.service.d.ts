import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
import { JournalService } from '../journal/journal.service.js';
export declare class VoiceService {
    private configService;
    private supabaseService;
    private claudeService;
    private journalService;
    private readonly logger;
    private readonly openaiApiKey;
    constructor(configService: ConfigService, supabaseService: SupabaseService, claudeService: ClaudeService, journalService: JournalService);
    transcribeAudio(audioBase64: string, mimeType?: string, language?: string): Promise<string>;
    processSession(userId: string, audioBase64: string, mimeType: string, language?: string): Promise<any>;
}

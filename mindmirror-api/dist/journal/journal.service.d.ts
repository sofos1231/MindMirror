import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class JournalService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    getEntries(userId: string, month?: string): Promise<any[]>;
    getEntry(userId: string, date: string): Promise<any>;
    generateEntry(userId: string, date?: string, language?: string): Promise<any>;
}

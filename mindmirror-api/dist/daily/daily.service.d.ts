import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class DailyService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    generate(userId: string, date?: string, style?: 'plain' | 'poetic' | 'cinematic'): Promise<any>;
    getForDate(userId: string, date: string): Promise<any>;
}

import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class HardQuestionService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    getToday(userId: string): Promise<{
        question: string;
        date: string;
        fresh: boolean;
    }>;
}

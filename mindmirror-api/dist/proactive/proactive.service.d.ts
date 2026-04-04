import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class ProactiveService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    getSmartQuestion(userId: string): Promise<{
        question: string;
    }>;
}

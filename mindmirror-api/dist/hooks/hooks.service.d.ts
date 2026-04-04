import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class HooksService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    generate(userId: string): Promise<any>;
    getLatest(userId: string): Promise<any>;
    dismiss(userId: string, id: string): Promise<{
        success: boolean;
    }>;
}

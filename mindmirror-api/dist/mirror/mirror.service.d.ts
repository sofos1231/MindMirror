import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class MirrorService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    generate(userId: string): Promise<any>;
    getLetters(userId: string): Promise<any[]>;
}

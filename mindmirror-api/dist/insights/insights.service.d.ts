import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class InsightsService {
    private supabaseService;
    private claudeService;
    private readonly logger;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    generate(userId: string): Promise<any[]>;
    getAll(userId: string): Promise<any[]>;
}

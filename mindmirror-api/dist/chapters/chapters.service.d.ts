import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class ChaptersService {
    private supabaseService;
    private claudeService;
    private readonly logger;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    getAll(userId: string): Promise<any[]>;
    generate(userId: string): Promise<any[]>;
    getAudit(userId: string): Promise<any[]>;
    rebuildAllChapters(): Promise<void>;
}

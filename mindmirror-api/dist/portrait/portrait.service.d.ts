import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class PortraitService {
    private supabaseService;
    private claudeService;
    private readonly logger;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    getLatest(userId: string): Promise<any>;
    getAll(userId: string): Promise<any[]>;
    generate(userId: string): Promise<any>;
    private generateAndSave;
    rebuildAllPortraits(): Promise<void>;
}

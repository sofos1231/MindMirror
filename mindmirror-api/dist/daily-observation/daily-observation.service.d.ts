import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class DailyObservationService {
    private supabaseService;
    private claudeService;
    private readonly logger;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    getToday(userId: string): Promise<any>;
    getLatest(userId: string): Promise<any>;
    generate(userId: string): Promise<any>;
    private sleep;
}

import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class DnaService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    generate(userId: string): Promise<{
        sections: {
            mostThemselves: string;
            fearAvoidance: string;
            recurringTheme: string;
            wantsMostAsksLeast: string;
            whoTheyAre: string;
        };
        generatedAt: string;
    }>;
}

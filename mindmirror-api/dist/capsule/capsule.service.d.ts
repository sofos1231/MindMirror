import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class CapsuleService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    generate(userId: string, deliveryDate: string, dnaSections?: Record<string, string>): Promise<{
        id: any;
        letter: string;
        deliveryDate: any;
        generatedAt: any;
    }>;
    getAll(userId: string): Promise<any>;
}

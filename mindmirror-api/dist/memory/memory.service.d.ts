import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class MemoryService {
    private supabaseService;
    private claudeService;
    private readonly logger;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    getMemories(userId: string): Promise<any[]>;
    deleteMemory(userId: string, id: string): Promise<void>;
    extractAndSaveMemories(userId: string, recentMessagesText: string, existingMemoriesText: string): Promise<void>;
}

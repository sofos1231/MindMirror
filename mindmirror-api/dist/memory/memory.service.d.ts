import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class MemoryService {
    private supabaseService;
    private claudeService;
    private readonly logger;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    getMemories(userId: string): Promise<any[]>;
    deleteMemory(userId: string, id: string): Promise<void>;
    saveFromMessage(userId: string, messageId: string | undefined, content: string, type?: 'permanent' | 'seasonal' | 'ephemeral', excerpt?: string): Promise<any>;
    getEvidence(memoryId: string): Promise<any[]>;
    patchMemory(userId: string, id: string, patch: Partial<{
        content: string;
        type: string;
        tags: string[];
    }>): Promise<any>;
    extractAndSaveMemories(userId: string, recentMessagesText: string, existingMemoriesText: string): Promise<void>;
}

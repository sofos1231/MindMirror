import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
import { MemoryService } from '../memory/memory.service.js';
export declare class ChatService {
    private supabaseService;
    private claudeService;
    private memoryService;
    private readonly logger;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService, memoryService: MemoryService);
    getMessages(userId: string, limit?: number): Promise<any[]>;
    sendMessage(userId: string, content: string, language?: string): Promise<any>;
    private triggerMemoryExtraction;
}

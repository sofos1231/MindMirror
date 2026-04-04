import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class SharedService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    createInvite(userId: string): Promise<{
        code: string;
        connectionId: any;
    }>;
    joinByCode(userId: string, code: string): Promise<any>;
    getConnection(userId: string): Promise<any>;
    disconnect(userId: string): Promise<{
        success: boolean;
    }>;
    setMemoryVisibility(userId: string, memoryId: string, visibility: 'private' | 'shared'): Promise<any>;
    setInsightVisibility(userId: string, insightId: string, visibility: 'private' | 'shared'): Promise<any>;
    getObservations(_userId: string): Promise<Array<{
        observation: string;
        theme: string;
    }>>;
}

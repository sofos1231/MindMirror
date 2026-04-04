import { SupabaseService } from '../common/supabase/supabase.service.js';
export declare class ConversationsService {
    private supabaseService;
    constructor(supabaseService: SupabaseService);
    getAll(userId: string, limit?: number): Promise<any[]>;
}

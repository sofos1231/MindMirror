import { SupabaseService } from '../common/supabase/supabase.service.js';
export declare class PrivacyService {
    private supabaseService;
    constructor(supabaseService: SupabaseService);
    forgetRange(userId: string, days: number): Promise<{
        success: boolean;
    }>;
    exportData(userId: string): Promise<Record<string, any[]>>;
    deleteAll(userId: string): Promise<{
        success: boolean;
    }>;
}

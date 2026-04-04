import { SupabaseService } from '../common/supabase/supabase.service.js';
export declare class ProfileService {
    private supabaseService;
    constructor(supabaseService: SupabaseService);
    getProfile(userId: string): Promise<any>;
    updatePreferences(userId: string, patch: {
        tone?: string;
        preferences?: Record<string, any>;
        language?: string;
    }): Promise<any>;
    seedProfile(userId: string, data: {
        name: string;
        seed_1: string;
        seed_2: string;
        seed_3: string;
    }): Promise<{
        success: boolean;
    }>;
}

import { SupabaseService } from '../common/supabase/supabase.service.js';
export declare class ShadowService {
    private supabaseService;
    constructor(supabaseService: SupabaseService);
    getAll(userId: string): Promise<any[]>;
    getOne(userId: string, id: string): Promise<any>;
    resolve(userId: string, id: string): Promise<{
        success: boolean;
    }>;
}

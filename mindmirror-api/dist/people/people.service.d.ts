import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class PeopleService {
    private supabaseService;
    private claudeService;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService);
    getPeople(userId: string): Promise<any[]>;
    getInsights(userId: string): Promise<string[]>;
    getPersonInsights(userId: string, personId: string): Promise<string[]>;
    updateNotes(userId: string, id: string, notes: string): Promise<any>;
    deletePerson(userId: string, id: string): Promise<void>;
}

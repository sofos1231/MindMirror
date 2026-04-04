import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
import { PlacesService } from '../places/places.service.js';
type StreamEvent = {
    type: 'token';
    token: string;
} | {
    type: 'done';
    messageId: string;
    candidate?: {
        candidate: string;
        confidence: number;
    };
} | {
    type: 'error';
    message: string;
};
export declare class ChatService {
    private supabaseService;
    private claudeService;
    private placesService;
    private readonly logger;
    constructor(supabaseService: SupabaseService, claudeService: ClaudeService, placesService: PlacesService);
    private buildSendContext;
    private runExtraction;
    getMessages(userId: string, limit?: number, todayOnly?: boolean): Promise<any[]>;
    getImageMessages(userId: string, month?: string): Promise<any[]>;
    sendMessage(userId: string, content: string, language?: string, imageBase64?: string, imageMimeType?: string): Promise<any>;
    streamMessage(userId: string, content: string, language?: string, imageBase64?: string, imageMimeType?: string): AsyncIterable<StreamEvent>;
    endSession(userId: string): Promise<any>;
}
export {};

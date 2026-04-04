import { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
export declare class HooksService implements OnModuleInit {
    private configService;
    private supabaseService;
    private claudeService;
    private readonly logger;
    private db;
    constructor(configService: ConfigService, supabaseService: SupabaseService, claudeService: ClaudeService);
    onModuleInit(): void;
    generate(userId: string): Promise<any>;
    getLatest(userId: string): Promise<any>;
    dismiss(userId: string, id: string): Promise<{
        success: boolean;
    }>;
    generateHooksForInactiveUsers(): Promise<void>;
    private getInactiveUserIds;
}

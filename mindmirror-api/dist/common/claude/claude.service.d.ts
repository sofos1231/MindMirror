import { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
export declare class ClaudeService implements OnModuleInit {
    private configService;
    private client;
    private readonly model;
    private parseJsonResponse;
    constructor(configService: ConfigService);
    onModuleInit(): void;
    chat(systemPrompt: string, messages: {
        role: 'user' | 'assistant';
        content: string;
    }[], userMessage: string): Promise<string>;
    extractMemories(recentMessages: string, existingMemories: string): Promise<{
        new_memories: string[];
        updated_memories: {
            id: string;
            updated_content: string;
        }[];
    }>;
    generateJournalEntry(todaysMessages: string, memories: string, language?: string): Promise<{
        mood: string;
        key_topics: string[];
        summary: string;
    }>;
}

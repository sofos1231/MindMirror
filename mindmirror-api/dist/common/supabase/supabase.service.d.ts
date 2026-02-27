import { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
export declare class SupabaseService implements OnModuleInit {
    private configService;
    private client;
    constructor(configService: ConfigService);
    onModuleInit(): void;
    getMessages(userId: string, limit?: number): Promise<any[]>;
    getMessagesByDate(userId: string, date: string): Promise<any[]>;
    createMessage(userId: string, role: 'user' | 'assistant', content: string): Promise<any>;
    getMessageCount(userId: string): Promise<number>;
    deleteMemory(userId: string, id: string): Promise<void>;
    getMemories(userId: string): Promise<any[]>;
    createMemory(userId: string, content: string, category?: string): Promise<any>;
    updateMemory(id: string, content: string): Promise<any>;
    getJournalEntries(userId: string, month?: string): Promise<any[]>;
    getJournalEntry(userId: string, date: string): Promise<any | null>;
    upsertJournalEntry(userId: string, date: string, summary: string, mood: string, keyTopics: string[]): Promise<any>;
}

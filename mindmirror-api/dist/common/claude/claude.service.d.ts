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
    }[], userMessage: string, image?: {
        base64: string;
        mimeType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
    }): Promise<string>;
    chatStream(systemPrompt: string, messages: {
        role: 'user' | 'assistant';
        content: string;
    }[], userMessage: string, image?: {
        base64: string;
        mimeType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
    }): AsyncIterable<string>;
    extractMemories(recentMessages: string, existingMemories: string): Promise<{
        new_memories: string[];
        updated_memories: {
            id: string;
            updated_content: string;
        }[];
    }>;
    extractCandidateMemory(messageContent: string, memoriesContext: string): Promise<{
        candidate: string;
        confidence: number;
    } | null>;
    generateReturnHook(recentMessages: {
        role: string;
        content: string;
    }[]): Promise<{
        topic: string;
    }>;
    generateDailySentence(messages: {
        role: string;
        content: string;
    }[], memories: string, style?: 'plain' | 'poetic' | 'cinematic'): Promise<{
        sentence: string;
    }>;
    generateInsights(messages: {
        role: string;
        content: string;
    }[], memories: string): Promise<Array<{
        trigger: string;
        pattern: string;
        cost: string;
        experiment: string;
        confidence: number;
        evidence_snippets: string[];
    }>>;
    generateWeeklyLetter(messages: {
        role: string;
        content: string;
    }[], memories: string): Promise<{
        letter: string;
    }>;
    generateSmartDailyQuestion(recentMessages: {
        role: string;
        content: string;
    }[], memories: string, daysSinceLastConversation: number, shadowTopic?: string, shadowMentionCount?: number): Promise<{
        question: string;
    }>;
    generateSharedObservations(userASharedMemories: string[], userBSharedMemories: string[], userASharedInsights: string[], userBSharedInsights: string[]): Promise<Array<{
        observation: string;
        theme: string;
    }>>;
    generateHardQuestion(messages: {
        role: string;
        content: string;
    }[], shadowTopics: Array<{
        topic: string;
        mention_count: number;
    }>): Promise<{
        question: string;
    }>;
    generateTimeCapsuleLetter(messages: {
        role: string;
        content: string;
    }[], memories: string, dnaSections?: {
        mostThemselves?: string;
        fearAvoidance?: string;
        recurringTheme?: string;
        wantsMostAsksLeast?: string;
        whoTheyAre?: string;
    }): Promise<{
        letter: string;
    }>;
    extractShadowTopics(messageContent: string, existingShadowTopics: Array<{
        id: string;
        topic: string;
    }>): Promise<Array<{
        existing_id: string | null;
        topic: string;
        deflected: boolean;
        excerpt: string;
    }>>;
    generateEmotionalDNA(messages: {
        role: string;
        content: string;
    }[], memories: string): Promise<{
        mostThemselves: string;
        fearAvoidance: string;
        recurringTheme: string;
        wantsMostAsksLeast: string;
        whoTheyAre: string;
    }>;
    extractPeople(messageContent: string): Promise<Array<{
        name: string;
        sentiment: 'positive' | 'neutral' | 'tense' | 'avoided';
        excerpt: string;
    }>>;
    generateRelationshipInsights(people: Array<{
        name: string;
        mention_count: number;
        sentiment_history: any[];
        last_mentioned_at: string;
    }>): Promise<string[]>;
    generatePersonInsights(person: {
        name: string;
        mention_count: number;
        sentiment_history: any[];
        last_mentioned_at: string;
        user_notes?: string;
    }): Promise<string[]>;
    generateJournalEntry(todaysMessages: string, memories: string, language?: string): Promise<{
        mood: string;
        key_topics: string[];
        summary: string;
    }>;
    unifiedExtract(recentMessages: {
        role: string;
        content: string;
    }[], existingMemories: string, existingShadowTopics?: Array<{
        id: string;
        topic: string;
    }>): Promise<{
        memories: string[];
        people: Array<{
            name: string;
            emotional_tone: 'positive' | 'neutral' | 'tense' | 'avoided';
        }>;
        places: Array<{
            name: string;
            emotional_context: string;
        }>;
        shadow_topics: string[];
        emotional_state: string;
        observation: string;
    }>;
    generatePortrait(messages: {
        role: string;
        content: string;
    }[], memories: string): Promise<{
        portrait: string;
    }>;
    generateChapters(messages: {
        role: string;
        content: string;
    }[], memories: string, journalSummaries: string[]): Promise<Array<{
        title: string;
        summary: string;
        is_current: boolean;
    }>>;
    generateSessionSummary(messages: {
        role: string;
        content: string;
    }[]): Promise<{
        summary: string;
        title: string;
    }>;
}

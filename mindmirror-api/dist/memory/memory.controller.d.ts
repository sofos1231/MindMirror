import { MemoryService } from './memory.service.js';
export declare class MemoryController {
    private memoryService;
    constructor(memoryService: MemoryService);
    getMemories(userId: string): Promise<any[]>;
    saveFromMessage(userId: string, body: {
        messageId?: string;
        content: string;
        type?: 'permanent' | 'seasonal' | 'ephemeral';
        excerpt?: string;
    }): Promise<any>;
    getEvidence(id: string): Promise<any[]>;
    patchMemory(userId: string, id: string, body: Partial<{
        content: string;
        type: string;
        tags: string[];
    }>): Promise<any>;
    deleteMemory(userId: string, id: string): Promise<void>;
}

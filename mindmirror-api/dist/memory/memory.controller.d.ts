import { MemoryService } from './memory.service.js';
export declare class MemoryController {
    private memoryService;
    constructor(memoryService: MemoryService);
    getMemories(userId: string): Promise<any[]>;
    deleteMemory(userId: string, id: string): Promise<void>;
}

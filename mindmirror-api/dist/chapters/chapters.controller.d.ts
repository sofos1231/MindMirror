import { ChaptersService } from './chapters.service.js';
export declare class ChaptersController {
    private service;
    constructor(service: ChaptersService);
    getAll(userId: string): Promise<any[]>;
    generate(userId: string): Promise<any[]>;
}
export declare class AuditController {
    private service;
    constructor(service: ChaptersService);
    getHistory(userId: string): Promise<any[]>;
}

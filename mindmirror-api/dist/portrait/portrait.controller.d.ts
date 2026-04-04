import { PortraitService } from './portrait.service.js';
export declare class PortraitController {
    private service;
    constructor(service: PortraitService);
    getAll(userId: string): Promise<any[]>;
    getLatest(userId: string): Promise<any>;
    generate(userId: string): Promise<any>;
}

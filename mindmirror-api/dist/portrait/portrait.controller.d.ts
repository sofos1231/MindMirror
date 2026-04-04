import { PortraitService } from './portrait.service.js';
export declare class PortraitController {
    private service;
    constructor(service: PortraitService);
    getLatest(userId: string): Promise<any>;
    generate(userId: string): Promise<any>;
}

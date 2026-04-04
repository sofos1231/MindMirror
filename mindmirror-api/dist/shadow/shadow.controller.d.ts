import { ShadowService } from './shadow.service.js';
export declare class ShadowController {
    private shadowService;
    constructor(shadowService: ShadowService);
    getAll(userId: string): Promise<any[]>;
    getOne(userId: string, id: string): Promise<any>;
    resolve(userId: string, id: string): Promise<{
        success: boolean;
    }>;
}

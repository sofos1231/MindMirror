import { HooksService } from './hooks.service.js';
export declare class HooksController {
    private hooksService;
    constructor(hooksService: HooksService);
    generate(userId: string): Promise<any>;
    getLatest(userId: string): Promise<any>;
    dismiss(userId: string, id: string): Promise<{
        success: boolean;
    }>;
}

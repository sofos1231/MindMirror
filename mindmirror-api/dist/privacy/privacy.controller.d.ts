import { PrivacyService } from './privacy.service.js';
export declare class PrivacyController {
    private privacyService;
    constructor(privacyService: PrivacyService);
    forgetRange(userId: string, body: {
        days: number;
    }): Promise<{
        success: boolean;
    }>;
    exportData(userId: string): Promise<Record<string, any[]>>;
    deleteAll(userId: string): Promise<{
        success: boolean;
    }>;
}

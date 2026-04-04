import { SharedService } from './shared.service.js';
export declare class SharedController {
    private sharedService;
    constructor(sharedService: SharedService);
    createInvite(userId: string): Promise<{
        code: string;
        connectionId: any;
    }>;
    join(userId: string, body: {
        code: string;
    }): Promise<any>;
    getConnection(userId: string): Promise<any>;
    disconnect(userId: string): Promise<{
        success: boolean;
    }>;
    setMemoryVisibility(userId: string, memoryId: string, body: {
        visibility: 'private' | 'shared';
    }): Promise<any>;
    setInsightVisibility(userId: string, insightId: string, body: {
        visibility: 'private' | 'shared';
    }): Promise<any>;
    getObservations(userId: string): Promise<{
        observation: string;
        theme: string;
    }[]>;
}

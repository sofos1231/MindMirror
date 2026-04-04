import { CapsuleService } from './capsule.service.js';
export declare class CapsuleController {
    private capsuleService;
    constructor(capsuleService: CapsuleService);
    generate(userId: string, body: {
        deliveryDate: string;
        dnaSections?: Record<string, string>;
    }): Promise<{
        id: any;
        letter: string;
        deliveryDate: any;
        generatedAt: any;
    }>;
    getAll(userId: string): Promise<any>;
}

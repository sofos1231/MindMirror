import { ProactiveService } from './proactive.service.js';
export declare class ProactiveController {
    private proactiveService;
    constructor(proactiveService: ProactiveService);
    getSmartQuestion(userId: string): Promise<{
        question: string;
    }>;
}

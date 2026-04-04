import { InsightsService } from './insights.service.js';
export declare class InsightsController {
    private insightsService;
    constructor(insightsService: InsightsService);
    generate(userId: string): Promise<any[]>;
    getAll(userId: string): Promise<any[]>;
}

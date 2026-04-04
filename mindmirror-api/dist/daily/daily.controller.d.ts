import { DailyService } from './daily.service.js';
export declare class DailyController {
    private dailyService;
    constructor(dailyService: DailyService);
    generate(userId: string, body: {
        date?: string;
        style?: 'plain' | 'poetic' | 'cinematic';
    }): Promise<any>;
    getForDate(userId: string, date: string): Promise<any>;
}

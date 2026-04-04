import { DailyObservationService } from './daily-observation.service.js';
export declare class DailyObservationController {
    private service;
    constructor(service: DailyObservationService);
    getToday(userId: string): Promise<any>;
    getLatest(userId: string): Promise<any>;
    generate(userId: string): Promise<any>;
}

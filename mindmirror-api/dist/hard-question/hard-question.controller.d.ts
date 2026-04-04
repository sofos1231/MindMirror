import { HardQuestionService } from './hard-question.service.js';
export declare class HardQuestionController {
    private hardQuestionService;
    constructor(hardQuestionService: HardQuestionService);
    getToday(userId: string): Promise<{
        question: string;
        date: string;
        fresh: boolean;
    }>;
}

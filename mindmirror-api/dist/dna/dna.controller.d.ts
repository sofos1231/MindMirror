import { DnaService } from './dna.service.js';
export declare class DnaController {
    private dnaService;
    constructor(dnaService: DnaService);
    generate(userId: string): Promise<{
        sections: {
            mostThemselves: string;
            fearAvoidance: string;
            recurringTheme: string;
            wantsMostAsksLeast: string;
            whoTheyAre: string;
        };
        generatedAt: string;
    }>;
}

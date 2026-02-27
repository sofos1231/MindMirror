import { JournalService } from './journal.service.js';
import { GenerateJournalDto } from './dto/generate-journal.dto.js';
export declare class JournalController {
    private journalService;
    constructor(journalService: JournalService);
    getEntries(userId: string, month?: string): Promise<any[]>;
    getEntry(userId: string, date: string): Promise<any>;
    generateEntry(userId: string, dto: GenerateJournalDto): Promise<any>;
}

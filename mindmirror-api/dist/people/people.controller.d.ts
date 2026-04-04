import { PeopleService } from './people.service.js';
import { UpdatePersonDto } from './dto/people.dto.js';
export declare class PeopleController {
    private peopleService;
    constructor(peopleService: PeopleService);
    getPeople(userId: string): Promise<any[]>;
    getInsights(userId: string): Promise<string[]>;
    getPersonInsights(userId: string, id: string): Promise<string[]>;
    updateNotes(userId: string, id: string, dto: UpdatePersonDto): Promise<any>;
    deletePerson(userId: string, id: string): Promise<void>;
}

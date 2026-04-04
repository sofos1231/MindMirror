import { ConversationsService } from './conversations.service.js';
export declare class ConversationsController {
    private conversationsService;
    constructor(conversationsService: ConversationsService);
    getAll(userId: string): Promise<any[]>;
}

import { ChatService } from './chat.service.js';
import { SendMessageDto } from './dto/send-message.dto.js';
export declare class ChatController {
    private chatService;
    constructor(chatService: ChatService);
    getMessages(userId: string, limit?: string): Promise<any[]>;
    sendMessage(userId: string, dto: SendMessageDto): Promise<any>;
}

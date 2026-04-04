import { MessageEvent } from '@nestjs/common';
import { Observable } from 'rxjs';
import type { Response } from 'express';
import { ChatService } from './chat.service.js';
import { SendMessageDto } from './dto/send-message.dto.js';
export declare class ChatController {
    private chatService;
    private readonly logger;
    constructor(chatService: ChatService);
    getMessages(userId: string, limit?: string, today?: string): Promise<any[]>;
    endSession(userId: string): Promise<any>;
    sendMessage(userId: string, dto: SendMessageDto): Promise<any>;
    streamMessage(userId: string, content: string, language?: string): Observable<MessageEvent>;
    streamMessagePost(userId: string, dto: SendMessageDto, res: Response): Promise<void>;
    getImageMessages(userId: string, month?: string): Promise<any[]>;
}

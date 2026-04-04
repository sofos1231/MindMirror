import {
  Body,
  Controller,
  Get,
  InternalServerErrorException,
  Logger,
  MessageEvent,
  Post,
  Query,
  Res,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import type { Response } from 'express';
import { ChatService } from './chat.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';
import { SendMessageDto } from './dto/send-message.dto.js';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  private readonly logger = new Logger(ChatController.name);

  constructor(private chatService: ChatService) {}

  @Get('messages')
  async getMessages(
    @CurrentUser('userId') userId: string,
    @Query('limit') limit?: string,
    @Query('today') today?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 50;
    return this.chatService.getMessages(userId, parsedLimit, today === 'true' || today === '1');
  }

  @Post('end-session')
  async endSession(@CurrentUser('userId') userId: string) {
    return this.chatService.endSession(userId);
  }

  /** Non-streaming fallback — kept for compatibility. */
  @Post('send')
  async sendMessage(
    @CurrentUser('userId') userId: string,
    @Body() dto: SendMessageDto,
  ) {
    try {
      return await this.chatService.sendMessage(
        userId,
        dto.content ?? '',
        dto.language,
        dto.imageBase64,
        dto.imageMimeType,
      );
    } catch (err: any) {
      const msg = err?.message ?? String(err);
      this.logger.error(`sendMessage error: ${msg}`, err?.stack);
      throw new InternalServerErrorException(msg);
    }
  }

  /**
   * SSE streaming endpoint — GET /chat/stream
   * Streams Claude tokens as they arrive.
   * Query params: content, language (optional)
   * Events: {type:'token',token:string} | {type:'done',messageId,candidate?} | {type:'error',message}
   * Note: images are not supported on this endpoint — use POST /chat/send instead.
   */
  @Sse('stream')
  streamMessage(
    @CurrentUser('userId') userId: string,
    @Query('content') content: string,
    @Query('language') language?: string,
  ): Observable<MessageEvent> {
    return new Observable((subscriber) => {
      (async () => {
        try {
          for await (const event of this.chatService.streamMessage(
            userId,
            content ?? '',
            language,
          )) {
            subscriber.next({ data: event });
          }
        } catch (err: any) {
          this.logger.error(`streamMessage error: ${err?.message}`, err?.stack);
          subscriber.next({ data: { type: 'error', message: err?.message ?? 'Stream failed' } });
        } finally {
          subscriber.complete();
        }
      })();
    });
  }

  /**
   * POST /chat/stream — SSE streaming via POST body (used by native clients).
   * Accepts JSON body: { content, language?, imageBase64?, imageMimeType? }
   * Streams SSE events: token / done / error
   */
  @Post('stream')
  async streamMessagePost(
    @CurrentUser('userId') userId: string,
    @Body() dto: SendMessageDto,
    @Res({ passthrough: false }) res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const send = (event: object) => res.write(`data: ${JSON.stringify(event)}\n\n`);

    try {
      this.logger.log(`streamMessagePost: userId=${userId} contentLen=${dto.content?.length ?? 0}`);
      for await (const event of this.chatService.streamMessage(
        userId,
        dto.content ?? '',
        dto.language,
        dto.imageBase64,
        dto.imageMimeType,
      )) {
        send(event);
      }
    } catch (err: any) {
      this.logger.error(`streamMessagePost error: ${err?.message}`, err?.stack);
      send({ type: 'error', message: err?.message ?? 'Stream failed' });
    } finally {
      res.end();
    }
  }

  @Get('images')
  async getImageMessages(
    @CurrentUser('userId') userId: string,
    @Query('month') month?: string,
  ) {
    return this.chatService.getImageMessages(userId, month);
  }
}

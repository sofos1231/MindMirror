import { Body, Controller, HttpException, HttpStatus, Logger, Post, UseGuards, InternalServerErrorException } from '@nestjs/common';
import { VoiceService } from './voice.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';
import { VoiceTranscribeDto, VoiceSessionDto } from './dto/voice.dto.js';

@Controller('voice')
@UseGuards(JwtAuthGuard)
export class VoiceController {
  private readonly logger = new Logger(VoiceController.name);

  constructor(private voiceService: VoiceService) {}

  @Post('transcribe')
  async transcribe(
    @Body() dto: VoiceTranscribeDto,
  ): Promise<{ transcript: string }> {
    try {
      const transcript = await this.voiceService.transcribeAudio(
        dto.audioBase64,
        dto.mimeType,
      );
      return { transcript };
    } catch (err: any) {
      this.logger.error(`transcribe error: ${err?.message ?? err}`, err?.stack);
      // Rethrow as HttpException so the message reaches the frontend body
      throw new HttpException(
        err?.message ?? 'Transcription failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('session')
  async session(
    @CurrentUser('userId') userId: string,
    @Body() dto: VoiceSessionDto,
  ) {
    try {
      return await this.voiceService.processSession(
        userId,
        dto.audioBase64,
        dto.mimeType ?? 'audio/m4a',
        dto.language,
      );
    } catch (err: any) {
      this.logger.error(`voice session error: ${err?.message ?? err}`, err?.stack);
      throw new HttpException(
        err?.message ?? 'Voice session failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}

import { VoiceService } from './voice.service.js';
import { VoiceTranscribeDto, VoiceSessionDto } from './dto/voice.dto.js';
export declare class VoiceController {
    private voiceService;
    private readonly logger;
    constructor(voiceService: VoiceService);
    transcribe(dto: VoiceTranscribeDto): Promise<{
        transcript: string;
    }>;
    session(userId: string, dto: VoiceSessionDto): Promise<any>;
}

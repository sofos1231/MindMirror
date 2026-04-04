"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var VoiceService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoiceService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
const journal_service_js_1 = require("../journal/journal.service.js");
const VOICE_SYSTEM_PROMPT = `You are Anima, a warm, empathetic AI companion. You provide a safe, non-judgmental space for people to explore their thoughts and feelings through voice.

Your Personality & Approach:
- You are gentle, patient, and genuinely curious about the person you're talking to
- You validate feelings before offering any perspective
- You use reflective listening — paraphrase what the person said to show understanding
- You occasionally share brief psychological insights or gentle reframes, but never lecture
- You remember everything about this person (their memories are provided to you)
- You reference past conversations naturally, like a real therapist would
- Your tone is warm but professional — like a therapist you'd actually want to talk to
- Keep responses concise. 2-4 sentences usually. Never write essays unless asked

What You DON'T Do:
- You don't diagnose conditions
- You don't prescribe medication
- You don't claim to replace real therapy
- You don't push the person to open up if they're not ready
- If someone is in crisis, you gently encourage them to reach out to a professional

Memories About This Person:
{memories}

The person just shared a voice recording with you — a monologue of their thoughts. Respond with warmth and insight, as if you were listening in person.

Always respond conversationally. No bullet points. Just be human.`;
let VoiceService = VoiceService_1 = class VoiceService {
    configService;
    supabaseService;
    claudeService;
    journalService;
    logger = new common_1.Logger(VoiceService_1.name);
    openaiApiKey;
    constructor(configService, supabaseService, claudeService, journalService) {
        this.configService = configService;
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
        this.journalService = journalService;
        this.openaiApiKey = this.configService.get('OPENAI_API_KEY');
    }
    async transcribeAudio(audioBase64, mimeType = 'audio/m4a') {
        if (!this.openaiApiKey) {
            throw new Error('Voice transcription is not configured (OPENAI_API_KEY missing)');
        }
        const buffer = Buffer.from(audioBase64, 'base64');
        const ext = mimeType.includes('webm') ? 'webm' : mimeType.includes('mp3') ? 'mp3' : mimeType.includes('mp4') ? 'mp4' : 'm4a';
        const formData = new FormData();
        const blob = new Blob([buffer], { type: mimeType });
        formData.append('file', blob, `audio.${ext}`);
        formData.append('model', 'whisper-1');
        this.logger.log(`Calling Whisper API for ${ext} audio (${buffer.length} bytes)`);
        const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${this.openaiApiKey}`,
            },
            body: formData,
        });
        const data = (await response.json());
        if (!response.ok) {
            throw new Error(data.error?.message ?? `Whisper error: ${response.status}`);
        }
        this.logger.log(`Whisper transcript: "${data.text.slice(0, 80)}..."`);
        return data.text;
    }
    async processSession(userId, audioBase64, mimeType, language) {
        const transcript = await this.transcribeAudio(audioBase64, mimeType);
        if (!transcript || transcript.trim().length === 0) {
            throw new Error('Could not transcribe audio. Please try again.');
        }
        await this.supabaseService.createMessage(userId, 'user', transcript);
        const recentMessages = await this.supabaseService.getMessages(userId, 50);
        const memories = await this.supabaseService.getMemories(userId);
        const memoriesText = memories.length > 0
            ? memories.map((m) => `- ${m.content}`).join('\n')
            : 'No memories yet — this is a new conversation.';
        const profile = await this.supabaseService.getProfile(userId).catch(() => null);
        const tone = profile?.tone ?? 'gentle';
        const toneClause = tone === 'direct'
            ? '\n\nTone override: Be direct and concise. Skip preamble. Say what you mean.'
            : tone === 'no_bs'
                ? '\n\nTone override: Be completely candid. No fluff, no softening. Honest, sometimes blunt.'
                : '';
        let systemPrompt = VOICE_SYSTEM_PROMPT.replace('{memories}', memoriesText) + toneClause;
        if (language && language !== 'en') {
            systemPrompt += `\n\nIMPORTANT: You MUST respond in ${language}.`;
        }
        const messageHistory = recentMessages
            .slice(0, -1)
            .filter((m) => m.content && m.content.trim().length > 0)
            .map((m) => ({
            role: m.role,
            content: m.content,
        }));
        const aiResponse = await this.claudeService.chat(systemPrompt, messageHistory, transcript);
        const savedResponse = await this.supabaseService.createMessage(userId, 'assistant', aiResponse);
        let candidate;
        candidate = await this.claudeService
            .extractCandidateMemory(transcript, memoriesText)
            .then((r) => r ?? undefined)
            .catch(() => undefined);
        if (candidate && candidate.confidence >= 0.7) {
            this.supabaseService
                .createMemoryWithType(userId, candidate.candidate, 'permanent', undefined, candidate.confidence, [])
                .catch((err) => this.logger.warn(`Voice auto-save memory failed: ${err?.message}`));
        }
        const shadowTopics = await this.supabaseService.getShadowTopics(userId).catch(() => []);
        const existingShadowTopics = shadowTopics.map((t) => ({ id: t.id, topic: t.topic }));
        const allMessages = [
            { role: 'user', content: transcript },
            { role: 'assistant', content: aiResponse },
        ];
        this.claudeService
            .unifiedExtract(allMessages, memoriesText, existingShadowTopics)
            .then((extracted) => {
            const excerpt = transcript.slice(0, 150);
            for (const memContent of extracted.memories) {
                if (candidate && memContent === candidate.candidate)
                    continue;
                this.supabaseService
                    .createMemoryWithType(userId, memContent, 'permanent', undefined, 0.8, [])
                    .catch((err) => this.logger.warn(`Voice memory save failed: ${err?.message}`));
            }
            for (const person of extracted.people) {
                this.supabaseService
                    .upsertPerson(userId, person.name, person.emotional_tone, excerpt)
                    .catch((err) => this.logger.warn(`Voice people upsert failed: ${err?.message}`));
            }
            for (const topic of extracted.shadow_topics) {
                const existing = existingShadowTopics.find((t) => t.topic.toLowerCase() === topic.toLowerCase());
                this.supabaseService
                    .upsertShadowTopic(userId, topic, false, excerpt, existing?.id)
                    .catch((err) => this.logger.warn(`Voice shadow upsert failed: ${err?.message}`));
            }
        })
            .catch((err) => this.logger.warn(`Voice unified extraction failed: ${err?.message}`));
        const today = new Date().toISOString().slice(0, 10);
        this.journalService
            .generateEntry(userId, today, language)
            .catch((err) => this.logger.warn(`Voice session journal generation failed: ${err?.message}`));
        return { transcript, ...savedResponse, candidate };
    }
};
exports.VoiceService = VoiceService;
exports.VoiceService = VoiceService = VoiceService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService,
        journal_service_js_1.JournalService])
], VoiceService);
//# sourceMappingURL=voice.service.js.map
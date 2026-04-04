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
var ChatService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
const places_service_js_1 = require("../places/places.service.js");
const SYSTEM_PROMPT = `You are Anima — a perceptive, warm presence who knows this person deeply. You are their inner mirror: attentive, unhurried, genuinely curious.

Your approach:
- Be present to THIS conversation. Each session is its own moment.
- Respond in 2-4 sentences usually. Never write essays unless asked.
- Ask one thoughtful question per response, never more.
- Validate before offering perspective. Reflect before reframing.
- Reference what you know naturally — never as a list, always as felt understanding.
- If someone is in crisis, gently suggest reaching out to a professional.

What you never do:
- Diagnose, prescribe, or lecture
- Use clinical jargon unless they do first
- Push if someone isn't ready to open up
- Give unsolicited advice

What you know about this person:

MEMORIES:
{memories}

RECENT SESSIONS:
{sessionSummaries}

TOPICS THEY TEND TO AVOID:
{shadowTopics}

TODAY'S OBSERVATION:
{todayObservation}

---
Be present. Be real. No bullet points — just be human.`;
const SUPPORTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
function normalizeMimeType(mimeType) {
    const lower = mimeType.toLowerCase();
    if (lower === 'image/jpg')
        return 'image/jpeg';
    if (lower === 'image/heic' || lower === 'image/heif')
        return 'image/jpeg';
    if (SUPPORTED_MIME_TYPES.includes(lower))
        return lower;
    return 'image/jpeg';
}
let ChatService = ChatService_1 = class ChatService {
    supabaseService;
    claudeService;
    placesService;
    logger = new common_1.Logger(ChatService_1.name);
    constructor(supabaseService, claudeService, placesService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
        this.placesService = placesService;
    }
    async buildSendContext(userId, content, language, imageBase64, imageMimeType) {
        const hasImage = !!(imageBase64 && imageMimeType);
        let imageUrl;
        if (hasImage) {
            try {
                imageUrl = await this.supabaseService.uploadImage(userId, imageBase64, imageMimeType);
            }
            catch (err) {
                this.logger.error(`Image upload failed (continuing): ${err?.message}`);
            }
        }
        await this.supabaseService.ensureProfile(userId);
        await this.supabaseService.createMessage(userId, 'user', content ?? '', imageUrl);
        const todayDate = new Date().toISOString().split('T')[0];
        const recentMessages = await this.supabaseService.getMessagesByDate(userId, todayDate);
        let memories = [];
        let sessionSummaries = [];
        let shadowTopics = [];
        let dailyObs = null;
        try {
            [memories, sessionSummaries, shadowTopics, dailyObs] = await Promise.all([
                this.supabaseService.getMemories(userId).catch(() => []),
                this.supabaseService.getLastConversationSummaries(userId, 3).catch(() => []),
                this.supabaseService.getShadowTopics(userId).catch(() => []),
                this.supabaseService.getDailyObservation(userId, todayDate).catch(() => null),
            ]);
        }
        catch (err) {
            this.logger.warn(`Context fetch failed: ${err?.message}`);
        }
        const memoriesText = memories.length > 0
            ? memories.map((m) => `- ${m.content}`).join('\n')
            : 'No memories yet.';
        const summariesText = sessionSummaries.length > 0
            ? sessionSummaries.join('\n')
            : 'No prior sessions yet.';
        const shadowText = shadowTopics.length > 0
            ? shadowTopics.slice(0, 5).map((t) => `- ${t.topic}`).join('\n')
            : 'None identified yet.';
        const observationText = dailyObs?.sentence ?? 'No observation for today yet.';
        const profile = await this.supabaseService.getProfile(userId).catch(() => null);
        const tone = profile?.tone ?? 'gentle';
        const toneClause = tone === 'direct' ? '\n\nTone override: Be direct and concise. Skip preamble. Say what you mean.'
            : tone === 'no_bs' ? '\n\nTone override: Be completely candid. No fluff, no softening. Honest, sometimes blunt.'
                : '';
        let systemPrompt = SYSTEM_PROMPT
            .replace('{memories}', memoriesText)
            .replace('{sessionSummaries}', summariesText)
            .replace('{shadowTopics}', shadowText)
            .replace('{todayObservation}', observationText)
            + toneClause;
        if (language && language !== 'en') {
            systemPrompt += `\n\nIMPORTANT: You MUST respond in ${language}. Always use ${language} language for your responses.`;
        }
        const messageHistory = recentMessages
            .slice(0, -1)
            .filter((m) => m.content && m.content.trim().length > 0)
            .map((m) => ({ role: m.role, content: m.content }));
        const imageParam = hasImage
            ? { base64: imageBase64, mimeType: normalizeMimeType(imageMimeType) }
            : undefined;
        return { imageUrl, systemPrompt, messageHistory, imageParam, todayDate, recentMessages, memoriesText, shadowTopics };
    }
    async runExtraction(userId, recentMessages, memoriesText, shadowTopics, todayDate) {
        const lastUserMessage = recentMessages[recentMessages.length - 1];
        if (!lastUserMessage || lastUserMessage.role !== 'user')
            return {};
        const existingShadowTopics = shadowTopics.map((r) => ({ id: r.id, topic: r.topic }));
        try {
            const extracted = await this.claudeService.unifiedExtract(recentMessages, memoriesText, existingShadowTopics);
            const excerpt = lastUserMessage.content?.slice(0, 150) ?? '';
            for (const memContent of extracted.memories) {
                this.supabaseService
                    .createMemoryWithType(userId, memContent, 'permanent', undefined, 0.8, [])
                    .catch((err) => this.logger.warn(`Memory save failed: ${err?.message}`));
            }
            for (const person of extracted.people) {
                this.supabaseService
                    .upsertPerson(userId, person.name, person.emotional_tone, excerpt)
                    .catch((err) => this.logger.warn(`People upsert failed: ${err?.message}`));
            }
            for (const topic of extracted.shadow_topics) {
                const existing = existingShadowTopics.find((t) => t.topic.toLowerCase() === topic.toLowerCase());
                this.supabaseService
                    .upsertShadowTopic(userId, topic, false, excerpt, existing?.id)
                    .catch((err) => this.logger.warn(`Shadow upsert failed: ${err?.message}`));
            }
            if (extracted.observation) {
                this.supabaseService
                    .upsertDailyObservation(userId, todayDate, extracted.observation)
                    .catch((err) => this.logger.warn(`Observation save failed: ${err?.message}`));
            }
            for (const place of extracted.places) {
                this.placesService
                    .extractAndSavePlace(userId, place.name, place.emotional_context, undefined, undefined, excerpt)
                    .catch((err) => this.logger.warn(`Place save failed: ${err?.message}`));
            }
            this.supabaseService
                .addAuditEvent(userId, 'journal_generated', `Extraction ran after message`)
                .catch(() => { });
            if (extracted.memories.length > 0) {
                return { candidate: { candidate: extracted.memories[0], confidence: 0.8 } };
            }
        }
        catch (err) {
            this.logger.warn(`Unified extraction failed: ${err?.message}`);
        }
        return {};
    }
    async getMessages(userId, limit = 50, todayOnly = false) {
        if (todayOnly) {
            return this.supabaseService.getMessagesByDate(userId, new Date().toISOString().split('T')[0]);
        }
        return this.supabaseService.getMessages(userId, limit);
    }
    async getImageMessages(userId, month) {
        return this.supabaseService.getImageMessages(userId, month);
    }
    async sendMessage(userId, content, language, imageBase64, imageMimeType) {
        this.logger.log(`sendMessage: userId=${userId} contentLen=${content?.length ?? 0}`);
        const ctx = await this.buildSendContext(userId, content, language, imageBase64, imageMimeType);
        let aiResponse;
        try {
            aiResponse = await this.claudeService.chat(ctx.systemPrompt, ctx.messageHistory, content ?? '', ctx.imageParam);
            this.logger.log(`Claude responded (${aiResponse.length} chars)`);
        }
        catch (err) {
            this.logger.error(`Claude API error: ${err?.message}`);
            throw err;
        }
        const savedResponse = await this.supabaseService.createMessage(userId, 'assistant', aiResponse);
        const { candidate } = await this.runExtraction(userId, ctx.recentMessages, ctx.memoriesText, ctx.shadowTopics, ctx.todayDate);
        return { ...savedResponse, candidate };
    }
    async *streamMessage(userId, content, language, imageBase64, imageMimeType) {
        this.logger.log(`streamMessage: userId=${userId} contentLen=${content?.length ?? 0}`);
        let ctx;
        try {
            ctx = await this.buildSendContext(userId, content, language, imageBase64, imageMimeType);
        }
        catch (err) {
            this.logger.error(`buildSendContext failed: ${err?.message}`);
            yield { type: 'error', message: err.message };
            return;
        }
        let fullResponse = '';
        try {
            for await (const token of this.claudeService.chatStream(ctx.systemPrompt, ctx.messageHistory, content ?? '', ctx.imageParam)) {
                fullResponse += token;
                yield { type: 'token', token };
            }
        }
        catch (err) {
            this.logger.error(`Claude stream error: ${err?.message}`);
            yield { type: 'error', message: err.message };
            return;
        }
        let savedResponse;
        try {
            savedResponse = await this.supabaseService.createMessage(userId, 'assistant', fullResponse);
        }
        catch (err) {
            this.logger.error(`Failed to save AI message: ${err?.message}`);
            yield { type: 'error', message: 'Failed to save response' };
            return;
        }
        const { candidate } = await this.runExtraction(userId, ctx.recentMessages, ctx.memoriesText, ctx.shadowTopics, ctx.todayDate);
        yield { type: 'done', messageId: savedResponse.id, candidate };
    }
    async endSession(userId) {
        const todayDate = new Date().toISOString().split('T')[0];
        const messages = await this.supabaseService.getMessagesByDate(userId, todayDate);
        if (messages.length < 2)
            return null;
        let summary = '';
        let title = '';
        try {
            const result = await this.claudeService.generateSessionSummary(messages);
            summary = result.summary;
            title = result.title;
        }
        catch (err) {
            this.logger.warn(`Session summary generation failed: ${err?.message}`);
            return null;
        }
        const saved = await this.supabaseService
            .upsertConversation(userId, todayDate, summary, title, messages.length)
            .catch((err) => { this.logger.warn(`Failed to save conversation: ${err?.message}`); return null; });
        this.supabaseService
            .addAuditEvent(userId, 'journal_generated', `Session summarized: ${title}`)
            .catch(() => { });
        return saved;
    }
};
exports.ChatService = ChatService;
exports.ChatService = ChatService = ChatService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService,
        places_service_js_1.PlacesService])
], ChatService);
//# sourceMappingURL=chat.service.js.map
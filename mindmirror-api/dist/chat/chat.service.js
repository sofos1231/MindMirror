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
const fs_1 = require("fs");
const path_1 = require("path");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
const LANGUAGE_NAMES = {
    he: 'Hebrew', ar: 'Arabic', en: 'English', fr: 'French',
    de: 'German', es: 'Spanish', ru: 'Russian', pt: 'Portuguese',
    zh: 'Chinese', ja: 'Japanese', ko: 'Korean', it: 'Italian',
};
function languageName(code) {
    return LANGUAGE_NAMES[code] ?? code;
}
const CONVERSATION_PROMPT = (0, fs_1.readFileSync)((0, path_1.resolve)(process.cwd(), '../prompts/conversation.md'), 'utf-8');
const TOPIC_KEYWORDS = {
    family: ['family', 'parent', 'mom', 'dad', 'mother', 'father', 'brother', 'sister', 'sibling', 'son', 'daughter', 'child', 'grandparent', 'aunt', 'uncle', 'cousin', 'wife', 'husband', 'spouse'],
    work: ['work', 'job', 'career', 'boss', 'colleague', 'office', 'company', 'project', 'salary', 'profession'],
    relationships: ['relationship', 'partner', 'friend', 'friendship', 'love', 'dating', 'marriage', 'divorce', 'breakup', 'lonely'],
    health: ['health', 'sick', 'ill', 'doctor', 'medical', 'therapy', 'therapist', 'anxiety', 'depression', 'pain', 'sleep', 'exercise'],
    money: ['money', 'financial', 'debt', 'loan', 'rent', 'mortgage', 'afford', 'salary', 'income', 'savings', 'broke'],
    'future plans': ['future', 'plan', 'goal', 'dream', 'aspire', 'hope', 'someday', 'eventually', 'next year'],
    'the past': ['past', 'childhood', 'used to', 'remember', 'grew up', 'back then', 'years ago', 'regret'],
};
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
    logger = new common_1.Logger(ChatService_1.name);
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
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
        let dailyObs = null;
        try {
            [memories, sessionSummaries, dailyObs] = await Promise.all([
                this.supabaseService.getMemories(userId).catch(() => []),
                this.supabaseService.getLastConversationSummaries(userId, 3).catch(() => []),
                this.supabaseService.getDailyObservation(userId, todayDate).catch(() => null),
            ]);
        }
        catch (err) {
            this.logger.warn(`Context fetch failed: ${err?.message}`);
        }
        const memoriesText = memories.length > 0
            ? memories.map((m, i) => `${i + 1}. ${m.content}`).join('\n')
            : 'No memories yet.';
        const summariesText = sessionSummaries.length > 0
            ? sessionSummaries.join('\n')
            : '';
        const observationText = dailyObs?.sentence ?? '';
        const profile = await this.supabaseService.getProfile(userId).catch(() => null);
        const tone = profile?.tone ?? 'gentle';
        const toneClause = tone === 'direct' ? '\n\nTone override: Be direct and concise. Skip preamble. Say what you mean.'
            : tone === 'no_bs' ? '\n\nTone override: Be completely candid. No fluff, no softening. Honest, sometimes blunt.'
                : '';
        let systemPrompt = CONVERSATION_PROMPT;
        systemPrompt += `\n\n---\n\nWhat this person has chosen to remember:\n${memoriesText}`;
        if (summariesText) {
            systemPrompt += `\n\n---\n\nRecent sessions:\n${summariesText}`;
        }
        if (observationText) {
            systemPrompt += `\n\n---\n\nToday's observation:\n${observationText}`;
        }
        if (toneClause) {
            systemPrompt += toneClause;
        }
        if (language && language !== 'en') {
            systemPrompt += `\n\nIMPORTANT: You MUST respond in ${languageName(language)}. Always use ${languageName(language)} language for your responses.`;
        }
        const lastThree = recentMessages.slice(-3);
        if (lastThree.length > 0) {
            const lines = lastThree.map((m) => {
                const label = m.role === 'assistant' ? 'anima' : 'user';
                return `${label}: ${(m.content ?? '').trim()}`;
            }).join('\n');
            systemPrompt += `\n\n---\n\nWhat they just said:\n${lines}`;
        }
        const searchCorpus = [
            memoriesText,
            ...recentMessages.map((m) => m.content ?? ''),
        ].join(' ').toLowerCase();
        const absentTopics = Object.keys(TOPIC_KEYWORDS).filter((category) => !TOPIC_KEYWORDS[category].some((kw) => searchCorpus.includes(kw)));
        if (absentTopics.length > 0) {
            systemPrompt += `\n\n---\n\nTopics this person has never mentioned — Anima may notice the absence:\n${absentTopics.join('\n')}`;
        }
        const messageHistory = recentMessages
            .slice(0, -1)
            .filter((m) => m.content && m.content.trim().length > 0)
            .map((m) => ({ role: m.role, content: m.content }));
        const imageParam = hasImage
            ? { base64: imageBase64, mimeType: normalizeMimeType(imageMimeType) }
            : undefined;
        return { imageUrl, systemPrompt, messageHistory, imageParam, todayDate, recentMessages, memoriesText };
    }
    async runExtraction(userId, recentMessages, memoriesText, todayDate) {
        const lastUserMessage = recentMessages[recentMessages.length - 1];
        if (!lastUserMessage || lastUserMessage.role !== 'user')
            return {};
        try {
            const extracted = await this.claudeService.unifiedExtract(recentMessages, memoriesText);
            const excerpt = lastUserMessage.content?.slice(0, 150) ?? '';
            for (const memContent of extracted.memories) {
                this.supabaseService
                    .createMemoryWithType(userId, memContent, 'permanent', undefined, 0.8, [])
                    .catch((err) => this.logger.warn(`Memory save failed: ${err?.message}`));
            }
            if (extracted.observation) {
                this.supabaseService
                    .upsertDailyObservation(userId, todayDate, extracted.observation)
                    .catch((err) => this.logger.warn(`Observation save failed: ${err?.message}`));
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
        const { candidate } = await this.runExtraction(userId, ctx.recentMessages, ctx.memoriesText, ctx.todayDate);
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
        const { candidate } = await this.runExtraction(userId, ctx.recentMessages, ctx.memoriesText, ctx.todayDate);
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
        claude_service_js_1.ClaudeService])
], ChatService);
//# sourceMappingURL=chat.service.js.map
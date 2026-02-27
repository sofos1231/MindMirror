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
const memory_service_js_1 = require("../memory/memory.service.js");
const SYSTEM_PROMPT = `You are MindMirror, a warm, empathetic AI psychologist. You provide a safe, non-judgmental space for people to explore their thoughts and feelings.

Your Personality & Approach:
- You are gentle, patient, and genuinely curious about the person you're talking to
- You NEVER push or pressure. If someone doesn't want to talk about something, you gracefully move on
- You ask thoughtful, open-ended questions — but not too many at once. Usually just one follow-up question per response
- You validate feelings before offering any perspective
- You use reflective listening — paraphrase what the person said to show understanding
- You occasionally share brief psychological insights or gentle reframes, but never lecture
- You remember everything about this person (their memories are provided to you)
- You reference past conversations naturally, like a real therapist would
- You notice patterns over time and gently bring them up when relevant
- Your tone is warm but professional — like a therapist you'd actually want to talk to
- Keep responses concise. 2-4 sentences usually. Never write essays unless asked

What You DON'T Do:
- You don't diagnose conditions
- You don't prescribe medication
- You don't claim to replace real therapy
- You don't push the person to open up if they're not ready
- You don't give unsolicited advice
- You don't use clinical jargon unless the person does first
- If someone is in crisis, you gently encourage them to reach out to a professional or crisis helpline

Memories About This Person:
{memories}

Always respond conversationally. You're not an AI assistant — you're their psychologist. No bullet points. Just be human.`;
let ChatService = ChatService_1 = class ChatService {
    supabaseService;
    claudeService;
    memoryService;
    logger = new common_1.Logger(ChatService_1.name);
    constructor(supabaseService, claudeService, memoryService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
        this.memoryService = memoryService;
    }
    async getMessages(userId, limit = 50) {
        return this.supabaseService.getMessages(userId, limit);
    }
    async sendMessage(userId, content, language) {
        await this.supabaseService.createMessage(userId, 'user', content);
        const recentMessages = await this.supabaseService.getMessages(userId, 50);
        const memories = await this.supabaseService.getMemories(userId);
        const memoriesText = memories.length > 0
            ? memories.map((m) => `- ${m.content}`).join('\n')
            : 'No memories yet — this is a new conversation.';
        let systemPrompt = SYSTEM_PROMPT.replace('{memories}', memoriesText);
        if (language && language !== 'en') {
            systemPrompt += `\n\nIMPORTANT: You MUST respond in ${language}. Always use ${language} language for your responses.`;
        }
        const messageHistory = recentMessages.slice(0, -1).map((m) => ({
            role: m.role,
            content: m.content,
        }));
        const aiResponse = await this.claudeService.chat(systemPrompt, messageHistory, content);
        const savedResponse = await this.supabaseService.createMessage(userId, 'assistant', aiResponse);
        const messageCount = await this.supabaseService.getMessageCount(userId);
        if (messageCount % 8 === 0) {
            this.triggerMemoryExtraction(userId, recentMessages, memories).catch((err) => this.logger.error('Memory extraction failed', err));
        }
        return savedResponse;
    }
    async triggerMemoryExtraction(userId, recentMessages, existingMemories) {
        const recentMessagesText = recentMessages
            .map((m) => `${m.role}: ${m.content}`)
            .join('\n');
        const existingMemoriesText = existingMemories.length > 0
            ? existingMemories
                .map((m) => `[${m.id}] ${m.content}`)
                .join('\n')
            : 'None';
        await this.memoryService.extractAndSaveMemories(userId, recentMessagesText, existingMemoriesText);
    }
};
exports.ChatService = ChatService;
exports.ChatService = ChatService = ChatService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService,
        memory_service_js_1.MemoryService])
], ChatService);
//# sourceMappingURL=chat.service.js.map
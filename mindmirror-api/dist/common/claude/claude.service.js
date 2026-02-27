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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClaudeService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
let ClaudeService = class ClaudeService {
    configService;
    client;
    model = 'claude-sonnet-4-5-20250929';
    parseJsonResponse(text) {
        const cleaned = text.replace(/^```(?:json)?\s*\n?/m, '').replace(/\n?```\s*$/m, '');
        return JSON.parse(cleaned);
    }
    constructor(configService) {
        this.configService = configService;
    }
    onModuleInit() {
        this.client = new sdk_1.default({
            apiKey: this.configService.getOrThrow('ANTHROPIC_API_KEY'),
        });
    }
    async chat(systemPrompt, messages, userMessage) {
        const allMessages = [
            ...messages,
            { role: 'user', content: userMessage },
        ];
        const response = await this.client.messages.create({
            model: this.model,
            max_tokens: 1024,
            system: systemPrompt,
            messages: allMessages,
        });
        const block = response.content[0];
        if (block && block.type === 'text') {
            return block.text;
        }
        return '';
    }
    async extractMemories(recentMessages, existingMemories) {
        const prompt = `Analyze this therapy conversation to extract key observations about the client.

Recent messages:
${recentMessages}

Existing memories:
${existingMemories}

Identify NEW insights not already captured. Each memory: 1-2 concise sentences.
Focus on: personality traits, recurring patterns, relationships, triggers, coping mechanisms, goals, fears, values, life situations.
Do NOT repeat existing memories.

Respond ONLY in valid JSON:
{"new_memories": ["memory 1", "memory 2"], "updated_memories": [{"id": "existing_id", "updated_content": "refined text"}]}
If nothing new: {"new_memories": [], "updated_memories": []}`;
        const response = await this.client.messages.create({
            model: this.model,
            max_tokens: 1024,
            messages: [{ role: 'user', content: prompt }],
        });
        const block = response.content[0];
        if (block && block.type === 'text') {
            return this.parseJsonResponse(block.text);
        }
        return { new_memories: [], updated_memories: [] };
    }
    async generateJournalEntry(todaysMessages, memories, language) {
        const languageInstruction = language && language !== 'en'
            ? `\n\nIMPORTANT: Write the mood, key_topics, and summary values in ${language}. The JSON keys must remain in English.`
            : '';
        const prompt = `Summarize today's therapy session for the client's personal journal.

Today's conversation:
${todaysMessages}

Known memories about this person:
${memories}

Write a warm, reflective journal entry. Respond ONLY in valid JSON:
{
  "mood": "one or two words describing their emotional state",
  "key_topics": ["topic1", "topic2", "topic3"],
  "summary": "A 3-5 sentence narrative in second person (You talked about..., You seemed to feel...). Make it personal, insightful, warm — like reading a therapist's session notes written FOR the client."
}${languageInstruction}`;
        const response = await this.client.messages.create({
            model: this.model,
            max_tokens: 1024,
            messages: [{ role: 'user', content: prompt }],
        });
        const block = response.content[0];
        if (block && block.type === 'text') {
            return this.parseJsonResponse(block.text);
        }
        return { mood: 'unknown', key_topics: [], summary: '' };
    }
};
exports.ClaudeService = ClaudeService;
exports.ClaudeService = ClaudeService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], ClaudeService);
//# sourceMappingURL=claude.service.js.map
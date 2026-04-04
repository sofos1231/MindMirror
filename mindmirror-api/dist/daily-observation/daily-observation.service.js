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
var DailyObservationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DailyObservationService = void 0;
const common_1 = require("@nestjs/common");
const fs_1 = require("fs");
const path_1 = require("path");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
const OBSERVATION_PROMPT = (0, fs_1.readFileSync)((0, path_1.resolve)(process.cwd(), '../prompts/observation.md'), 'utf-8');
let DailyObservationService = DailyObservationService_1 = class DailyObservationService {
    supabaseService;
    claudeService;
    logger = new common_1.Logger(DailyObservationService_1.name);
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async getToday(userId) {
        const today = new Date().toISOString().split('T')[0];
        return this.supabaseService.getDailyObservation(userId, today);
    }
    async getLatest(userId) {
        return this.supabaseService.getMostRecentObservation(userId);
    }
    async generate(userId) {
        const today = new Date().toISOString().split('T')[0];
        const existing = await this.supabaseService.getDailyObservation(userId, today);
        if (existing?.sentence)
            return existing;
        const allMemories = await this.supabaseService.getMemories(userId);
        const memories = allMemories.slice(0, 20);
        if (memories.length === 0)
            return null;
        const profile = await this.supabaseService.getProfile(userId).catch(() => null);
        const language = profile?.language ?? 'en';
        const langNames = {
            he: 'Hebrew', ar: 'Arabic', fr: 'French', de: 'German',
            es: 'Spanish', ru: 'Russian', pt: 'Portuguese', zh: 'Chinese',
            ja: 'Japanese', ko: 'Korean', it: 'Italian',
        };
        const languageClause = language !== 'en' && langNames[language]
            ? `\n\nIMPORTANT: Write the observation in ${langNames[language]}. The sentence must be in ${langNames[language]}.`
            : '';
        const isNewUser = memories.length < 3;
        const memoriesList = memories
            .map((m, i) => `${i + 1}. ${m.content}`)
            .join('\n');
        const userMessage = isNewUser
            ? `What this person has chosen to remember:\n\n${memoriesList}\n\nNote: this person is new. These are their onboarding responses only, not accumulated memories. Generate an observation that is personal but appropriately shallow — do not imply patterns or history that don't exist yet.${languageClause}`
            : `What this person has chosen to remember:\n\n${memoriesList}${languageClause}`;
        const delays = [1000, 2000, 4000];
        let lastError;
        for (let attempt = 0; attempt <= delays.length; attempt++) {
            if (attempt > 0) {
                await this.sleep(delays[attempt - 1]);
            }
            try {
                const sentence = await this.claudeService.chat(OBSERVATION_PROMPT, [], userMessage);
                const trimmed = sentence.trim();
                return this.supabaseService.upsertDailyObservation(userId, today, trimmed);
            }
            catch (err) {
                lastError = err;
                this.logger.warn(`Observation attempt ${attempt + 1} failed: ${err?.message}`);
            }
        }
        this.logger.error(`All 3 observation retries failed. Falling back to last known. Error: ${lastError?.message}`);
        return this.supabaseService.getMostRecentObservation(userId);
    }
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
};
exports.DailyObservationService = DailyObservationService;
exports.DailyObservationService = DailyObservationService = DailyObservationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], DailyObservationService);
//# sourceMappingURL=daily-observation.service.js.map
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.MirrorService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
function getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    return d.toISOString().split('T')[0];
}
let MirrorService = class MirrorService {
    supabaseService;
    claudeService;
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async generate(userId) {
        const weekStart = getWeekStart(new Date());
        const messages = await this.supabaseService.getMessages(userId, 200);
        const memories = await this.supabaseService.getMemories(userId);
        const memoriesText = memories.map((m) => `- ${m.content}`).join('\n') || 'None';
        const { letter } = await this.claudeService.generateWeeklyLetter(messages, memoriesText);
        if (!letter)
            return null;
        return this.supabaseService.upsertWeeklyLetter(userId, weekStart, letter);
    }
    async getLetters(userId) {
        return this.supabaseService.getWeeklyLetters(userId);
    }
};
exports.MirrorService = MirrorService;
exports.MirrorService = MirrorService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], MirrorService);
//# sourceMappingURL=mirror.service.js.map
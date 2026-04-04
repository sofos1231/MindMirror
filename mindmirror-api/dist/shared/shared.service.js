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
exports.SharedService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
function generateCode() {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}
let SharedService = class SharedService {
    supabaseService;
    claudeService;
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async createInvite(userId) {
        const code = generateCode();
        const conn = await this.supabaseService.createInvite(userId, code);
        return { code, connectionId: conn?.id ?? null };
    }
    async joinByCode(userId, code) {
        const conn = await this.supabaseService.joinByCode(userId, code);
        if (!conn)
            throw new common_1.NotFoundException('Invite code not found or already used');
        return conn;
    }
    async getConnection(userId) {
        return this.supabaseService.getActiveConnection(userId);
    }
    async disconnect(userId) {
        await this.supabaseService.disconnectConnection(userId);
        return { success: true };
    }
    async setMemoryVisibility(userId, memoryId, visibility) {
        if (!['private', 'shared'].includes(visibility)) {
            throw new common_1.BadRequestException('visibility must be "private" or "shared"');
        }
        return this.supabaseService.setMemoryVisibility(userId, memoryId, visibility);
    }
    async setInsightVisibility(userId, insightId, visibility) {
        if (!['private', 'shared'].includes(visibility)) {
            throw new common_1.BadRequestException('visibility must be "private" or "shared"');
        }
        return this.supabaseService.setInsightVisibility(userId, insightId, visibility);
    }
    async getObservations(_userId) {
        return [];
    }
};
exports.SharedService = SharedService;
exports.SharedService = SharedService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], SharedService);
//# sourceMappingURL=shared.service.js.map
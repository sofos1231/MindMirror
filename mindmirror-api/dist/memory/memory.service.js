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
var MemoryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MemoryService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let MemoryService = MemoryService_1 = class MemoryService {
    supabaseService;
    claudeService;
    logger = new common_1.Logger(MemoryService_1.name);
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async getMemories(userId) {
        return this.supabaseService.getMemories(userId);
    }
    async deleteMemory(userId, id) {
        return this.supabaseService.deleteMemory(userId, id);
    }
    async extractAndSaveMemories(userId, recentMessagesText, existingMemoriesText) {
        try {
            const result = await this.claudeService.extractMemories(recentMessagesText, existingMemoriesText);
            for (const memory of result.new_memories) {
                await this.supabaseService.createMemory(userId, memory);
            }
            for (const update of result.updated_memories) {
                await this.supabaseService.updateMemory(update.id, update.updated_content);
            }
            this.logger.log(`Extracted ${result.new_memories.length} new memories, updated ${result.updated_memories.length} for user ${userId}`);
        }
        catch (error) {
            this.logger.error('Failed to extract memories', error);
        }
    }
};
exports.MemoryService = MemoryService;
exports.MemoryService = MemoryService = MemoryService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], MemoryService);
//# sourceMappingURL=memory.service.js.map
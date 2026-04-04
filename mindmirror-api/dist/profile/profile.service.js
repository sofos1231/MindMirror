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
exports.ProfileService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
let ProfileService = class ProfileService {
    supabaseService;
    constructor(supabaseService) {
        this.supabaseService = supabaseService;
    }
    async getProfile(userId) {
        return this.supabaseService.getProfile(userId);
    }
    async updatePreferences(userId, patch) {
        return this.supabaseService.updateProfile(userId, patch);
    }
    async seedProfile(userId, data) {
        if (data.name) {
            await this.supabaseService.updateProfile(userId, { display_name: data.name });
        }
        const seeds = [data.seed_1, data.seed_2, data.seed_3].filter(Boolean);
        await Promise.all(seeds.map((content) => this.supabaseService.createMemoryWithType(userId, content, 'permanent')));
        return { success: true };
    }
};
exports.ProfileService = ProfileService;
exports.ProfileService = ProfileService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService])
], ProfileService);
//# sourceMappingURL=profile.service.js.map
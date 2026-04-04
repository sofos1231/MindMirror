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
exports.PeopleService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let PeopleService = class PeopleService {
    supabaseService;
    claudeService;
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async getPeople(userId) {
        return this.supabaseService.getPeople(userId);
    }
    async getInsights(userId) {
        const people = await this.supabaseService.getPeople(userId);
        if (people.length === 0)
            return [];
        return this.claudeService.generateRelationshipInsights(people);
    }
    async getPersonInsights(userId, personId) {
        const people = await this.supabaseService.getPeople(userId);
        const person = people.find((p) => p.id === personId);
        if (!person)
            return [];
        return this.claudeService.generatePersonInsights(person);
    }
    async updateNotes(userId, id, notes) {
        return this.supabaseService.updatePersonNotes(userId, id, notes);
    }
    async deletePerson(userId, id) {
        return this.supabaseService.deletePerson(userId, id);
    }
};
exports.PeopleService = PeopleService;
exports.PeopleService = PeopleService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], PeopleService);
//# sourceMappingURL=people.service.js.map
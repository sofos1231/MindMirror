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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JournalController = void 0;
const common_1 = require("@nestjs/common");
const journal_service_js_1 = require("./journal.service.js");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
const generate_journal_dto_js_1 = require("./dto/generate-journal.dto.js");
let JournalController = class JournalController {
    journalService;
    constructor(journalService) {
        this.journalService = journalService;
    }
    async getEntries(userId, month) {
        return this.journalService.getEntries(userId, month);
    }
    async getEntry(userId, date) {
        return this.journalService.getEntry(userId, date);
    }
    async generateEntry(userId, dto) {
        return this.journalService.generateEntry(userId, dto.date, dto.language);
    }
};
exports.JournalController = JournalController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Query)('month')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], JournalController.prototype, "getEntries", null);
__decorate([
    (0, common_1.Get)(':date'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Param)('date')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], JournalController.prototype, "getEntry", null);
__decorate([
    (0, common_1.Post)('generate'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, generate_journal_dto_js_1.GenerateJournalDto]),
    __metadata("design:returntype", Promise)
], JournalController.prototype, "generateEntry", null);
exports.JournalController = JournalController = __decorate([
    (0, common_1.Controller)('journal'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [journal_service_js_1.JournalService])
], JournalController);
//# sourceMappingURL=journal.controller.js.map
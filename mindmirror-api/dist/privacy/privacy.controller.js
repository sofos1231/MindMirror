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
exports.PrivacyController = void 0;
const common_1 = require("@nestjs/common");
const privacy_service_js_1 = require("./privacy.service.js");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
let PrivacyController = class PrivacyController {
    privacyService;
    constructor(privacyService) {
        this.privacyService = privacyService;
    }
    async forgetRange(userId, body) {
        return this.privacyService.forgetRange(userId, body.days ?? 7);
    }
    async exportData(userId) {
        return this.privacyService.exportData(userId);
    }
    async deleteAll(userId) {
        return this.privacyService.deleteAll(userId);
    }
};
exports.PrivacyController = PrivacyController;
__decorate([
    (0, common_1.Post)('forget-range'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PrivacyController.prototype, "forgetRange", null);
__decorate([
    (0, common_1.Get)('export'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PrivacyController.prototype, "exportData", null);
__decorate([
    (0, common_1.Delete)('delete-all'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PrivacyController.prototype, "deleteAll", null);
exports.PrivacyController = PrivacyController = __decorate([
    (0, common_1.Controller)('privacy'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [privacy_service_js_1.PrivacyService])
], PrivacyController);
//# sourceMappingURL=privacy.controller.js.map
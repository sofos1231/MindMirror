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
exports.HooksController = void 0;
const common_1 = require("@nestjs/common");
const hooks_service_js_1 = require("./hooks.service.js");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
let HooksController = class HooksController {
    hooksService;
    constructor(hooksService) {
        this.hooksService = hooksService;
    }
    async generate(userId) {
        return this.hooksService.generate(userId);
    }
    async getLatest(userId) {
        return this.hooksService.getLatest(userId);
    }
    async dismiss(userId, id) {
        return this.hooksService.dismiss(userId, id);
    }
};
exports.HooksController = HooksController;
__decorate([
    (0, common_1.Post)('generate'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], HooksController.prototype, "generate", null);
__decorate([
    (0, common_1.Get)('latest'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], HooksController.prototype, "getLatest", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], HooksController.prototype, "dismiss", null);
exports.HooksController = HooksController = __decorate([
    (0, common_1.Controller)('hooks'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [hooks_service_js_1.HooksService])
], HooksController);
//# sourceMappingURL=hooks.controller.js.map
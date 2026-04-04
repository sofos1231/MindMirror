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
exports.AuditController = exports.ChaptersController = void 0;
const common_1 = require("@nestjs/common");
const chapters_service_js_1 = require("./chapters.service.js");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
let ChaptersController = class ChaptersController {
    service;
    constructor(service) {
        this.service = service;
    }
    getAll(userId) {
        return this.service.getAll(userId);
    }
    generate(userId) {
        return this.service.generate(userId);
    }
};
exports.ChaptersController = ChaptersController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ChaptersController.prototype, "getAll", null);
__decorate([
    (0, common_1.Post)('generate'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ChaptersController.prototype, "generate", null);
exports.ChaptersController = ChaptersController = __decorate([
    (0, common_1.Controller)('chapters'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [chapters_service_js_1.ChaptersService])
], ChaptersController);
let AuditController = class AuditController {
    service;
    constructor(service) {
        this.service = service;
    }
    getHistory(userId) {
        return this.service.getAudit(userId);
    }
};
exports.AuditController = AuditController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AuditController.prototype, "getHistory", null);
exports.AuditController = AuditController = __decorate([
    (0, common_1.Controller)('audit'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [chapters_service_js_1.ChaptersService])
], AuditController);
//# sourceMappingURL=chapters.controller.js.map
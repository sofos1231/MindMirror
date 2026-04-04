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
exports.SharedController = void 0;
const common_1 = require("@nestjs/common");
const shared_service_js_1 = require("./shared.service.js");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
let SharedController = class SharedController {
    sharedService;
    constructor(sharedService) {
        this.sharedService = sharedService;
    }
    createInvite(userId) {
        return this.sharedService.createInvite(userId);
    }
    join(userId, body) {
        return this.sharedService.joinByCode(userId, body.code);
    }
    getConnection(userId) {
        return this.sharedService.getConnection(userId);
    }
    disconnect(userId) {
        return this.sharedService.disconnect(userId);
    }
    setMemoryVisibility(userId, memoryId, body) {
        return this.sharedService.setMemoryVisibility(userId, memoryId, body.visibility);
    }
    setInsightVisibility(userId, insightId, body) {
        return this.sharedService.setInsightVisibility(userId, insightId, body.visibility);
    }
    getObservations(userId) {
        return this.sharedService.getObservations(userId);
    }
};
exports.SharedController = SharedController;
__decorate([
    (0, common_1.Post)('invite'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SharedController.prototype, "createInvite", null);
__decorate([
    (0, common_1.Post)('join'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], SharedController.prototype, "join", null);
__decorate([
    (0, common_1.Get)('connection'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SharedController.prototype, "getConnection", null);
__decorate([
    (0, common_1.Delete)('connection'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SharedController.prototype, "disconnect", null);
__decorate([
    (0, common_1.Patch)('memories/:id/visibility'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], SharedController.prototype, "setMemoryVisibility", null);
__decorate([
    (0, common_1.Patch)('insights/:id/visibility'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], SharedController.prototype, "setInsightVisibility", null);
__decorate([
    (0, common_1.Get)('observations'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SharedController.prototype, "getObservations", null);
exports.SharedController = SharedController = __decorate([
    (0, common_1.Controller)('shared'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [shared_service_js_1.SharedService])
], SharedController);
//# sourceMappingURL=shared.controller.js.map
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
exports.DailyObservationController = void 0;
const common_1 = require("@nestjs/common");
const daily_observation_service_js_1 = require("./daily-observation.service.js");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
let DailyObservationController = class DailyObservationController {
    service;
    constructor(service) {
        this.service = service;
    }
    getToday(userId) {
        return this.service.getToday(userId);
    }
    getLatest(userId) {
        return this.service.getLatest(userId);
    }
    generate(userId) {
        return this.service.generate(userId);
    }
};
exports.DailyObservationController = DailyObservationController;
__decorate([
    (0, common_1.Get)('today'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DailyObservationController.prototype, "getToday", null);
__decorate([
    (0, common_1.Get)('latest'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DailyObservationController.prototype, "getLatest", null);
__decorate([
    (0, common_1.Post)('generate'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DailyObservationController.prototype, "generate", null);
exports.DailyObservationController = DailyObservationController = __decorate([
    (0, common_1.Controller)('observation'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [daily_observation_service_js_1.DailyObservationService])
], DailyObservationController);
//# sourceMappingURL=daily-observation.controller.js.map
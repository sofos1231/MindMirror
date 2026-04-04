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
exports.HardQuestionController = void 0;
const common_1 = require("@nestjs/common");
const hard_question_service_js_1 = require("./hard-question.service.js");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
let HardQuestionController = class HardQuestionController {
    hardQuestionService;
    constructor(hardQuestionService) {
        this.hardQuestionService = hardQuestionService;
    }
    getToday(userId) {
        return this.hardQuestionService.getToday(userId);
    }
};
exports.HardQuestionController = HardQuestionController;
__decorate([
    (0, common_1.Get)('today'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], HardQuestionController.prototype, "getToday", null);
exports.HardQuestionController = HardQuestionController = __decorate([
    (0, common_1.Controller)('hard-question'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [hard_question_service_js_1.HardQuestionService])
], HardQuestionController);
//# sourceMappingURL=hard-question.controller.js.map
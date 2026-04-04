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
exports.PeopleController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
const people_service_js_1 = require("./people.service.js");
const people_dto_js_1 = require("./dto/people.dto.js");
let PeopleController = class PeopleController {
    peopleService;
    constructor(peopleService) {
        this.peopleService = peopleService;
    }
    getPeople(userId) {
        return this.peopleService.getPeople(userId);
    }
    getInsights(userId) {
        return this.peopleService.getInsights(userId);
    }
    getPersonInsights(userId, id) {
        return this.peopleService.getPersonInsights(userId, id);
    }
    updateNotes(userId, id, dto) {
        return this.peopleService.updateNotes(userId, id, dto.user_notes ?? '');
    }
    deletePerson(userId, id) {
        return this.peopleService.deletePerson(userId, id);
    }
};
exports.PeopleController = PeopleController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PeopleController.prototype, "getPeople", null);
__decorate([
    (0, common_1.Get)('insights'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PeopleController.prototype, "getInsights", null);
__decorate([
    (0, common_1.Get)(':id/insights'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], PeopleController.prototype, "getPersonInsights", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, people_dto_js_1.UpdatePersonDto]),
    __metadata("design:returntype", void 0)
], PeopleController.prototype, "updateNotes", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], PeopleController.prototype, "deletePerson", null);
exports.PeopleController = PeopleController = __decorate([
    (0, common_1.Controller)('people'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [people_service_js_1.PeopleService])
], PeopleController);
//# sourceMappingURL=people.controller.js.map
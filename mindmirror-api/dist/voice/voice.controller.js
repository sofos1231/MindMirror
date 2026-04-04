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
var VoiceController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoiceController = void 0;
const common_1 = require("@nestjs/common");
const voice_service_js_1 = require("./voice.service.js");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
const voice_dto_js_1 = require("./dto/voice.dto.js");
let VoiceController = VoiceController_1 = class VoiceController {
    voiceService;
    logger = new common_1.Logger(VoiceController_1.name);
    constructor(voiceService) {
        this.voiceService = voiceService;
    }
    async transcribe(dto) {
        try {
            const transcript = await this.voiceService.transcribeAudio(dto.audioBase64, dto.mimeType);
            return { transcript };
        }
        catch (err) {
            this.logger.error(`transcribe error: ${err?.message ?? err}`, err?.stack);
            throw new common_1.HttpException(err?.message ?? 'Transcription failed', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async session(userId, dto) {
        try {
            return await this.voiceService.processSession(userId, dto.audioBase64, dto.mimeType ?? 'audio/m4a', dto.language);
        }
        catch (err) {
            this.logger.error(`voice session error: ${err?.message ?? err}`, err?.stack);
            throw new common_1.HttpException(err?.message ?? 'Voice session failed', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.VoiceController = VoiceController;
__decorate([
    (0, common_1.Post)('transcribe'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [voice_dto_js_1.VoiceTranscribeDto]),
    __metadata("design:returntype", Promise)
], VoiceController.prototype, "transcribe", null);
__decorate([
    (0, common_1.Post)('session'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, voice_dto_js_1.VoiceSessionDto]),
    __metadata("design:returntype", Promise)
], VoiceController.prototype, "session", null);
exports.VoiceController = VoiceController = VoiceController_1 = __decorate([
    (0, common_1.Controller)('voice'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [voice_service_js_1.VoiceService])
], VoiceController);
//# sourceMappingURL=voice.controller.js.map
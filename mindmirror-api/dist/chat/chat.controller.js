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
var ChatController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatController = void 0;
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
const chat_service_js_1 = require("./chat.service.js");
const jwt_auth_guard_js_1 = require("../auth/jwt-auth.guard.js");
const user_decorator_js_1 = require("../auth/user.decorator.js");
const send_message_dto_js_1 = require("./dto/send-message.dto.js");
let ChatController = ChatController_1 = class ChatController {
    chatService;
    logger = new common_1.Logger(ChatController_1.name);
    constructor(chatService) {
        this.chatService = chatService;
    }
    async getMessages(userId, limit, today) {
        const parsedLimit = limit ? parseInt(limit, 10) : 50;
        return this.chatService.getMessages(userId, parsedLimit, today === 'true' || today === '1');
    }
    async endSession(userId) {
        return this.chatService.endSession(userId);
    }
    async sendMessage(userId, dto) {
        try {
            return await this.chatService.sendMessage(userId, dto.content ?? '', dto.language, dto.imageBase64, dto.imageMimeType);
        }
        catch (err) {
            const msg = err?.message ?? String(err);
            this.logger.error(`sendMessage error: ${msg}`, err?.stack);
            throw new common_1.InternalServerErrorException(msg);
        }
    }
    streamMessage(userId, content, language) {
        return new rxjs_1.Observable((subscriber) => {
            (async () => {
                try {
                    for await (const event of this.chatService.streamMessage(userId, content ?? '', language)) {
                        subscriber.next({ data: event });
                    }
                }
                catch (err) {
                    this.logger.error(`streamMessage error: ${err?.message}`, err?.stack);
                    subscriber.next({ data: { type: 'error', message: err?.message ?? 'Stream failed' } });
                }
                finally {
                    subscriber.complete();
                }
            })();
        });
    }
    async streamMessagePost(userId, dto, res) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders();
        const send = (event) => res.write(`data: ${JSON.stringify(event)}\n\n`);
        try {
            this.logger.log(`streamMessagePost: userId=${userId} contentLen=${dto.content?.length ?? 0}`);
            for await (const event of this.chatService.streamMessage(userId, dto.content ?? '', dto.language, dto.imageBase64, dto.imageMimeType)) {
                send(event);
            }
        }
        catch (err) {
            this.logger.error(`streamMessagePost error: ${err?.message}`, err?.stack);
            send({ type: 'error', message: err?.message ?? 'Stream failed' });
        }
        finally {
            res.end();
        }
    }
    async getImageMessages(userId, month) {
        return this.chatService.getImageMessages(userId, month);
    }
};
exports.ChatController = ChatController;
__decorate([
    (0, common_1.Get)('messages'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('today')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "getMessages", null);
__decorate([
    (0, common_1.Post)('end-session'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "endSession", null);
__decorate([
    (0, common_1.Post)('send'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, send_message_dto_js_1.SendMessageDto]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "sendMessage", null);
__decorate([
    (0, common_1.Sse)('stream'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Query)('content')),
    __param(2, (0, common_1.Query)('language')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", rxjs_1.Observable)
], ChatController.prototype, "streamMessage", null);
__decorate([
    (0, common_1.Post)('stream'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)({ passthrough: false })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, send_message_dto_js_1.SendMessageDto, Object]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "streamMessagePost", null);
__decorate([
    (0, common_1.Get)('images'),
    __param(0, (0, user_decorator_js_1.CurrentUser)('userId')),
    __param(1, (0, common_1.Query)('month')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "getImageMessages", null);
exports.ChatController = ChatController = ChatController_1 = __decorate([
    (0, common_1.Controller)('chat'),
    (0, common_1.UseGuards)(jwt_auth_guard_js_1.JwtAuthGuard),
    __metadata("design:paramtypes", [chat_service_js_1.ChatService])
], ChatController);
//# sourceMappingURL=chat.controller.js.map
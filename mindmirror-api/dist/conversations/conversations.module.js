"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConversationsModule = void 0;
const common_1 = require("@nestjs/common");
const conversations_controller_js_1 = require("./conversations.controller.js");
const conversations_service_js_1 = require("./conversations.service.js");
const supabase_module_js_1 = require("../common/supabase/supabase.module.js");
const auth_module_js_1 = require("../auth/auth.module.js");
let ConversationsModule = class ConversationsModule {
};
exports.ConversationsModule = ConversationsModule;
exports.ConversationsModule = ConversationsModule = __decorate([
    (0, common_1.Module)({
        imports: [supabase_module_js_1.SupabaseModule, auth_module_js_1.AuthModule],
        controllers: [conversations_controller_js_1.ConversationsController],
        providers: [conversations_service_js_1.ConversationsService],
    })
], ConversationsModule);
//# sourceMappingURL=conversations.module.js.map
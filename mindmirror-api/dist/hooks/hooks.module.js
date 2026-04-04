"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HooksModule = void 0;
const common_1 = require("@nestjs/common");
const hooks_service_js_1 = require("./hooks.service.js");
const hooks_controller_js_1 = require("./hooks.controller.js");
const supabase_module_js_1 = require("../common/supabase/supabase.module.js");
const claude_module_js_1 = require("../common/claude/claude.module.js");
let HooksModule = class HooksModule {
};
exports.HooksModule = HooksModule;
exports.HooksModule = HooksModule = __decorate([
    (0, common_1.Module)({
        imports: [supabase_module_js_1.SupabaseModule, claude_module_js_1.ClaudeModule],
        providers: [hooks_service_js_1.HooksService],
        controllers: [hooks_controller_js_1.HooksController],
    })
], HooksModule);
//# sourceMappingURL=hooks.module.js.map
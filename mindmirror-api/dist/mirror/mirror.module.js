"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MirrorModule = void 0;
const common_1 = require("@nestjs/common");
const mirror_service_js_1 = require("./mirror.service.js");
const mirror_controller_js_1 = require("./mirror.controller.js");
const supabase_module_js_1 = require("../common/supabase/supabase.module.js");
const claude_module_js_1 = require("../common/claude/claude.module.js");
let MirrorModule = class MirrorModule {
};
exports.MirrorModule = MirrorModule;
exports.MirrorModule = MirrorModule = __decorate([
    (0, common_1.Module)({
        imports: [supabase_module_js_1.SupabaseModule, claude_module_js_1.ClaudeModule],
        providers: [mirror_service_js_1.MirrorService],
        controllers: [mirror_controller_js_1.MirrorController],
    })
], MirrorModule);
//# sourceMappingURL=mirror.module.js.map
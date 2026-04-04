"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const schedule_1 = require("@nestjs/schedule");
const supabase_module_js_1 = require("./common/supabase/supabase.module.js");
const claude_module_js_1 = require("./common/claude/claude.module.js");
const auth_module_js_1 = require("./auth/auth.module.js");
const chat_module_js_1 = require("./chat/chat.module.js");
const memory_module_js_1 = require("./memory/memory.module.js");
const journal_module_js_1 = require("./journal/journal.module.js");
const profile_module_js_1 = require("./profile/profile.module.js");
const privacy_module_js_1 = require("./privacy/privacy.module.js");
const hooks_module_js_1 = require("./hooks/hooks.module.js");
const daily_module_js_1 = require("./daily/daily.module.js");
const insights_module_js_1 = require("./insights/insights.module.js");
const mirror_module_js_1 = require("./mirror/mirror.module.js");
const voice_module_js_1 = require("./voice/voice.module.js");
const proactive_module_js_1 = require("./proactive/proactive.module.js");
const people_module_js_1 = require("./people/people.module.js");
const dna_module_js_1 = require("./dna/dna.module.js");
const shadow_module_js_1 = require("./shadow/shadow.module.js");
const capsule_module_js_1 = require("./capsule/capsule.module.js");
const hard_question_module_js_1 = require("./hard-question/hard-question.module.js");
const shared_module_js_1 = require("./shared/shared.module.js");
const daily_observation_module_js_1 = require("./daily-observation/daily-observation.module.js");
const portrait_module_js_1 = require("./portrait/portrait.module.js");
const chapters_module_js_1 = require("./chapters/chapters.module.js");
const conversations_module_js_1 = require("./conversations/conversations.module.js");
const places_module_js_1 = require("./places/places.module.js");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            schedule_1.ScheduleModule.forRoot(),
            supabase_module_js_1.SupabaseModule,
            claude_module_js_1.ClaudeModule,
            auth_module_js_1.AuthModule,
            chat_module_js_1.ChatModule,
            memory_module_js_1.MemoryModule,
            journal_module_js_1.JournalModule,
            profile_module_js_1.ProfileModule,
            privacy_module_js_1.PrivacyModule,
            hooks_module_js_1.HooksModule,
            daily_module_js_1.DailyModule,
            insights_module_js_1.InsightsModule,
            mirror_module_js_1.MirrorModule,
            voice_module_js_1.VoiceModule,
            proactive_module_js_1.ProactiveModule,
            people_module_js_1.PeopleModule,
            dna_module_js_1.DnaModule,
            shadow_module_js_1.ShadowModule,
            capsule_module_js_1.CapsuleModule,
            hard_question_module_js_1.HardQuestionModule,
            shared_module_js_1.SharedModule,
            daily_observation_module_js_1.DailyObservationModule,
            portrait_module_js_1.PortraitModule,
            chapters_module_js_1.ChaptersModule,
            conversations_module_js_1.ConversationsModule,
            places_module_js_1.PlacesModule,
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map
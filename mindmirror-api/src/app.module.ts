import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { SupabaseModule } from './common/supabase/supabase.module.js';
import { ClaudeModule } from './common/claude/claude.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ChatModule } from './chat/chat.module.js';
import { MemoryModule } from './memory/memory.module.js';
import { JournalModule } from './journal/journal.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { PrivacyModule } from './privacy/privacy.module.js';
import { HooksModule } from './hooks/hooks.module.js';
import { DailyModule } from './daily/daily.module.js';
import { InsightsModule } from './insights/insights.module.js';
import { MirrorModule } from './mirror/mirror.module.js';
import { VoiceModule } from './voice/voice.module.js';
import { ProactiveModule } from './proactive/proactive.module.js';
import { DailyObservationModule } from './daily-observation/daily-observation.module.js';
import { PortraitModule } from './portrait/portrait.module.js';
import { ChaptersModule } from './chapters/chapters.module.js';
import { ConversationsModule } from './conversations/conversations.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    SupabaseModule,
    ClaudeModule,
    AuthModule,
    ChatModule,
    MemoryModule,
    JournalModule,
    ProfileModule,
    PrivacyModule,
    HooksModule,
    DailyModule,
    InsightsModule,
    MirrorModule,
    VoiceModule,
    ProactiveModule,
    DailyObservationModule,
    PortraitModule,
    ChaptersModule,
    ConversationsModule,
  ],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SupabaseModule } from './common/supabase/supabase.module.js';
import { ClaudeModule } from './common/claude/claude.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ChatModule } from './chat/chat.module.js';
import { MemoryModule } from './memory/memory.module.js';
import { JournalModule } from './journal/journal.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SupabaseModule,
    ClaudeModule,
    AuthModule,
    ChatModule,
    MemoryModule,
    JournalModule,
  ],
})
export class AppModule {}

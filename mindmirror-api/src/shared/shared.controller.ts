import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { SharedService } from './shared.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';

@Controller('shared')
@UseGuards(JwtAuthGuard)
export class SharedController {
  constructor(private sharedService: SharedService) {}

  /** Create invite — returns a 6-char code for the partner to use */
  @Post('invite')
  createInvite(@CurrentUser('userId') userId: string) {
    return this.sharedService.createInvite(userId);
  }

  /** Partner calls this with the code to activate the connection */
  @Post('join')
  join(
    @CurrentUser('userId') userId: string,
    @Body() body: { code: string },
  ) {
    return this.sharedService.joinByCode(userId, body.code);
  }

  /** Get the current user's active or pending connection */
  @Get('connection')
  getConnection(@CurrentUser('userId') userId: string) {
    return this.sharedService.getConnection(userId);
  }

  /** Disconnect from partner */
  @Delete('connection')
  disconnect(@CurrentUser('userId') userId: string) {
    return this.sharedService.disconnect(userId);
  }

  /** Toggle a memory's visibility with partner */
  @Patch('memories/:id/visibility')
  setMemoryVisibility(
    @CurrentUser('userId') userId: string,
    @Param('id') memoryId: string,
    @Body() body: { visibility: 'private' | 'shared' },
  ) {
    return this.sharedService.setMemoryVisibility(userId, memoryId, body.visibility);
  }

  /** Toggle an insight's visibility with partner */
  @Patch('insights/:id/visibility')
  setInsightVisibility(
    @CurrentUser('userId') userId: string,
    @Param('id') insightId: string,
    @Body() body: { visibility: 'private' | 'shared' },
  ) {
    return this.sharedService.setInsightVisibility(userId, insightId, body.visibility);
  }

  /**
   * Get AI-generated relationship observations.
   * Phase 8 stub — returns [] until v2 UI ships.
   */
  @Get('observations')
  getObservations(@CurrentUser('userId') userId: string) {
    return this.sharedService.getObservations(userId);
  }
}

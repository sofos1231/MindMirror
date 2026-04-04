import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/user.decorator.js';
import { PlacesService } from './places.service.js';

@Controller('places')
@UseGuards(JwtAuthGuard)
export class PlacesController {
  constructor(private placesService: PlacesService) {}

  /** GET /places — all places for the user, with decrypted coordinates */
  @Get()
  getPlaces(@CurrentUser('userId') userId: string) {
    return this.placesService.getPlaces(userId);
  }

  /** GET /places/:id/context — memories + people linked to this place */
  @Get(':id/context')
  getPlaceContext(
    @CurrentUser('userId') userId: string,
    @Param('id') placeId: string,
  ) {
    return this.placesService.getPlaceContext(userId, placeId);
  }

  /** PATCH /places/:id — update name or emotional context manually */
  @Patch(':id')
  updatePlace(
    @CurrentUser('userId') userId: string,
    @Param('id') placeId: string,
    @Body() body: Partial<{ name: string; emotional_context: string }>,
  ) {
    return this.placesService.updatePlace(userId, placeId, body);
  }
}

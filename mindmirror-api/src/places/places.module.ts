import { Module } from '@nestjs/common';
import { PlacesController } from './places.controller.js';
import { PlacesService } from './places.service.js';
import { GeocodingService } from './geocoding.service.js';

@Module({
  controllers: [PlacesController],
  providers: [PlacesService, GeocodingService],
  exports: [PlacesService],
})
export class PlacesModule {}

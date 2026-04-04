import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { GeocodingService } from './geocoding.service.js';
export declare class PlacesService {
    private supabaseService;
    private geocodingService;
    private configService;
    private readonly logger;
    private readonly encKey;
    constructor(supabaseService: SupabaseService, geocodingService: GeocodingService, configService: ConfigService);
    private encryptCoord;
    private decryptCoord;
    private decryptRow;
    getPlaces(userId: string): Promise<any[]>;
    getPlaceContext(_userId: string, placeId: string): Promise<{
        memories: any[];
        people: any[];
    }>;
    updatePlace(userId: string, placeId: string, patch: Partial<{
        name: string;
        emotional_context: string;
    }>): Promise<any>;
    extractAndSavePlace(userId: string, placeName: string, emotionalContext: string, memoryId?: string, personIds?: string[], contextExcerpt?: string): Promise<void>;
    private geocodeAndStore;
}

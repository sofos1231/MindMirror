import { PlacesService } from './places.service.js';
export declare class PlacesController {
    private placesService;
    constructor(placesService: PlacesService);
    getPlaces(userId: string): Promise<any[]>;
    getPlaceContext(userId: string, placeId: string): Promise<{
        memories: any[];
        people: any[];
    }>;
    updatePlace(userId: string, placeId: string, body: Partial<{
        name: string;
        emotional_context: string;
    }>): Promise<any>;
}

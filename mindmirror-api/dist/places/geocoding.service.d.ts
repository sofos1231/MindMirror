interface Coords {
    lat: number;
    lng: number;
}
export declare class GeocodingService {
    private readonly logger;
    private readonly cache;
    private lastRequestAt;
    geocode(placeName: string): Promise<Coords | null>;
}
export {};

import { Injectable, Logger } from '@nestjs/common';

interface Coords {
  lat: number;
  lng: number;
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const MIN_INTERVAL_MS = 1100; // slightly over 1s to respect Nominatim rate limit

@Injectable()
export class GeocodingService {
  private readonly logger = new Logger(GeocodingService.name);
  private readonly cache = new Map<string, Coords | null>();
  private lastRequestAt = 0;

  async geocode(placeName: string): Promise<Coords | null> {
    const key = placeName.toLowerCase().trim();
    this.logger.log(`[DIAG] geocode called: "${placeName}"`);

    if (this.cache.has(key)) {
      const cached = this.cache.get(key) ?? null;
      this.logger.log(`[DIAG] geocode cache hit: "${placeName}" → ${JSON.stringify(cached)}`);
      return cached;
    }

    // Enforce 1 req/sec rate limit
    const wait = this.lastRequestAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) {
      await new Promise((r) => setTimeout(r, wait));
    }
    this.lastRequestAt = Date.now();

    try {
      const url = `${NOMINATIM_URL}?q=${encodeURIComponent(placeName)}&format=json&limit=1`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'MindMirror/1.0 (personal journal app; non-commercial)',
          'Accept-Language': 'en',
        },
      });

      if (!res.ok) {
        this.logger.warn(`Nominatim ${res.status} for geocoding request`);
        this.cache.set(key, null);
        return null;
      }

      const data = (await res.json()) as any[];
      if (!Array.isArray(data) || data.length === 0) {
        this.cache.set(key, null);
        return null;
      }

      const coords: Coords = {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
      };
      this.logger.log(`[DIAG] geocode success: "${placeName}" → lat=${coords.lat} lng=${coords.lng}`);
      this.cache.set(key, coords);
      return coords;
    } catch (err: any) {
      this.logger.warn(`[DIAG] Geocoding error for "${placeName}": ${err?.message}`);
      this.cache.set(key, null);
      return null;
    }
  }
}

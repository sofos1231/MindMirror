"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var GeocodingService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeocodingService = void 0;
const common_1 = require("@nestjs/common");
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const MIN_INTERVAL_MS = 1100;
let GeocodingService = GeocodingService_1 = class GeocodingService {
    logger = new common_1.Logger(GeocodingService_1.name);
    cache = new Map();
    lastRequestAt = 0;
    async geocode(placeName) {
        const key = placeName.toLowerCase().trim();
        this.logger.log(`[DIAG] geocode called: "${placeName}"`);
        if (this.cache.has(key)) {
            const cached = this.cache.get(key) ?? null;
            this.logger.log(`[DIAG] geocode cache hit: "${placeName}" → ${JSON.stringify(cached)}`);
            return cached;
        }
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
            const data = (await res.json());
            if (!Array.isArray(data) || data.length === 0) {
                this.cache.set(key, null);
                return null;
            }
            const coords = {
                lat: parseFloat(data[0].lat),
                lng: parseFloat(data[0].lon),
            };
            this.logger.log(`[DIAG] geocode success: "${placeName}" → lat=${coords.lat} lng=${coords.lng}`);
            this.cache.set(key, coords);
            return coords;
        }
        catch (err) {
            this.logger.warn(`[DIAG] Geocoding error for "${placeName}": ${err?.message}`);
            this.cache.set(key, null);
            return null;
        }
    }
};
exports.GeocodingService = GeocodingService;
exports.GeocodingService = GeocodingService = GeocodingService_1 = __decorate([
    (0, common_1.Injectable)()
], GeocodingService);
//# sourceMappingURL=geocoding.service.js.map
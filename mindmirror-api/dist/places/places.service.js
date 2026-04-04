"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var PlacesService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlacesService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const geocoding_service_js_1 = require("./geocoding.service.js");
let PlacesService = PlacesService_1 = class PlacesService {
    supabaseService;
    geocodingService;
    configService;
    logger = new common_1.Logger(PlacesService_1.name);
    encKey;
    constructor(supabaseService, geocodingService, configService) {
        this.supabaseService = supabaseService;
        this.geocodingService = geocodingService;
        this.configService = configService;
        const secret = this.configService.getOrThrow('SUPABASE_JWT_SECRET');
        this.encKey = (0, crypto_1.createHash)('sha256').update(`places:${secret}`).digest();
    }
    encryptCoord(value) {
        const iv = (0, crypto_1.randomBytes)(16);
        const cipher = (0, crypto_1.createCipheriv)('aes-256-gcm', this.encKey, iv);
        const enc = Buffer.concat([cipher.update(value.toString(), 'utf8'), cipher.final()]);
        const tag = cipher.getAuthTag();
        return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
    }
    decryptCoord(stored) {
        try {
            const parts = stored.split(':');
            if (parts.length !== 3)
                return null;
            const iv = Buffer.from(parts[0], 'hex');
            const tag = Buffer.from(parts[1], 'hex');
            const enc = Buffer.from(parts[2], 'hex');
            const decipher = (0, crypto_1.createDecipheriv)('aes-256-gcm', this.encKey, iv);
            decipher.setAuthTag(tag);
            const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
            return parseFloat(dec.toString('utf8'));
        }
        catch {
            return null;
        }
    }
    decryptRow(row) {
        const out = { ...row };
        if (row.lat_encrypted) {
            out.lat = this.decryptCoord(row.lat_encrypted);
        }
        if (row.lng_encrypted) {
            out.lng = this.decryptCoord(row.lng_encrypted);
        }
        delete out.lat_encrypted;
        delete out.lng_encrypted;
        return out;
    }
    async getPlaces(userId) {
        const rows = await this.supabaseService.getPlaces(userId);
        return rows.map((r) => this.decryptRow(r));
    }
    async getPlaceContext(_userId, placeId) {
        return this.supabaseService.getPlaceContext(placeId);
    }
    async updatePlace(userId, placeId, patch) {
        return this.supabaseService.updatePlace(userId, placeId, patch);
    }
    async extractAndSavePlace(userId, placeName, emotionalContext, memoryId, personIds, contextExcerpt) {
        this.logger.log(`[DIAG] extractAndSavePlace called: userId=${userId} place="${placeName}" ctx="${emotionalContext}"`);
        try {
            const place = await this.supabaseService.upsertPlace(userId, placeName, emotionalContext);
            this.logger.log(`[DIAG] upsertPlace result: ${place ? `id=${place.id} geocoded=${place.geocoded}` : 'NULL (table missing?)'}`);
            if (!place)
                return;
            if (!place.geocoded) {
                this.geocodeAndStore(place.id, placeName).catch(() => { });
            }
            if (memoryId) {
                this.supabaseService
                    .addPlaceMemory(place.id, memoryId, undefined, contextExcerpt)
                    .catch((e) => this.logger.warn(`Place-memory link: ${e?.message}`));
            }
            if (personIds?.length) {
                for (const personId of personIds) {
                    this.supabaseService
                        .addPlaceMemory(place.id, undefined, personId, contextExcerpt)
                        .catch((e) => this.logger.warn(`Place-person link: ${e?.message}`));
                }
            }
            if (!memoryId && !personIds?.length && contextExcerpt) {
                this.supabaseService
                    .addPlaceMemory(place.id, undefined, undefined, contextExcerpt)
                    .catch((e) => this.logger.warn(`Place excerpt save: ${e?.message}`));
            }
        }
        catch (err) {
            this.logger.warn(`Place save skipped: ${err?.message}`);
        }
    }
    async geocodeAndStore(placeId, placeName) {
        const coords = await this.geocodingService.geocode(placeName);
        if (!coords)
            return;
        const latEncrypted = this.encryptCoord(coords.lat);
        const lngEncrypted = this.encryptCoord(coords.lng);
        await this.supabaseService.updatePlaceCoords(placeId, latEncrypted, lngEncrypted);
    }
};
exports.PlacesService = PlacesService;
exports.PlacesService = PlacesService = PlacesService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        geocoding_service_js_1.GeocodingService,
        config_1.ConfigService])
], PlacesService);
//# sourceMappingURL=places.service.js.map
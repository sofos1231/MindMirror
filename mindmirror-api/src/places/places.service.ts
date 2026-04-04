import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { GeocodingService } from './geocoding.service.js';

@Injectable()
export class PlacesService {
  private readonly logger = new Logger(PlacesService.name);
  private readonly encKey: Buffer;

  constructor(
    private supabaseService: SupabaseService,
    private geocodingService: GeocodingService,
    private configService: ConfigService,
  ) {
    // Derive a deterministic 32-byte AES key from the JWT secret.
    // No new env var needed; secret never leaves the process.
    const secret = this.configService.getOrThrow<string>('SUPABASE_JWT_SECRET');
    this.encKey = createHash('sha256').update(`places:${secret}`).digest();
  }

  // ── Encryption ────────────────────────────────────────────────────────────

  private encryptCoord(value: number): string {
    const iv = randomBytes(16);
    const cipher = createCipheriv('aes-256-gcm', this.encKey, iv);
    const enc = Buffer.concat([cipher.update(value.toString(), 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
  }

  private decryptCoord(stored: string): number | null {
    try {
      const parts = stored.split(':');
      if (parts.length !== 3) return null;
      const iv = Buffer.from(parts[0]!, 'hex');
      const tag = Buffer.from(parts[1]!, 'hex');
      const enc = Buffer.from(parts[2]!, 'hex');
      const decipher = createDecipheriv('aes-256-gcm', this.encKey, iv);
      decipher.setAuthTag(tag);
      const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
      return parseFloat(dec.toString('utf8'));
    } catch {
      return null;
    }
  }

  private decryptRow(row: any) {
    const out: any = { ...row };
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

  // ── Public API ────────────────────────────────────────────────────────────

  async getPlaces(userId: string) {
    const rows = await this.supabaseService.getPlaces(userId);
    return rows.map((r: any) => this.decryptRow(r));
  }

  async getPlaceContext(_userId: string, placeId: string) {
    return this.supabaseService.getPlaceContext(placeId);
  }

  async updatePlace(
    userId: string,
    placeId: string,
    patch: Partial<{ name: string; emotional_context: string }>,
  ) {
    return this.supabaseService.updatePlace(userId, placeId, patch);
  }

  // ── Called from chat extraction pipeline ─────────────────────────────────

  async extractAndSavePlace(
    userId: string,
    placeName: string,
    emotionalContext: string,
    memoryId?: string,
    personIds?: string[],
    contextExcerpt?: string,
  ) {
    this.logger.log(`[DIAG] extractAndSavePlace called: userId=${userId} place="${placeName}" ctx="${emotionalContext}"`);
    try {
      const place = await this.supabaseService.upsertPlace(userId, placeName, emotionalContext);
      this.logger.log(`[DIAG] upsertPlace result: ${place ? `id=${place.id} geocoded=${place.geocoded}` : 'NULL (table missing?)'}`);
      if (!place) return;

      // Geocode in background — only the bare place name is sent to the external API.
      // Coordinates are encrypted immediately on receipt; never logged.
      if (!place.geocoded) {
        this.geocodeAndStore(place.id, placeName).catch(() => {});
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

      // Always persist the context excerpt so the story panel has something to show
      // even when no explicit memory or person was linked.
      if (!memoryId && !personIds?.length && contextExcerpt) {
        this.supabaseService
          .addPlaceMemory(place.id, undefined, undefined, contextExcerpt)
          .catch((e) => this.logger.warn(`Place excerpt save: ${e?.message}`));
      }
    } catch (err: any) {
      this.logger.warn(`Place save skipped: ${err?.message}`);
    }
  }

  private async geocodeAndStore(placeId: string, placeName: string) {
    const coords = await this.geocodingService.geocode(placeName);
    if (!coords) return;
    const latEncrypted = this.encryptCoord(coords.lat);
    const lngEncrypted = this.encryptCoord(coords.lng);
    await this.supabaseService.updatePlaceCoords(placeId, latEncrypted, lngEncrypted);
  }
}

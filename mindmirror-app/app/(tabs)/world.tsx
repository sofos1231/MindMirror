import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { COLORS, FONTS, SPRINGS } from '../../constants/design';
import { LivingGlobe } from '../../components/globe/LivingGlobe';
import type { GlobePlace } from '../../components/globe/LivingGlobe';
import { ObservationLine } from '../../components/atoms/ObservationLine';
import { api } from '../../services/api';
import { useChatStore } from '../../stores/chatStore';
import type { Place, PlaceContext } from '../../types';

const { width: W, height: H } = Dimensions.get('window');

// Globe constants (mirror LivingGlobe internals for projection)
const INITIAL_ROT_X = 0.18;
const INITIAL_ROT_Y = 0;
const AUTO_ROTATE_RAD_PER_SEC = (2 * Math.PI) / 60;
const CAM_Z = 2.8;
const FOV_DEG = 42;

// ─── 3D Projection Helpers ────────────────────────────────────────────────────

function latLonToVec3(lat: number, lon: number): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return [
    -Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta),
  ];
}

/** Apply Euler XYZ rotation matching Three.js globe.rotation.x / .y */
function applyRotXY(v: [number, number, number], rx: number, ry: number): [number, number, number] {
  const [x0, y0, z0] = v;
  // Rotate X
  const crx = Math.cos(rx), srx = Math.sin(rx);
  const y1 = y0 * crx - z0 * srx;
  const z1 = y0 * srx + z0 * crx;
  // Rotate Y
  const cry = Math.cos(ry), sry = Math.sin(ry);
  const x2 = x0 * cry + z1 * sry;
  const z2 = -x0 * sry + z1 * cry;
  return [x2, y1, z2];
}

/** Returns screen (x, y) or null if point is on back hemisphere / behind camera. */
function projectToScreen(
  worldPos: [number, number, number],
  canvasW: number,
  canvasH: number,
): { x: number; y: number } | null {
  const [wx, wy, wz] = worldPos;
  // Front-facing check: visible if wz > 1/camZ (see derivation in design notes)
  if (wz <= 1 / CAM_Z) return null;
  const vz = wz - CAM_Z; // negative for visible points
  const focal = 1 / Math.tan((FOV_DEG / 2) * (Math.PI / 180));
  const ndcX = (focal * wx) / -vz;
  const ndcY = (focal * wy) / -vz;
  return {
    x: ((ndcX + 1) / 2) * canvasW,
    y: ((1 - ndcY) / 2) * canvasH,
  };
}

// ─── FloatingLabel ────────────────────────────────────────────────────────────

interface FloatingLabelProps {
  name: string;
  x: number;
  y: number;
  index: number;
}

function FloatingLabel({ name, x, y, index }: FloatingLabelProps) {
  const floatY = useSharedValue(0);
  const dur = 2200 + (index * 317) % 800;
  const delay = (index * 271) % 1200;

  useEffect(() => {
    const t = setTimeout(() => {
      floatY.value = withRepeat(
        withSequence(
          withTiming(-4, { duration: dur / 2 }),
          withTiming(0, { duration: dur / 2 }),
        ),
        -1, false,
      );
    }, delay);
    return () => clearTimeout(t);
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: x - 44,
          top: y - 26,
        },
        style,
      ]}
    >
      <Text
        style={{
          fontFamily: FONTS.serif,
          fontStyle: 'italic',
          fontSize: 11,
          color: 'rgba(255,255,255,0.6)',
          textAlign: 'center',
          width: 88,
        }}
        numberOfLines={1}
      >
        {name.toLowerCase()}
      </Text>
    </Animated.View>
  );
}

// ─── Place Story Panel ────────────────────────────────────────────────────────

interface PlaceStoryPanelProps {
  place: Place | null;
  onClose: () => void;
  onTellMore: (placeName: string) => void;
}

function toStorySentences(place: Place, ctx: PlaceContext): string[] {
  const out: string[] = [];
  // emotional_context is Claude-generated during extraction — always show it first
  if (place.emotional_context) {
    out.push(place.emotional_context);
  }
  for (const p of ctx.people) {
    out.push(`you mentioned ${p.name.toLowerCase()} here`);
  }
  for (const m of ctx.memories.slice(0, 4)) {
    const text = m.content.length > 90 ? m.content.slice(0, 90) + '…' : m.content;
    out.push(text.toLowerCase());
  }
  return out;
}

function PlaceStoryPanel({ place, onClose, onTellMore }: PlaceStoryPanelProps) {
  const insets = useSafeAreaInsets();
  const sheetY = useSharedValue(520);
  const opacity = useSharedValue(0);
  const [context, setContext] = useState<PlaceContext | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (place) {
      sheetY.value = withSpring(0, SPRINGS.default);
      opacity.value = withTiming(1, { duration: 200 });
      setContext(null);
      setLoading(true);
      api.places
        .getContext(place.id)
        .then(setContext)
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      sheetY.value = withTiming(520, { duration: 260 });
      opacity.value = withTiming(0, { duration: 180 });
    }
  }, [place?.id]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetY.value }],
    opacity: opacity.value,
  }));

  if (!place) return null;

  const sentences = context ? toStorySentences(place, context) : [];

  return (
    <>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <Animated.View
        style={[
          {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: '#0A0A0A',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingHorizontal: 24,
            paddingTop: 20,
            paddingBottom: insets.bottom + 36,
            borderTopWidth: 0.5,
            borderTopColor: 'rgba(255,255,255,0.06)',
            maxHeight: H * 0.65,
          },
          sheetStyle,
        ]}
      >
        {/* Handle */}
        <View
          style={{
            width: 32,
            height: 2,
            backgroundColor: 'rgba(255,255,255,0.12)',
            borderRadius: 1,
            alignSelf: 'center',
            marginBottom: 24,
          }}
        />

        {/* Place name */}
        <Text
          style={{
            fontFamily: FONTS.serif,
            fontSize: 24,
            color: COLORS.text,
            marginBottom: 6,
          }}
        >
          {place.name.toLowerCase()}
        </Text>

        {/* Mention count */}
        <Text
          style={{
            fontSize: 12,
            color: COLORS.textGhost,
            fontFamily: FONTS.sans,
            marginBottom: 24,
          }}
        >
          {place.mention_count} {place.mention_count === 1 ? 'mention' : 'mentions'}
        </Text>

        {/* Story cards */}
        <ScrollView showsVerticalScrollIndicator={false} style={{ marginBottom: 20 }}>
          {loading ? (
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontStyle: 'italic',
                fontSize: 14,
                color: 'rgba(255,255,255,0.2)',
              }}
            >
              …
            </Text>
          ) : sentences.length === 0 ? (
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontStyle: 'italic',
                fontSize: 14,
                color: 'rgba(255,255,255,0.2)',
              }}
            >
              no stories yet.
            </Text>
          ) : (
            sentences.map((s, i) => (
              <Text
                key={i}
                style={{
                  fontFamily: FONTS.serif,
                  fontStyle: 'italic',
                  fontSize: 15,
                  color: 'rgba(255,255,255,0.6)',
                  lineHeight: 24,
                  marginBottom: 14,
                }}
              >
                {s}
              </Text>
            ))
          )}
        </ScrollView>

        {/* Tell me more */}
        <Pressable onPress={() => onTellMore(place.name)}>
          <Text
            style={{
              fontSize: 13,
              color: COLORS.primary,
              fontFamily: FONTS.serif,
              fontStyle: 'italic',
            }}
          >
            tell me more about this place →
          </Text>
        </Pressable>
      </Animated.View>
    </>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function WorldScreen() {
  const router = useRouter();
  const { setPrefillFromObservation } = useChatStore();

  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [containerSize, setContainerSize] = useState({ w: W, h: H });

  // Track elapsed time so floating labels roughly follow the auto-rotating globe
  const mountTimeRef = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);

  // People data per place (placeId → names), loaded in background
  const [placePeople, setPlacePeople] = useState<Record<string, string[]>>({});

  useEffect(() => {
    (async () => {
      try {
        const p = await api.places.getAll();
        console.log('[DIAG] GET /places raw response:', JSON.stringify(p));
        console.log(`[DIAG] total places=${p.length}, geocoded=${p.filter(x => x.lat != null).length}`);
        setPlaces(p);

        // Load people for geocoded places in background
        const geocoded = p.filter((pl) => pl.lat != null && pl.lng != null);
        for (const pl of geocoded.slice(0, 12)) {
          api.places
            .getContext(pl.id)
            .then((ctx) => {
              if (ctx.people.length > 0) {
                setPlacePeople((prev) => ({
                  ...prev,
                  [pl.id]: ctx.people.map((pe) => pe.name),
                }));
              }
            })
            .catch(() => {});
        }
      } catch (err: any) {
        console.log('[DIAG] GET /places error:', err?.message ?? err);
      }
    })();
  }, []);

  // Update elapsed every 500ms to keep label positions roughly in sync with globe rotation
  useEffect(() => {
    const id = setInterval(() => {
      setElapsed((Date.now() - mountTimeRef.current) / 1000);
    }, 500);
    return () => clearInterval(id);
  }, []);

  // Globe places for LivingGlobe
  const globePlaces = useMemo<GlobePlace[]>(
    () =>
      places
        .filter((p) => p.lat != null && p.lng != null)
        .map((p) => ({
          latitude: p.lat!,
          longitude: p.lng!,
          name: p.name,
          glow_intensity: Math.min(p.glow_intensity ?? Math.min(p.mention_count / 10, 1), 1),
          mention_count: p.mention_count,
        })),
    [places],
  );

  // Compute floating label positions in screen space, accounting for globe rotation
  const floatingLabels = useMemo(() => {
    const rotY = INITIAL_ROT_Y + AUTO_ROTATE_RAD_PER_SEC * elapsed;
    const labels: Array<{ key: string; name: string; x: number; y: number }> = [];

    for (const pl of places.filter((p) => p.lat != null && p.lng != null)) {
      const people = placePeople[pl.id];
      if (!people || people.length === 0) continue;

      const local = latLonToVec3(pl.lat!, pl.lng!);
      const world = applyRotXY(local, INITIAL_ROT_X, rotY);
      const proj = projectToScreen(world, containerSize.w, containerSize.h);
      if (!proj) continue;

      // Show first person name above this place dot
      labels.push({
        key: `${pl.id}-0`,
        name: people[0],
        x: proj.x,
        y: proj.y,
      });
    }
    return labels;
  }, [places, placePeople, elapsed, containerSize]);

  const handlePlaceSelect = useCallback(
    (gp: GlobePlace) => {
      const match = places.find((p) => p.name === gp.name);
      if (match) setSelectedPlace(match);
    },
    [places],
  );

  const handleTellMore = useCallback(
    (placeName: string) => {
      setPrefillFromObservation(`tell me more about ${placeName}`);
      setSelectedPlace(null);
      router.push('/(tabs)/');
    },
    [router, setPrefillFromObservation],
  );

  return (
    <View
      style={{ flex: 1, backgroundColor: '#080808' }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setContainerSize({ w: width, h: height });
      }}
    >
      {/* Layer 1 — Globe (full screen) */}
      <LivingGlobe
        places={globePlaces}
        onPlaceSelect={handlePlaceSelect}
        style={StyleSheet.absoluteFillObject}
      />

      {/* ObservationLine */}
      <ObservationLine />

      {/* Layer 2 — People floating above their place dots */}
      {floatingLabels.map((lbl, i) => (
        <FloatingLabel
          key={lbl.key}
          name={lbl.name}
          x={lbl.x}
          y={lbl.y}
          index={i}
        />
      ))}

      {/* Empty state — globe still spins */}
      {places.length === 0 && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
          ]}
          pointerEvents="none"
        >
          <Text
            style={{
              fontFamily: FONTS.serif,
              fontStyle: 'italic',
              fontSize: 14,
              color: 'rgba(255,255,255,0.2)',
              textAlign: 'center',
              lineHeight: 22,
            }}
          >
            your world will fill in{'\n'}as you talk.
          </Text>
        </View>
      )}

      {/* Layer 3 — Story panel (slides up on place tap) */}
      <PlaceStoryPanel
        place={selectedPlace}
        onClose={() => setSelectedPlace(null)}
        onTellMore={handleTellMore}
      />
    </View>
  );
}

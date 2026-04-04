/**
 * LivingGlobe — 3D globe engine using expo-gl + three.js
 *
 * Props:
 *   places        — array of { latitude, longitude, name, glow_intensity, mention_count }
 *   onPlaceSelect — called when user taps a place dot
 *   style         — optional container style
 */

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';

// ─── Public types ─────────────────────────────────────────────────────────────

export interface GlobePlace {
  latitude: number;
  longitude: number;
  name: string;
  glow_intensity: number; // 0–1
  mention_count: number;
}

interface Props {
  places: GlobePlace[];
  onPlaceSelect?: (place: GlobePlace) => void;
  style?: object;
}

// ─── Module-level helpers ─────────────────────────────────────────────────────

/** Convert geographic coordinates to a point on the unit sphere. */
function latLonToVec3(lat: number, lon: number, r = 1.0): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

/**
 * Build a lat/lon wire grid plus two overlapping icosphere wireframes.
 * The combination reads as "hand-drawn Earth sketch" at these opacities.
 */
function buildGlobeShell(): THREE.Group {
  const shell = new THREE.Group();

  // ── Lat/lon coordinate grid ─────────────────────────────────────────────────
  const gridMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.038,
  });
  const N = 80;

  // Latitude parallels (every 15°)
  for (let lat = -75; lat <= 75; lat += 15) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      pts.push(latLonToVec3(lat, (i / N) * 360 - 180, 1.001));
    }
    shell.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
  }

  // Longitude meridians (every 15°)
  for (let lon = 0; lon < 360; lon += 15) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      pts.push(latLonToVec3((i / N) * 180 - 90, lon, 1.001));
    }
    shell.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
  }

  // ── Icosphere wireframes (give organic "sketch" texture) ────────────────────
  const icoMatA = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.022,
  });
  const icoMatB = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.015,
    depthWrite: false,
  });

  shell.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.0015, 4), icoMatA));
  shell.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.003, 2), icoMatB));

  return shell;
}

// ─── Dot entry type ───────────────────────────────────────────────────────────

interface DotEntry {
  core: THREE.Mesh;
  halo: THREE.Mesh;
  ring: THREE.Mesh | null;
  place: GlobePlace;
  born: number;
  pulseOffset: number;
}

// ─── Component ────────────────────────────────────────────────────────────────

const AUTO_ROTATE_RAD_PER_SEC = (2 * Math.PI) / 60; // one full revolution per 60 s
const DRAG_THRESHOLD_PX = 7;
const INERTIA_DECAY = 0.985;

export function LivingGlobe({ places, onPlaceSelect, style }: Props) {
  // ── Three.js object refs ────────────────────────────────────────────────────
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef    = useRef<THREE.Scene | null>(null);
  const cameraRef   = useRef<THREE.PerspectiveCamera | null>(null);
  const globeRef    = useRef<THREE.Group | null>(null);
  const glRef       = useRef<any>(null);
  const rafRef      = useRef<number>(0);

  // ── Rotation & inertia ──────────────────────────────────────────────────────
  const rotY = useRef(0);      // current globe Y rotation (radians)
  const rotX = useRef(0.18);   // current globe X tilt
  const inertia = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);
  const lastPtr  = useRef({ x: 0, y: 0 });
  const touchStart = useRef({ x: 0, y: 0 });

  // ── Selection state ─────────────────────────────────────────────────────────
  const targetQuat  = useRef<THREE.Quaternion | null>(null);
  const camZ        = useRef(2.8);
  const targetCamZ  = useRef(2.8);
  const selRingRef  = useRef<THREE.Mesh | null>(null);

  // ── Dot pool ────────────────────────────────────────────────────────────────
  const dots = useRef<DotEntry[]>([]);

  // ── Layout (for raycasting) ─────────────────────────────────────────────────
  const containerRef = useRef<View>(null);
  const layoutRef    = useRef({ x: 0, y: 0, w: 1, h: 1 });

  // Keep latest places available inside closures without re-creating the GL loop
  const placesRef = useRef(places);
  placesRef.current = places;

  // Stable ref to the latest handleTap so panResponder never goes stale
  const handleTapRef = useRef<(px: number, py: number) => void>(() => {});

  // ── Build dot meshes ────────────────────────────────────────────────────────
  const rebuildDots = useCallback((globe: THREE.Group, ps: GlobePlace[]) => {
    // Remove previous dots
    dots.current.forEach(d => {
      globe.remove(d.core);
      globe.remove(d.halo);
      if (d.ring) globe.remove(d.ring);
    });
    dots.current = [];

    ps.forEach(place => {
      const intensity = Math.max(0, Math.min(1, place.glow_intensity));
      const pos = latLonToVec3(place.latitude, place.longitude, 1.014);

      // Core solid dot
      const coreR = 0.010 + intensity * 0.013;
      const core  = new THREE.Mesh(
        new THREE.SphereGeometry(coreR, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0 }),
      );
      core.position.copy(pos);
      core.userData = { place };

      // Soft glow halo
      const haloR = coreR * (2.8 + intensity * 2.2);
      const halo  = new THREE.Mesh(
        new THREE.SphereGeometry(haloR, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0xff2d55,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      halo.position.copy(pos);

      globe.add(core);
      globe.add(halo);

      dots.current.push({
        core,
        halo,
        ring: null,
        place,
        born: Date.now(),
        pulseOffset: Math.random() * Math.PI * 2,
      });
    });
  }, []);

  // ── Per-frame dot animation ─────────────────────────────────────────────────
  const updateDots = useCallback((t: number) => {
    dots.current.forEach(d => {
      const age    = (Date.now() - d.born) / 1000;
      const fadeIn = Math.min(age / 2.0, 1.0);            // 2 s fade-in
      const pulse  = 0.65 + 0.35 * Math.sin(t * 0.0013 + d.pulseOffset);
      const intensity = Math.max(0, Math.min(1, d.place.glow_intensity));

      (d.core.material as THREE.MeshBasicMaterial).opacity  = fadeIn * (0.88 + 0.12 * pulse);
      (d.halo.material as THREE.MeshBasicMaterial).opacity  = fadeIn * pulse * (0.12 + intensity * 0.22);
      d.halo.scale.setScalar(1.0 + pulse * 0.28 * (0.5 + intensity * 0.5));
    });
  }, []);

  // ── Selection helpers ───────────────────────────────────────────────────────
  const clearRing = useCallback(() => {
    const globe = globeRef.current;
    if (!globe) return;
    dots.current.forEach(d => {
      if (d.ring) { globe.remove(d.ring); d.ring = null; }
    });
    if (selRingRef.current) { globe.remove(selRingRef.current); selRingRef.current = null; }
  }, []);

  const selectDot = useCallback((entry: DotEntry) => {
    const globe = globeRef.current;
    if (!globe) return;

    clearRing();

    // Bring dot to front: compute quaternion that rotates dot's local position → +Z
    const localNormal = entry.core.position.clone().normalize();
    targetQuat.current = new THREE.Quaternion().setFromUnitVectors(
      localNormal,
      new THREE.Vector3(0, 0, 1),
    );
    targetCamZ.current = 2.3;

    // Selection ring (torus aligned to sphere surface normal)
    const intensity = Math.max(0, Math.min(1, entry.place.glow_intensity));
    const coreR = 0.010 + intensity * 0.013;
    const ring  = new THREE.Mesh(
      new THREE.TorusGeometry(coreR * 3.2, coreR * 0.5, 6, 28),
      new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0.75, depthWrite: false }),
    );
    ring.position.copy(entry.core.position);
    // Orient ring perpendicular to the sphere surface at this point
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), localNormal);

    globe.add(ring);
    selRingRef.current = ring;
    entry.ring = ring;

    onPlaceSelect?.(entry.place);
  }, [clearRing, onPlaceSelect]);

  const deselectAll = useCallback(() => {
    clearRing();
    targetQuat.current  = null;
    targetCamZ.current  = 2.8;
  }, [clearRing]);

  // ── Tap → raycast ───────────────────────────────────────────────────────────
  const handleTap = useCallback(function handleTap(pageX: number, pageY: number) {
    const cam   = cameraRef.current;
    const globe = globeRef.current;
    const { x, y, w, h } = layoutRef.current;
    if (!cam || !globe || w < 2) return;

    const ndcX =  ((pageX - x) / w) * 2 - 1;
    const ndcY = -(((pageY - y) / h) * 2 - 1);

    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), cam);

    const coreMeshes = dots.current.map(d => d.core);
    const hits = ray.intersectObjects(coreMeshes);

    if (hits.length > 0) {
      const hit   = hits[0].object as THREE.Mesh;
      const entry = dots.current.find(d => d.core === hit);
      if (entry) selectDot(entry);
    } else {
      deselectAll();
    }
  }, [selectDot, deselectAll]);

  // Keep ref in sync so panResponder closure never goes stale
  useEffect(() => { handleTapRef.current = handleTap; }, [handleTap]);

  // ── Pan responder (drag + tap) ──────────────────────────────────────────────
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_e, gs) => Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2,

    onPanResponderGrant: (e) => {
      const { pageX, pageY } = e.nativeEvent;
      touchStart.current  = { x: pageX, y: pageY };
      lastPtr.current     = { x: pageX, y: pageY };
      inertia.current     = { x: 0, y: 0 };
      dragging.current    = true;
      targetQuat.current  = null; // cancel any running selection animation
    },

    onPanResponderMove: (e) => {
      const { pageX, pageY } = e.nativeEvent;
      const dx = pageX - lastPtr.current.x;
      const dy = pageY - lastPtr.current.y;

      rotY.current += dx * 0.006;
      rotX.current  = Math.max(-1.35, Math.min(1.35, rotX.current + dy * 0.006));
      inertia.current = { x: dy * 0.003, y: dx * 0.003 };

      if (globeRef.current) {
        globeRef.current.rotation.x = rotX.current;
        globeRef.current.rotation.y = rotY.current;
      }
      lastPtr.current = { x: pageX, y: pageY };
    },

    onPanResponderRelease: (e) => {
      dragging.current = false;
      const { pageX, pageY } = e.nativeEvent;
      const moved = Math.abs(pageX - touchStart.current.x) + Math.abs(pageY - touchStart.current.y);
      if (moved < DRAG_THRESHOLD_PX) handleTapRef.current(pageX, pageY);
    },

    onPanResponderTerminate: () => { dragging.current = false; },
  // stable — never re-created; handleTapRef.current always points to latest
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  // ── GL context creation ─────────────────────────────────────────────────────
  const onContextCreate = useCallback(async (gl: any) => {
    glRef.current = gl;
    const W = gl.drawingBufferWidth;
    const H = gl.drawingBufferHeight;

    // Shim: Three.js needs a "canvas" object; expo-gl IS the context
    const fakeCanvas = {
      width: W, height: H,
      clientWidth: W, clientHeight: H,
      style: {},
      ownerDocument: null,
      addEventListener:    () => {},
      removeEventListener: () => {},
      dispatchEvent:       () => false,
      getContext:          () => gl,
      setAttribute:        () => {},
      getAttribute:        () => null,
    } as unknown as HTMLCanvasElement;

    const renderer = new THREE.WebGLRenderer({
      canvas:          fakeCanvas,
      context:         gl as unknown as WebGLRenderingContext,
      antialias:       false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(W, H, false);
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x080808, 1);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    rendererRef.current = renderer;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 100);
    camera.position.z = 2.8;
    cameraRef.current = camera;

    // Globe group — everything geographic lives here
    const globe = new THREE.Group();
    globe.rotation.x = rotX.current;
    globe.rotation.y = rotY.current;
    globeRef.current = globe;
    scene.add(globe);

    // ── Base sphere ────────────────────────────────────────────────────────────
    globe.add(new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 64),
      new THREE.MeshPhongMaterial({
        color:    new THREE.Color(0x04060c),
        shininess: 6,
        specular:  new THREE.Color(0x0d1a30),
      }),
    ));

    // ── Wire shell (grid + icosphere layers) ───────────────────────────────────
    globe.add(buildGlobeShell());

    // ── Atmosphere haze (doesn't rotate with globe) ────────────────────────────
    scene.add(new THREE.Mesh(
      new THREE.SphereGeometry(1.065, 32, 32),
      new THREE.MeshPhongMaterial({
        color:       new THREE.Color(0x0d1f3c),
        transparent: true,
        opacity:     0.06,
        side:        THREE.BackSide,
        depthWrite:  false,
      }),
    ));

    // ── Lights ─────────────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.22));
    const sun = new THREE.DirectionalLight(0x7090ff, 0.65);
    sun.position.set(3, 2, 3);
    scene.add(sun);
    const fillLight = new THREE.DirectionalLight(0x200040, 0.2);
    fillLight.position.set(-2, -1, -1);
    scene.add(fillLight);

    // ── Initial dots ───────────────────────────────────────────────────────────
    rebuildDots(globe, placesRef.current);

    // ── Render loop ────────────────────────────────────────────────────────────
    let prev = 0;

    function frame(t: number) {
      rafRef.current = requestAnimationFrame(frame);
      const dt = Math.min((t - prev) / 1000, 0.05);
      prev = t;

      const g = globeRef.current!;
      const c = cameraRef.current!;

      if (!dragging.current) {
        if (targetQuat.current) {
          // Slerp toward selection target
          g.quaternion.slerp(targetQuat.current, 0.045);
          if (g.quaternion.angleTo(targetQuat.current) < 0.003) {
            targetQuat.current = null;
          }
          // Keep euler in sync so drag picks up from here
          const euler = new THREE.Euler().setFromQuaternion(g.quaternion, 'YXZ');
          rotX.current = euler.x;
          rotY.current = euler.y;
        } else {
          // Auto-rotate + inertia
          inertia.current.x *= INERTIA_DECAY;
          inertia.current.y *= INERTIA_DECAY;
          rotY.current += AUTO_ROTATE_RAD_PER_SEC * dt + inertia.current.y;
          rotX.current  = Math.max(-1.35, Math.min(1.35, rotX.current + inertia.current.x));
          g.rotation.x = rotX.current;
          g.rotation.y = rotY.current;
        }
      }

      // Camera zoom lerp
      camZ.current += (targetCamZ.current - camZ.current) * 0.06;
      c.position.z = camZ.current;

      // Dot animation
      updateDots(t);

      renderer.render(scene, c);
      gl.endFrameEXP();
    }

    requestAnimationFrame(frame);
  }, [rebuildDots, updateDots]);

  // ── Re-build dots when places prop changes ──────────────────────────────────
  useEffect(() => {
    if (globeRef.current) {
      rebuildDots(globeRef.current, places);
    }
  }, [places, rebuildDots]);

  // ── Cleanup ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      rendererRef.current?.dispose();
    };
  }, []);

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <View
      ref={containerRef}
      style={[styles.container, style]}
      {...panResponder.panHandlers}
      onLayout={() => {
        // measureInWindow gives absolute screen coords for raycasting
        (containerRef.current as any)?.measureInWindow(
          (x: number, y: number, w: number, h: number) => {
            layoutRef.current = { x, y, w, h };
          },
        );
      }}
    >
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#080808',
  },
});

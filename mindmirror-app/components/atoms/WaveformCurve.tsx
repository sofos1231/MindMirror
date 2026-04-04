import React, { useEffect, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
} from 'react-native-reanimated';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const POINT_COUNT = 32;
const MAX_HEIGHT = 80;
const UPDATE_INTERVAL = 50;

interface WaveformCurveProps {
  amplitudes?: number[];
  active?: boolean;
  /** Alias for active — convenience for callers that prefer `visible` */
  visible?: boolean;
}

function buildPath(amps: number[], width: number, centerY: number): string {
  const step = width / (POINT_COUNT - 1);
  const points = amps.map((amp, i) => ({
    x: i * step,
    y: centerY + amp * MAX_HEIGHT,
  }));

  if (points.length === 0) return '';

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cp1x = p0.x + (p1.x - p0.x) / 3;
    const cp1y = p0.y;
    const cp2x = p0.x + (2 * (p1.x - p0.x)) / 3;
    const cp2y = p1.y;
    d += ` C ${cp1x} ${cp1y} ${cp2x} ${cp2y} ${p1.x} ${p1.y}`;
  }
  return d;
}

export function WaveformCurve({ amplitudes, active = false, visible }: WaveformCurveProps) {
  if (visible !== undefined) active = visible;
  const { width } = useWindowDimensions();
  const HEIGHT = MAX_HEIGHT * 2 + 20;
  const centerY = HEIGHT / 2;

  const pathValue = useSharedValue('');
  const opacity = useSharedValue(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const interval = setInterval(() => {
      timeRef.current += UPDATE_INTERVAL;
      const t = timeRef.current;

      let amps: number[];

      if (active && amplitudes && amplitudes.length === POINT_COUNT) {
        amps = amplitudes.map((a, i) => (i % 2 === 0 ? 1 : -1) * a);
        const avg = amplitudes.reduce((s, v) => s + v, 0) / amplitudes.length;
        opacity.value = withTiming(0.5 + avg * 0.4, { duration: 50 });
      } else {
        amps = Array.from({ length: POINT_COUNT }, (_, i) => {
          const phase = i * 0.3;
          return (Math.sin(t / 2000 + phase) * 0.08 + 0.05) * (i % 2 === 0 ? 1 : -1);
        });
        opacity.value = withTiming(0, { duration: 300 });
      }

      pathValue.value = buildPath(amps, width, centerY);
    }, UPDATE_INTERVAL);

    return () => clearInterval(interval); // ← critical cleanup
  }, [amplitudes, active, width]);

  const animatedProps = useAnimatedProps(() => ({
    d: pathValue.value,
    opacity: opacity.value,
  }));

  return (
    <Svg width={width} height={HEIGHT} style={{ overflow: 'visible' }}>
      <AnimatedPath
        animatedProps={animatedProps}
        stroke="#FF2D55"
        strokeWidth={1.5}
        fill="none"
      />
    </Svg>
  );
}

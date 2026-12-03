'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CatmullRomCurve3, DoubleSide, MathUtils, PlaneGeometry, Vector3 } from 'three';

// One cross-section, from the trough up the face and over the falling lip.
// Vertical and depth coordinates are stored in the curve's x and y fields.
const lipProfile = new CatmullRomCurve3(
  [
    [0, 2.5],
    [0.19, 1.48],
    [0.47, 0.36],
    [0.76, -0.58],
    [0.95, -0.7],
    [1, -0.12],
    [0.94, 0.71],
    [0.72, 1.38],
  ].map(([height, depth]) => new Vector3(height, depth, 0)),
);

const across = 184;
const up = 44;
const profiles = Array.from({ length: up + 1 }, (_, row) => lipProfile.getPoint(row / up));

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vSurface;
  void main() {
    vUv = uv;
    vSurface = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  varying vec3 vSurface;
  uniform float uLight;
  uniform float uTime;

  float fiber(vec2 at) {
    return sin(at.x * 72.0 + sin(at.y * 48.0)) * cos(at.y * 67.0 + at.x * 22.0);
  }

  void main() {
    vec3 n = normalize(cross(dFdx(vSurface), dFdy(vSurface)));
    float light = abs(dot(n, normalize(vec3(-0.42, 0.80, 0.42))));
    float bands = smoothstep(.22, .35, light) * .42 + smoothstep(.63, .78, light) * .38;
    vec3 ink = mix(vec3(.025, .047, .065), vec3(.13, .19, .22), uLight);
    vec3 slate = mix(vec3(.20, .29, .34), vec3(.37, .46, .48), uLight);
    vec3 foamColor = vec3(.89, .88, .81);
    float run = vUv.x + uTime * .014;
    float ragged = sin(run * 105.0) * .032 + sin(run * 203.0) * .032;
    float cuts = fiber(vUv);
    float inkLines = sin(vUv.y * 142.0 + sin(run * 31.0) * 2.6 + cuts * 1.3);
    float ribbons = smoothstep(.71, .95, inkLines) * smoothstep(.18, .56, vUv.y);
    float foamClaws = .081 * pow(max(0.0, sin(run * 160.0 + sin(run * 31.0))), 5.0);
    float foam = smoothstep(.846 + ragged - foamClaws, .887 + ragged, vUv.y);
    float dryBristles = smoothstep(.69, .99, fiber(vUv * 3.7)) * smoothstep(.64, .91, vUv.y);
    float edge = smoothstep(.77 + ragged * 2.0, .98 - foamClaws, vUv.y);
    vec3 color = mix(ink, slate, clamp(bands + ribbons * .22 + cuts * .044, 0.0, 1.0));
    color = mix(color, foamColor, clamp(.82 * foam + .23 * edge + .19 * dryBristles, 0.0, 1.0));
    color *= 1.0 - .27 * foam * ribbons;
    float alpha = smoothstep(.02, .31, vUv.y) * .96;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

function Wave() {
  const { gl, viewport } = useThree();
  const target = useRef({ x: 0, height: 1 });
  const current = useRef({ x: 0, height: 1 });
  const geometry = useMemo(() => new PlaneGeometry(1, 1, across, up), []);
  const flecks = useMemo(
    () =>
      Array.from({ length: 154 }, (_, index) => ({
        lane: (index / 153 - 0.5) * 13,
        phase: (index * 0.61803398875) % 1,
        spread: ((index * 0.3317) % 1) - 0.5,
      })),
    [],
  );
  const spray = useMemo(() => new Float32Array(flecks.length * 3), [flecks]);
  const sprayGeometry = useRef<import('three').BufferGeometry>(null);
  const uniform = useMemo(() => ({ uLight: { value: 0 }, uTime: { value: 0 } }), []);

  useEffect(() => {
    const pointer = (event: PointerEvent) => {
      const bounds = gl.domElement.getBoundingClientRect();
      const x = MathUtils.clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
      const y = MathUtils.clamp((event.clientY - bounds.top) / bounds.height, 0, 1);
      target.current.x = 2 * x - 1;
      target.current.height = 1.29 - 0.58 * y;
    };
    const rest = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      target.current.x = 0;
      target.current.height = 1;
    };
    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('pointerdown', pointer, { passive: true });
    document.addEventListener('pointerleave', rest);
    return () => {
      window.removeEventListener('pointermove', pointer);
      window.removeEventListener('pointerdown', pointer);
      document.removeEventListener('pointerleave', rest);
      geometry.dispose();
    };
  }, [geometry, gl]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const currentHeight = MathUtils.damp(current.current.height, target.current.height, 4.5, delta);
    const move = MathUtils.damp(current.current.x, target.current.x, 5.5, delta);
    current.current = { x: move, height: currentHeight };
    // Offset the crest so the forward curl stays in view on a narrow screen.
    const peak = -1.5 + move * Math.min(viewport.width * 0.36, 5.5) + 0.24 * Math.sin(t * 0.75);
    const positions = geometry.attributes.position;
    const positionsArray = positions.array;
    const crestAt = (x: number) => {
      const distance = x - peak;
      const envelope = Math.exp(-((distance / (distance > 0 ? 2.1 : 5.9)) ** 2));
      const ripple = Math.sin(x * 1.24 - t * 1.15) * 0.095 + Math.sin(x * 2.65 - t * 1.3) * 0.028;
      return (3.3 + 2.9 * envelope) * currentHeight + ripple;
    };

    for (let column = 0; column <= across; column += 1) {
      const x = -15 + (30 * column) / across;
      const height = crestAt(x);
      const lateral = Math.sin(x * 0.23 - t * 0.72);
      const roll = (x - peak) * -0.12;
      const atPeak = Math.exp(-(((x - peak) / 4.1) ** 2));
      const fingers = Math.sin(x * 9 - t * 2.2) * 0.085 + Math.sin(x * 17 - t * 3.6) * 0.045;
      for (let row = 0; row <= up; row += 1) {
        const profile = profiles[up - row];
        const fallingLip = Math.max(0, 1 - row / (up * 0.22));
        const index = (row * (across + 1) + column) * 3;
        positionsArray[index] = x + (profile.x ** 4 + fallingLip * 0.65) * 1.65 * atPeak;
        positionsArray[index + 1] = -4.12 + height * profile.x + fingers * fallingLip;
        positionsArray[index + 2] =
          profile.y + roll + lateral * (0.4 + profile.x * 0.32) + fingers * fallingLip * 2;
      }
    }
    positions.needsUpdate = true;

    const sprayPositions = sprayGeometry.current?.attributes.position;
    if (sprayPositions) {
      for (let index = 0; index < flecks.length; index += 1) {
        const { lane, phase, spread } = flecks[index];
        const age = (t * 0.48 + phase) % 1;
        const x = peak + lane + age * (0.45 + spread);
        const height = crestAt(x);
        const y = -4.12 + height + Math.sin(age * Math.PI) * (0.32 + spread) - age * 0.84;
        const z = (x - peak) * -0.12 + Math.sin(x * 0.23 - t * 0.72) * 0.68 + age * 1.2;
        sprayPositions.setXYZ(index, x, y, z);
      }
      sprayPositions.needsUpdate = true;
    }

    uniform.uTime.value = t;
    uniform.uLight.value = document.documentElement.classList.contains('dark') ? 0 : 1;
  });

  return (
    <>
      <mesh geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          side={DoubleSide}
          transparent
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniform}
        />
      </mesh>
      <points frustumCulled={false}>
        <bufferGeometry ref={sprayGeometry}>
          <bufferAttribute attach="attributes-position" args={[spray, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.029}
          color="#e4e0d2"
          transparent
          opacity={0.47}
          depthWrite={false}
        />
      </points>
    </>
  );
}

export default function SurfScene({ onReady }: { onReady: () => void }) {
  return (
    <Canvas
      camera={{ position: [1.65, 1.1, 12], fov: 42, near: 0.1, far: 55 }}
      onCreated={({ camera }) => {
        camera.lookAt(0, -0.22, 0);
        onReady();
      }}
      gl={{ alpha: true, antialias: true }}
      dpr={[1, 1.5]}
    >
      <Wave />
    </Canvas>
  );
}

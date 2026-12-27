"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PerspectiveCamera } from "@react-three/drei";
import {
  buildGarmentGeometry,
  makeFabricBump,
  makeHoodGeometry,
  makePocketGeometry,
  makePrintTexture,
  type GarmentKind,
} from "./garment";

type Spin = { current: number };

function Garment({
  kind,
  color,
  position = [0, 0, 0],
  scale = 1,
  spin,
  autoSpeed = 0,
  print,
  interactive = false,
  tilt = 0,
}: {
  kind: GarmentKind;
  color: string;
  position?: [number, number, number];
  scale?: number;
  spin?: Spin;
  autoSpeed?: number;
  print?: string[];
  interactive?: boolean;
  tilt?: number;
}) {
  const group = useRef<THREE.Group>(null);
  const { gl, size } = useThree();
  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const target = useRef({ y: 0, x: tilt });
  const velocity = useRef(0);

  const geometry = useMemo(() => buildGarmentGeometry(kind), [kind]);
  const bump = useMemo(() => makeFabricBump(), []);
  const hoodGeo = useMemo(() => (kind === "hoodie" ? makeHoodGeometry() : null), [kind]);
  const pocketGeo = useMemo(() => (kind === "hoodie" ? makePocketGeometry() : null), [kind]);
  const printTex = useMemo(
    () => (print ? makePrintTexture(print) : null),
    [print?.join("|"), print?.length]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      bump.dispose();
      hoodGeo?.dispose();
      pocketGeo?.dispose();
      printTex?.dispose();
    };
  }, [geometry, bump, hoodGeo, pocketGeo, printTex]);

  useEffect(() => {
    if (!interactive) return;
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      dragging.current = true;
      last.current = { x: e.clientX, y: e.clientY };
      el.setPointerCapture?.(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - last.current.x;
      const dy = e.clientY - last.current.y;
      last.current = { x: e.clientX, y: e.clientY };
      target.current.y += dx * 0.011;
      target.current.x = THREE.MathUtils.clamp(target.current.x + dy * 0.006, -0.5, 0.5);
      velocity.current = dx * 0.011;
    };
    const up = () => {
      dragging.current = false;
      el.style.cursor = "grab";
    };
    el.style.cursor = "grab";
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.style.cursor = "";
    };
  }, [interactive, gl]);

  useFrame((state, delta) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    if (!dragging.current) {
      target.current.y += (autoSpeed + velocity.current) * delta;
      velocity.current *= 0.94;
      target.current.x = THREE.MathUtils.damp(target.current.x, tilt, 2, delta);
    }
    const px = interactive ? state.pointer.x : 0;
    const py = interactive ? state.pointer.y : 0;

    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      target.current.y + px * 0.32,
      5,
      delta
    );
    group.current.rotation.x = THREE.MathUtils.damp(
      group.current.rotation.x,
      target.current.x - py * 0.16,
      5,
      delta
    );
    group.current.position.y =
      position[1] + Math.sin(t * 0.7 + position[0]) * 0.075 + (position[1] === 0 ? 0 : 0);
    group.current.position.x = position[0];
    group.current.position.z = position[2];
    const breathe = scale * (1 + Math.sin(t * 0.9) * 0.008);
    group.current.scale.setScalar(breathe);
  });

  return (
    <group ref={group} position={position} scale={scale}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={color}
          roughness={0.92}
          metalness={0.04}
          bumpMap={bump}
          bumpScale={0.035}
          envMapIntensity={0.55}
        />
      </mesh>

      {hoodGeo && (
        <mesh geometry={hoodGeo} position={[0, 1.16, -0.14]} rotation={[0.22, 0, 0]} castShadow>
          <meshStandardMaterial
            color={color}
            roughness={0.94}
            metalness={0.03}
            bumpMap={bump}
            bumpScale={0.03}
            envMapIntensity={0.5}
          />
        </mesh>
      )}

      {pocketGeo && (
        <mesh geometry={pocketGeo} position={[0, -0.5, 0.34]} castShadow>
          <meshStandardMaterial
            color={color}
            roughness={0.95}
            metalness={0.02}
            bumpMap={bump}
            bumpScale={0.04}
            envMapIntensity={0.4}
          />
        </mesh>
      )}

      {kind === "hoodie" && (
        <>
          <mesh position={[-0.2, 0.78, 0.42]} rotation={[0, 0, 0.12]}>
            <capsuleGeometry args={[0.022, 0.42, 4, 8]} />
            <meshStandardMaterial color="#d8d8dd" roughness={0.7} />
          </mesh>
          <mesh position={[0.2, 0.74, 0.42]} rotation={[0, 0, -0.14]}>
            <capsuleGeometry args={[0.022, 0.38, 4, 8]} />
            <meshStandardMaterial color="#d8d8dd" roughness={0.7} />
          </mesh>
        </>
      )}

      {printTex && (
        <mesh position={[0, kind === "hoodie" ? -0.02 : 0.1, 0.62]} rotation={[0, 0, 0]}>
          <planeGeometry args={[1.15, 1.15]} />
          <meshStandardMaterial
            map={printTex}
            transparent
            roughness={0.75}
            metalness={0.05}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      )}
    </group>
  );
}

function Rig({ spin }: { spin: Spin }) {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 0.1, 9.4);
    camera.lookAt(0, 0, 0);
  }, [camera]);
  useFrame((_, delta) => {
    camera.position.x = THREE.MathUtils.damp(camera.position.x, spin.current * 1.1, 3, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.1 + spin.current * 0.5, 3, delta);
    camera.lookAt(0, -0.05, 0);
  });
  return null;
}

function Studio() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[-6, 7, 5]}
        intensity={3.4}
        color="#ffffff"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <spotLight position={[7, 3, -4]} angle={0.7} penumbra={1} intensity={40} color="#7C5CFF" />
      <pointLight position={[0, -4, 3]} intensity={12} color="#3b3b46" />
      <Environment resolution={192}>
        <Lightformer intensity={2.4} position={[-5, 4, 4]} scale={[8, 8, 1]} color="#ffffff" />
        <Lightformer intensity={1.6} position={[5, 1, 2]} scale={[6, 8, 1]} color="#7C5CFF" />
        <Lightformer intensity={0.7} position={[0, -4, 0]} scale={[10, 6, 1]} color="#1a1a20" />
      </Environment>
    </>
  );
}

export function HeroScene({ spin }: { spin: Spin }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      setReady(!!gl);
    } catch {
      setReady(false);
    }
  }, []);

  if (!ready) return null;

  return (
    <Canvas
      dpr={[1, 1.75]}
      shadows
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <PerspectiveCamera makeDefault fov={31} position={[0, 0.1, 9.4]} />
      <Suspense fallback={null}>
        <Studio />
        <Garment
          kind="tee"
          color="#111114"
          position={[-0.35, -0.1, 0]}
          scale={1.02}
          spin={spin}
          autoSpeed={0.16}
          interactive
          print={["VINZOLA", "CREATION"]}
        />
        <Garment
          kind="hoodie"
          color="#1a1a1f"
          position={[3.5, 0.75, -3.2]}
          scale={0.72}
          spin={spin}
          autoSpeed={-0.22}
          tilt={0.16}
          print={["WEAR YOUR", "IDENTITY"]}
        />
        <Garment
          kind="tee"
          color="#2c2c33"
          position={[-4.1, 1.05, -4.4]}
          scale={0.6}
          spin={spin}
          autoSpeed={0.28}
          tilt={-0.2}
        />
        <ContactShadows
          position={[0, -2.35, 0]}
          opacity={0.75}
          scale={16}
          blur={2.6}
          far={5}
          color="#000000"
        />
      </Suspense>
      <Rig spin={spin} />
    </Canvas>
  );
}

/** Standalone viewer used on product pages and in the design studio. */
export function ProductViewer({
  kind,
  color,
  print,
  spin,
}: {
  kind: GarmentKind;
  color: string;
  print?: string[];
  spin?: Spin;
}) {
  const localSpin = useRef({ current: 0 });
  const s = spin ?? localSpin.current;
  return (
    <Canvas
      dpr={[1, 1.6]}
      shadows
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
      }}
    >
      <PerspectiveCamera makeDefault fov={30} position={[0, 0, 8.4]} />
      <Suspense fallback={null}>
        <Studio />
        <Garment
          kind={kind}
          color={color}
          scale={1.12}
          spin={s}
          autoSpeed={0.12}
          interactive
          print={print}
        />
        <ContactShadows position={[0, -2.5, 0]} opacity={0.7} scale={14} blur={2.4} far={5} />
      </Suspense>
    </Canvas>
  );
}

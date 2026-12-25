"use client";

import { useMousePosition } from "@/hooks/use-mouse-position";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import Bloom from "./bloom";
import CameraRig, { type Flight } from "./camera-rig";
import City from "./city";
import CityProp from "./city-prop";
import Drone from "./drone";
import Kiosk from "./kiosk";
import { LANDING_MODELS } from "./landing-models";
import NeuralLinks from "./neural-links";
import { BACKGROUND, GLITCH } from "./palette";
import Rain from "./rain";
import { setWarpReady } from "./warp";
import WarpLines from "./warp-lines";
import { PROP_POSITIONS, ROOFTOP, type Vec3 } from "./waypoints";
import Workstation from "./workstation";

/** Towers fade into the night between these distances from the camera. */
const FOG: [number, number] = [16, 78];

/** Moonlight from the front right, plus the city's own glow from both sides. */
const NightLights = () => (
  <>
    <hemisphereLight args={["hsl(225, 70%, 65%)", GLITCH, 0.5]} />
    <directionalLight
      position={[12, 14, 18]}
      intensity={1.1}
      color="hsl(215, 80%, 80%)"
    />
  </>
);

const COARSE_POINTER_QUERY = "(pointer: coarse)";
/** Aspect ratio the layout was composed for; narrower screens squeeze in. */
const DESIGN_ASPECT = 1.5;
const MIN_SQUEEZE = 0.45;

const squeezeFor = (width: number, height: number) =>
  THREE.MathUtils.clamp(width / height / DESIGN_ASPECT, MIN_SQUEEZE, 1);

/**
 * How narrow the screen is (1 = desktop landscape) and whether this is a
 * touch device, which gets the light render path: no bloom, less rain,
 * lower pixel ratio.
 */
function useViewport() {
  const [viewport, setViewport] = useState(() => ({
    squeeze: squeezeFor(window.innerWidth, window.innerHeight),
    lowPower: window.matchMedia(COARSE_POINTER_QUERY).matches,
  }));
  useEffect(() => {
    const handleResize = () => {
      const squeeze = squeezeFor(window.innerWidth, window.innerHeight);
      setViewport((current) =>
        current.squeeze === squeeze ? current : { ...current, squeeze },
      );
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return viewport;
}

/** True once the browser is idle, so below-the-fold models don't compete with first paint. */
function useIdle(): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(() => setIdle(true), {
        timeout: 2000,
      });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(() => setIdle(true), 1200);
    return () => clearTimeout(id);
  }, []);
  return idle;
}

const CityCanvas = () => {
  const mouse = useMousePosition();
  const flight = useRef<Flight>({ drone: new THREE.Vector3() });
  const idle = useIdle();
  const { squeeze, lowPower } = useViewport();
  const at = ([x, y, z]: Vec3): Vec3 => [x * squeeze, y, z];
  // Narrow screens keep the desk in frame by shrinking it towards the centre.
  const rooftop = {
    ...ROOFTOP,
    x: ROOFTOP.x * squeeze * squeeze,
    width: ROOFTOP.width * squeeze,
  };
  const [frameloop, setFrameloop] = useState<"always" | "never">("always");

  useEffect(() => {
    setWarpReady(true);
    return () => setWarpReady(false);
  }, []);

  useEffect(() => {
    const handleVisibility = () =>
      setFrameloop(document.hidden ? "never" : "always");
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  return (
    <Canvas
      camera={{ position: [0, 0, 8], fov: 60, near: 0.1, far: 200 }}
      dpr={lowPower ? [1, 1.5] : [1, 2]}
      frameloop={frameloop}
      performance={{ min: 0.5 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
      }}
    >
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, ...FOG]} />
      <NightLights />
      {!lowPower && <Bloom />}
      <CameraRig mouse={mouse} flight={flight} squeeze={squeeze} />
      <City rooftop={rooftop} reflections={!lowPower} />
      <Rain density={lowPower ? 0.4 : 1} />
      {!lowPower && <NeuralLinks mouse={mouse} />}
      <WarpLines />
      <Suspense fallback={null}>
        <Workstation
          position={[rooftop.x, rooftop.y, rooftop.z]}
          rotationY={-0.3}
          scale={squeeze}
        />
        <Drone mouse={mouse} flight={flight} />
      </Suspense>
      {idle && (
        <Suspense fallback={null}>
          <group position={at(PROP_POSITIONS.aiCore)} scale={squeeze}>
            <CityProp config={LANDING_MODELS.aiCore} />
          </group>
          <Kiosk
            position={at(PROP_POSITIONS.kiosk)}
            rotationY={-0.35}
            scale={squeeze}
          />
          <group position={PROP_POSITIONS.serverAisle}>
            <CityProp config={LANDING_MODELS.serverAisle} />
          </group>
        </Suspense>
      )}
    </Canvas>
  );
};

export default CityCanvas;

"use client";

import type { NormalizedMouse } from "@/hooks/use-mouse-position";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Flight } from "./camera-rig";
import { DRONE_URL } from "./landing-models";
import { SIGNAL } from "./palette";
import { useStudioEnvironment } from "./studio-environment";
import { warpProgress } from "./warp";

/** The drone trails its camera-space slot by this rate, so camera moves read as flight. */
const TRAIL_RATE = 2.5; // per second
const BANK_GAIN = 0.35;
const BANK_MAX = 0.6;
const MOUSE_YAW = 0.35;
/** Three-quarter view from slightly above, so all four rotors read. */
const BASE_YAW = 0.55;
const BASE_PITCH = 0.4;
const REFLECTIONS = 0.6;
const SCALE = 0.42;
/** Lifts the exported emissive over the bloom threshold. */
const GLOW = 1.8;
const ROTOR_RATE = 24; // rad/s
const ROTORS = [0, 1, 2, 3].map((i) => `Rotor${i}`);

/**
 * A courier drone escorting the reader down the page. It holds
 * a slot in camera space, lags behind camera moves and banks into them.
 */
const Drone = ({
  mouse,
  flight,
}: {
  mouse: RefObject<NormalizedMouse>;
  flight: RefObject<Flight>;
}) => {
  const gltf = useLoader(GLTFLoader, DRONE_URL);
  const environment = useStudioEnvironment();
  const { root, glow, rotors } = useMemo(() => {
    const root = gltf.scene.clone(true);
    let glow: THREE.MeshStandardMaterial | null = null;
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const material = object.material as THREE.MeshStandardMaterial;
      // The drone is the only user of this file, so its cached materials can be edited in place.
      material.envMap = environment;
      material.envMapIntensity = REFLECTIONS;
      if (material.name === "EngineGlow") {
        glow = glow ?? material.clone();
        object.material = glow;
      }
    });
    const rotors = ROTORS.map((name) => root.getObjectByName(name));
    return { root, rotors, glow: glow as THREE.MeshStandardMaterial | null };
  }, [gltf, environment]);
  const baseGlow = useMemo(() => (glow?.emissiveIntensity ?? 1) * GLOW, [glow]);
  useEffect(() => () => glow?.dispose(), [glow]);
  const camera = useThree((state) => state.camera);

  const groupRef = useRef<THREE.Group>(null);
  const bankRef = useRef<THREE.Group>(null);
  const motion = useRef({
    slot: new THREE.Vector3(),
    previous: new THREE.Vector3(),
    local: new THREE.Vector3(),
    inverse: new THREE.Quaternion(),
    bank: 0,
    ready: false,
  });

  useFrame(({ clock }, delta) => {
    const group = groupRef.current;
    const offset = flight.current?.drone;
    if (!group || !offset || delta === 0) return;
    const m = motion.current;
    const t = clock.elapsedTime;

    m.slot.copy(offset);
    m.slot.y += Math.sin(t * 1.6) * 0.12;
    // On a warp the drone pulls to the centre line and shoots on ahead.
    const w = warpProgress();
    const surge = w * w;
    m.slot.x *= 1 - surge;
    m.slot.y *= 1 - surge;
    m.slot.z -= surge * 40;
    camera.localToWorld(m.slot);

    if (!m.ready) {
      group.position.copy(m.slot);
      m.previous.copy(m.slot);
      m.ready = true;
    }
    // Trailing would leave it behind the lunging camera, so a warp locks it to its slot.
    if (w > 0) group.position.copy(m.slot);
    else group.position.lerp(m.slot, 1 - Math.exp(-TRAIL_RATE * delta));

    // Sideways speed in camera space drives the bank.
    m.local.subVectors(group.position, m.previous).divideScalar(delta);
    m.local.applyQuaternion(m.inverse.copy(camera.quaternion).invert());
    m.previous.copy(group.position);
    const bankTarget = THREE.MathUtils.clamp(
      -m.local.x * BANK_GAIN + Math.sin(t * 0.9) * 0.08,
      -BANK_MAX,
      BANK_MAX,
    );
    m.bank += (bankTarget - m.bank) * (1 - Math.exp(-5 * delta));

    group.quaternion.copy(camera.quaternion);
    group.rotateY(BASE_YAW + (mouse.current?.x ?? 0) * MOUSE_YAW);
    group.rotateX(BASE_PITCH + (mouse.current?.y ?? 0) * 0.15);
    // Neighbouring rotors turn opposite ways, like a real quadcopter.
    rotors.forEach((rotor, i) =>
      rotor?.rotateY(delta * ROTOR_RATE * (i === 0 || i === 3 ? 1 : -1)),
    );
    if (bankRef.current) bankRef.current.rotation.z = m.bank;
    if (glow) {
      glow.emissiveIntensity =
        baseGlow * (0.85 + 0.1 * Math.sin(t * 31) + 0.05 * Math.sin(t * 17));
    }
  });

  return (
    <group ref={groupRef}>
      <group ref={bankRef} scale={SCALE}>
        <primitive object={root} />
      </group>
      <pointLight
        position={[0, -0.8, 0.8]}
        color={SIGNAL}
        intensity={12}
        distance={6}
        decay={2}
      />
    </group>
  );
};

export default Drone;

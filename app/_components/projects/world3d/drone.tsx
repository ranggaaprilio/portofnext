"use client";

import {
  DRONE_ROTORS,
  DRONE_URL,
  spinRotors,
} from "@/app/_components/three/landing-models";
import { SIGNAL } from "@/app/_components/three/palette";
import { useStudioEnvironment } from "@/app/_components/three/studio-environment";
import { useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  DRONE_ALTITUDE,
  DRONE_PARALLAX,
  DRONE_SCALE,
  PX_PER_UNIT,
} from "./config";
import type { Sim } from "./sim";

/** Below this speed (px/s) the drone keeps its last heading instead of jittering. */
const TURN_MIN_SPEED = 12;
const TURN_RATE = 10; // per second
const BANK_MAX = 0.55; // radians
const BANK_GAIN = 0.9;
const ROTOR_RATE = 20; // rad/s
const REFLECTIONS = 0.7;

const wrapAngle = (angle: number) =>
  Math.atan2(Math.sin(angle), Math.cos(angle));

/**
 * The craft you steer: eases round to its velocity, banks into turns, and its
 * engine glow follows speed and boost. Carries a soft lamp so whatever it flies
 * over is lit from above.
 */
export const Drone = ({ sim }: { sim: Sim }) => {
  const gltf = useLoader(GLTFLoader, DRONE_URL);

  const environment = useStudioEnvironment();

  const { root, rotors, materials } = useMemo(() => {
    const root = gltf.scene.clone(true);
    // The landing page edits this file's cached materials for its own renderer,
    // so the game works on private copies.
    const materials = new Map<string, THREE.MeshStandardMaterial>();
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const original = object.material as THREE.MeshStandardMaterial;
      const material = materials.get(original.name) ?? original.clone();
      material.envMap = environment;
      material.envMapIntensity = REFLECTIONS;
      materials.set(original.name, material);
      object.material = material;
    });
    const rotors = DRONE_ROTORS.map((name) => root.getObjectByName(name));
    return { root, rotors, materials };
  }, [gltf, environment]);

  useEffect(
    () => () => {
      for (const material of Array.from(materials.values())) material.dispose();
    },
    [materials],
  );

  const yawRef = useRef<THREE.Group>(null);
  const bankRef = useRef<THREE.Group>(null);
  const motion = useRef({ heading: 0, bank: 0 });

  useFrame(() => {
    const { dt, player, velocity } = sim;
    const m = motion.current;

    let turn = 0;
    if (Math.hypot(velocity.x, velocity.y) > TURN_MIN_SPEED) {
      // Model nose is -Z; world px y maps to +Z.
      const target = Math.atan2(-velocity.x, -velocity.y);
      turn = wrapAngle(target - m.heading);
      m.heading = wrapAngle(m.heading + turn * (1 - Math.exp(-TURN_RATE * dt)));
    }
    const bankTarget = THREE.MathUtils.clamp(
      turn * BANK_GAIN,
      -BANK_MAX,
      BANK_MAX,
    );
    m.bank += (bankTarget - m.bank) * (1 - Math.exp(-6 * dt));

    yawRef.current?.position.set(
      player.x / PX_PER_UNIT,
      DRONE_ALTITUDE + Math.sin(sim.elapsed * 2) * 0.06,
      player.y / PX_PER_UNIT + DRONE_PARALLAX,
    );
    if (yawRef.current) yawRef.current.rotation.y = m.heading;
    if (bankRef.current) bankRef.current.rotation.z = m.bank;

    spinRotors(rotors, dt * ROTOR_RATE * (1 + sim.speedRatio));
    const glow = materials.get("EngineGlow");
    if (glow) {
      glow.emissiveIntensity = 0.9 + 1.2 * sim.speedRatio + 1.6 * sim.boost;
    }
  });

  return (
    <group ref={yawRef}>
      <group ref={bankRef} scale={DRONE_SCALE}>
        <primitive object={root} />
      </group>
      <pointLight
        position={[0, -0.6, 0]}
        color={SIGNAL}
        intensity={30}
        distance={9}
        decay={2}
      />
    </group>
  );
};

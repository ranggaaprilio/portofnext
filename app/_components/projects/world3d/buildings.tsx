"use client";

import { type Project, WORLD } from "@/app/_components/projects/data";
import { MONO_STACK } from "@/app/_components/projects/world/tuning";
import { BACKGROUND } from "@/app/_components/three/palette";
import { useStudioEnvironment } from "@/app/_components/three/studio-environment";
import { type ThreeEvent, useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { type ModelRig, PX_PER_UNIT, modelFor } from "./config";
import type { Sim } from "./sim";

/** Brightness of a building nobody has flown near yet. */
const UNSEEN_LEVEL = 0.3;
const REFLECTIONS = 0.35;
/** Emissive strength of the parts that take the project's own colour. */
const ACCENT_GLOW: Record<string, number> = { Accent: 1.8, AccentFill: 0.25 };
const RING_RADIUS = WORLD.interactRadius / PX_PER_UNIT;
const PLACEHOLDER_ACCENT = "#a1a1aa";

type BuildingMaterial = THREE.MeshStandardMaterial & {
  userData: { baseColor: THREE.Color; baseEmissive: number };
};

/**
 * Clones the model and gives it private materials, so dimming or pulsing one
 * building never bleeds into another that happens to share a file.
 */
function prepareModel(
  source: THREE.Object3D,
  accent: string,
  environment: THREE.Texture,
) {
  const root = source.clone(true);
  const materials: BuildingMaterial[] = [];
  const clones = new Map<THREE.Material, BuildingMaterial>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const original = object.material as THREE.MeshStandardMaterial;
    let material = clones.get(original);
    if (!material) {
      material = original.clone() as BuildingMaterial;
      const accentGlow = ACCENT_GLOW[material.name];
      if (accentGlow) {
        material.emissive.set(accent);
        // Large faces are painted rather than lit, so they keep their shading.
        if (material.name === "AccentFill") material.color.set(accent);
        const { r, g, b } = material.emissive;
        // Yellow is far brighter than blue at equal strength; even them out.
        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        material.emissiveIntensity = accentGlow / (0.8 + luminance);
      }
      material.envMap = environment;
      material.envMapIntensity = REFLECTIONS;
      material.userData.baseColor = material.color.clone();
      material.userData.baseEmissive = material.emissiveIntensity;
      clones.set(original, material);
      materials.push(material);
    }
    object.material = material;
  });
  return { root, materials };
}

const LABEL_HEIGHT = 0.72; // world units
const LABEL_PX = 80;

/** A street sign: the project name on a dark plate edged in its colour. */
function createLabelTexture(text: string, accent: string) {
  const font = `600 40px ${MONO_STACK}`;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + 56;
    canvas.height = LABEL_PX;
    // Resizing a canvas resets its state, so the font is set again.
    ctx.font = font;
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 8, canvas.height);
    ctx.fillStyle = "white";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 32, canvas.height / 2 + 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { texture, aspect: canvas.width / canvas.height };
}

type BuildingProps = {
  project: Project;
  sim: Sim;
  onActivate: (id: string) => void;
};

/**
 * One project in the district. States:
 *   unseen  dimmed model, faint label
 *   seen    full brightness once the drone has come within REVEAL_RADIUS
 *   active  proximity ring + scale bump while inside interact range
 */
const Building = ({ project, sim, onActivate }: BuildingProps) => {
  const config = modelFor(project.id);
  const gltf = useLoader(GLTFLoader, config.url);

  const environment = useStudioEnvironment();
  const accent = project.isPlaceholder ? PLACEHOLDER_ACCENT : project.accent;

  const { root, materials } = useMemo(
    () => prepareModel(gltf.scene, accent, environment),
    [gltf, accent, environment],
  );
  const label = useMemo(
    () => createLabelTexture(project.title, accent),
    [project.title, accent],
  );

  useEffect(
    () => () => {
      label.texture.dispose();
      for (const material of materials) material.dispose();
    },
    [label, materials],
  );

  const pulses = useRef(new Map<string, number>());
  const rig = useMemo<ModelRig>(() => {
    const nodes = new Map<string, THREE.Object3D>();
    root.traverse((object) => {
      if (object.name) nodes.set(object.name, object);
    });
    return {
      node: (name) => nodes.get(name),
      pulse: (name, factor) => pulses.current.set(name, factor),
    };
  }, [root]);

  const bumpRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.MeshBasicMaterial>(null);
  const labelRef = useRef<THREE.SpriteMaterial>(null);
  const state = useRef({ seen: 0, ring: 0, scale: 1 });

  useFrame(() => {
    const { dt, elapsed } = sim;
    const s = state.current;
    // Frame-rate independent easing; the same curve the camera uses.
    const follow = 1 - Math.exp(-8 * dt);
    const active = sim.active.has(project.id);
    s.seen += ((sim.seen.has(project.id) ? 1 : 0) - s.seen) * follow;
    s.ring += ((active ? 0.9 : 0) - s.ring) * follow;
    s.scale += ((active ? 1.08 : 1) - s.scale) * follow;

    config.animate?.(rig, elapsed, dt);
    bumpRef.current?.scale.setScalar(s.scale);

    const level = UNSEEN_LEVEL + (1 - UNSEEN_LEVEL) * s.seen;
    for (const material of materials) {
      material.color.copy(material.userData.baseColor).multiplyScalar(level);
      material.emissiveIntensity =
        material.userData.baseEmissive *
        level *
        (pulses.current.get(material.name) ?? 1);
    }
    if (ringRef.current) ringRef.current.opacity = s.ring;
    if (labelRef.current) labelRef.current.opacity = 0.5 + 0.5 * s.seen;
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onActivate(project.id);
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a three.js group, not a DOM element; the keyboard path is E on the focused world surface
    <group
      position={[
        project.world.x / PX_PER_UNIT,
        0,
        project.world.y / PX_PER_UNIT,
      ]}
      onClick={handleClick}
    >
      <group ref={bumpRef}>
        <primitive object={root} />
      </group>
      <mesh position-y={0.14} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[RING_RADIUS - 0.06, RING_RADIUS, 64]} />
        <meshBasicMaterial
          ref={ringRef}
          color={accent}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      {/* North of the model rather than above it: the camera looks down, so
          a label straight overhead would land on top of the building. */}
      <sprite
        position={[0, 1.5, -2.6]}
        scale={[LABEL_HEIGHT * label.aspect, LABEL_HEIGHT, 1]}
      >
        <spriteMaterial
          ref={labelRef}
          map={label.texture}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
};

type BuildingsProps = {
  projects: readonly Project[];
  sim: Sim;
  onActivate: (id: string) => void;
};

export const Buildings = ({ projects, sim, onActivate }: BuildingsProps) => (
  <>
    {projects.map((project) => (
      <Building
        key={project.id}
        project={project}
        sim={sim}
        onActivate={onActivate}
      />
    ))}
  </>
);

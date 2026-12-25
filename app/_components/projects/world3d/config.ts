import type * as THREE from "three";

/**
 * Scale and per-model setup for the three.js project world.
 *
 * Physics, proximity and the camera all run in world pixels (see `data.ts` WORLD
 * and `world/tuning.ts`). Only rendering converts.
 */

/** World pixels per three.js unit. At zoom 1 the view is roughly 1:1 with screen px. */
export const PX_PER_UNIT = 40;

/** The drone flies above every roof, so nothing in the district blocks it. */
export const DRONE_ALTITUDE = 3.9;
export const DRONE_SCALE = 0.5;

/** Camera looks down at the flight plane from behind the drone. */
export const CAMERA_PITCH = (58 * Math.PI) / 180;
export const CAMERA_FOV = 40;
/** Extra field of view at full boost, for a sense of rush. */
export const BOOST_FOV = 7;

/**
 * Seen from the pitched camera, something at DRONE_ALTITUDE appears this much
 * further "north" (-Z) than a point on the street plane. The drone is drawn
 * shifted south by it, so it looks like it sits over its logical position and
 * proximity matches what you see.
 */
export const DRONE_PARALLAX = DRONE_ALTITUDE / Math.tan(CAMERA_PITCH);

/** Handle a model's animate() gets: named nodes, plus emissive pulsing by material name. */
export type ModelRig = {
  node: (name: string) => THREE.Object3D | undefined;
  /** Sets a material's emissive intensity to its exported value × factor. */
  pulse: (materialName: string, factor: number) => void;
};

export type BuildingModel = {
  url: string;
  /** Height of the preview-card anchor, world units. */
  top: number;
  animate?: (rig: ModelRig, elapsed: number, dt: number) => void;
};

const wave = (t: number, speed: number) => 0.5 + 0.5 * Math.sin(t * speed);

/**
 * Keyed by project id. Node and material names come from the scripts in
 * `sculta/`; renaming one there means renaming it here. Models are built at
 * world scale, standing on y = 0 with their front towards the camera.
 */
export const BUILDING_MODELS: Record<string, BuildingModel> = {
  "aprilio-dev": {
    url: "/models/city/main-tower.glb",
    top: 3.2,
    animate: (rig, t, dt) => {
      rig.node("HoloRing")?.rotateY(dt * 0.4);
      rig.pulse("Accent", 0.8 + 0.2 * wave(t, 2));
    },
  },
  "offline-devtools": {
    url: "/models/city/workshop.glb",
    top: 2.7,
    animate: (rig, t) => {
      const swing = Math.sin(t * 0.5) * 0.5;
      for (const name of ["Crane", "CraneHook"]) {
        const part = rig.node(name);
        if (part) part.rotation.y = swing;
      }
      rig.pulse("Floodlight", 0.6 + 0.4 * wave(t, 3));
    },
  },
  leadmanager: {
    url: "/models/city/radar-tower.glb",
    top: 3.3,
    animate: (rig, t, dt) => {
      rig.node("RadarHead")?.rotateY(dt * 1.1);
      rig.node("RadarFeed")?.rotateY(dt * 1.1);
      rig.pulse("RadarLight", 0.3 + 0.7 * wave(t, 4) ** 4);
    },
  },
  "bid-ocean": {
    url: "/models/city/harbor.glb",
    top: 2.5,
    animate: (rig, t, dt) => {
      rig.node("LampBeam")?.rotateY(dt * 1.2);
      rig.pulse("Water", 0.75 + 0.25 * wave(t, 1.1));
    },
  },
  silancar: {
    url: "/models/city/patrol-hub.glb",
    top: 2.5,
    animate: (rig, t, dt) => {
      const speeds = [0.5, -0.35, 0.65];
      speeds.forEach((speed, i) => rig.node(`Orbit${i}`)?.rotateY(dt * speed));
      rig.pulse("Geofence", 0.55 + 0.45 * wave(t, 1.6));
      rig.pulse("PatrolLight", 0.3 + 0.7 * wave(t, 5));
    },
  },
  keyles: {
    url: "/models/city/vault.glb",
    top: 2.7,
    animate: (rig, t, dt) => {
      rig.node("LockRingOuter")?.rotateY(dt * 0.5);
      rig.node("LockRingInner")?.rotateY(dt * -0.8);
      const key = rig.node("Key");
      // A slow sway keeps the key's outline readable from the drone.
      if (key) key.rotation.y = Math.sin(t * 0.9) * 0.6;
    },
  },
  sirius: {
    url: "/models/city/ai-tower.glb",
    top: 3,
    animate: (rig, t, dt) => {
      rig.node("Core")?.rotateY(dt * 0.4);
      rig.node("Cage")?.rotateY(dt * -0.15);
      rig.node("AgentRing")?.rotateY(dt * 0.5);
      rig.pulse("CoreGlow", 0.8 + 0.2 * wave(t, 1.6));
    },
  },
  cmc: {
    url: "/models/city/clinic.glb",
    top: 2.2,
    animate: (rig, t) => {
      for (let i = 0; i < 5; i++) {
        const bar = rig.node(`Bar${i}`);
        if (bar) bar.scale.y = 1 + 0.12 * Math.sin(t * 1.4 + i * 1.7);
      }
      // Lub-dub: a strong beat, then a softer one, then rest.
      const phase = t % 1.2;
      const beat =
        Math.exp(-(((phase - 0.1) / 0.06) ** 2)) +
        0.6 * Math.exp(-(((phase - 0.35) / 0.06) ** 2));
      rig.pulse("HeartPulse", 0.35 + 0.65 * beat);
    },
  },
};

/** Anything without a dedicated model, placeholders included, is an unlit shell. */
export const FALLBACK_MODEL: BuildingModel = {
  url: "/models/city/empty-lot.glb",
  top: 2.2,
  animate: (rig, t) => {
    // A failing lamp: long steady spells, one dip every few seconds.
    rig.pulse("Floodlight", t % 4.3 < 0.2 ? 0.1 : 0.7);
  },
};

export const modelFor = (projectId: string): BuildingModel =>
  BUILDING_MODELS[projectId] ?? FALLBACK_MODEL;

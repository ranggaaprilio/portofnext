import type { ModelRig } from "@/app/_components/projects/world3d/config";
import type { Object3D } from "three";

/**
 * The landing set built by `sculta/*.sculta`. Node and material names come from
 * those scripts; renaming one there means renaming it here.
 */

export type LandingModel = {
  url: string;
  /** Multiplies every exported emissive, so lights clear the bloom threshold. */
  glow: number;
  /** Strength of studio reflections on metal parts. */
  reflections: number;
  animate?: (rig: ModelRig, elapsed: number, dt: number) => void;
};

export const DRONE_URL = "/models/city/drone.glb";
export const DRONE_ROTORS = [0, 1, 2, 3].map((i) => `Rotor${i}`);

/** Turns the rotors; neighbours go opposite ways, like a real quadcopter. */
export const spinRotors = (
  rotors: readonly (Object3D | undefined)[],
  angle: number,
) =>
  rotors.forEach((rotor, i) =>
    rotor?.rotateY(i === 0 || i === 3 ? angle : -angle),
  );

/** Seconds between the neon sign's hiccups, and how long each one lasts. */
const HICCUP_EVERY = 7;
const HICCUP_LENGTH = 0.18;

export const LANDING_MODELS = {
  workstation: {
    url: "/models/city/workstation.glb",
    glow: 1.25,
    reflections: 0.45,
    animate: (rig, t, dt) => {
      rig.node("FanA")?.rotateZ(dt * 5);
      rig.node("FanB")?.rotateZ(dt * 5);
      // One dip per cycle: a tired tube, well under any flash-safety limit.
      rig.pulse("SignCore", t % HICCUP_EVERY < HICCUP_LENGTH ? 0.25 : 1);
    },
  },
  aiCore: {
    url: "/models/city/ai-core.glb",
    glow: 1.3,
    reflections: 0.45,
    animate: (rig, t, dt) => {
      rig.node("Core")?.rotateY(dt * 0.4);
      rig.node("Cage")?.rotateY(dt * -0.12);
      // Tilt first, spin second: each ring turns inside its own fixed plane.
      for (const name of ["RingA", "AgentsA"]) {
        rig.node(name)?.rotation.set(0.45, t * 0.35, 0);
      }
      for (const name of ["RingB", "AgentsB"]) {
        rig.node(name)?.rotation.set(-0.55, t * -0.25, 0);
      }
      rig.pulse("CoreGlow", 0.85 + 0.15 * Math.sin(t * 1.6));
    },
  },
  kiosk: {
    url: "/models/city/kiosk.glb",
    glow: 1.25,
    reflections: 0.45,
    animate: (rig, _t, dt) => {
      rig.node("Dish")?.rotateY(dt * 0.6);
    },
  },
  serverAisle: {
    url: "/models/city/server-aisle.glb",
    glow: 1.3,
    reflections: 0.35,
    animate: (rig, t) => {
      // Slow drifts out of step with each other read as traffic, not strobing.
      rig.pulse("LedA", 0.6 + 0.4 * Math.sin(t * 2.1));
      rig.pulse("LedB", 0.6 + 0.4 * Math.sin(t * 2.9 + 2));
      rig.pulse("LedC", 0.6 + 0.4 * Math.sin(t * 1.3 + 4));
    },
  },
} satisfies Record<string, LandingModel>;

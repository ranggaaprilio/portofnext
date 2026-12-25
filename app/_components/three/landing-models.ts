import type { ModelRig } from "@/app/_components/projects/world3d/config";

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
} satisfies Record<string, LandingModel>;

"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import CityProp from "./city-prop";
import { LANDING_MODELS } from "./landing-models";
import { GLITCH, SIGNAL } from "./palette";
import { createScreen, drawCode, fileLength } from "./screen";
import type { Vec3 } from "./waypoints";

/** Characters typed per second, and how long a finished file stays up. */
const TYPE_RATE = 26;
const HOLD_SECONDS = 4;

const MAIN_FILE = [
  "// night-shift.ts",
  "import { coffee } from './kitchen';",
  "",
  "async function ship(idea: Idea) {",
  "  const plan = await think(idea);",
  "  const app = build(plan);",
  "  while (app.hasBugs()) {",
  "    await coffee();",
  "    app.fix();",
  "  }",
  "  return deploy(app);",
  "}",
];
const LOG_FILE = [
  "$ pnpm build",
  "compiled ok",
  "types ok",
  "lint ok",
  "",
  "$ git push",
  "main -> main",
];
const STATS_FILE = [
  "$ top",
  "node    12%",
  "go       4%",
  "postgres 9%",
  "redis    1%",
  "",
  "load 0.42",
];

/** The programmer's desk, with code typing itself on the main monitor. */
const Workstation = ({
  position,
  rotationY,
  scale,
}: {
  position: Vec3;
  rotationY: number;
  scale: number;
}) => {
  const screens = useMemo(() => {
    const main = createScreen(740, 401);
    const left = createScreen(330, 240);
    const right = createScreen(330, 240);
    if (left.ctx) drawCode(left.ctx, LOG_FILE);
    if (right.ctx) drawCode(right.ctx, STATS_FILE);
    return { main, left, right };
  }, []);

  useEffect(
    () => () => {
      for (const screen of Object.values(screens)) screen.dispose();
    },
    [screens],
  );

  const drawn = useRef(-1);
  useFrame(({ clock, camera }) => {
    // Past the hero nobody sees the screen, so stop repainting it.
    if (camera.position.z < position[2]) return;
    const total = fileLength(MAIN_FILE);
    const cycle = total + HOLD_SECONDS * TYPE_RATE;
    const typed = Math.min(
      Math.floor((clock.elapsedTime * TYPE_RATE) % cycle),
      total,
    );
    if (typed === drawn.current || !screens.main.ctx) return;
    drawn.current = typed;
    drawCode(screens.main.ctx, MAIN_FILE, typed);
    screens.main.map.needsUpdate = true;
  });

  return (
    <group position={position} rotation-y={rotationY} scale={scale}>
      <CityProp config={LANDING_MODELS.workstation} />
      <mesh position={[0, 2.42, -0.38]} material={screens.main.material}>
        <planeGeometry args={[2.14, 1.16]} />
      </mesh>
      <mesh
        position={[-1.84, 2.3, -0.155]}
        rotation-y={(24 * Math.PI) / 180}
        material={screens.left.material}
      >
        <planeGeometry args={[1.28, 0.88]} />
      </mesh>
      <mesh
        position={[1.84, 2.3, -0.155]}
        rotation-y={(-24 * Math.PI) / 180}
        material={screens.right.material}
      >
        <planeGeometry args={[1.28, 0.88]} />
      </mesh>
      <pointLight
        position={[0, 2.4, 0.7]}
        color={SIGNAL}
        intensity={22}
        distance={8}
      />
      <pointLight
        position={[-0.5, 4, 2.2]}
        color={GLITCH}
        intensity={40}
        distance={11}
      />
    </group>
  );
};

export default Workstation;

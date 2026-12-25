"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import CityProp from "./city-prop";
import { LANDING_MODELS } from "./landing-models";
import { BRAND, GLITCH, SIGNAL } from "./palette";
import type { Vec3 } from "./waypoints";

const COLUMNS = 34;
const LINE_HEIGHT = 30;
const PADDING = 24;
/** Characters typed per second, and how long a finished file stays up. */
const TYPE_RATE = 26;
const HOLD_SECONDS = 4;

const SCREEN_COLOR = "hsl(220, 60%, 7%)";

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

const KEYWORDS = /\b(import|from|async|function|const|await|while|return)\b/g;

/** Draws `typed` characters of a file with minimal syntax colouring. */
function drawCode(
  ctx: CanvasRenderingContext2D,
  lines: readonly string[],
  typed: number,
) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = SCREEN_COLOR;
  ctx.fillRect(0, 0, width, height);
  ctx.font = "22px ui-monospace, monospace";
  ctx.textBaseline = "top";
  const advance = ctx.measureText("0").width;
  let left = typed;
  for (let row = 0; row < lines.length && left > 0; row++) {
    const text = lines[row].slice(0, left);
    left -= lines[row].length + 1;
    const top = PADDING + row * LINE_HEIGHT;
    const isAccent = text.startsWith("//") || text.startsWith("$");
    ctx.fillStyle = isAccent ? BRAND : SIGNAL;
    ctx.fillText(text, PADDING, top);
    for (const match of Array.from(text.matchAll(KEYWORDS))) {
      const x = PADDING + (match.index ?? 0) * advance;
      ctx.fillStyle = SCREEN_COLOR;
      ctx.fillRect(x, top, match[0].length * advance, LINE_HEIGHT - 4);
      ctx.fillStyle = GLITCH;
      ctx.fillText(match[0], x, top);
    }
    if (left <= 0) {
      ctx.fillStyle = BRAND;
      ctx.fillRect(PADDING + text.length * advance + 2, top, advance, 22);
    }
  }
}

function createScreen(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map,
    color: new THREE.Color("white").multiplyScalar(1.5),
  });
  return { ctx, map, material };
}

const fileLength = (lines: readonly string[]) => lines.join("\n").length + 1;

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
    const main = createScreen(COLUMNS * 14 + PADDING * 2, 288 + 116);
    const left = createScreen(330, 240);
    const right = createScreen(330, 240);
    if (left.ctx) drawCode(left.ctx, LOG_FILE, fileLength(LOG_FILE));
    if (right.ctx) drawCode(right.ctx, STATS_FILE, fileLength(STATS_FILE));
    return { main, left, right };
  }, []);

  useEffect(
    () => () => {
      for (const screen of Object.values(screens)) {
        screen.map.dispose();
        screen.material.dispose();
      }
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

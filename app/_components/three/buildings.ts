import * as THREE from "three";
import { BRAND, GLITCH, SIGNAL } from "./palette";

/** World units covered by one repeat of the window texture on the landing street. */
const WINDOW_TILE = 8;
const WINDOW_GRID = 16;

/** Deterministic, so the city is the same on every visit. */
export const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

/** A tileable block of dark windows with a few lit ones. */
export function createWindowTexture(): THREE.CanvasTexture {
  const size = 256;
  const cell = size / WINDOW_GRID;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const random = createRandom(11);
    // Mostly cool office light; the accents stay rare so signs stand out.
    const lit = [...Array(9).fill(SIGNAL), "white", "white", BRAND, GLITCH];
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < WINDOW_GRID; row++) {
      // Whole floors stay dark or busy, which reads as offices, not noise.
      const busy = random() < 0.3 ? 0.45 : 0.05;
      for (let column = 0; column < WINDOW_GRID; column++) {
        if (random() > busy) continue;
        ctx.globalAlpha = 0.12 + random() * 0.4;
        ctx.fillStyle = lit[Math.floor(random() * lit.length)];
        ctx.fillRect(column * cell + 3, row * cell + 5, cell - 6, cell - 10);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/**
 * A box standing on `base`, with UVs in world units so windows never stretch.
 * Roofs sample one dark texel.
 */
export function buildingGeometry(
  [x, z]: [number, number],
  [width, height, depth]: [number, number, number],
  base: number,
  tile = WINDOW_TILE,
): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  geometry.translate(x, base + height / 2, z);
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(normal.getY(i)) > 0.5) {
      uv.setXY(i, 0, 0);
      continue;
    }
    const along =
      Math.abs(normal.getX(i)) > 0.5 ? position.getZ(i) : position.getX(i);
    uv.setXY(i, along / tile, position.getY(i) / tile);
  }
  return geometry;
}

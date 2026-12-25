import * as THREE from "three";
import { BRAND, GLITCH, SIGNAL } from "./palette";

const LINE_HEIGHT = 30;
const PADDING = 24;
const SCREEN_COLOR = "hsl(220, 60%, 7%)";
const KEYWORDS = /\b(import|from|async|function|const|await|while|return)\b/g;

/** Characters in a file, counting the line breaks; what `typed` runs up to. */
export const fileLength = (lines: readonly string[]) =>
  lines.join("\n").length + 1;

/** Draws the first `typed` characters of a file with minimal syntax colouring. */
export function drawCode(
  ctx: CanvasRenderingContext2D,
  lines: readonly string[],
  typed = fileLength(lines),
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
    for (const match of isAccent ? [] : Array.from(text.matchAll(KEYWORDS))) {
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

/** A canvas-backed monitor surface, bright enough to read as a light source. */
export function createScreen(width: number, height: number) {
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
  const dispose = () => {
    map.dispose();
    material.dispose();
  };
  return { ctx, map, material, dispose };
}

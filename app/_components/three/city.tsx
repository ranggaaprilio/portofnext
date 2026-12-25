"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BACKGROUND, BRAND, GLITCH, SIGNAL } from "./palette";

/** Street level. The camera flies well above it, near y = 0. */
export const STREET_Y = -7;
const Z_START = 4;
const Z_END = -140;
/** Half-width of the street, kept clear for the page text. */
const STREET_HALF_WIDTH = 13;
/** World units covered by one repeat of the window texture. */
const WINDOW_TILE = 8;
const WINDOW_GRID = 16;

/** Deterministic, so the skyline is the same on every visit. */
const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

/** A tileable block of dark windows with a few lit ones. */
function createWindowTexture(): THREE.CanvasTexture {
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

/** A box standing on the street, with UVs in world units so windows never stretch. */
function buildingGeometry(
  [x, z]: [number, number],
  [width, height, depth]: [number, number, number],
  base = STREET_Y,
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
    uv.setXY(i, along / WINDOW_TILE, position.getY(i) / WINDOW_TILE);
  }
  return geometry;
}

type Sign = {
  text: string;
  color: string;
  position: [number, number, number];
  height: number;
};

/** Vertical neon on the facades. Decoration: nothing here is page content. */
const SIGNS: readonly Sign[] = [
  { text: "sudo", color: GLITCH, position: [-12.6, 3.5, -17], height: 7 },
  { text: "::1", color: BRAND, position: [12.6, 6, -12], height: 5 },
  { text: "404", color: SIGNAL, position: [-12.6, 4, -38], height: 6 },
  { text: "git push", color: GLITCH, position: [12.6, 4, -54], height: 9 },
  { text: "chmod", color: BRAND, position: [-12.6, 5, -64], height: 7 },
  { text: ":3000", color: SIGNAL, position: [12.6, 3, -78], height: 7 },
  { text: "async", color: GLITCH, position: [-12.6, 4, -92], height: 7 },
];

function createSignTexture({ text, color }: Sign): THREE.CanvasTexture {
  const cell = 64;
  const canvas = document.createElement("canvas");
  canvas.width = cell + 32;
  canvas.height = text.length * cell + 32;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
    ctx.fillStyle = color;
    ctx.font = `bold ${cell * 0.85}px ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    Array.from(text).forEach((char, i) =>
      ctx.fillText(char, canvas.width / 2, 16 + (i + 0.5) * cell),
    );
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The street the camera flies down: two rows of towers merged into one draw
 * call, neon signs, and wet asphalt. The reflection is the same city drawn
 * upside down under a translucent road, far cheaper than a real mirror.
 */
const City = ({
  rooftop,
  reflections,
}: {
  /** Where the hero's building stands: x, z and the height of its roof. */
  rooftop: { x: number; z: number; y: number; width: number; depth: number };
  reflections: boolean;
}) => {
  const { x, z, y, width, depth } = rooftop;

  const { geometry, material, windows } = useMemo(() => {
    const random = createRandom(2077);
    const boxes = [buildingGeometry([x, z], [width, y - STREET_Y, depth])];
    for (const side of [-1, 1]) {
      let cursor = Z_START;
      while (cursor > Z_END) {
        const d = 6 + random() * 7;
        const w = 8 + random() * 8;
        const h = 9 + random() * 17;
        const setback = random() * 3;
        const cx = side * (STREET_HALF_WIDTH + setback + w / 2);
        const cz = cursor - d / 2;
        boxes.push(buildingGeometry([cx, cz], [w, h, d]));
        // A narrower top storey breaks up the skyline.
        if (random() > 0.4) {
          boxes.push(
            buildingGeometry(
              [cx, cz],
              [w * 0.55, 3 + random() * 6, d * 0.6],
              STREET_Y + h,
            ),
          );
        }
        cursor -= d + 0.8 + random() * 2;
      }
    }
    const geometry = mergeGeometries(boxes);
    for (const box of boxes) box.dispose();
    const windows = createWindowTexture();
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color("hsl(230, 28%, 16%)"),
      roughness: 0.7,
      metalness: 0.3,
      emissive: new THREE.Color("white"),
      emissiveMap: windows,
      emissiveIntensity: 0.6,
    });
    return { geometry, material, windows };
  }, [x, z, y, width, depth]);

  const signs = useMemo(
    () =>
      SIGNS.map((sign) => {
        const map = createSignTexture(sign);
        const image = map.image as HTMLCanvasElement;
        return {
          ...sign,
          width: (sign.height * image.width) / image.height,
          material: new THREE.MeshBasicMaterial({
            map,
            // Over 1.0 so the tubes clear the bloom threshold.
            color: new THREE.Color("white").multiplyScalar(1.5),
            side: THREE.DoubleSide,
          }),
        };
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      windows.dispose();
    },
    [geometry, material, windows],
  );
  useEffect(
    () => () => {
      for (const sign of signs) {
        sign.material.map?.dispose();
        sign.material.dispose();
      }
    },
    [signs],
  );

  const block = (
    <>
      <mesh geometry={geometry} material={material} />
      {signs.map((sign) => (
        <mesh
          key={sign.text}
          position={sign.position}
          rotation-y={sign.position[0] < 0 ? 0.5 : -0.5}
          material={sign.material}
        >
          <planeGeometry args={[sign.width, sign.height]} />
        </mesh>
      ))}
    </>
  );

  return (
    <>
      {block}
      {reflections && (
        <group position-y={STREET_Y * 2} scale-y={-1}>
          {block}
        </group>
      )}
      <mesh
        position={[0, STREET_Y, (Z_START + Z_END) / 2]}
        rotation-x={-Math.PI / 2}
      >
        <planeGeometry args={[120, Z_START - Z_END + 40]} />
        <meshStandardMaterial
          color="hsl(230, 35%, 7%)"
          roughness={0.5}
          transparent={reflections}
          opacity={reflections ? 0.78 : 1}
        />
      </mesh>
    </>
  );
};

export default City;

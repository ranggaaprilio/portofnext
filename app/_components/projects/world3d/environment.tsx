"use client";

import { type Project, WORLD } from "@/app/_components/projects/data";
import {
  buildingGeometry,
  createRandom,
  createWindowTexture,
} from "@/app/_components/three/buildings";
import { BRAND, GLITCH, SIGNAL } from "@/app/_components/three/palette";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PX_PER_UNIT } from "./config";

/** One city block, in world units. Projects in `data.ts` stand on block centres. */
const CELL = (WORLD.gridSize * 2) / PX_PER_UNIT;
/** Built-up part of a block; the rest is street. */
const PLOT = 3.3;
/** Blocks drawn past the playable area, so its edge is never bare. */
const MARGIN = 5;
const COLUMNS = WORLD.width / PX_PER_UNIT / CELL;
const ROWS = WORLD.height / PX_PER_UNIT / CELL;
const GROUND_WIDTH = (COLUMNS + MARGIN * 2) * CELL;
const GROUND_DEPTH = (ROWS + MARGIN * 2) * CELL;

/** Filler stays well under the drone, and lower still beside a project. */
const FILLER_MAX = 2.3;
const FILLER_NEAR_PROJECT = 0.95;
/** World units per repeat of the window texture: small windows, distant city. */
const WINDOW_TILE = 3;

const CAR_COUNT = 110;

export const Lights = () => (
  <>
    <hemisphereLight args={["#a9bcff", "#1a1030", 1.1]} />
    <directionalLight position={[-20, 40, 24]} intensity={2} color="#cfe6ff" />
    <directionalLight position={[30, 14, -30]} intensity={1} color={GLITCH} />
  </>
);

/** One block of street grid: pavement in the middle, half a road on every side. */
function createStreetTexture(): THREE.CanvasTexture {
  const size = 256;
  const inset = ((CELL - PLOT) / 2 / CELL) * size;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "hsl(230, 35%, 9%)";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "hsl(230, 26%, 15%)";
    ctx.fillRect(inset, inset, size - inset * 2, size - inset * 2);
    ctx.strokeStyle = "hsl(210, 45%, 30%)";
    ctx.lineWidth = 2;
    ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);
    // Lane dashes straddle the tile edge, so each neighbour draws half.
    ctx.fillStyle = "hsl(200, 50%, 38%)";
    for (let i = 0; i < 8; i++) {
      const start = (i + 0.25) * (size / 8);
      for (const edge of [0, size - 1]) {
        ctx.fillRect(start, edge, size / 16, 1);
        ctx.fillRect(edge, start, 1, size / 16);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(GROUND_WIDTH / CELL, GROUND_DEPTH / CELL);
  texture.anisotropy = 8;
  return texture;
}

export const Streets = () => {
  const texture = useMemo(createStreetTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh rotation-x={-Math.PI / 2}>
      <planeGeometry args={[GROUND_WIDTH, GROUND_DEPTH]} />
      <meshStandardMaterial map={texture} roughness={0.6} metalness={0.2} />
    </mesh>
  );
};

/** Flat vertex colour over a whole geometry, so merged parts can differ. */
function paint(geometry: THREE.BufferGeometry, color: THREE.Color) {
  const { count } = geometry.getAttribute("position");
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/** Neon outline of a roof: four thin bars sharing one flat colour. */
function roofTrim(
  [x, z]: [number, number],
  [width, depth]: [number, number],
  y: number,
  color: THREE.Color,
): THREE.BufferGeometry[] {
  const bar = 0.05;
  const sides: [number, number, number, number][] = [
    [x, z - depth / 2, width, bar],
    [x, z + depth / 2, width, bar],
    [x - width / 2, z, bar, depth],
    [x + width / 2, z, bar, depth],
  ];
  return sides.map(([cx, cz, w, d]) => {
    const geometry = new THREE.BoxGeometry(w, bar, d);
    geometry.translate(cx, y, cz);
    return paint(geometry, color);
  });
}

/**
 * The anonymous city between the projects. Every tower is merged into one mesh
 * and every roof trim into another, so the whole skyline is two draw calls.
 */
export const CityBlocks = ({ projects }: { projects: readonly Project[] }) => {
  const { towers, trims, material, windows } = useMemo(() => {
    const random = createRandom(4077);
    const wall = new THREE.Color("hsl(230, 26%, 22%)");
    // Paler than the roof it stands on, or only its shadowed side would show.
    const plant = new THREE.Color("hsl(225, 24%, 34%)");
    const towers: THREE.BufferGeometry[] = [];
    const trims: THREE.BufferGeometry[] = [];
    const neon = [SIGNAL, GLITCH, BRAND, SIGNAL].map((value) =>
      new THREE.Color(value).multiplyScalar(0.55),
    );
    const add = (
      at: [number, number],
      [width, height, depth]: [number, number, number],
      color: THREE.Color,
      base = 0,
    ) =>
      towers.push(
        paint(
          buildingGeometry(at, [width, height, depth], base, WINDOW_TILE),
          color,
        ),
      );

    for (let row = -MARGIN; row < ROWS + MARGIN; row++) {
      for (let column = -MARGIN; column < COLUMNS + MARGIN; column++) {
        const x = (column + 0.5 - COLUMNS / 2) * CELL;
        const z = (row + 0.5 - ROWS / 2) * CELL;
        // Blocks between here and the closest project; 0 is the project itself.
        const steps = Math.min(
          ...projects.map(({ world }) =>
            Math.max(
              Math.abs(world.x / PX_PER_UNIT - x),
              Math.abs(world.y / PX_PER_UNIT - z),
            ),
          ),
        );
        if (steps < CELL / 2) continue;
        const inside =
          row >= 0 && row < ROWS && column >= 0 && column < COLUMNS;
        // An open square now and then keeps the grid from reading as a carpet.
        if (inside && random() < 0.1) continue;
        const limit =
          steps < CELL * 1.5
            ? FILLER_NEAR_PROJECT
            : inside
              ? FILLER_MAX
              : FILLER_MAX * 1.6;

        // Each block is split in halves or quarters with an alley between.
        const nx = random() < 0.6 ? 2 : 1;
        const nz = random() < 0.6 ? 2 : 1;
        const width = PLOT / nx - 0.2;
        const depth = PLOT / nz - 0.2;
        for (let i = 0; i < nx; i++) {
          for (let j = 0; j < nz; j++) {
            const cx = x + (i + 0.5 - nx / 2) * (PLOT / nx);
            const cz = z + (j + 0.5 - nz / 2) * (PLOT / nz);
            const height = limit * (0.35 + random() * 0.65);
            add([cx, cz], [width, height, depth], wall);
            // Plant rooms and stacked storeys: from above, the roof is the view.
            const units = 1 + Math.floor(random() * 2);
            for (let unit = 0; unit < units; unit++) {
              add(
                [
                  cx + (random() - 0.5) * width * 0.5,
                  cz + (random() - 0.5) * depth * 0.5,
                ],
                [
                  width * (0.15 + random() * 0.25),
                  0.08 + random() * 0.22,
                  depth * (0.15 + random() * 0.25),
                ],
                plant,
                height,
              );
            }
            if (random() < 0.08) {
              const color = neon[Math.floor(random() * neon.length)];
              trims.push(...roofTrim([cx, cz], [width, depth], height, color));
            }
          }
        }
      }
    }

    const merged = {
      towers: mergeGeometries(towers),
      trims: mergeGeometries(trims),
    };
    for (const geometry of [...towers, ...trims]) geometry.dispose();
    const windows = createWindowTexture();
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.75,
      metalness: 0.2,
      emissive: "white",
      emissiveMap: windows,
      emissiveIntensity: 1.1,
    });
    return { ...merged, material, windows };
  }, [projects]);

  useEffect(
    () => () => {
      towers.dispose();
      trims.dispose();
      material.dispose();
      windows.dispose();
    },
    [towers, trims, material, windows],
  );

  return (
    <>
      <mesh geometry={towers} material={material} />
      <mesh geometry={trims}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
    </>
  );
};

type Car = {
  alongX: boolean;
  /** Fixed coordinate of the lane, across the direction of travel. */
  lane: number;
  offset: number;
  speed: number;
};

/** Light streaks on the streets: one colour each way, like head and tail lights. */
export const Traffic = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const cars = useMemo(() => {
    const random = createRandom(88);
    return Array.from({ length: CAR_COUNT }, (): Car => {
      const alongX = random() < 0.5;
      const direction = random() < 0.5 ? 1 : -1;
      const lines = (alongX ? ROWS : COLUMNS) + 1;
      const street = Math.floor(random() * lines) - (lines - 1) / 2;
      return {
        alongX,
        lane: street * CELL + direction * 0.16,
        offset: random(),
        speed: direction * (1.2 + random() * 1.6),
      };
    });
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const forward = new THREE.Color(SIGNAL).lerp(new THREE.Color("white"), 0.5);
    const backward = new THREE.Color(GLITCH);
    cars.forEach((car, i) =>
      mesh.setColorAt(i, car.speed > 0 ? forward : backward),
    );
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [cars]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    cars.forEach((car, i) => {
      const length = car.alongX ? GROUND_WIDTH : GROUND_DEPTH;
      const travelled = car.offset * length + clock.elapsedTime * car.speed;
      const along = THREE.MathUtils.euclideanModulo(travelled, length);
      const position = along - length / 2;
      dummy.position.set(
        car.alongX ? position : car.lane,
        0.06,
        car.alongX ? car.lane : position,
      );
      dummy.rotation.y = car.alongX ? 0 : Math.PI / 2;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, CAR_COUNT]}
      frustumCulled={false}
    >
      <boxGeometry args={[0.42, 0.05, 0.08]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
};

/** Outline of the playable district, just above the streets. */
export const Bounds = () => {
  const points = useMemo(() => {
    const x = WORLD.width / 2 / PX_PER_UNIT;
    const z = WORLD.height / 2 / PX_PER_UNIT;
    return new Float32Array([-x, 0, -z, x, 0, -z, x, 0, z, -x, 0, z]);
  }, []);

  return (
    <lineLoop position-y={0.05}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={SIGNAL} transparent opacity={0.5} />
    </lineLoop>
  );
};

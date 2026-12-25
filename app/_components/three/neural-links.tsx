"use client";

import type { NormalizedMouse } from "@/hooks/use-mouse-position";
import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SIGNAL } from "./palette";

/** Nodes scattered in front of the Skills pose, where they read as a dependency graph. */
const NODE_COUNT = 80;
const SPREAD: Record<"x" | "y", number> = { x: 9, y: 5 };
const DEPTH: [number, number] = [-86, -77];
/** Two nodes closer than this (world units) are allowed to link. */
const LINK_DISTANCE = 3.2;
/** Nodes light up within this distance of the pointer, in aspect-corrected NDC. */
const CURSOR_RADIUS = 0.35;
/** Resting brightness of an unlit node. */
const NODE_IDLE = 0.15;
const NODE_COLOR = new THREE.Color(SIGNAL);
/** Camera z at which the layer is fully hidden / fully shown: Skills pose only. */
const FADE_Z: [number, number] = [-58, -66];

const randomIn = (min: number, max: number) =>
  min + Math.random() * (max - min);

/**
 * The Skills section's network: a sparse field of signal-coloured
 * nodes that link up into a network around the pointer. Pairs are fixed at
 * mount, so each frame only weighs nodes and rewrites one line buffer.
 */
const NeuralLinks = ({ mouse }: { mouse: RefObject<NormalizedMouse> }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const linesRef = useRef<THREE.LineSegments>(null);

  const scene = useMemo(() => {
    const nodes = Array.from(
      { length: NODE_COUNT },
      () =>
        new THREE.Vector3(
          randomIn(-SPREAD.x, SPREAD.x),
          randomIn(-SPREAD.y, SPREAD.y),
          randomIn(DEPTH[0], DEPTH[1]),
        ),
    );

    const pairs: Array<[number, number]> = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      for (let j = i + 1; j < NODE_COUNT; j++) {
        if (nodes[i].distanceTo(nodes[j]) < LINK_DISTANCE) pairs.push([i, j]);
      }
    }

    const pointGeometry = new THREE.BufferGeometry().setFromPoints(nodes);
    pointGeometry.setAttribute(
      "color",
      new THREE.BufferAttribute(new Float32Array(NODE_COUNT * 3), 3),
    );

    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(pairs.length * 6), 3),
    );
    lineGeometry.setAttribute(
      "color",
      new THREE.BufferAttribute(new Float32Array(pairs.length * 6), 3),
    );
    lineGeometry.setDrawRange(0, 0);

    const shared = {
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    };
    return {
      nodes,
      pairs,
      projected: nodes.map(() => new THREE.Vector3()),
      weights: new Float32Array(NODE_COUNT),
      pointGeometry,
      lineGeometry,
      pointMaterial: new THREE.PointsMaterial({ ...shared, size: 0.08 }),
      lineMaterial: new THREE.LineBasicMaterial(shared),
    };
  }, []);

  useEffect(
    () => () => {
      scene.pointGeometry.dispose();
      scene.lineGeometry.dispose();
      scene.pointMaterial.dispose();
      scene.lineMaterial.dispose();
    },
    [scene],
  );

  useFrame(({ camera, size }) => {
    const points = pointsRef.current;
    const lines = linesRef.current;
    if (!points || !lines) return;

    const fade = THREE.MathUtils.clamp(
      (camera.position.z - FADE_Z[0]) / (FADE_Z[1] - FADE_Z[0]),
      0,
      1,
    );
    points.visible = fade > 0;
    lines.visible = fade > 0;
    if (fade === 0) return;

    const { nodes, pairs, projected, weights } = scene;
    const pointer = mouse.current ?? { x: 0, y: 0 };
    const aspect = size.width / size.height;
    const pointColors = scene.pointGeometry.getAttribute(
      "color",
    ) as THREE.BufferAttribute;

    for (let i = 0; i < NODE_COUNT; i++) {
      const p = projected[i].copy(nodes[i]).project(camera);
      const distance = Math.hypot((p.x - pointer.x) * aspect, p.y - pointer.y);
      weights[i] =
        p.z > 1 ? 0 : THREE.MathUtils.clamp(1 - distance / CURSOR_RADIUS, 0, 1);
      const brightness = (NODE_IDLE + (1 - NODE_IDLE) * weights[i]) * fade;
      pointColors.setXYZ(
        i,
        NODE_COLOR.r * brightness,
        NODE_COLOR.g * brightness,
        NODE_COLOR.b * brightness,
      );
    }
    pointColors.needsUpdate = true;

    const linePositions = scene.lineGeometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    const lineColors = scene.lineGeometry.getAttribute(
      "color",
    ) as THREE.BufferAttribute;
    let vertex = 0;
    for (const [i, j] of pairs) {
      const strength = Math.min(weights[i], weights[j]) * fade;
      if (strength <= 0) continue;
      for (const index of [i, j]) {
        const node = nodes[index];
        linePositions.setXYZ(vertex, node.x, node.y, node.z);
        lineColors.setXYZ(
          vertex,
          NODE_COLOR.r * strength,
          NODE_COLOR.g * strength,
          NODE_COLOR.b * strength,
        );
        vertex++;
      }
    }
    linePositions.needsUpdate = true;
    lineColors.needsUpdate = true;
    scene.lineGeometry.setDrawRange(0, vertex);
  });

  return (
    <>
      <points
        ref={pointsRef}
        geometry={scene.pointGeometry}
        material={scene.pointMaterial}
        frustumCulled={false}
      />
      <lineSegments
        ref={linesRef}
        geometry={scene.lineGeometry}
        material={scene.lineMaterial}
        frustumCulled={false}
      />
    </>
  );
};

export default NeuralLinks;

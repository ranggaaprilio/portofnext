"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SIGNAL } from "./palette";

const COUNT = 1100;
/** Drops live in a box this big that follows the camera and wraps around it. */
const BOX = new THREE.Vector3(36, 24, 36);
const SPEED = 17; // units per second
const LENGTH = 0.5;

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uBox;
  attribute float aTail;
  attribute float aSpeed;
  varying float vAlpha;
  void main() {
    vec3 fallen = position - vec3(0.0, uTime * aSpeed, 0.0);
    // Wrapped in world space, so flying through the rain gives real parallax.
    vec3 local = mod(fallen - cameraPosition, uBox) - uBox * 0.5;
    local.y += aTail;
    vec4 view = viewMatrix * vec4(cameraPosition + local, 1.0);
    vAlpha = (1.0 - smoothstep(6.0, 18.0, -view.z)) * smoothstep(0.5, 3.0, -view.z);
    gl_Position = projectionMatrix * view;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(uColor, vAlpha * 0.32);
  }
`;

/** Neon-lit rain, animated entirely on the GPU. `density` scales the count. */
const Rain = ({ density = 1 }: { density?: number }) => {
  const { geometry, material } = useMemo(() => {
    const count = Math.round(COUNT * density);
    const positions = new Float32Array(count * 6);
    const tails = new Float32Array(count * 2);
    const speeds = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const drop = [
        Math.random() * BOX.x,
        Math.random() * BOX.y,
        Math.random() * BOX.z,
      ];
      positions.set([...drop, ...drop], i * 6);
      tails.set([0, LENGTH], i * 2);
      const speed = SPEED * (0.8 + Math.random() * 0.4);
      speeds.set([speed, speed], i * 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aTail", new THREE.BufferAttribute(tails, 1));
    geometry.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uBox: { value: BOX },
        uColor: {
          value: new THREE.Color(SIGNAL).lerp(new THREE.Color("white"), 0.6),
        },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry, material };
  }, [density]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <lineSegments
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  );
};

export default Rain;

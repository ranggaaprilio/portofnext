"use client";

import type { ModelRig } from "@/app/_components/projects/world3d/config";
import { useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { LandingModel } from "./landing-models";
import { useStudioEnvironment } from "./studio-environment";

type PropMaterial = THREE.MeshStandardMaterial & {
  userData: { baseEmissive: number };
};

/** One of the landing models as set dressing, animated by its config. */
const CityProp = ({ config }: { config: LandingModel }) => {
  const gltf = useLoader(GLTFLoader, config.url);
  const environment = useStudioEnvironment();

  const { root, materials } = useMemo(() => {
    const root = gltf.scene.clone(true);
    const materials = new Map<string, PropMaterial>();
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const original = object.material as THREE.MeshStandardMaterial;
      let material = materials.get(original.name);
      if (!material) {
        material = original.clone() as PropMaterial;
        material.emissiveIntensity *= config.glow;
        material.userData.baseEmissive = material.emissiveIntensity;
        material.envMap = environment;
        material.envMapIntensity = config.reflections;
        materials.set(original.name, material);
      }
      object.material = material;
    });
    return { root, materials };
  }, [gltf, environment, config]);

  useEffect(
    () => () => {
      for (const material of Array.from(materials.values())) {
        material.dispose();
      }
    },
    [materials],
  );

  const rig = useMemo<ModelRig>(() => {
    const nodes = new Map<string, THREE.Object3D>();
    root.traverse((object) => {
      if (object.name) nodes.set(object.name, object);
    });
    return {
      node: (name) => nodes.get(name),
      pulse: (name, factor) => {
        const material = materials.get(name);
        if (material) {
          material.emissiveIntensity = material.userData.baseEmissive * factor;
        }
      },
    };
  }, [root, materials]);

  useFrame(({ clock }, delta) => {
    config.animate?.(rig, clock.elapsedTime, delta);
  });

  return <primitive object={root} />;
};

export default CityProp;

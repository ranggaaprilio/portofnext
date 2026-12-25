"use client";

import { useEffect, useMemo } from "react";
import CityProp from "./city-prop";
import { LANDING_MODELS } from "./landing-models";
import { createScreen, drawCode } from "./screen";
import type { Vec3 } from "./waypoints";

const WHOAMI = [
  "$ whoami",
  "rangga aprilio utama",
  "",
  "$ cat role.txt",
  "fullstack developer",
  "",
  "$ echo $STATUS",
  "available for work",
];

/** Street terminal beside the About section. It only repeats what the page says. */
const Kiosk = ({
  position,
  rotationY,
  scale,
}: {
  position: Vec3;
  rotationY: number;
  scale: number;
}) => {
  const screen = useMemo(() => {
    const screen = createScreen(500, 284);
    if (screen.ctx) drawCode(screen.ctx, WHOAMI);
    return screen;
  }, []);
  useEffect(() => screen.dispose, [screen]);

  return (
    <group position={position} rotation-y={rotationY} scale={scale}>
      <CityProp config={LANDING_MODELS.kiosk} />
      <mesh position={[0, 0, 0.37]} material={screen.material}>
        <planeGeometry args={[4.4, 2.5]} />
      </mesh>
    </group>
  );
};

export default Kiosk;

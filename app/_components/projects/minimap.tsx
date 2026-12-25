"use client";

import { PROJECTS, WORLD } from "@/app/_components/projects/data";
import { forwardRef, useImperativeHandle, useRef } from "react";

/**
 * Street map for the HUD. Buildings stay dim until the drone has seen them,
 * so the map fills in as you explore rather than handing you the answer.
 *
 * The player dot moves through an imperative handle rather than props: the
 * world writes to it 60 times a second, and routing that through React state
 * would re-render the whole projects section on every frame.
 */

export type MinimapHandle = { setPlayer: (x: number, y: number) => void };

const WIDTH = 148;
const HEIGHT = Math.round((WIDTH * WORLD.height) / WORLD.width);

/** One line per street, on the same block grid the 3D district uses. */
const BLOCK = WORLD.gridSize * 2;
const lines = (span: number, size: number) =>
  Array.from(
    { length: Math.ceil(span / BLOCK) },
    (_, i) => ((i * BLOCK - span / 2) * size) / span,
  );
const STREETS = [
  ...lines(WORLD.width, WIDTH).map((x) => `M${x} ${-HEIGHT / 2}V${HEIGHT / 2}`),
  ...lines(WORLD.height, HEIGHT).map((y) => `M${-WIDTH / 2} ${y}H${WIDTH / 2}`),
].join("");

type MinimapProps = { seen: ReadonlySet<string> };

const Minimap = forwardRef<MinimapHandle, MinimapProps>(({ seen }, ref) => {
  const dotRef = useRef<SVGGElement>(null);

  useImperativeHandle(ref, () => ({
    setPlayer: (x, y) => {
      const dot = dotRef.current;
      if (!dot) return;
      dot.style.transform = `translate(${(x * WIDTH) / WORLD.width}px, ${
        (y * HEIGHT) / WORLD.height
      }px)`;
    },
  }));

  return (
    <svg
      // World space maps straight onto the viewBox, so a building's coordinates
      // need nothing but a scale factor.
      viewBox={`${-WIDTH / 2} ${-HEIGHT / 2} ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      aria-hidden="true"
      className="border border-border bg-background/85"
    >
      <title>District map</title>
      <path d={STREETS} stroke="hsl(var(--border))" strokeWidth={0.5} />
      {PROJECTS.map((project) => {
        const isSeen = seen.has(project.id);
        return (
          <rect
            key={project.id}
            x={(project.world.x * WIDTH) / WORLD.width - 3}
            y={(project.world.y * HEIGHT) / WORLD.height - 3}
            width={6}
            height={6}
            fill={isSeen ? project.accent : "hsl(var(--card))"}
            stroke={isSeen ? project.accent : "hsl(var(--muted-foreground))"}
            strokeWidth={1}
          />
        );
      })}
      <g ref={dotRef}>
        <circle r={5} fill="hsl(var(--signal))" opacity={0.3} />
        <circle r={2.2} fill="hsl(var(--foreground))" />
      </g>
    </svg>
  );
});

Minimap.displayName = "Minimap";

export default Minimap;

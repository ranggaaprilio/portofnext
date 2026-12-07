"use client";

import { expoOut } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { type Variants, motion } from "framer-motion";
import type { CSSProperties } from "react";
import type { IconType } from "react-icons";
import {
  SiApachekafka,
  SiDocker,
  SiElasticsearch,
  SiGo,
  SiGraphql,
  SiJavascript,
  SiLaravel,
  SiMysql,
  SiNodedotjs,
  SiOracle,
  SiPhp,
  SiPostgresql,
  SiPython,
  SiReact,
  SiRedis,
  SiSocketdotio,
  SiTailwindcss,
  SiTypescript,
  SiVuedotjs,
} from "react-icons/si";

const gridVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04 } },
};

const chipVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.8, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: expoOut },
  },
};

/** 0 = the core star, 1 = inner orbit (daily drivers), 2 = outer orbit. */
type Orbit = 0 | 1 | 2;

const skills: Array<{ label: string; Icon: IconType; orbit: Orbit }> = [
  { label: "TypeScript", Icon: SiTypescript, orbit: 0 },
  { label: "Go", Icon: SiGo, orbit: 1 },
  { label: "Node.js", Icon: SiNodedotjs, orbit: 1 },
  { label: "PostgreSQL", Icon: SiPostgresql, orbit: 1 },
  { label: "React", Icon: SiReact, orbit: 1 },
  { label: "JavaScript", Icon: SiJavascript, orbit: 1 },
  { label: "Vue", Icon: SiVuedotjs, orbit: 1 },
  { label: "PHP", Icon: SiPhp, orbit: 2 },
  { label: "Elasticsearch", Icon: SiElasticsearch, orbit: 2 },
  { label: "Oracle", Icon: SiOracle, orbit: 2 },
  { label: "Redis", Icon: SiRedis, orbit: 2 },
  { label: "Tailwind CSS", Icon: SiTailwindcss, orbit: 2 },
  { label: "Python", Icon: SiPython, orbit: 2 },
  { label: "MySQL", Icon: SiMysql, orbit: 2 },
  { label: "Docker", Icon: SiDocker, orbit: 2 },
  { label: "Socket.io", Icon: SiSocketdotio, orbit: 2 },
  { label: "Laravel", Icon: SiLaravel, orbit: 2 },
  { label: "Kafka", Icon: SiApachekafka, orbit: 2 },
  { label: "GraphQL", Icon: SiGraphql, orbit: 2 },
];

/** Orbit radius as a percentage of the star-system box. */
const ORBIT_RADIUS: Record<Orbit, number> = { 0: 0, 1: 24, 2: 44 };

/**
 * Where a skill sits on its orbit, as CSS custom properties. Only the md+
 * layout reads them; below that the list stays a plain grid. Outer planets
 * are offset half a step so they never line up behind inner ones.
 */
function orbitPosition(orbit: Orbit, slot: number, count: number) {
  const offset = orbit === 2 ? 0.5 : 0;
  const angle = ((slot + offset) / count) * Math.PI * 2 - Math.PI / 2;
  const radius = ORBIT_RADIUS[orbit];
  return {
    "--x": `${(50 + radius * Math.cos(angle)).toFixed(2)}%`,
    "--y": `${(50 + radius * Math.sin(angle)).toFixed(2)}%`,
  } as CSSProperties;
}

const orbitCounts = skills.reduce<Record<Orbit, number>>(
  (counts, { orbit }) => {
    counts[orbit]++;
    return counts;
  },
  { 0: 0, 1: 0, 2: 0 },
);

const positionedSkills = (() => {
  const slots: Record<Orbit, number> = { 0: 0, 1: 0, 2: 0 };
  return skills.map((skill) => ({
    ...skill,
    style: orbitPosition(
      skill.orbit,
      slots[skill.orbit]++,
      orbitCounts[skill.orbit],
    ),
  }));
})();

export function Skills() {
  return (
    <div className="relative w-full md:mx-auto md:aspect-square md:max-w-2xl">
      {/* Orbit rings — decoration only */}
      <div aria-hidden="true" className="hidden md:block">
        {[ORBIT_RADIUS[1], ORBIT_RADIUS[2]].map((radius) => (
          <span
            key={radius}
            className="absolute rounded-full border border-dashed border-border motion-safe:animate-[spin_120s_linear_infinite]"
            style={{
              inset: `${50 - radius}%`,
            }}
          />
        ))}
      </div>

      <motion.ul
        variants={gridVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        className="grid w-full grid-cols-3 gap-3 sm:grid-cols-4 md:absolute md:inset-0 md:block"
        aria-label="Skills list"
      >
        {positionedSkills.map(({ label, Icon, orbit, style }) => (
          // Positioning lives on the <li>; the motion chip inside owns its own
          // transform, which would otherwise overwrite the centring translate.
          <li
            key={label}
            style={style}
            className="md:absolute md:left-[var(--x)] md:top-[var(--y)] md:-translate-x-1/2 md:-translate-y-1/2"
          >
            <motion.div
              variants={chipVariants}
              whileHover={{ scale: 1.05 }}
              className={cn(
                "group flex items-center gap-2 rounded-lg border bg-card px-3 py-2 md:w-max",
                orbit === 0 ? "hud-frame border-signal/60" : "border-border",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors group-hover:text-brand",
                  orbit === 0 ? "text-signal" : "text-muted-foreground",
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "truncate text-sm transition-colors group-hover:text-foreground",
                  orbit === 0 ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </motion.div>
          </li>
        ))}
      </motion.ul>
    </div>
  );
}

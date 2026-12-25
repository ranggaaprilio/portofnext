"use client";

import {
  type Project,
  STATUS_LABEL,
  findProject,
} from "@/app/_components/projects/data";
import MagneticButton from "@/app/_components/ui/magnetic-button";
import SectionHeading from "@/app/_components/ui/section-heading";
import TiltCard from "@/app/_components/ui/tilt-card";
import { Badge } from "@/components/ui/badge";
import { useWarpNavigate } from "@/hooks/use-warp-navigate";
import { expoOut } from "@/lib/motion";
import { type Variants, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

/** The flagship. Copy comes from PROJECTS, never from this file. */
const FLAGSHIP_ID = "sirius";
/** Teasers under the flagship; the full set lives on /projects. */
const MISSION_BOARD_IDS = ["leadmanager", "bid-ocean", "silancar"] as const;

const sectionVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const revealVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: expoOut },
  },
};

const isProject = (project: Project | null): project is Project =>
  project !== null;

const Mission = () => {
  const { handleWarpClick } = useWarpNavigate();
  const flagship = findProject(FLAGSHIP_ID);
  const board = MISSION_BOARD_IDS.map(findProject).filter(isProject);
  const shot = flagship?.gallery?.[0];

  if (!flagship) return null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-6">
      <motion.section
        id="flagship"
        aria-label="Flagship Project"
        className="scroll-mt-20 py-24"
        variants={sectionVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
      >
        <SectionHeading eyebrow="00 // main process" title={flagship.title} />

        <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-5">
          {shot && (
            <motion.figure
              variants={revealVariants}
              className="hud-frame h-fit rounded-xl border border-border bg-card p-2 md:col-span-3"
            >
              <Image
                src={shot.src}
                alt={shot.alt}
                width={shot.width}
                height={shot.height}
                sizes="(min-width: 768px) 60vw, 100vw"
                className="rounded-lg"
              />
              <figcaption className="px-2 pt-3 text-xs text-muted-foreground">
                {shot.caption}
              </figcaption>
            </motion.figure>
          )}

          <motion.div
            variants={revealVariants}
            className="flex h-fit flex-col gap-6 rounded-xl border border-border bg-card/85 p-6 md:col-span-2"
          >
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">
              {flagship.role} · {flagship.year} ·{" "}
              {STATUS_LABEL[flagship.status]}
            </p>
            <p className="text-lg leading-relaxed text-foreground">
              {flagship.tagline}
            </p>
            <p className="text-base leading-relaxed text-muted-foreground">
              {flagship.description}
            </p>
            <ul className="flex flex-wrap gap-2" aria-label="Sirius tech stack">
              {flagship.tech.map((tech) => (
                <li key={tech}>
                  <Badge variant="secondary" className="rounded-sm font-mono">
                    {tech}
                  </Badge>
                </li>
              ))}
            </ul>
            <div>
              <MagneticButton>
                <Link
                  href="/projects"
                  onClick={handleWarpClick}
                  className="cut inline-block bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  See all projects
                </Link>
              </MagneticButton>
            </div>
          </motion.div>
        </div>

        {board.length > 0 && (
          <motion.div variants={revealVariants} className="mt-20">
            <h3 className="font-mono text-xs uppercase tracking-[0.3em] text-signal">
              Also running
            </h3>
            <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {board.map((project) => (
                <li key={project.id}>
                  <TiltCard className="h-full rounded-xl border border-border bg-card transition-colors hover:border-brand/40">
                    <Link
                      href="/projects"
                      onClick={handleWarpClick}
                      className="flex h-full flex-col gap-3 p-6"
                    >
                      <span className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
                        {project.year} · {STATUS_LABEL[project.status]}
                      </span>
                      <span className="text-lg font-bold">{project.title}</span>
                      <span className="text-sm leading-relaxed text-muted-foreground">
                        {project.tagline}
                      </span>
                    </Link>
                  </TiltCard>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </motion.section>
    </div>
  );
};

export default Mission;

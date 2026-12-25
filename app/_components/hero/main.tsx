"use client";

import MagneticButton from "@/app/_components/ui/magnetic-button";
import { useWarpNavigate } from "@/hooks/use-warp-navigate";
import { YEARS_OF_EXPERIENCE } from "@/lib/career";
import { expoOut } from "@/lib/motion";
import {
  type Variants,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";

const NAME = "Rangga Aprilio Utama";

const DECODE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>";
/** Each character settles this much later than the one before it. */
const DECODE_STEP_MS = 45;
/** How long the first character scrambles before it settles. */
const DECODE_LEAD_MS = 450;
const DECODE_TICK_MS = 50;

/**
 * Scrambles `text` and settles it left to right. Server render and the first
 * client render return the real string, so the markup (and SEO) never sees
 * the noise; reduced-motion visitors never see it either.
 */
function useDecodedText(text: string): string {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(text);
      return;
    }
    const startedAt = performance.now();
    const tick = () => {
      const elapsed = performance.now() - startedAt;
      let settled = true;
      const next = Array.from(text, (char, index) => {
        if (char === " " || elapsed >= DECODE_LEAD_MS + index * DECODE_STEP_MS)
          return char;
        settled = false;
        return DECODE_GLYPHS[Math.floor(Math.random() * DECODE_GLYPHS.length)];
      }).join("");
      setDisplay(next);
      if (settled) window.clearInterval(id);
    };
    const id = window.setInterval(tick, DECODE_TICK_MS);
    tick();
    return () => window.clearInterval(id);
  }, [text, reduceMotion]);

  return display;
}

/** ⌘ on Apple keyboards, Ctrl elsewhere. Defaults to ⌘ until mounted. */
function useShortcutLabel(): string {
  const [label, setLabel] = useState("⌘K");
  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.userAgent)) setLabel("Ctrl K");
  }, []);
  return label;
}

const TELEMETRY = [
  { label: "Uptime", value: `${YEARS_OF_EXPERIENCE} yrs` },
  { label: "Core", value: "TS · Go" },
  { label: "Flagship", value: "Sirius AI" },
];

const nameContainerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04, delayChildren: 0.15 } },
};

const charVariants: Variants = {
  hidden: { opacity: 0, y: 24, rotateX: -90 },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    transition: { duration: 0.6, ease: expoOut },
  },
};

const revealVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: expoOut },
  },
};

const staggerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.5 } },
};

const Hero = ({ onOpenCommand }: { onOpenCommand: () => void }) => {
  const { scrollY } = useScroll();
  const { handleWarpClick } = useWarpNavigate();
  const decodedName = useDecodedText(NAME);
  const shortcutLabel = useShortcutLabel();
  const cueOpacity = useTransform(scrollY, [0, 120], [1, 0]);

  return (
    <header
      className="relative flex min-h-screen w-full items-center overflow-hidden"
      aria-label="Hero Section"
    >
      {/* Keeps the copy readable over the scene */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background/20 lg:bg-gradient-to-r lg:from-background/90 lg:via-background/50 lg:to-transparent"
      />
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-24 pb-16 lg:px-12">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center [perspective:800px] lg:mx-0 lg:items-start lg:text-left">
          {/* Availability pill */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: expoOut }}
            className="flex items-center gap-2.5 rounded-sm border border-border bg-card/60 px-4 py-1.5"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
            </span>
            <span className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
              Available for work
            </span>
          </motion.div>

          {/* Name — staggered char reveal with rotateX, decoded from noise */}
          <motion.h1
            variants={nameContainerVariants}
            initial="hidden"
            animate="visible"
            aria-label={NAME}
            className="glitch font-display font-bold tracking-[-0.02em] text-[clamp(2.75rem,6vw,5.5rem)] leading-[1.05]"
          >
            {NAME.split(" ").map((word, wordIndex, words) => {
              // Where this word starts in NAME, to read its decoded characters.
              const start = words
                .slice(0, wordIndex)
                .reduce((length, previous) => length + previous.length + 1, 0);
              return (
                <span
                  key={word}
                  aria-hidden="true"
                  className="inline-block whitespace-nowrap [&:not(:last-child)]:mr-[0.25em]"
                >
                  {word.split("").map((char, charIndex) => (
                    <motion.span
                      // biome-ignore lint/suspicious/noArrayIndexKey: name is static, order never changes
                      key={`${word}-${charIndex}`}
                      variants={charVariants}
                      className="inline-block origin-bottom"
                    >
                      {decodedName[start + charIndex] ?? char}
                    </motion.span>
                  ))}
                </span>
              );
            })}
          </motion.h1>

          <motion.div
            variants={staggerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center gap-6 lg:items-start"
          >
            {/* Role line */}
            <motion.p
              variants={revealVariants}
              itemProp="jobTitle"
              className="text-xl text-muted-foreground md:text-2xl"
            >
              <span aria-hidden="true" className="font-mono text-signal">
                ${" "}
              </span>
              Fullstack <span className="text-brand">Developer</span>
            </motion.p>

            {/* Value prop */}
            <motion.p
              variants={revealVariants}
              className="max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg"
            >
              I build reliable web systems and agentic AI end to end —{" "}
              {YEARS_OF_EXPERIENCE} years across React, Vue, Node.js,
              TypeScript, and Golang, now also shipping multi-agent workflows
              with LangGraph and the Claude Agent SDK.
            </motion.p>

            {/* HUD telemetry */}
            <motion.dl
              variants={revealVariants}
              className="hud-frame grid grid-cols-3 gap-4 border border-border bg-card/70 px-5 py-3 font-mono text-xs uppercase tracking-[0.1em] sm:gap-6 sm:tracking-[0.2em]"
            >
              {TELEMETRY.map(({ label, value }) => (
                <div key={label} className="flex flex-col gap-1">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-signal">{value}</dd>
                </div>
              ))}
            </motion.dl>

            {/* CTAs — magnetic */}
            <motion.div
              variants={revealVariants}
              className="mt-2 flex flex-wrap items-center justify-center gap-4 lg:justify-start"
            >
              <MagneticButton>
                <Link
                  href="/projects"
                  onClick={handleWarpClick}
                  className="cut block bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  View my work
                </Link>
              </MagneticButton>
              <MagneticButton>
                <Link
                  href="/contact"
                  className="cut block border border-border bg-card/80 px-6 py-3 text-sm text-foreground transition-colors hover:border-foreground/40"
                >
                  Get in touch
                </Link>
              </MagneticButton>
            </motion.div>

            {/* ARA prompt — opens the command bar */}
            <motion.button
              type="button"
              variants={revealVariants}
              onClick={onOpenCommand}
              aria-haspopup="dialog"
              className="hud-frame flex w-full max-w-md items-center gap-3 border border-border bg-card/70 px-4 py-3 text-left font-mono text-sm text-muted-foreground backdrop-blur-sm transition-colors hover:border-signal/40 hover:text-foreground"
            >
              <span aria-hidden="true" className="text-signal">
                &gt;
              </span>
              <span className="flex-1">
                Ask ARA about my work
                <span
                  aria-hidden="true"
                  className="ml-1 inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-signal"
                />
              </span>
              <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-xs sm:inline">
                {shortcutLabel}
              </kbd>
            </motion.button>
          </motion.div>
        </div>
      </div>

      {/* Scroll cue — entrance animation inside, scroll fade outside */}
      <motion.div
        style={{ opacity: cueOpacity }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.a
          href="#flagship"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4, duration: 0.6, ease: expoOut }}
          className="flex flex-col items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Scroll to flagship project section"
        >
          <span className="font-mono text-xs uppercase tracking-[0.3em]">
            scroll
          </span>
          <motion.svg
            animate={{ y: [0, 6, 0] }}
            transition={{
              duration: 1.6,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </motion.svg>
        </motion.a>
      </motion.div>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-white focus:text-black focus:rounded"
      >
        Skip to main content
      </a>
    </header>
  );
};

export default Hero;

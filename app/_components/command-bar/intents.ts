/**
 * ARA's whole vocabulary. Scripted on purpose: every answer is static, so the
 * command bar needs no model, no backend and costs nothing to run. Kept free of
 * React so the matcher is a plain function of its input.
 */

import { findProject } from "@/app/_components/projects/data";
import { YEARS_OF_EXPERIENCE } from "@/lib/career";

export type IntentAction =
  /** Scroll the landing page to the section with this DOM id. */
  | { type: "scroll"; target: string }
  /** High-speed jump to another route. */
  | { type: "warp"; href: string }
  /** Plain client-side navigation. */
  | { type: "route"; href: string };

export type Intent = {
  /** What the visitor types; also the quick-pick chip label. */
  command: string;
  /** One line for the help listing. */
  summary: string;
  /** Lowercase words that pick this intent when they appear in free text. */
  keywords: readonly string[];
  reply: readonly string[];
  action?: IntentAction;
  /** Button text for the action, e.g. "Open git log". */
  actionLabel?: string;
};

const sirius = findProject("sirius");

const INTENTS_WITHOUT_HELP: readonly Intent[] = [
  {
    command: "sirius",
    summary: "The flagship AI platform",
    keywords: [
      "sirius",
      "ai",
      "agent",
      "agents",
      "agentic",
      "llm",
      "claude",
      "langgraph",
      "automation",
    ],
    reply: sirius
      ? [
          `${sirius.title}: ${sirius.tagline}`,
          `Role: ${sirius.role} · ${sirius.year}`,
          `Stack: ${sirius.tech.slice(0, 5).join(", ")}`,
        ]
      : ["The flagship process is not responding right now."],
    action: { type: "scroll", target: "flagship" },
    actionLabel: "Attach to main process",
  },
  {
    command: "about",
    summary: "Who runs this machine",
    keywords: ["about", "who", "rangga", "aprilio", "bio", "profile", "pilot"],
    reply: [
      `Rangga Aprilio Utama: Fullstack Developer, ${YEARS_OF_EXPERIENCE} years building reliable web systems end to end.`,
    ],
    action: { type: "scroll", target: "about" },
    actionLabel: "Run whoami",
  },
  {
    command: "projects",
    summary: "List every deployment",
    keywords: [
      "projects",
      "project",
      "portfolio",
      "missions",
      "deployments",
      "built",
      "showcase",
    ],
    reply: ["Opening a connection to the project district."],
    action: { type: "warp", href: "/projects" },
    actionLabel: "Connect to projects",
  },
  {
    command: "experience",
    summary: "Commit history of past roles",
    keywords: [
      "experience",
      "work",
      "job",
      "jobs",
      "career",
      "history",
      "log",
      "hubexo",
    ],
    reply: [
      `The log covers ${YEARS_OF_EXPERIENCE} years of full-time roles, from programmer to fullstack developer.`,
    ],
    action: { type: "scroll", target: "experience" },
    actionLabel: "Open git log",
  },
  {
    command: "skills",
    summary: "The dependency graph",
    keywords: [
      "skills",
      "skill",
      "stack",
      "tech",
      "languages",
      "typescript",
      "react",
      "vue",
      "golang",
      "node",
    ],
    reply: [
      "Core: TypeScript. Frontend: React, Vue. Backend: Node.js, Go. Data: PostgreSQL, Redis, Elasticsearch.",
    ],
    action: { type: "scroll", target: "skills" },
    actionLabel: "Open dependencies",
  },
  {
    command: "contact",
    summary: "Open a connection",
    keywords: [
      "contact",
      "email",
      "hire",
      "reach",
      "message",
      "talk",
      "available",
    ],
    reply: ["Port open. Rangga is available for work."],
    action: { type: "route", href: "/contact" },
    actionLabel: "Go to contact",
  },
];

const HELP_LINES = INTENTS_WITHOUT_HELP.map(
  (intent) => `${intent.command.padEnd(11)}${intent.summary}`,
);

export const HELP_INTENT: Intent = {
  command: "help",
  summary: "List every command",
  keywords: ["help", "commands", "menu", "what", "how"],
  reply: ["Available commands:", ...HELP_LINES],
};

export const INTENTS: readonly Intent[] = [
  ...INTENTS_WITHOUT_HELP,
  HELP_INTENT,
];

export const GREETING: readonly string[] = [
  "ARA online. Aprilio Runtime Assistant at your service.",
  'Type a command or ask in plain words. Try "sirius" or "help".',
];

export const fallbackReply = (input: string): readonly string[] => [
  `No match for "${input}".`,
  `Try: ${INTENTS.map((intent) => intent.command).join(", ")}.`,
];

export type IntentMatch = {
  intent: Intent;
  /** The input was the bare command, so the action can run without asking. */
  exact: boolean;
};

/**
 * Bare commands match exactly ("> skills", "/skills" too). Free text picks the
 * intent with the most keyword hits; ties go to the earlier intent.
 */
export function matchIntent(input: string): IntentMatch | null {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/^[>/]+\s*/, "");
  if (!normalized) return null;

  const exact = INTENTS.find((intent) => intent.command === normalized);
  if (exact) return { intent: exact, exact: true };

  const words = new Set(normalized.split(/[^a-z0-9]+/).filter(Boolean));
  let best: Intent | null = null;
  let bestScore = 0;
  for (const intent of INTENTS) {
    const score = intent.keywords.filter((keyword) =>
      words.has(keyword),
    ).length;
    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }
  return best ? { intent: best, exact: false } : null;
}

"use client";

import { useOutsideClick } from "@/hooks/use-outside-click";
import { useWarpNavigate } from "@/hooks/use-warp-navigate";
import { expoOut } from "@/lib/motion";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  GREETING,
  INTENTS,
  type IntentAction,
  fallbackReply,
  matchIntent,
} from "./intents";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])';
/** Long enough to read the reply to a bare command before its action runs. */
const AUTO_ACTION_MS = 700;

type LogEntry = {
  id: number;
  from: "visitor" | "ara";
  lines: readonly string[];
  action?: IntentAction;
  actionLabel?: string;
};

type CommandPanelProps = {
  log: readonly LogEntry[];
  onSubmit: (input: string) => void;
  onAction: (action: IntentAction) => void;
  onClose: () => void;
};

/**
 * The open terminal. Mirrors ProjectDetailPanel's dialog contract: focus moves
 * in on open, Tab is trapped, Escape and outside clicks close, focus returns to
 * the trigger on close.
 */
const CommandPanel = ({
  log,
  onSubmit,
  onAction,
  onClose,
}: CommandPanelProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const [value, setValue] = useState("");

  useOutsideClick(panelRef, onClose);

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    inputRef.current?.focus({ preventScroll: true });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable =
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      // preventScroll: globals.css sets smooth scrolling, and a scroll action
      // may already be moving the page.
      previouslyFocused.current?.focus({ preventScroll: true });
    };
  }, [onClose]);

  // Keep the newest reply in view.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `log` is the trigger, not a value read inside
  useEffect(() => {
    const element = logRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [log]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(value);
    setValue("");
  };

  return (
    <>
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[70] bg-background/70 backdrop-blur-sm"
      />
      <div className="pointer-events-none fixed inset-0 z-[71] flex items-start justify-center p-4 pt-[12vh]">
        <motion.div
          ref={panelRef}
          // biome-ignore lint/a11y/useSemanticElements: <dialog> cannot be a framer-motion animated element with enter/exit transitions
          role="dialog"
          aria-modal="true"
          aria-labelledby="ara-title"
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.4, ease: expoOut }}
          className="hud-frame pointer-events-auto w-full max-w-xl rounded-xl border border-border bg-card font-mono text-sm"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2
              id="ara-title"
              className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-muted-foreground"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 animate-pulse rounded-full bg-signal"
              />
              ARA {"//"} Aprilio Runtime Assistant
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close ARA"
              className="rounded border border-border px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              esc
            </button>
          </div>

          <ol
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-label="Conversation with ARA"
            className="max-h-[45vh] space-y-3 overflow-y-auto px-4 py-4"
          >
            {log.map((entry) => (
              <li key={entry.id}>
                {entry.from === "visitor" ? (
                  <p className="text-foreground">
                    <span aria-hidden="true" className="text-signal">
                      &gt;{" "}
                    </span>
                    <span className="sr-only">You: </span>
                    {entry.lines[0]}
                  </p>
                ) : (
                  <div className="text-muted-foreground">
                    <span className="sr-only">ARA: </span>
                    {entry.lines.map((line) => (
                      <p key={line} className="whitespace-pre-wrap">
                        {line}
                      </p>
                    ))}
                    {entry.action && entry.actionLabel && (
                      <button
                        type="button"
                        onClick={() => entry.action && onAction(entry.action)}
                        className="mt-2 rounded-md border border-signal/40 px-3 py-1 text-xs text-signal transition-colors hover:bg-signal/10"
                      >
                        → {entry.actionLabel}
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ol>

          <fieldset className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
            <legend className="sr-only">Quick commands</legend>
            {INTENTS.map((intent) => (
              <button
                key={intent.command}
                type="button"
                onClick={() => onSubmit(intent.command)}
                className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-signal/40 hover:text-foreground"
              >
                {intent.command}
              </button>
            ))}
          </fieldset>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border px-4 py-3"
          >
            <label htmlFor="ara-input" className="sr-only">
              Ask ARA a question or type a command
            </label>
            <span aria-hidden="true" className="text-signal">
              &gt;
            </span>
            <input
              id="ara-input"
              ref={inputRef}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              placeholder="type a command or ask a question"
              className="flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
            />
          </form>
        </motion.div>
      </div>
    </>
  );
};

type CommandBarProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * ARA, the landing page's scripted assistant. Cmd/Ctrl+K toggles it from
 * anywhere; the conversation survives closing so reopening picks up where the
 * visitor left off.
 */
const CommandBar = ({ open, onOpenChange }: CommandBarProps) => {
  const router = useRouter();
  const { warpTo } = useWarpNavigate();
  const nextId = useRef(1);
  const [log, setLog] = useState<readonly LogEntry[]>([
    { id: 0, from: "ara", lines: GREETING },
  ]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== "k" ||
        !(event.metaKey || event.ctrlKey) ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }
      event.preventDefault();
      onOpenChange(!open);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  const runAction = useCallback(
    (action: IntentAction) => {
      onOpenChange(false);
      if (action.type === "scroll") {
        document.getElementById(action.target)?.scrollIntoView();
      } else if (action.type === "warp") {
        warpTo(action.href);
      } else {
        router.push(action.href);
      }
    },
    [onOpenChange, router, warpTo],
  );

  const submit = useCallback(
    (raw: string) => {
      const input = raw.trim();
      if (!input) return;
      const match = matchIntent(input);
      const visitor: LogEntry = {
        id: nextId.current++,
        from: "visitor",
        lines: [input],
      };
      const reply: LogEntry = match
        ? {
            id: nextId.current++,
            from: "ara",
            lines: match.intent.reply,
            action: match.intent.action,
            actionLabel: match.intent.actionLabel,
          }
        : { id: nextId.current++, from: "ara", lines: fallbackReply(input) };
      setLog((previous) => [...previous, visitor, reply]);

      // A bare command is an order; free text only offers the action button.
      const action = match?.exact ? match.intent.action : undefined;
      if (action) window.setTimeout(() => runAction(action), AUTO_ACTION_MS);
    },
    [runAction],
  );

  return (
    <AnimatePresence>
      {open && (
        <CommandPanel
          log={log}
          onSubmit={submit}
          onAction={runAction}
          onClose={close}
        />
      )}
    </AnimatePresence>
  );
};

export default CommandBar;

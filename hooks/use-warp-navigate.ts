"use client";

import { WARP_MS, startWarp } from "@/app/_components/three/warp";
import { useRouter } from "next/navigation";
import { type MouseEvent, useCallback } from "react";

/**
 * Hyperspace jump to another route: plays the warp on the landing canvas, then
 * navigates once it ends. Without a canvas (no WebGL, already warping) it just
 * navigates, so callers never have to handle the fallback themselves.
 */
export function useWarpNavigate() {
  const router = useRouter();

  const warpTo = useCallback(
    (href: string) => {
      if (!startWarp()) {
        router.push(href);
        return;
      }
      window.setTimeout(() => router.push(href), WARP_MS);
    },
    [router],
  );

  /**
   * For <Link> onClick. Plain left clicks warp; modified clicks (new tab etc.)
   * and pages without the scene keep normal link behaviour.
   */
  const handleWarpClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const href = event.currentTarget.getAttribute("href");
      if (!href || !startWarp()) return;
      event.preventDefault();
      window.setTimeout(() => router.push(href), WARP_MS);
    },
    [router],
  );

  return { warpTo, handleWarpClick };
}
